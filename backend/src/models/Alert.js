import mongoose from 'mongoose';
const s = new mongoose.Schema({
  alertId: { type: String, unique: true, required: true },
  timestamp: { type: Date, required: true }, lastSeen: { type: Date, required: true },
  sourceIp: { type: String, required: true }, destinationIp: String, username: String, device: String, port: Number, description: String,
  eventType: String, threatCategory: { type: String, required: true },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
  riskScore: { type: Number, min: 0, max: 100 }, riskLevel: { type: String, enum: ['low', 'medium', 'high', 'critical'] },
  detectionMethod: { type: String, enum: ['rule', 'ml', 'rule+ml'], required: true },
  status: { type: String, enum: ['new', 'acknowledged', 'investigating', 'resolved', 'false_positive'], default: 'new' },
  eventCount: { type: Number, default: 1 },
  peak: { failed: Number, ports: Number, dests: Number },
  rules: [String], dests: [String],
  logs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'NormalizedLog' }],
  detections: [{ type: mongoose.Schema.Types.ObjectId, ref: 'DetectionResult' }],
  mitre: { tactic: String, techniqueId: String, techniqueName: String, reason: String, url: String },
  incident: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident' },
  notes: [{ _id: false, by: String, text: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true });
s.index({ riskScore: -1 }); s.index({ sourceIp: 1, threatCategory: 1, lastSeen: -1 });
export default mongoose.model('Alert', s);
