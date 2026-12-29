import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, AuditLog } from '../models/index.js';
import { HttpError, asyncH } from '../services/util.js';

export const authenticate = asyncH(async (req, _res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) throw new HttpError(401, 'Authentication required');
  let p; try { p = jwt.verify(h.slice(7), env.jwtSecret); } catch { throw new HttpError(401, 'Session expired or invalid token. Please log in again.'); }
  const user = await User.findById(p.id);
  if (!user || !user.active) throw new HttpError(401, 'Account not found or disabled');
  req.user = user; next();
});
export const requireRole = (...roles) => (req, _res, next) => (roles.includes(req.user?.role) ? next() : next(new HttpError(403, `Forbidden: requires role ${roles.join(' or ')}`)));
export const audit = (req, action, target, details) => AuditLog.create({ user: req.user?._id, userEmail: req.user?.email, action, target, details, ip: req.ip }).catch(() => {});
export const signToken = (u) => jwt.sign({ id: u._id, role: u.role }, env.jwtSecret, { expiresIn: env.jwtExpires });
