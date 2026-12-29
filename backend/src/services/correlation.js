// MODULE I/J (Member 3): alert correlation + incident creation.
// An alert joins an OPEN/INVESTIGATING incident when, within 60 minutes, it shares:
//   (a) the same source IP, (b) the same (non-generic) username, or (c) its source is a host previously accessed in the incident
//       (destination of a suspicious login / lateral movement alert).
// Alerts with no match stay separate unless they are high/critical (then they open their own incident) - so not everything is grouped.
import { Alert, Incident, nextId } from '../models/index.js';
import { maxSev, label } from './util.js';
import { levelFor } from './risk.js';
import { generateStory } from './story.js';

const WINDOW = 60 * 60 * 1000;
const GENERIC = ['', 'unknown', 'system', 'guest', '-'];
const usable = (u) => u && !GENERIC.includes(u.toLowerCase());

function reasonVsIncident(a, inc) {
  if (inc.entities.sourceIps.includes(a.sourceIp)) return `same source IP ${a.sourceIp}`;
  if (usable(a.username) && inc.entities.usernames.includes(a.username)) return `same username "${a.username}"`;
  if (inc.entities.compromisedHosts.includes(a.sourceIp)) return `${a.sourceIp} is a host previously accessed in this incident`;
  return null;
}
function reasonVsAlert(a, o) {
  if (a.sourceIp === o.sourceIp) return `same source IP ${a.sourceIp}`;
  if (usable(a.username) && a.username === o.username) return `same username "${a.username}"`;
  if ((o.dests || []).includes(a.sourceIp) || (a.dests || []).includes(o.sourceIp)) return 'one alert targets the host that originates the other';
  return null;
}
const addUnique = (arr, v) => { if (v && !arr.includes(v)) arr.push(v); };

export async function refreshIncident(inc) {
  const alerts = await Alert.find({ _id: { $in: inc.alerts } }).sort({ timestamp: 1 });
  if (!alerts.length) return inc;
  const e = { sourceIps: [], usernames: [], devices: [], compromisedHosts: [] };
  alerts.forEach((a) => {
    addUnique(e.sourceIps, a.sourceIp); addUnique(e.usernames, a.username); addUnique(e.devices, a.device);
    if (['suspicious_login', 'lateral_movement'].includes(a.threatCategory)) [a.destinationIp, ...(a.dests || [])].forEach((d) => addUnique(e.compromisedHosts, d));
  });
  inc.entities = e;
  inc.firstSeen = alerts[0].timestamp; inc.lastSeen = new Date(Math.max(...alerts.map((a) => a.lastSeen)));
  const tactics = [...new Set(alerts.map((a) => a.mitre?.tactic).filter(Boolean))];
  const base = Math.max(...alerts.map((a) => a.riskScore || 0));
  inc.riskScore = Math.min(100, base + Math.min(15, 5 * Math.max(0, tactics.length - 1)));
  inc.severity = maxSev(...alerts.map((a) => a.severity), levelFor(inc.riskScore), tactics.length >= 3 ? 'critical' : null);
  const byTech = new Map();
  alerts.forEach((a) => { if (a.mitre?.techniqueId) { const m = byTech.get(a.mitre.techniqueId) || { ...a.mitre.toObject(), alertIds: [] }; m.alertIds.push(a.alertId); byTech.set(a.mitre.techniqueId, m); } });
  inc.mitre = [...byTech.values()];
  inc.timeline = alerts.map((a) => ({ time: a.timestamp, alertId: a.alertId, category: a.threatCategory, tactic: a.mitre?.tactic || null, techniqueId: a.mitre?.techniqueId || null,
    severity: a.severity, riskScore: a.riskScore, summary: `${label(a.threatCategory)} from ${a.sourceIp}${a.destinationIp ? ` to ${a.destinationIp}` : ''} (${a.eventCount} event${a.eventCount > 1 ? 's' : ''})` }));
  if (!inc.manual) {
    inc.title = tactics.length > 1 ? `Multi-stage attack involving ${e.sourceIps[0]} (${tactics.length} tactics)` : `${label(alerts[0].threatCategory)} from ${e.sourceIps[0]}`;
  }
  inc.description = `${alerts.length} correlated alert(s); categories: ${[...new Set(alerts.map((a) => label(a.threatCategory)))].join(', ')}.`;
  inc.story = generateStory(inc, alerts);
  await inc.save();
  return inc;
}

export async function createIncident(alerts, { manual = false, title, description } = {}) {
  const sorted = [...alerts].sort((a, b) => a.timestamp - b.timestamp);
  const inc = new Incident({ incidentId: await nextId('incident', 'INC'), title: title || 'Incident', description, alerts: sorted.map((a) => a._id), severity: maxSev(...sorted.map((a) => a.severity)),
    riskScore: Math.max(...sorted.map((a) => a.riskScore || 0)), firstSeen: sorted[0].timestamp, lastSeen: sorted[sorted.length - 1].lastSeen, manual,
    linkReasons: manual ? ['manually grouped by an analyst'] : [] });
  await inc.save();
  for (const a of sorted) { a.incident = inc._id; await a.save(); }
  return refreshIncident(inc);
}

export async function correlate(alert) {
  if (alert.incident) { const inc = await Incident.findById(alert.incident); if (inc) return refreshIncident(inc); }
  const t = alert.timestamp.getTime();
  const open = await Incident.find({ status: { $in: ['open', 'investigating'] }, lastSeen: { $gte: new Date(t - WINDOW) }, firstSeen: { $lte: new Date(t + WINDOW) } });
  for (const inc of open) {
    const why = reasonVsIncident(alert, inc);
    if (why) { inc.alerts.push(alert._id); addUnique(inc.linkReasons, why); alert.incident = inc._id; await alert.save(); return refreshIncident(inc); }
  }
  const loose = await Alert.find({ _id: { $ne: alert._id }, incident: null, status: { $ne: 'false_positive' }, timestamp: { $gte: new Date(t - WINDOW), $lte: new Date(t + WINDOW) } });
  const related = []; const reasons = [];
  loose.forEach((o) => { const r = reasonVsAlert(alert, o); if (r) { related.push(o); addUnique(reasons, r); } });
  if (related.length || ['high', 'critical'].includes(alert.severity) || ['high', 'critical'].includes(alert.riskLevel)) {
    const inc = await createIncident([alert, ...related]);
    reasons.forEach((r) => addUnique(inc.linkReasons, r)); await inc.save();
    return refreshIncident(inc);
  }
  return null;
}
