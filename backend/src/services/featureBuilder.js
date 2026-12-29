// MEMBER 2 (preprocessing): turns a normalized log + its recent history (MongoDB) into the numeric features the ML models expect.
import { NormalizedLog } from '../models/index.js';
import { isPrivateIp } from './util.js';

const FAILED = ['login_failed', 'brute_force_attempt'];
const LATERAL_PORTS = [22, 135, 139, 445, 3389, 5985, 5986];
const SEV_NUM = { low: 1, medium: 2, high: 3, critical: 4 };

export async function buildFeatures(log) {
  const t = log.timestamp.getTime();
  const base = (mins, extra = {}) => ({ _id: { $ne: log._id }, sourceIp: log.sourceIp, timestamp: { $gte: new Date(t - mins * 60000), $lte: log.timestamp }, ...extra });
  const isFailed = FAILED.includes(log.eventType);
  const [f10, f30, ports, dests] = await Promise.all([
    NormalizedLog.countDocuments(base(10, { eventType: { $in: FAILED } })),
    NormalizedLog.countDocuments(base(30, { eventType: { $in: FAILED } })),
    NormalizedLog.distinct('port', base(5, { port: { $ne: null }, eventType: log.eventType })),   // same kind of activity only
    NormalizedLog.distinct('destinationIp', base(10, { destinationIp: { $ne: '' }, eventType: log.eventType })),
  ]);
  const portSet = new Set(ports); if (log.port !== null && log.port !== undefined) portSet.add(log.port);
  const destSet = new Set(dests); if (log.destinationIp) destSet.add(log.destinationIp);
  const hour = log.timestamp.getUTCHours();
  const isSuccess = log.eventType === 'login_success';
  const internalLateral = LATERAL_PORTS.includes(log.port) && isPrivateIp(log.sourceIp) && isPrivateIp(log.destinationIp);
  return {
    failed_count_10m: f10 + (isFailed ? 1 : 0),
    failed_count_30m_before: f30,                                      // helper for rules (not an ML feature)
    distinct_ports_5m: portSet.size, distinct_dests_10m: destSet.size,
    off_hours: hour < 8 || hour >= 19 ? 1 : 0,
    is_failed_login: isFailed ? 1 : 0, is_success_login: isSuccess ? 1 : 0,
    is_priv_event: log.eventType === 'privilege_escalation' ? 1 : 0, is_susp_process: log.eventType === 'suspicious_process' ? 1 : 0,
    is_lateral_port: log.eventType === 'lateral_movement_indicator' || internalLateral ? 1 : 0,
    is_external_src: isPrivateIp(log.sourceIp) ? 0 : 1,
    success_after_fail: isSuccess && f30 >= 5 ? 1 : 0,
    is_unusual_conn: ['unusual_network_connection', 'suspicious_ip_activity'].includes(log.eventType) ? 1 : 0,
    severity_num: SEV_NUM[log.severity] || 1,
  };
}
