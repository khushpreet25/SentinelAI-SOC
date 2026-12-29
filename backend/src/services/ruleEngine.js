// MODULE D (Member 1/3): rule-based detection. Rules live in MongoDB; Admin can enable/disable and change thresholds.
import { DetectionRule } from '../models/index.js';

export const DEFAULT_RULES = [
  { ruleId: 'R-001', name: 'Multiple failed logins from one IP', description: 'Failed logins from one source IP within 10 minutes reach the threshold.', kind: 'failed_login_burst', category: 'brute_force', severity: 'high', threshold: 5 },
  { ruleId: 'R-002', name: 'Port scanning', description: 'One source touches many distinct destination ports within 5 minutes.', kind: 'port_scan', category: 'port_scan', severity: 'medium', threshold: 10 },
  { ruleId: 'R-003', name: 'Successful login after repeated failures', description: 'A login succeeds after several recent failures from the same IP (possible credential compromise).', kind: 'success_after_failures', category: 'suspicious_login', severity: 'high', threshold: 5 },
  { ruleId: 'R-004', name: 'Privilege escalation indicator', description: 'Any privilege escalation event (sudo to root, admin group change, token manipulation).', kind: 'event_type_match', eventType: 'privilege_escalation', category: 'privilege_escalation', severity: 'high', threshold: 1 },
  { ruleId: 'R-005', name: 'Suspicious process execution', description: 'A suspicious process (encoded PowerShell, credential dumping tools, etc.) was executed.', kind: 'event_type_match', eventType: 'suspicious_process', category: 'suspicious_process', severity: 'high', threshold: 1 },
  { ruleId: 'R-006', name: 'Lateral movement across hosts', description: 'Internal host uses remote-service ports (SMB/RDP/WinRM/SSH) toward several hosts.', kind: 'lateral_spread', category: 'lateral_movement', severity: 'high', threshold: 3 },
  { ruleId: 'R-007', name: 'Unusual network connection', description: 'Unusual outbound connection or suspicious IP activity reported by a sensor.', kind: 'event_type_match', eventType: 'unusual_network_connection', category: 'unusual_network', severity: 'medium', threshold: 1 },
];

export async function seedRules() {
  for (const r of DEFAULT_RULES) await DetectionRule.updateOne({ ruleId: r.ruleId }, { $setOnInsert: { ...r, enabled: true } }, { upsert: true });
}

export function evaluate(rules, log, f) {
  const hits = [];
  const hit = (r, reason) => hits.push({ ruleId: r.ruleId, name: r.name, severity: r.severity, category: r.category, reason });
  for (const r of rules) {
    if (!r.enabled) continue;
    if (r.kind === 'failed_login_burst' && f.is_failed_login && f.failed_count_10m >= r.threshold) hit(r, `${f.failed_count_10m} failed logins from ${log.sourceIp} in 10 min (threshold ${r.threshold})`);
    else if (r.kind === 'port_scan' && f.distinct_ports_5m >= r.threshold) hit(r, `${f.distinct_ports_5m} distinct ports from ${log.sourceIp} in 5 min (threshold ${r.threshold})`);
    else if (r.kind === 'success_after_failures' && f.is_success_login && f.failed_count_30m_before >= r.threshold) hit(r, `Successful login after ${f.failed_count_30m_before} failures from ${log.sourceIp} in 30 min (threshold ${r.threshold})`);
    else if (r.kind === 'event_type_match' && log.eventType === r.eventType) hit(r, `Event type ${log.eventType} matches rule`);
    else if (r.kind === 'lateral_spread' && f.is_lateral_port && f.distinct_dests_10m >= r.threshold) hit(r, `${f.distinct_dests_10m} internal hosts contacted via remote-service ports in 10 min (threshold ${r.threshold})`);
  }
  return hits;
}
