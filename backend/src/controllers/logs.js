// MODULE B/C (Member 1): log ingestion, upload, listing
import mongoose from 'mongoose';
import { parse } from 'csv-parse/sync';
import { SecurityLog, NormalizedLog, DetectionResult } from '../models/index.js';
import { ingestAndDetect } from '../services/pipeline.js';
import { buildScenario, SCENARIO_LIST, SAMPLE_CSV } from '../services/sampleLogs.js';
import { HttpError, esc } from '../services/util.js';
import { audit } from '../middleware/auth.js';

export async function ingest(req, res) {
  const b = req.body || {}; let entries = [];
  if (b.log !== undefined) entries = [{ raw: b.log }];
  else if (Array.isArray(b.logs)) entries = b.logs.map((raw) => ({ raw }));
  else if (typeof b.text === 'string') entries = b.text.split('\n').map((l) => l.trim()).filter(Boolean).map((raw) => ({ raw }));
  if (!entries.length) throw new HttpError(400, 'Send {"log": ...}, {"logs": [...]} or {"text": "one log per line"}');
  if (entries.length > 500) throw new HttpError(400, 'Max 500 logs per request');
  const out = await ingestAndDetect(entries, { source: 'manual', userId: req.user._id });
  await audit(req, 'logs.ingest', `${out.accepted} accepted / ${out.rejected.length} rejected`); res.json(out);
}
export async function upload(req, res) {
  if (!req.file) throw new HttpError(400, 'Attach a CSV file in the "file" field');
  if (!/\.csv$/i.test(req.file.originalname)) throw new HttpError(400, 'Only .csv files are accepted');
  let rows; try { rows = parse(req.file.buffer.toString('utf8'), { columns: (h) => h.map((x) => x.trim().toLowerCase()), skip_empty_lines: true, trim: true, bom: true, relax_column_count: true }); }
  catch (e) { throw new HttpError(400, `Could not parse CSV: ${e.message}`); }
  if (!rows.length) throw new HttpError(400, 'CSV has no data rows'); if (rows.length > 1000) throw new HttpError(400, 'Max 1000 rows per CSV');
  const out = await ingestAndDetect(rows.map((raw) => ({ raw, format: 'csv' })), { source: 'upload', userId: req.user._id });
  await audit(req, 'logs.upload', req.file.originalname, { rows: rows.length }); res.json(out);
}
export const scenarios = (_req, res) => res.json(SCENARIO_LIST.map(([id, label]) => ({ id, label })));
export async function sample(req, res) {
  const logs = buildScenario(req.body?.scenario); if (!logs) throw new HttpError(400, `Unknown scenario. Use one of: ${SCENARIO_LIST.map((s) => s[0]).join(', ')}`);
  const out = await ingestAndDetect(logs.map((raw) => ({ raw })), { source: 'sample', userId: req.user._id });
  await audit(req, 'logs.sample', req.body.scenario); res.json({ scenario: req.body.scenario, ...out });
}
export const sampleCsv = (_req, res) => { res.setHeader('Content-Type', 'text/csv'); res.setHeader('Content-Disposition', 'attachment; filename="sample_logs.csv"'); res.send(SAMPLE_CSV); };

export async function list(req, res) {
  const { view = 'normalized', search = '', eventType = '', severity = '', status = '' } = req.query;
  const limit = Math.min(500, Number(req.query.limit) || 100);
  if (view === 'raw') {
    const f = {}; if (status) f.status = status; if (search) f.rawText = new RegExp(esc(search), 'i');
    return res.json(await SecurityLog.find(f).sort({ createdAt: -1 }).limit(limit).lean());
  }
  const f = {}; if (eventType) f.eventType = eventType; if (severity) f.severity = severity;
  if (search) { const r = new RegExp(esc(search), 'i'); f.$or = [{ sourceIp: r }, { destinationIp: r }, { username: r }, { device: r }, { description: r }]; }
  res.json(await NormalizedLog.find(f).sort({ timestamp: -1 }).limit(limit).lean());
}
export async function getOne(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid log id');
  const log = await NormalizedLog.findById(req.params.id).populate('rawLog').lean(); if (!log) throw new HttpError(404, 'Log not found');
  const detection = await DetectionResult.findOne({ log: log._id }).select('-shap').lean();
  res.json({ ...log, detection });
}
