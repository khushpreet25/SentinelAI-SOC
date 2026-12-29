// MODULE A (Member 1): authentication + user management
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { signToken, audit } from '../middleware/auth.js';
import { HttpError } from '../services/util.js';

const pub = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, active: u.active, createdAt: u.createdAt });
const strong = (p) => typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

export async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') throw new HttpError(400, 'Email and password are required');
  const u = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!u || !u.active || !(await bcrypt.compare(password, u.passwordHash))) throw new HttpError(401, 'Invalid email or password');
  req.user = u; await audit(req, 'login', u.email);
  res.json({ token: signToken(u), user: pub(u) });
}
export const me = (req, res) => res.json({ user: pub(req.user) });

export async function register(req, res) {
  const { name, email, password, role = 'analyst' } = req.body || {};
  if (!name || !email) throw new HttpError(400, 'Name and email are required');
  if (!strong(password)) throw new HttpError(400, 'Password must be 8+ characters with letters and numbers');
  if (!['admin', 'analyst'].includes(role)) throw new HttpError(400, 'Role must be admin or analyst');
  const u = await User.create({ name, email, role, passwordHash: await bcrypt.hash(password, 10) });
  await audit(req, 'user.create', u.email, { role }); res.status(201).json({ user: pub(u) });
}
export const listUsers = async (_req, res) => res.json((await User.find().sort({ createdAt: 1 })).map(pub));
export const assignable = async (_req, res) => res.json((await User.find({ active: true }).select('name role')).map((u) => ({ id: u._id, name: u.name, role: u.role })));

export async function updateUser(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid user id');
  const u = await User.findById(req.params.id).select('+passwordHash'); if (!u) throw new HttpError(404, 'User not found');
  const { role, active, password, name } = req.body || {};
  const self = String(u._id) === String(req.user._id);
  if (role !== undefined) { if (!['admin', 'analyst'].includes(role)) throw new HttpError(400, 'Invalid role'); if (self && role !== 'admin') throw new HttpError(400, 'You cannot remove your own admin role'); u.role = role; }
  if (active !== undefined) { if (self && !active) throw new HttpError(400, 'You cannot disable your own account'); u.active = !!active; }
  if (name) u.name = String(name).slice(0, 80);
  if (password !== undefined) { if (!strong(password)) throw new HttpError(400, 'Password must be 8+ characters with letters and numbers'); u.passwordHash = await bcrypt.hash(password, 10); }
  await u.save(); await audit(req, 'user.update', u.email, { role, active, passwordChanged: password !== undefined });
  res.json({ user: pub(u) });
}
