// MODULE N/O (Member 4): investigation assistant + remediation. Rule-based, uses REAL incident/alert/SHAP data.
// It only RECOMMENDS. Nothing is executed. Do not treat output as confirmed evidence.
import { label } from './util.js';

const LOGS = {
  brute_force: (c) => [`Authentication logs on ${c.dst} for account(s) ${c.users} during the attack window`, `VPN/firewall logs for ${c.src}`, `Any SUCCESSFUL login from ${c.src} after the failures`],
  port_scan: (c) => [`Firewall/IDS logs for ${c.src} (which ports and hosts were probed)`, `Whether any probed port later received a successful connection`],
  suspicious_login: (c) => [`Session logs for ${c.users} on ${c.dst} after the login`, `Previous login locations/IPs for ${c.users} to confirm this IP is unusual`, `Commands executed in that session`],
  privilege_escalation: (c) => [`Local admin / sudoers change logs on ${c.devs}`, `Process creation logs on ${c.devs} just before the escalation`, `Change tickets for ${c.users}`],
  lateral_movement: (c) => [`SMB/RDP/WinRM logon events on the destination hosts (${c.dests})`, `Service creation or scheduled-task events on those hosts`],
  suspicious_process: (c) => [`Full command line and parent process on ${c.devs}`, `File writes and network connections made by that process`],
  unusual_network: (c) => [`DNS/proxy logs for the destination contacted by ${c.src}`, `Volume and timing of the outbound traffic`],
};
const NEXT = {
  brute_force: ['Confirm whether any login from the attacking IP succeeded.', 'Check if the targeted account is privileged.'],
  port_scan: ['Identify which exposed services were reachable and whether they are patched.'],
  suspicious_login: ['Treat the account as potentially compromised until verified with its owner.', 'Review what the session did after login.'],
  privilege_escalation: ['Verify with the account owner / change records whether the elevation was authorised.'],
  lateral_movement: ['Map every host contacted by the source and check each for new logons or services.'],
  suspicious_process: ['Collect the process binary/hash and compare against threat intelligence.'],
  unusual_network: ['Check whether the destination is a known business service or a rare/new external host.'],
};
const FIX = {
  brute_force: [['Lock or force a password reset on targeted accounts', 'immediate', true], ['Block the attacking source IP at the firewall (after analyst approval)', 'immediate', true], ['Enable MFA and account-lockout thresholds', 'follow-up', false]],
  port_scan: [['Block or rate-limit the scanning source (after analyst approval)', 'soon', true], ['Close unused ports and review segmentation', 'follow-up', false]],
  suspicious_login: [['Reset credentials of the affected account and revoke active sessions', 'immediate', true], ['Enable MFA for the account', 'soon', false], ['Review the account\'s activity since the login', 'immediate', false]],
  privilege_escalation: [['Review and revert unauthorised privilege assignments', 'immediate', true], ['Rotate credentials of the affected account', 'soon', true]],
  lateral_movement: [['Isolate the originating endpoint after authorised approval', 'immediate', true], ['Restrict SMB/RDP between segments', 'follow-up', false]],
  suspicious_process: [['Isolate the affected endpoint after authorised approval', 'immediate', true], ['Collect forensic evidence (memory/disk) before cleanup', 'soon', false]],
  unusual_network: [['Block the external destination at DNS/egress (after analyst approval)', 'soon', true], ['Review the originating host for malware', 'soon', false]],
};
const uniq = (a) => [...new Set(a)];

export function investigate(inc, alerts, detections) {
  const sorted = [...alerts].sort((a, b) => a.timestamp - b.timestamp);
  const cats = uniq(sorted.map((a) => a.threatCategory));
  const c = { src: inc.entities.sourceIps.join(', ') || 'the source', dst: uniq(sorted.map((a) => a.destinationIp).filter(Boolean)).join(', ') || 'the target host',
    users: inc.entities.usernames.join(', ') || 'the affected account', devs: inc.entities.devices.join(', ') || 'the affected host', dests: uniq(sorted.flatMap((a) => a.dests || [])).join(', ') || 'the destination hosts' };

  const why = [];
  sorted.forEach((a) => {
    (a.rules || []).forEach((r) => why.push(`Rule "${r}" fired for ${a.alertId} (${label(a.threatCategory)}).`));
    const det = detections.filter((d) => a.detections.map(String).includes(String(d._id))).sort((x, y) => y.riskScore - x.riskScore)[0];
    if (det) {
      const top = (det.shap?.contributions || []).filter((s) => s.direction === 'increases').slice(0, 3);
      why.push(`For ${a.alertId}, the Random Forest predicted "${det.predictedClass}" with ${(det.confidence * 100).toFixed(0)}% confidence and the Isolation Forest anomaly score was ${det.anomalyScore}.` +
        (top.length ? ` Strongest SHAP drivers: ${top.map((s) => `${s.feature}=${s.value} (+${s.shap})`).join(', ')}.` : ''));
    }
  });
  if (inc.mitre.length) why.push(`Mapped ATT&CK techniques: ${inc.mitre.map((m) => `${m.techniqueId} ${m.techniqueName}`).join(', ')}.`);

  const indicators = [...inc.entities.sourceIps.map((v) => ({ type: 'Source IP', value: v })), ...inc.entities.usernames.map((v) => ({ type: 'Username', value: v })),
    ...inc.entities.devices.map((v) => ({ type: 'Device', value: v })), ...inc.entities.compromisedHosts.map((v) => ({ type: 'Possibly accessed host', value: v }))];
  const rems = new Map();
  cats.forEach((k) => (FIX[k] || []).forEach(([action, priority, requiresApproval]) => { if (!rems.has(action)) rems.set(action, { action, priority, requiresApproval, category: k }); }));
  const order = { immediate: 0, soon: 1, 'follow-up': 2 };
  return {
    whatHappened: inc.story?.text || inc.description,
    whySuspicious: why,
    logsToCheck: uniq(cats.flatMap((k) => (LOGS[k] ? LOGS[k](c) : []))),
    indicators,
    nextSteps: uniq([...cats.flatMap((k) => NEXT[k] || []), 'Add your findings as a note on the incident and set the status to Investigating.']),
    remediation: [...rems.values()].sort((a, b) => order[a.priority] - order[b.priority]),
    disclaimer: 'Rule-based guidance generated from this incident\'s data. These are recommendations only: SentinelAI has not executed any action. Items marked "requires approval" must be approved by an authorised person.',
  };
}
