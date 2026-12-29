import mongoose from 'mongoose';
const s = new mongoose.Schema({
  log: { type: mongoose.Schema.Types.ObjectId, ref: 'NormalizedLog', required: true, index: true },
  features: { type: mongoose.Schema.Types.Mixed, required: true },
  rules: [{ _id: false, ruleId: String, name: String, severity: String, category: String, reason: String }],
  anomalyScore: Number, isAnomaly: Boolean,
  predictedClass: String, confidence: Number, probabilities: mongoose.Schema.Types.Mixed,
  shap: mongoose.Schema.Types.Mixed,
  riskScore: Number, riskLevel: { type: String, enum: ['low', 'medium', 'high', 'critical'] }, riskBreakdown: mongoose.Schema.Types.Mixed,
  alert: { type: mongoose.Schema.Types.ObjectId, ref: 'Alert' },
}, { timestamps: true });
export default mongoose.model('DetectionResult', s);
