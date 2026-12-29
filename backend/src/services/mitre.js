// MODULE K (Member 3): MITRE ATT&CK mapping (Enterprise matrix). Each category maps to a technique, with a reason built from the real alert.
// Reference: https://attack.mitre.org/techniques/<ID>/   (verify IDs against the live site before submission)
export const MAPPING = {
  brute_force: { tactic: 'Credential Access', techniqueId: 'T1110', techniqueName: 'Brute Force', why: 'Many authentication failures against an account indicate password guessing.' },
  port_scan: { tactic: 'Discovery', techniqueId: 'T1046', techniqueName: 'Network Service Discovery', why: 'Probing many ports/hosts enumerates running network services.' },
  suspicious_login: { tactic: 'Initial Access', techniqueId: 'T1078', techniqueName: 'Valid Accounts', why: 'A successful login after repeated failures suggests a guessed or stolen valid credential was used.' },
  privilege_escalation: { tactic: 'Privilege Escalation', techniqueId: 'T1548', techniqueName: 'Abuse Elevation Control Mechanism', why: 'Elevation of privileges (sudo/admin rights) outside normal change activity.' },
  lateral_movement: { tactic: 'Lateral Movement', techniqueId: 'T1021', techniqueName: 'Remote Services', why: 'Remote-service ports (SMB/RDP/WinRM/SSH) used to reach multiple internal hosts.' },
  suspicious_process: { tactic: 'Execution', techniqueId: 'T1059', techniqueName: 'Command and Scripting Interpreter', why: 'Execution of a suspicious script/interpreter process.' },
  unusual_network: { tactic: 'Command and Control', techniqueId: 'T1071', techniqueName: 'Application Layer Protocol', why: 'Unusual outbound connection that may be command-and-control communication.' },
};
export const TACTIC_ORDER = ['Initial Access', 'Execution', 'Privilege Escalation', 'Credential Access', 'Discovery', 'Lateral Movement', 'Command and Control'];

export function mapCategory(category, a) {
  const m = MAPPING[category];
  if (!m) return null;
  return { tactic: m.tactic, techniqueId: m.techniqueId, techniqueName: m.techniqueName, url: `https://attack.mitre.org/techniques/${m.techniqueId}/`,
    reason: `${m.why} Observed: ${a.eventCount} event(s) from ${a.sourceIp}${a.username ? ` involving "${a.username}"` : ''}${a.rules?.length ? `; rules: ${a.rules.join(', ')}` : ''}.` };
}
