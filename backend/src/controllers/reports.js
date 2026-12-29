// MODULE: dashboard, reports, admin tools (Member 4 dashboard data, Member 1 admin)
import { NormalizedLog, DetectionResult, Alert, Incident, SecurityLog, AuditLog } from '../models/index.js';
import Counter from '../models/Counter.js';
import { mlHealth, mlMetrics } from '../services/mlClient.js';
import { audit } from '../middleware/auth.js';
import mongoose from 'mongoose';

const group = (Model, field, match = {}) => Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1 } }]).then((r) => r.map((x) => ({ name: x._id || 'unknown', value: x.count })));

export async function dashboard(_req, res) {
  const [events, alerts, critical, active, resolved, anomalies, categories, severity, mlClasses, trend, recent, incTimeline] = await Promise.all([
    NormalizedLog.countDocuments(), Alert.countDocuments(), Alert.countDocuments({ riskLevel: 'critical' }),
    Incident.countDocuments({ status: { $in: ['open', 'investigating'] } }), Incident.countDocuments({ status: { $in: ['resolved', 'closed'] } }), DetectionResult.countDocuments({ isAnomaly: true }),
    group(Alert, 'threatCategory'), group(Alert, 'severity'), group(DetectionResult, 'predictedClass'),
    DetectionResult.aggregate([{ $lookup: { from: 'normalizedlogs', localField: 'log', foreignField: '_id', as: 'l' } }, { $unwind: '$l' },
      { $group: { _id: { $dateToString: { format: '%m-%d %H:00', date: '$l.timestamp', timezone: '+05:30' } }, avgRisk: { $avg: '$riskScore' }, maxRisk: { $max: '$riskScore' }, events: { $sum: 1 } } }, { $sort: { _id: 1 } }, { $limit: 36 }]),
    Alert.find().select('alertId threatCategory severity riskScore sourceIp timestamp status').sort({ timestamp: -1 }).limit(8).lean(),
    Incident.find().select('incidentId title severity riskScore status firstSeen lastSeen').sort({ firstSeen: -1 }).limit(8).lean(),
  ]);
  res.json({ totals: { events, alerts, criticalAlerts: critical, activeIncidents: active, resolvedIncidents: resolved, anomalies }, categories, severity, mlClasses,
    riskTrend: trend.map((t) => ({ time: t._id, avgRisk: Math.round(t.avgRisk), maxRisk: t.maxRisk, events: t.events })), recent, incidentTimeline: incTimeline });
}
export async function summary(_req, res) {
  const [alertsByStatus, incidentsByStatus, topSources, tactics, avg, totals, ml] = await Promise.all([
    group(Alert, 'status'), group(Incident, 'status'),
    Alert.aggregate([{ $group: { _id: '$sourceIp', alerts: { $sum: 1 }, maxRisk: { $max: '$riskScore' } } }, { $sort: { maxRisk: -1 } }, { $limit: 8 }]),
    group(Alert, 'mitre.tactic', { 'mitre.tactic': { $exists: true } }),
    DetectionResult.aggregate([{ $group: { _id: null, avg: { $avg: '$riskScore' } } }]),
    Promise.all([NormalizedLog.countDocuments(), SecurityLog.countDocuments({ status: 'rejected' }), Alert.countDocuments(), Incident.countDocuments()]),
    mlMetrics().catch(() => null),
  ]);
  const incidents = await Incident.find().select('incidentId title severity riskScore status firstSeen lastSeen alerts mitre').sort({ riskScore: -1 }).limit(20).lean();
  res.json({ generatedAt: new Date(), totals: { events: totals[0], rejectedLogs: totals[1], alerts: totals[2], incidents: totals[3] }, averageRisk: Math.round(avg[0]?.avg || 0),
    alertsByStatus, incidentsByStatus, tactics, topSources: topSources.map((s) => ({ ip: s._id, alerts: s.alerts, maxRisk: s.maxRisk })),
    incidents: incidents.map((i) => ({ ...i, alertCount: i.alerts.length, techniques: (i.mitre || []).map((m) => m.techniqueId), alerts: undefined, mitre: undefined })),
    modelMetrics: ml && { dataset: ml.dataset, randomForest: { accuracy: ml.random_forest.accuracy, macroF1: ml.random_forest.macro_f1 }, isolationForest: ml.isolation_forest } });
}
export async function health(_req, res) {
  res.json({ backend: 'ok', mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', ml: await mlHealth() });
}
export async function resetData(req, res) {
  await Promise.all([SecurityLog.deleteMany({}), NormalizedLog.deleteMany({}), DetectionResult.deleteMany({}), Alert.deleteMany({}), Incident.deleteMany({}), Counter.deleteMany({})]);
  await audit(req, 'data.reset', 'all security data'); res.json({ ok: true });
}
export const auditLogs = async (_req, res) => res.json(await AuditLog.find().sort({ createdAt: -1 }).limit(200).lean());
