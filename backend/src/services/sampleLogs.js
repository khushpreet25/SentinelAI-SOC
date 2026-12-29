// Synthetic educational scenarios (no real attacks). Timestamps are anchored to today (UTC).
const rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
function clock(h, m = 0) { const d = new Date(); d.setUTCHours(h, m, 0, 0); return d.getTime(); }
const ev = (t, o) => ({ timestamp: new Date(t).toISOString(), protocol: 'TCP', ...o });
const attackerIp = () => `185.220.101.${rnd(10, 200)}`;

const SC = {
  normal_traffic() {
    const users = ['ravi', 'meena', 'arjun', 'sara'], out = [];
    for (let i = 0; i < 16; i++) out.push(ev(clock(9, 5 + i * 25), { source_ip: `10.20.1.${10 + (i % 4) * 7}`, destination_ip: '10.10.0.5', username: users[i % 4], event_type: i === 5 || i === 11 ? 'login_failed' : 'login_success', port: 443, device: `WS-${100 + (i % 4)}`, description: i === 5 || i === 11 ? 'Mistyped password' : 'Normal working-hours login' }));
    return out;
  },
  brute_force() {
    const a = attackerIp(), s = clock(2, rnd(0, 40)), out = [];
    for (let i = 0; i < 22; i++) out.push(ev(s + i * 10000, { source_ip: a, destination_ip: '10.10.0.5', username: 'admin', event_type: 'login_failed', port: 22, protocol: 'SSH', device: 'SRV-AUTH01', description: 'Failed password for admin' }));
    return out;
  },
  port_scan() {
    const a = attackerIp(), s = clock(2, rnd(0, 40)), ports = [21, 22, 23, 25, 53, 80, 110, 135, 139, 143, 443, 445, 993, 1433, 3306, 3389, 5432, 5900, 8080, 8443, 9200, 27017, 6379, 11211, 5985];
    return ports.map((p, i) => ev(s + i * 3000, { source_ip: a, destination_ip: '10.10.0.20', event_type: 'port_scan', port: p, device: 'FW-EDGE01', description: 'SYN to closed/filtered port' }));
  },
  lateral_movement() {
    const s = clock(3, rnd(0, 40)), dests = ['10.10.0.12', '10.10.0.15', '10.10.0.22', '10.10.0.30'];
    return dests.map((d, i) => ev(s + i * 20000, { source_ip: '10.20.1.77', destination_ip: d, username: 'svc_backup', event_type: 'lateral_movement_indicator', port: i % 2 ? 3389 : 445, protocol: i % 2 ? 'RDP' : 'SMB', device: 'WS-177', description: 'Remote logon to a server not previously accessed by this host' }));
  },
  privilege_escalation() {
    return [ev(clock(1, rnd(0, 50)), { source_ip: '10.20.1.60', username: 'priya', event_type: 'privilege_escalation', device: 'WS-114', description: 'User added to local Administrators group outside change window' })];
  },
  full_attack_story() {
    const a = attackerIp(), s = clock(2, rnd(0, 20)), out = [], T = (min, sec = 0) => s + min * 60000 + sec * 1000;
    const ports = [21, 22, 23, 80, 135, 139, 443, 445, 1433, 3306, 3389, 5900, 8080, 8443, 9200];
    ports.forEach((p, i) => out.push(ev(T(0, i * 3), { source_ip: a, destination_ip: '10.10.0.5', event_type: 'port_scan', port: p, device: 'FW-EDGE01', description: 'SYN to closed/filtered port' })));
    for (let i = 0; i < 20; i++) out.push(ev(T(3, i * 8), { source_ip: a, destination_ip: '10.10.0.5', username: 'admin', event_type: 'login_failed', port: 22, protocol: 'SSH', device: 'SRV-AUTH01', description: 'Failed password for admin' }));
    out.push(ev(T(6), { source_ip: a, destination_ip: '10.10.0.5', username: 'admin', event_type: 'login_success', port: 22, protocol: 'SSH', device: 'SRV-AUTH01', description: 'Accepted password for admin' }));
    out.push(ev(T(10), { source_ip: '10.10.0.5', username: 'admin', event_type: 'privilege_escalation', device: 'SRV-AUTH01', description: 'sudo to root using unusual binary' }));
    out.push(ev(T(12), { source_ip: '10.10.0.5', username: 'admin', event_type: 'suspicious_process', device: 'SRV-AUTH01', description: 'Encoded PowerShell spawned from remote session' }));
    [['10.10.0.12', 445], ['10.10.0.15', 3389], ['10.10.0.22', 445]].forEach(([d, p], i) => out.push(ev(T(15, i * 20), { source_ip: '10.10.0.5', destination_ip: d, username: 'admin', event_type: 'lateral_movement_indicator', port: p, protocol: p === 445 ? 'SMB' : 'RDP', device: 'SRV-AUTH01', description: 'Remote logon to additional internal host' })));
    out.push(ev(T(20), { source_ip: '10.10.0.22', destination_ip: '203.0.113.9', username: 'admin', event_type: 'unusual_network_connection', port: 8443, protocol: 'HTTPS', device: 'FILESRV-22', description: 'Outbound connection to rare external host' }));
    return out;
  },
};
export const SCENARIO_LIST = [
  ['normal_traffic', 'Normal working-hours activity (no alerts expected)'], ['brute_force', 'Brute-force on SSH'], ['port_scan', 'External port scan'],
  ['lateral_movement', 'Internal lateral movement'], ['privilege_escalation', 'Privilege escalation'], ['full_attack_story', 'Full attack story (scan → brute force → login → escalation → lateral movement → C2)'],
];
export const buildScenario = (id) => (SC[id] ? SC[id]() : null);
export const SAMPLE_CSV = `timestamp,source_ip,destination_ip,username,event_type,protocol,port,device,severity,description
2026-11-22T02:00:00Z,185.220.101.50,10.10.0.5,admin,login_failed,SSH,22,SRV-AUTH01,low,Failed password for admin
2026-11-22T02:00:08Z,185.220.101.50,10.10.0.5,admin,login_failed,SSH,22,SRV-AUTH01,low,Failed password for admin
2026-11-22T02:00:16Z,185.220.101.50,10.10.0.5,admin,login_failed,SSH,22,SRV-AUTH01,low,Failed password for admin
2026-11-22T02:00:24Z,185.220.101.50,10.10.0.5,admin,login_failed,SSH,22,SRV-AUTH01,low,Failed password for admin
2026-11-22T02:00:32Z,185.220.101.50,10.10.0.5,admin,login_failed,SSH,22,SRV-AUTH01,low,Failed password for admin
2026-11-22T02:00:40Z,185.220.101.50,10.10.0.5,admin,login_failed,SSH,22,SRV-AUTH01,low,Failed password for admin
2026-11-22T09:30:00Z,10.20.1.15,10.10.0.5,ravi,login_success,HTTPS,443,WS-101,low,Normal login
`;
