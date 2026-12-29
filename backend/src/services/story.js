// MODULE M (Member 4): attack story. TEMPLATE-BASED summary built from real incident + alert data. NOT an LLM response.
import { label } from './util.js';

const S = {
  brute_force: (a) => `${a.sourceIp} made about ${a.peak?.failed || a.eventCount} failed login attempts against ${a.destinationIp || a.device || 'a host'}${a.username ? ` (account "${a.username}")` : ''} within 10 minutes.`,
  port_scan: (a) => `${a.sourceIp} probed about ${a.peak?.ports || a.eventCount} different ports on ${a.destinationIp || 'the target'}, which looks like service discovery.`,
  suspicious_login: (a) => `A successful login to ${a.destinationIp || a.device || 'a host'}${a.username ? ` as "${a.username}"` : ''} came from ${a.sourceIp} right after repeated failures, so the credential may be compromised.`,
  privilege_escalation: (a) => `A privilege escalation indicator was recorded on ${a.device || a.sourceIp}${a.username ? ` for account "${a.username}"` : ''}${a.description ? `: ${a.description}` : ''}.`,
  lateral_movement: (a) => `${a.sourceIp} contacted ${a.peak?.dests || (a.dests || []).length || 1} internal host(s) using remote-service ports${a.dests?.length ? ` (${a.dests.join(', ')})` : ''}, consistent with lateral movement.`,
  suspicious_process: (a) => `A suspicious process ran on ${a.device || a.sourceIp}${a.description ? ` (${a.description})` : ''}.`,
  unusual_network: (a) => `${a.sourceIp} made an unusual network connection to ${a.destinationIp || 'an unknown destination'}${a.port ? ` on port ${a.port}` : ''}.`,
  anomalous_activity: (a) => `The anomaly model flagged unusual behaviour from ${a.sourceIp} that did not match a known attack class.`,
};

export function generateStory(inc, alerts) {
  const sorted = [...alerts].sort((x, y) => x.timestamp - y.timestamp);
  const t = (d) => new Date(d).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const steps = sorted.map((a) => ({ time: t(a.timestamp), alertId: a.alertId, text: (S[a.threatCategory] || S.anomalous_activity)(a) }));
  const tactics = [...new Set(sorted.map((a) => a.mitre?.tactic).filter(Boolean))];
  const intro = `Between ${t(inc.firstSeen)} and ${t(inc.lastSeen)}, ${sorted.length} alert(s) were grouped into incident ${inc.incidentId}.`;
  const outro = tactics.length > 1
    ? `The activity spans ${tactics.length} ATT&CK tactics (${tactics.join(' → ')}), which suggests a multi-stage intrusion rather than isolated events.`
    : `Only one tactic (${tactics[0] || 'unmapped'}) has been observed so far; keep monitoring the source for follow-up activity.`;
  const link = inc.linkReasons?.length ? `The correlation engine linked these alerts because of: ${inc.linkReasons.join('; ')}.` : '';
  return { label: 'Generated incident summary (template-based, not a live LLM response)', intro, steps, link, outro,
    text: [intro, ...steps.map((s) => `${s.time} - ${s.text}`), link, outro].filter(Boolean).join(' ') };
}
