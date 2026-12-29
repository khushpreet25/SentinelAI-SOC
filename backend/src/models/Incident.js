import mongoose from 'mongoose';
const s = new mongoose.Schema({
  incidentId: { type: String, unique: true, required: true },
  title: { type: String, required: true }, description: String,
  alerts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Alert' }],
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
  riskScore: { type: Number, min: 0, max: 100 },
  status: { type: String, enum: ['open', 'investigating', 'resolved', 'closed'], default: 'open' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  firstSeen: Date, lastSeen: Date,
  entities: { sourceIps: [String], usernames: [String], devices: [String], compromisedHosts: [String] },
  linkReasons: [String],
  timeline: [mongoose.Schema.Types.Mixed],
  mitre: [mongoose.Schema.Types.Mixed],
  story: mongoose.Schema.Types.Mixed,
  manual: { type: Boolean, default: false },
  notes: [{ _id: false, by: String, text: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true });
export default mongoose.model('Incident', s);
