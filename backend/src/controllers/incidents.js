// MODULE J/K/N/O (Member 3 incidents + MITRE, Member 4 investigation)
import mongoose from 'mongoose';
import { Incident, Alert, User, DetectionResult } from '../models/index.js';
import { createIncident } from '../services/correlation.js';
import { investigate } from '../services/investigation.js';
import { MAPPING, TACTIC_ORDER } from '../services/mitre.js';
import { HttpError, esc } from '../services/util.js';
import { audit } from '../middleware/auth.js';

const find = (id) => Incident.findOne(mongoose.isValidObjectId(id) ? { $or: [{ _id: id }, { incidentId: id }] } : { incidentId: id });
export async function list(req, res) {
  const { status = '', severity = '', search = '' } = req.query; const f = {};
  if (status) f.status = status; if (severity) f.severity = severity;
  if (search) { const r = new RegExp(esc(search), 'i'); f.$or = [{ incidentId: r }, { title: r }]; }
  res.json(await Incident.find(f).select('-story -timeline').sort({ riskScore: -1, lastSeen: -1 }).populate('assignedTo', 'name').lean());
}
export async function getOne(req, res) {
  const inc = await find(req.params.id).populate('assignedTo', 'name email').populate('alerts', '-logs -detections'); if (!inc) throw new HttpError(404, 'Incident not found');
  res.json(inc);
}
export async function create(req, res) {
  const { title, description, alertIds } = req.body || {};
  if (!title || String(title).length > 120) throw new HttpError(400, 'title is required (max 120 chars)');
  if (!Array.isArray(alertIds) || !alertIds.length || alertIds.some((i) => !mongoose.isValidObjectId(i))) throw new HttpError(400, 'alertIds must be a non-empty array of alert ids');
  const alerts = await Alert.find({ _id: { $in: alertIds } });
  if (alerts.length !== new Set(alertIds).size) throw new HttpError(404, 'One or more alerts were not found');
  const taken = alerts.filter((a) => a.incident); if (taken.length) throw new HttpError(409, `Already in an incident: ${taken.map((a) => a.alertId).join(', ')}`);
  const inc = await createIncident(alerts, { manual: true, title: String(title), description });
  await audit(req, 'incident.create', inc.incidentId, { alerts: alerts.length }); res.status(201).json(inc);
}
export async function update(req, res) {
  const inc = await find(req.params.id); if (!inc) throw new HttpError(404, 'Incident not found');
  const { status, assignedTo, note } = req.body || {};
  if (status === undefined && assignedTo === undefined && !note) throw new HttpError(400, 'Send status, assignedTo and/or note');
  if (status !== undefined) { if (!['open', 'investigating', 'resolved', 'closed'].includes(status)) throw new HttpError(400, 'Invalid status'); inc.status = status; }
  if (assignedTo !== undefined) {
    if (assignedTo === null) inc.assignedTo = null;
    else { if (!mongoose.isValidObjectId(assignedTo) || !(await User.findOne({ _id: assignedTo, active: true }))) throw new HttpError(400, 'assignedTo must be an active user id'); inc.assignedTo = assignedTo; }
  }
  if (note) inc.notes.push({ by: req.user.email, text: String(note).slice(0, 500) });
  await inc.save(); await audit(req, 'incident.update', inc.incidentId, { status, assignedTo, note: !!note });
  res.json(await Incident.findById(inc._id).populate('assignedTo', 'name email'));
}
export async function investigation(req, res) {
  const { incidentId } = req.body || {}; if (!incidentId) throw new HttpError(400, 'incidentId is required');
  const inc = await find(incidentId); if (!inc) throw new HttpError(404, 'Incident not found');
  const alerts = await Alert.find({ _id: { $in: inc.alerts } }).lean();
  const dets = await DetectionResult.find({ _id: { $in: alerts.flatMap((a) => a.detections) } }).sort({ riskScore: -1 }).limit(400).lean();
  res.json({ incident: { id: inc._id, incidentId: inc.incidentId, title: inc.title, severity: inc.severity, riskScore: inc.riskScore, status: inc.status }, story: inc.story,
    ...investigate(inc.toObject(), alerts, dets) });
}
export const mitreMapping = (_req, res) => res.json({ tacticOrder: TACTIC_ORDER, mapping: Object.entries(MAPPING).map(([category, m]) => ({ category, ...m, url: `https://attack.mitre.org/techniques/${m.techniqueId}/` })) });
export async function mitreObserved(_req, res) {
  const alerts = await Alert.find({ 'mitre.techniqueId': { $exists: true } }).select('alertId mitre threatCategory sourceIp riskScore incident').populate('incident', 'incidentId').lean();
  const map = new Map();
  alerts.forEach((a) => { const m = map.get(a.mitre.techniqueId) || { ...a.mitre, count: 0, alerts: [] }; m.count++; if (m.alerts.length < 8) m.alerts.push({ alertId: a.alertId, sourceIp: a.sourceIp, reason: a.mitre.reason, incident: a.incident?.incidentId }); map.set(a.mitre.techniqueId, m); });
  res.json([...map.values()].sort((a, b) => TACTIC_ORDER.indexOf(a.tactic) - TACTIC_ORDER.indexOf(b.tactic)));
}
