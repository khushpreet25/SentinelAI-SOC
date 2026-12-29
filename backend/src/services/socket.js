import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { mlHealth } from './mlClient.js';

let io = null;
let healthTimer = null;

export function getIO() {
  return io;
}

export function emitSocEvent(event, payload = {}) {
  if (!io) return;
  io.to('soc:all').emit(event, {
    ...payload,
    timestamp: payload.timestamp || new Date().toISOString(),
  });
}

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/],
      credentials: true,
    },
  });

  // Socket.IO authentication middleware: verify JWT and active user before accepting connection
  io.use(async (socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const header = socket.handshake.headers?.authorization || '';
      const rawToken = authToken || (header.startsWith('Bearer ') ? header.slice(7) : '');
      if (!rawToken) return next(new Error('Authentication required'));

      const decoded = jwt.verify(rawToken, env.jwtSecret);
      const user = await User.findById(decoded.id).select('name email role active').lean();
      if (!user || !user.active) return next(new Error('Account not found or disabled'));

      socket.user = { id: String(user._id), name: user.name, email: user.email, role: user.role };
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join('soc:all');
    socket.join(`role:${socket.user.role}`);
    socket.emit('soc:connected', {
      user: socket.user,
      connectedAt: new Date().toISOString(),
    });
  });

  if (healthTimer) clearInterval(healthTimer);
  healthTimer = setInterval(async () => {
    if (!io || io.engine.clientsCount === 0) return;
    try {
      const ml = await mlHealth();
      emitSocEvent('health:update', {
        backend: 'ok',
        mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        ml,
      });
    } catch {
      // ignore transient heartbeat errors
    }
  }, 15000);

  return io;
}
