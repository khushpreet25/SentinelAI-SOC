import mongoose from 'mongoose';
const s = new mongoose.Schema({
  ruleId: { type: String, unique: true, required: true },
  name: { type: String, required: true }, description: String,
  kind: { type: String, enum: ['failed_login_burst', 'port_scan', 'success_after_failures', 'event_type_match', 'lateral_spread'], required: true },
  eventType: String,                       // used by event_type_match
  category: { type: String, required: true },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  threshold: { type: Number, min: 1, max: 1000, default: 1 },
  enabled: { type: Boolean, default: true },
}, { timestamps: true });
export default mongoose.model('DetectionRule', s);
