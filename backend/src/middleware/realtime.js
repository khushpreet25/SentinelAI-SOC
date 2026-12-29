import { emitSocEvent, getIO } from '../services/socket.js';

const MUTATION_RULES = [
  {
    method: 'POST',
    match: /^\/logs\/(ingest|upload|sample)$/,
    event: 'logs:ingested',
    topics: ['dashboard', 'logs', 'detection', 'alerts', 'incidents', 'mitre', 'reports', 'audit'],
  },
  {
    method: 'PATCH',
    match: /^\/alerts\/[^/]+$/,
    event: 'alert:updated',
    topics: ['dashboard', 'alerts', 'incidents', 'reports', 'audit'],
  },
  {
    method: 'POST',
    match: /^\/incidents$/,
    event: 'incident:created',
    topics: ['dashboard', 'alerts', 'incidents', 'reports', 'audit'],
  },
  {
    method: 'PATCH',
    match: /^\/incidents\/[^/]+$/,
    event: 'incident:updated',
    topics: ['dashboard', 'incidents', 'reports', 'audit'],
  },
  {
    method: 'PATCH',
    match: /^\/detection\/rules\/[^/]+$/,
    event: 'rule:updated',
    topics: ['rules', 'audit'],
  },
  {
    method: 'POST',
    match: /^\/admin\/reset$/,
    event: 'data:reset',
    topics: ['dashboard', 'logs', 'detection', 'alerts', 'incidents', 'mitre', 'reports', 'audit'],
  },
  {
    method: 'POST',
    match: /^\/auth\/register$/,
    event: 'users:updated',
    topics: ['users', 'audit'],
  },
  {
    method: 'PATCH',
    match: /^\/users\/[^/]+$/,
    event: 'users:updated',
    topics: ['users', 'audit'],
  },
];

// Express middleware: exposes req.io / req.emitSoc and broadcasts real-time updates after successful mutations
export function realtimeMiddleware(req, res, next) {
  req.io = getIO();
  req.emitSoc = emitSocEvent;

  const rule = MUTATION_RULES.find((r) => r.method === req.method && r.match.test(req.path));
  if (rule) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const meta = {
          event: rule.event,
          topics: rule.topics,
          actor: req.user?.email || null,
          path: req.path,
        };
        emitSocEvent(rule.event, meta);
        emitSocEvent('soc:update', meta);
      }
    });
  }

  next();
}
