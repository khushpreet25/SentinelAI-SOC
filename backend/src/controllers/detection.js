// MODULE D-G + L (Member 2 detection/rules, Member 4 SHAP): detection results, rules, ML metrics, SHAP explainability
import mongoose from 'mongoose';
import { DetectionResult, DetectionRule, Alert, NormalizedLog } from '../models/index.js';
import { analyzeOnly } from '../services/pipeline.js';
import { mlMetrics, mlPredict } from '../services/mlClient.js';
import { HttpError } from '../services/util.js';
import { audit } from '../middleware/auth.js';

export async function analyze(req, res) {
  const b = req.body || {}; const raws = b.log !== undefined ? [b.log] : b.logs;
  if (!Array.isArray(raws) || !raws.length) throw new HttpError(400, 'Send {"log": ...} or {"logs": [...]}'); if (raws.length > 50) throw new HttpError(400, 'Max 50 logs for a dry run');
  res.json({ dryRun: true, note: 'Nothing was saved.', results: await analyzeOnly(raws) });
}
export async function results(req, res) {
  const { predictedClass, level, ruleOnly, anomaly, minRisk } = req.query; const f = {};
  if (predictedClass) f.predictedClass = predictedClass; if (level) f.riskLevel = level; if (ruleOnly === 'true') f['rules.0'] = { $exists: true };
  if (anomaly === 'true') f.isAnomaly = true; if (minRisk) f.riskScore = { $gte: Number(minRisk) || 0 };
  const rows = await DetectionResult.find(f).select('-shap').sort({ createdAt: -1 }).limit(Math.min(500, Number(req.query.limit) || 150)).populate('log', 'timestamp sourceIp destinationIp username eventType device port').lean();
  res.json(rows);
}
export const modelMetrics = async (_req, res) => res.json(await mlMetrics());

export const listRules = async (_req, res) => res.json(await DetectionRule.find().sort({ ruleId: 1 }));
export async function updateRule(req, res) {
  const r = await DetectionRule.findOne({ ruleId: req.params.ruleId }); if (!r) throw new HttpError(404, 'Rule not found');
  const { enabled, threshold, severity } = req.body || {};
  if (enabled !== undefined) r.enabled = !!enabled;
  if (threshold !== undefined) { const n = Number(threshold); if (!Number.isInteger(n) || n < 1 || n > 1000) throw new HttpError(400, 'threshold must be an integer 1-1000'); r.threshold = n; }
  if (severity !== undefined) { if (!['low', 'medium', 'high', 'critical'].includes(severity)) throw new HttpError(400, 'Invalid severity'); r.severity = severity; }
  await r.save(); await audit(req, 'rule.update', r.ruleId, { enabled, threshold, severity }); res.json(r);
}

// SHAP: re-run the real model on the stored feature vector and return SHAP values for the predicted class
export async function shap(req, res) {
  const { detectionId, alertId } = req.body || {}; let det;
  if (alertId) { if (!mongoose.isValidObjectId(alertId)) throw new HttpError(400, 'Invalid alertId'); const a = await Alert.findById(alertId); if (!a) throw new HttpError(404, 'Alert not found');
    det = await DetectionResult.findOne({ _id: { $in: a.detections } }).sort({ riskScore: -1 }); }
  else if (detectionId) { if (!mongoose.isValidObjectId(detectionId)) throw new HttpError(400, 'Invalid detectionId'); det = await DetectionResult.findById(detectionId); }
  else throw new HttpError(400, 'Send detectionId or alertId');
  if (!det) throw new HttpError(404, 'Detection result not found');
  const [m] = await mlPredict([{ id: String(det._id), features: det.features }], true);
  const log = await NormalizedLog.findById(det.log).lean();
  const cls = m.predicted_class;
  const reading = m.shap.contributions.filter((c) => c.shap !== 0).slice(0, 4).map((c) =>
    `${c.feature} = ${c.value} ${c.direction === 'increases' ? 'pushed the model toward' : 'pushed the model away from'} "${cls}" (SHAP ${c.shap > 0 ? '+' : ''}${c.shap}).`);
  res.json({ detectionId: det._id, log, predictedClass: cls, confidence: m.confidence, anomalyScore: m.anomaly_score, riskScore: det.riskScore, riskLevel: det.riskLevel,
    probabilities: m.probabilities, baseValue: m.shap.base_value, contributions: m.shap.contributions,
    increasing: m.shap.contributions.filter((c) => c.shap > 0), decreasing: m.shap.contributions.filter((c) => c.shap < 0), reading,
    note: 'SHAP values are computed live from the trained Random Forest for the predicted class. Positive values push toward that class.' });
}
export async function globalImportance(_req, res) { const m = await mlMetrics(); res.json({ featureImportance: m.random_forest.feature_importance, metrics: m }); }
