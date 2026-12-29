export const SEV_ORDER = ['low', 'medium', 'high', 'critical'];
export const sevRank = (s) => SEV_ORDER.indexOf(s);
export const maxSev = (...a) => a.filter(Boolean).reduce((m, s) => (sevRank(s) > sevRank(m) ? s : m), 'low');
export const asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
export const isPrivateIp = (ip) => /^(10\.|192\.168\.|127\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip || '');
export const isIPv4 = (v) => /^(\d{1,3}\.){3}\d{1,3}$/.test(v) && v.split('.').every((o) => Number(o) <= 255);
export const esc = (s) => String(s ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const label = (c) => String(c || '').replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
