// MODULE G (Member 2): transparent risk score.
//   risk = 100 * ( 0.30*severity + 0.25*anomaly + 0.25*attackConfidence + 0.10*frequency + 0.10*ruleSignal )
//   severity: low .25 / medium .50 / high .75 / critical 1  (max of log severity and triggered rule severities)
//   anomaly: Isolation Forest score 0..1          attackConfidence: Random Forest probability of the predicted class (0 if "normal")
//   frequency: min(max(failed_count, distinct_ports, distinct_dests)/20, 1)       ruleSignal: 1 if any rule triggered
// Levels: <25 low, <50 medium, <75 high, >=75 critical
import { maxSev } from './util.js';
const W = { low: 0.25, medium: 0.5, high: 0.75, critical: 1 };
export const levelFor = (s) => (s >= 75 ? 'critical' : s >= 50 ? 'high' : s >= 25 ? 'medium' : 'low');

export function riskScore({ logSeverity, rules, anomaly, predictedClass, confidence, features }) {
  const severity = maxSev(logSeverity, ...rules.map((r) => r.severity));
  const attack = predictedClass === 'normal' ? 0 : confidence;
  const freq = Math.min(Math.max(features.failed_count_10m, features.distinct_ports_5m, features.distinct_dests_10m) / 20, 1);
  const parts = { severity: 0.30 * W[severity], anomaly: 0.25 * anomaly, attackConfidence: 0.25 * attack, frequency: 0.10 * freq, ruleSignal: rules.length ? 0.10 : 0 };
  const score = Math.round(100 * Object.values(parts).reduce((a, b) => a + b, 0));
  return { score, level: levelFor(score), severity, breakdown: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v * 1000) / 10])) };
}
