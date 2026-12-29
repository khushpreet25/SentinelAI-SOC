// MODULE H (Member 3): alerts
import mongoose from 'mongoose';
import { Alert, DetectionResult } from '../models/index.js';
import { HttpError, esc } from '../services/util.js';
import { audit } from '../middleware/auth.js';

export async function list(req, res) {
  const { search = '', severity = '', status = '', category = '', sort = 'risk' } = req.query; const f = {};
  if (severity) f.severity = severity; if (status) f.status = status; if (category) f.threatCategory = category;
  if (search) { const r = new RegExp(esc(search), 'i'); f.$or = [{ alertId: r }, { sourceIp: r }, { destinationIp: r }, { username: r }, { device: r }, { threatCategory: r }]; }
  const s = sort === 'time' ? { timestamp: -1 } : { riskScore: -1, timestamp: -1 };
  res.json(await Alert.find(f).select('-logs -detections').sort(s).limit(Math.min(500, Number(req.query.limit) || 200)).populate('incident', 'incidentId').lean());
}
export async function getOne(req, res) {
  const q = mongoose.isValidObjectId(req.params.id) ? { $or: [{ _id: req.params.id }, { alertId: req.params.id }] } : { alertId: req.params.id };
  const a = await Alert.findOne(q).populate('incident', 'incidentId title status').lean(); if (!a) throw new HttpError(404, 'Alert not found');
  const detections = await DetectionResult.find({ _id: { $in: a.detections } }).select('-shap').sort({ riskScore: -1 }).limit(20).lean();
  res.json({ ...a, detections });
}
export async function update(req, res) {
  const a = await Alert.findOne(mongoose.isValidObjectId(req.params.id) ? { $or: [{ _id: req.params.id }, { alertId: req.params.id }] } : { alertId: req.params.id });
  if (!a) throw new HttpError(404, 'Alert not found');
  const { status, note } = req.body || {};
  if (status === undefined && !note) throw new HttpError(400, 'Send status and/or note');
  if (status !== undefined) { if (!['new', 'acknowledged', 'investigating', 'resolved', 'false_positive'].includes(status)) throw new HttpError(400, 'Invalid status'); a.status = status; }
  if (note) a.notes.push({ by: req.user.email, text: String(note).slice(0, 500) });
  await a.save(); await audit(req, 'alert.update', a.alertId, { status, note: !!note }); res.json(a);
}
