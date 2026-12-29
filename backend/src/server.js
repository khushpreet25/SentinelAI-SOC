import http from 'http';
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { realtimeMiddleware } from './middleware/realtime.js';
import { seedDefaults } from './services/seed.js';
import { initSocket } from './services/socket.js';

const app = express();
app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/] }));
app.use(express.json({ limit: '1mb' }));
app.use('/api', realtimeMiddleware, routes);
app.use(notFound);
app.use(errorHandler);

await connectDb();
await seedDefaults();

const server = http.createServer(app);
initSocket(server);

server.listen(env.port, () => console.log(`SentinelAI backend + Socket.IO on http://localhost:${env.port}`));
