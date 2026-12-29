// End-to-end API test. Needs MongoDB + ML service + backend running.  Run: npm test
const B = process.env.API || 'http://localhost:5000/api';
let pass = 0, fail = 0, token = '';
const call = async (method, path, body, tok = token, raw = false) => {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, d: raw ? await r.text() : await r.json().catch(() => ({})) };
};
const t = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  -> ' + extra}`); };

// ---- Authentication & RBAC
let r = await call('POST', '/auth/login', { email: 'admin@sentinel.local', password: 'wrong' }, ''); t('wrong password -> 401', r.s === 401);
r = await call('GET', '/alerts', null, ''); t('no token -> 401', r.s === 401);
r = await call('GET', '/alerts', null, 'garbage'); t('bad token -> 401', r.s === 401);
r = await call('POST', '/auth/login', { email: 'admin@sentinel.local', password: 'Admin@12345' }, ''); t('admin login', r.s === 200 && r.d.token); const adminTok = r.d.token; token = adminTok;
r = await call('POST', '/auth/login', { email: 'analyst@sentinel.local', password: 'Analyst@12345' }, ''); t('analyst login', r.s === 200); const analystTok = r.d.token;
r = await call('GET', '/users', null, analystTok); t('analyst cannot list users (403)', r.s === 403);
r = await call('POST', '/admin/reset', {}, analystTok); t('analyst cannot reset data (403)', r.s === 403);
r = await call('PATCH', '/detection/rules/R-001', { enabled: false }, analystTok); t('analyst cannot edit rules (403)', r.s === 403);
r = await call('POST', '/auth/register', { name: 'T User', email: `t${Date.now()}@x.com`, password: 'weak', role: 'analyst' }); t('weak password rejected', r.s === 400);
r = await call('POST', '/auth/register', { name: 'T User', email: `t${Date.now()}@x.com`, password: 'Strong123', role: 'analyst' }); t('admin creates user', r.s === 201);
await call('POST', '/admin/reset', {}, adminTok);

// ---- Ingestion / validation / normalization
r = await call('POST', '/logs/ingest', {}); t('empty ingest -> 400', r.s === 400);
r = await call('POST', '/logs/ingest', { logs: ['garbage', '2026-01-01T00:00:00Z event=login_failed src=999.1.1.1', { timestamp: 'x', source_ip: '1.1.1.1', event_type: 'login_failed' }, '2026-01-01T00:00:00Z event=hacking src=1.1.1.1'] });
t('invalid logs rejected with reasons', r.s === 200 && r.d.rejected.length === 4 && r.d.accepted === 0, JSON.stringify(r.d));
r = await call('POST', '/logs/ingest', { text: '2026-11-22T10:00:00Z event=failed_login src=10.20.1.5 dst=10.10.0.5 user=ravi port=22 host=WS-1\n{"timestamp":"2026-11-22T10:01:00Z","source_ip":"10.20.1.6","event_type":"login_success","username":"meena"}' });
t('syslog + JSON normalized (alias failed_login)', r.d.accepted === 2, JSON.stringify(r.d));
r = await call('GET', '/logs?view=normalized&search=ravi'); t('normalized log fields', r.d.length === 1 && r.d[0].eventType === 'login_failed' && r.d[0].sourceIp === '10.20.1.5' && r.d[0].port === 22);
r = await call('GET', '/logs?view=raw'); t('raw logs stored (incl. rejected)', r.d.length >= 6 && r.d.some((x) => x.status === 'rejected'));
const csv = 'timestamp,source_ip,destination_ip,username,event_type,protocol,port,device,severity,description\n2026-11-22T11:00:00Z,10.20.1.9,10.10.0.5,sara,login_success,HTTPS,443,WS-9,low,ok\n2026-11-22T11:00:00Z,bad,10.10.0.5,sara,login_success,HTTPS,443,WS-9,low,bad ip';
const fd = new FormData(); fd.append('file', new Blob([csv], { type: 'text/csv' }), 'l.csv');
let u = await fetch(B + '/logs/upload', { method: 'POST', headers: { Authorization: `Bearer ${adminTok}` }, body: fd }).then(async (x) => ({ s: x.status, d: await x.json() }));
t('CSV upload: 1 accepted, 1 rejected', u.s === 200 && u.d.accepted === 1 && u.d.rejected.length === 1, JSON.stringify(u.d));
const fd2 = new FormData(); fd2.append('file', new Blob(['x'], { type: 'text/plain' }), 'l.txt');
u = await fetch(B + '/logs/upload', { method: 'POST', headers: { Authorization: `Bearer ${adminTok}` }, body: fd2 }).then(async (x) => ({ s: x.status, d: await x.json() })); t('non-CSV upload -> 400', u.s === 400);
await call('POST', '/admin/reset', {});

// ---- Benign traffic should not alert
r = await call('POST', '/logs/sample', { scenario: 'normal_traffic' }); t('normal traffic: 16 logs, 0 alerts', r.d.accepted === 16 && r.d.alertsCreated === 0, JSON.stringify(r.d));

// ---- Individual detections
await call('POST', '/admin/reset', {});
r = await call('POST', '/logs/sample', { scenario: 'brute_force' }); t('brute force -> alert (rule+ml)', r.d.alertsCreated >= 1 && r.d.incidents.length === 1, JSON.stringify(r.d));
let al = await call('GET', '/alerts'); const bf = al.d.find((a) => a.threatCategory === 'brute_force');
t('alert has risk, category, MITRE T1110', bf && bf.riskScore >= 50 && bf.mitre.techniqueId === 'T1110' && ['rule', 'rule+ml'].includes(bf.detectionMethod), JSON.stringify(bf));
t('alerts aggregated (not one per event)', al.d.length <= 3 && bf.eventCount >= 15, `alerts=${al.d.length} count=${bf?.eventCount}`);
r = await call('POST', '/explainability/shap', { alertId: bf._id }); t('SHAP returns real contributions', r.s === 200 && r.d.contributions.length === 13 && r.d.contributions[0].feature && typeof r.d.baseValue === 'number', JSON.stringify(r.d).slice(0, 200));
t('SHAP top driver relates to brute force', r.d.contributions[0].feature === 'failed_count_10m' || r.d.contributions[0].feature === 'is_failed_login', r.d.contributions[0].feature);

// ---- Dry-run analyze
r = await call('POST', '/detection/analyze', { log: { timestamp: '2026-11-22T03:00:00Z', source_ip: '10.0.0.9', event_type: 'privilege_escalation', username: 'x', device: 'H1' } });
t('dry-run analyze returns ML + rules + risk, saves nothing', r.d.results[0].predictedClass === 'privilege_escalation' && r.d.results[0].rules.length === 1 && r.d.results[0].risk.score > 0, JSON.stringify(r.d).slice(0, 200));
const cnt = await call('GET', '/logs?view=normalized&search=10.0.0.9'); t('dry-run not persisted', cnt.d.length === 0);

// ---- Full attack story: correlation into ONE incident, MITRE chain, story, investigation
await call('POST', '/admin/reset', {});
await call('POST', '/logs/sample', { scenario: 'normal_traffic' });
r = await call('POST', '/logs/sample', { scenario: 'full_attack_story' }); t('full story processed', r.s === 200 && r.d.alertsCreated >= 6, JSON.stringify(r.d));
t('all attack alerts correlated into ONE incident', r.d.incidents.length === 1, JSON.stringify(r.d.incidents));
const incs = await call('GET', '/incidents'); const inc = (await call('GET', `/incidents/${incs.d[0].incidentId}`)).d;
const cats = [...new Set(inc.alerts.map((a) => a.threatCategory))];
t('incident contains the 7 attack stages', ['port_scan', 'brute_force', 'suspicious_login', 'privilege_escalation', 'suspicious_process', 'lateral_movement', 'unusual_network'].every((c) => cats.includes(c)), cats.join(','));
t('incident critical, multi-tactic MITRE', inc.severity === 'critical' && inc.mitre.length >= 6 && inc.riskScore >= 75, `${inc.severity} ${inc.mitre.length} ${inc.riskScore}`);
t('benign users NOT pulled into incident', !inc.entities.usernames.includes('ravi'), inc.entities.usernames.join(','));
t('story is template-labelled and uses real data', inc.story.label.includes('template-based') && inc.story.text.includes(inc.entities.sourceIps[0]), inc.story.text.slice(0, 120));
r = await call('POST', '/investigation/analyze', { incidentId: inc.incidentId });
t('investigation: why/logs/next/remediation present', r.d.whySuspicious.length > 3 && r.d.logsToCheck.length && r.d.nextSteps.length && r.d.remediation.length && r.d.disclaimer.includes('recommendations only'), JSON.stringify(r.d).slice(0, 150));
t('investigation cites SHAP drivers', r.d.whySuspicious.some((x) => x.includes('SHAP')));
r = await call('GET', '/mitre/observed'); t('MITRE observed', r.d.length >= 6 && r.d.every((m) => m.techniqueId && m.reason));

// ---- Alert / incident management
const one = (await call('GET', '/alerts?severity=critical')).d[0] || (await call('GET', '/alerts')).d[0];
r = await call('PATCH', `/alerts/${one._id}`, { status: 'investigating', note: 'looking' }); t('alert status update', r.s === 200 && r.d.status === 'investigating');
r = await call('PATCH', `/alerts/${one._id}`, { status: 'bogus' }); t('invalid alert status -> 400', r.s === 400);
r = await call('PATCH', `/alerts/000000000000000000000000`, { status: 'resolved' }); t('missing alert -> 404', r.s === 404);
const users = (await call('GET', '/users/assignable')).d;
r = await call('PATCH', `/incidents/${inc.incidentId}`, { status: 'investigating', assignedTo: users[1].id }); t('incident status + assignment', r.s === 200 && r.d.status === 'investigating' && r.d.assignedTo.name);
r = await call('PATCH', `/incidents/${inc.incidentId}`, { status: 'weird' }); t('invalid incident status -> 400', r.s === 400);
r = await call('GET', '/incidents/INC-9999'); t('missing incident -> 404', r.s === 404);
r = await call('POST', '/incidents', { title: 'x', alertIds: [inc.alerts[0]._id] }); t('alert already in incident -> 409', r.s === 409);

// ---- Rules management (admin)
r = await call('PATCH', '/detection/rules/R-004', { enabled: false }); t('admin disables rule', r.s === 200 && r.d.enabled === false);
r = await call('POST', '/detection/analyze', { log: { timestamp: '2026-11-22T03:00:00Z', source_ip: '10.0.0.9', event_type: 'privilege_escalation' } }); t('disabled rule no longer triggers', r.d.results[0].rules.length === 0);
await call('PATCH', '/detection/rules/R-004', { enabled: true });
r = await call('PATCH', '/detection/rules/R-001', { threshold: 0 }); t('invalid threshold -> 400', r.s === 400);

// ---- Dashboard / reports / metrics
r = await call('GET', '/dashboard/stats'); t('dashboard stats from real data', r.d.totals.events > 40 && r.d.totals.alerts >= 6 && r.d.categories.length && r.d.riskTrend.length, JSON.stringify(r.d.totals));
r = await call('GET', '/reports/summary'); t('report summary + model metrics', r.d.totals.incidents === 1 && r.d.modelMetrics.randomForest.accuracy > 0.5, JSON.stringify(r.d.modelMetrics || {}).slice(0, 100));
r = await call('GET', '/detection/metrics'); t('ML metrics are measured values', r.d.dataset.type === 'synthetic' && r.d.random_forest.confusion_matrix.length === 8);
r = await call('GET', '/detection/results?ruleOnly=true'); t('detection results list', r.d.length > 0);
r = await call('GET', '/admin/audit'); t('audit log recorded', r.d.length > 5);
await call('POST', '/admin/reset', {});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
