import mongoose from 'mongoose';
const s = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'analyst'], default: 'analyst' },
  active: { type: Boolean, default: true },
}, { timestamps: true });
export default mongoose.model('User', s);
