// The end-to-end SOC workflow (Member 1 integrates all modules here):
// raw logs -> normalize -> store -> features -> rules + Isolation Forest + Random Forest(+SHAP) -> risk -> alert -> correlation -> incident (+MITRE, story)
import mongoose from 'mongoose';
import { SecurityLog, NormalizedLog, DetectionResult, DetectionRule, Alert, nextId } from '../models/index.js';
import { normalize } from './normalizer.js';
import { buildFeatures } from './featureBuilder.js';
import { evaluate } from './ruleEngine.js';
import { riskScore } from './risk.js';
import { mapCategory } from './mitre.js';
import { mlPredict, mlHealth } from './mlClient.js';
import { correlate } from './correlation.js';
import { maxSev, HttpError, sevRank } from './util.js';

const ACTIVE = ['new', 'acknowledged', 'investigating'];
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

async function requireMl() { if (!(await mlHealth()).up) throw new HttpError(503, 'ML service is not reachable. Start it: cd ml-service && uvicorn app.main:app --port 8000'); }

// Dry run: normalize + detect without saving anything (used by POST /api/detection/analyze)
export async function analyzeOnly(raws) {
  await requireMl();
  const rules = await DetectionRule.find({ enabled: true }).lean();
  const items = [];
  for (const raw of raws) {
    try { const { doc } = normalize(raw); const log = new NormalizedLog(doc); items.push({ log, features: await buildFeatures(log) }); }
    catch (e) { if (!(e instanceof HttpError)) throw e; items.push({ error: e.message }); }
  }
  const ok = items.filter((i) => !i.error);
  const ml = ok.length ? await mlPredict(ok.map((i, k) => ({ id: String(k), features: i.features })), true) : [];
  let k = 0;
  return items.map((i) => {
    if (i.error) return { error: i.error };
    const m = ml[k++]; const hits = evaluate(rules, i.log, i.features);
    const r = riskScore({ logSeverity: i.log.severity, rules: hits, anomaly: m.anomaly_score, predictedClass: m.predicted_class, confidence: m.confidence, features: i.features });
    return { normalized: i.log.toObject(), features: i.features, rules: hits, anomalyScore: m.anomaly_score, isAnomaly: m.is_anomaly, predictedClass: m.predicted_class, confidence: m.confidence, probabilities: m.probabilities, shap: m.shap, risk: r };
  });
}

export async function ingestAndDetect(entries, { source = 'manual', userId = null } = {}) {
  await requireMl();
  const rejected = [], accepted = [], rawDocs = [];
  entries.forEach((e, i) => {
    const rawText = (typeof e.raw === 'string' ? e.raw : JSON.stringify(e.raw)).slice(0, 5000);
    try {
      const { format, doc } = normalize(e.raw, e.format);
      const nlId = new mongoose.Types.ObjectId(), slId = new mongoose.Types.ObjectId();
      accepted.push(new NormalizedLog({ ...doc, _id: nlId, rawLog: slId }));
      rawDocs.push({ _id: slId, rawText, format, source, status: 'ingested', normalizedLog: nlId, ingestedBy: userId });
    } catch (err) {
      if (!(err instanceof HttpError)) throw err;
      rejected.push({ index: i + 1, error: err.message });
      rawDocs.push({ rawText, format: e.format || 'json', source, status: 'rejected', error: err.message, ingestedBy: userId });
    }
  });
  if (rawDocs.length) await SecurityLog.insertMany(rawDocs);
  if (!accepted.length) return { received: entries.length, accepted: 0, rejected, alertsCreated: 0, alertsUpdated: 0, incidents: [] };
  accepted.sort((a, b) => a.timestamp - b.timestamp);
  await NormalizedLog.insertMany(accepted.map((a) => a.toObject()));

  const feats = [];
  for (const c of chunk(accepted, 25)) feats.push(...(await Promise.all(c.map((l) => buildFeatures(l)))));
  const ml = [];
  for (const c of chunk(accepted.map((l, i) => ({ id: String(l._id), features: feats[i] })), 150)) ml.push(...(await mlPredict(c, true)));
  const rules = await DetectionRule.find({ enabled: true }).lean();

  const stat = { created: 0, updated: 0, incidents: new Set(), alertIds: new Set() };
  for (let i = 0; i < accepted.length; i++) {
    const log = accepted[i], f = feats[i], m = ml[i];
    const hits = evaluate(rules, log, f);
    const r = riskScore({ logSeverity: log.severity, rules: hits, anomaly: m.anomaly_score, predictedClass: m.predicted_class, confidence: m.confidence, features: f });
    const det = await DetectionResult.create({ log: log._id, features: f, rules: hits, anomalyScore: m.anomaly_score, isAnomaly: m.is_anomaly, predictedClass: m.predicted_class,
      confidence: m.confidence, probabilities: m.probabilities, shap: m.shap, riskScore: r.score, riskLevel: r.level, riskBreakdown: r.breakdown });
    const mlAttack = m.predicted_class !== 'normal' && m.confidence >= 0.6 && r.score >= 35;
    const mlAnom = m.is_anomaly && r.score >= 50;
    if (!hits.length && !mlAttack && !mlAnom) continue;

    const top = [...hits].sort((a, b) => sevRank(b.severity) - sevRank(a.severity))[0];
    const category = top ? top.category : mlAttack ? m.predicted_class : 'anomalous_activity';
    const method = hits.length && mlAttack ? 'rule+ml' : hits.length ? 'rule' : 'ml';
    const ts = log.timestamp.getTime();
    let alert = await Alert.findOne({ sourceIp: log.sourceIp, threatCategory: category, status: { $in: ACTIVE }, lastSeen: { $gte: new Date(ts - 600000) }, timestamp: { $lte: new Date(ts + 600000) } });
    if (!alert) {
      alert = new Alert({ alertId: await nextId('alert', 'ALR'), timestamp: log.timestamp, lastSeen: log.timestamp, sourceIp: log.sourceIp, destinationIp: log.destinationIp, username: log.username, device: log.device,
        port: log.port, description: log.description, eventType: log.eventType, threatCategory: category, severity: r.severity, riskScore: r.score, riskLevel: r.level, detectionMethod: method, eventCount: 1,
        peak: { failed: f.failed_count_10m, ports: f.distinct_ports_5m, dests: f.distinct_dests_10m }, rules: hits.map((h) => h.name), dests: log.destinationIp ? [log.destinationIp] : [], logs: [log._id], detections: [det._id] });
      // back-fill every destination this source contacted in the last 10 min (a new alert may start mid-activity)
      alert.dests = await NormalizedLog.distinct('destinationIp', { sourceIp: log.sourceIp, destinationIp: { $ne: '' }, timestamp: { $gte: new Date(ts - 600000), $lte: log.timestamp } });
      stat.created++;
    } else {
      alert.eventCount += 1; if (log.timestamp > alert.lastSeen) alert.lastSeen = log.timestamp; if (log.timestamp < alert.timestamp) alert.timestamp = log.timestamp;
      if (r.score >= alert.riskScore) { alert.riskScore = r.score; alert.riskLevel = r.level; }
      alert.severity = maxSev(alert.severity, r.severity);
      alert.peak = { failed: Math.max(alert.peak?.failed || 0, f.failed_count_10m), ports: Math.max(alert.peak?.ports || 0, f.distinct_ports_5m), dests: Math.max(alert.peak?.dests || 0, f.distinct_dests_10m) };
      alert.rules = [...new Set([...alert.rules, ...hits.map((h) => h.name)])];
      if (log.destinationIp && !alert.dests.includes(log.destinationIp)) alert.dests.push(log.destinationIp);
      if (alert.detectionMethod !== method) alert.detectionMethod = 'rule+ml';
      alert.logs.push(log._id); alert.detections.push(det._id);
      stat.updated++;
    }
    alert.mitre = mapCategory(category, alert) || undefined;
    await alert.save();
    det.alert = alert._id; await det.save();
    const inc = await correlate(alert);
    stat.alertIds.add(alert.alertId); if (inc) stat.incidents.add(inc.incidentId);
  }
  return { received: entries.length, accepted: accepted.length, rejected, alertsCreated: stat.created, alertsUpdated: stat.updated, alerts: [...stat.alertIds], incidents: [...stat.incidents] };
}
