// MODULE C (Member 1): parsing + normalization. Raw event (JSON object / JSON string / key=value syslog line / CSV row)
// -> standard fields: timestamp, sourceIp, destinationIp, username, eventType, protocol, port, device, severity, description
import { isIPv4, HttpError } from './util.js';

export const EVENT_TYPES = ['login_failed', 'login_success', 'suspicious_ip_activity', 'port_scan', 'brute_force_attempt',
  'privilege_escalation', 'unusual_network_connection', 'suspicious_process', 'lateral_movement_indicator'];
const ALIAS = { failed_login: 'login_failed', failed_logon: 'login_failed', auth_failure: 'login_failed', login_failure: 'login_failed',
  successful_login: 'login_success', login: 'login_success', logon_success: 'login_success', brute_force: 'brute_force_attempt',
  priv_esc: 'privilege_escalation', lateral_movement: 'lateral_movement_indicator', unusual_connection: 'unusual_network_connection' };
const DEFAULT_SEV = { login_failed: 'low', login_success: 'low', suspicious_ip_activity: 'medium', port_scan: 'medium', brute_force_attempt: 'high',
  privilege_escalation: 'high', unusual_network_connection: 'medium', suspicious_process: 'high', lateral_movement_indicator: 'high' };
const FIELDS = {
  timestamp: ['timestamp', 'ts', 'time', '@timestamp'], sourceIp: ['source_ip', 'sourceip', 'src', 'src_ip'],
  destinationIp: ['destination_ip', 'destinationip', 'dst', 'dst_ip', 'dest_ip'], username: ['username', 'user'],
  eventType: ['event_type', 'eventtype', 'event', 'action'], protocol: ['protocol', 'proto'], port: ['port', 'dst_port', 'dport'],
  device: ['device', 'host', 'hostname'], severity: ['severity', 'sev'], description: ['description', 'msg', 'message'],
};
const pick = (obj, names) => { for (const n of names) if (obj[n] !== undefined && String(obj[n]).trim() !== '') return String(obj[n]).trim(); return undefined; };

export function parseRaw(raw) {
  if (raw && typeof raw === 'object') return { format: 'json', fields: lower(raw) };
  const line = String(raw ?? '').trim();
  if (!line) throw new HttpError(400, 'Empty log');
  if (line.startsWith('{')) { try { return { format: 'json', fields: lower(JSON.parse(line)) }; } catch { throw new HttpError(400, 'Invalid JSON'); } }
  const m = line.match(/^(\S+)\s+(.*)$/);
  const fields = {};
  if (m && !m[1].includes('=')) { fields.timestamp = m[1]; var rest = m[2]; } else rest = line;
  for (const kv of rest.matchAll(/([\w@.]+)=("[^"]*"|\S+)/g)) fields[kv[1].toLowerCase()] = kv[2].replace(/^"|"$/g, '');
  if (Object.keys(fields).length < 2) throw new HttpError(400, 'Unrecognised format. Use JSON or "<timestamp> key=value key=value"');
  return { format: 'syslog', fields };
}
const lower = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toLowerCase(), v]));

export function normalize(rawOrFields, formatHint) {
  const { format, fields } = formatHint === 'csv' ? { format: 'csv', fields: lower(rawOrFields) } : parseRaw(rawOrFields);
  const g = (k) => pick(fields, FIELDS[k]);
  const ts = new Date(g('timestamp'));
  if (!g('timestamp') || isNaN(ts)) throw new HttpError(400, 'Missing or invalid timestamp (use ISO 8601, e.g. 2026-11-22T10:15:00Z)');
  let et = (g('eventType') || '').toLowerCase().replace(/[\s-]+/g, '_');
  et = ALIAS[et] || et;
  if (!EVENT_TYPES.includes(et)) throw new HttpError(400, `Unknown event_type "${g('eventType') || ''}". Allowed: ${EVENT_TYPES.join(', ')}`);
  const src = g('sourceIp');
  if (!src || !isIPv4(src)) throw new HttpError(400, `Invalid or missing source_ip: ${src || ''}`);
  const dst = g('destinationIp') || '';
  if (dst && !isIPv4(dst)) throw new HttpError(400, `Invalid destination_ip: ${dst}`);
  let port = null;
  if (g('port') !== undefined) { port = Number(g('port')); if (!Number.isInteger(port) || port < 0 || port > 65535) throw new HttpError(400, `Invalid port: ${g('port')}`); }
  const sev = (g('severity') || DEFAULT_SEV[et]).toLowerCase();
  if (!['low', 'medium', 'high', 'critical'].includes(sev)) throw new HttpError(400, `Invalid severity: ${sev}`);
  return {
    format,
    doc: { timestamp: ts, sourceIp: src, destinationIp: dst, username: (g('username') || '').slice(0, 80), eventType: et,
      protocol: (g('protocol') || 'TCP').toUpperCase().slice(0, 10), port, device: (g('device') || '').slice(0, 80), severity: sev, description: (g('description') || '').slice(0, 500) },
  };
}
