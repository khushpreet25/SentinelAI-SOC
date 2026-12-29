import mongoose from 'mongoose';
const s = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, userEmail: String,
  action: { type: String, required: true }, target: String, details: mongoose.Schema.Types.Mixed, ip: String,
}, { timestamps: true });
export default mongoose.model('AuditLog', s);
