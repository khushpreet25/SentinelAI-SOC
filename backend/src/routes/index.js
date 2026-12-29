import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncH as h } from '../services/util.js';
import * as auth from '../controllers/auth.js';
import * as logs from '../controllers/logs.js';
import * as det from '../controllers/detection.js';
import * as alerts from '../controllers/alerts.js';
import * as inc from '../controllers/incidents.js';
import * as rep from '../controllers/reports.js';

const r = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many login attempts. Try again later.' } });
const admin = requireRole('admin');

r.get('/health', h(rep.health));
r.post('/auth/login', loginLimit, h(auth.login));
r.use(authenticate);                                   // everything below needs a valid JWT
r.get('/auth/me', auth.me);
r.post('/auth/register', admin, h(auth.register));
r.get('/users', admin, h(auth.listUsers)); r.patch('/users/:id', admin, h(auth.updateUser)); r.get('/users/assignable', h(auth.assignable));

r.post('/logs/ingest', h(logs.ingest)); r.post('/logs/upload', upload.single('file'), h(logs.upload));
r.post('/logs/sample', h(logs.sample)); r.get('/logs/scenarios', logs.scenarios); r.get('/logs/sample-csv', logs.sampleCsv);
r.get('/logs', h(logs.list)); r.get('/logs/:id', h(logs.getOne));

r.post('/detection/analyze', h(det.analyze)); r.get('/detection/results', h(det.results)); r.get('/detection/metrics', h(det.modelMetrics));
r.get('/detection/rules', h(det.listRules)); r.patch('/detection/rules/:ruleId', admin, h(det.updateRule));
r.post('/explainability/shap', h(det.shap)); r.get('/explainability/global', h(det.globalImportance));

r.get('/alerts', h(alerts.list)); r.get('/alerts/:id', h(alerts.getOne)); r.patch('/alerts/:id', h(alerts.update));
r.get('/incidents', h(inc.list)); r.post('/incidents', h(inc.create)); r.get('/incidents/:id', h(inc.getOne)); r.patch('/incidents/:id', h(inc.update));
r.post('/investigation/analyze', h(inc.investigation));
r.get('/mitre/mapping', inc.mitreMapping); r.get('/mitre/observed', h(inc.mitreObserved));

r.get('/dashboard/stats', h(rep.dashboard)); r.get('/reports/summary', h(rep.summary));
r.post('/admin/reset', admin, h(rep.resetData)); r.get('/admin/audit', admin, h(rep.auditLogs));
export default r;
