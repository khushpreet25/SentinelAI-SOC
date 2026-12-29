import mongoose from 'mongoose';
const s = new mongoose.Schema({
  rawLog: { type: mongoose.Schema.Types.ObjectId, ref: 'SecurityLog' },
  timestamp: { type: Date, required: true },
  sourceIp: { type: String, required: true },
  destinationIp: { type: String, default: '' },
  username: { type: String, default: '' },
  eventType: { type: String, required: true },
  protocol: { type: String, default: 'TCP' },
  port: { type: Number, min: 0, max: 65535, default: null },
  device: { type: String, default: '' },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'low' },
  description: { type: String, default: '' },
}, { timestamps: true });
s.index({ sourceIp: 1, timestamp: 1 });
s.index({ timestamp: -1 });
export default mongoose.model('NormalizedLog', s);
