import mongoose from 'mongoose';
const s = new mongoose.Schema({
  rawText: { type: String, required: true, maxlength: 5000 },
  format: { type: String, enum: ['json', 'syslog', 'csv'], default: 'json' },
  source: { type: String, enum: ['manual', 'upload', 'sample'], default: 'manual' },
  status: { type: String, enum: ['ingested', 'rejected'], required: true },
  error: String,
  normalizedLog: { type: mongoose.Schema.Types.ObjectId, ref: 'NormalizedLog' },
  ingestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
export default mongoose.model('SecurityLog', s);
