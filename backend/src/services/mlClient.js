import { env } from '../config/env.js';
import { HttpError } from './util.js';

async function call(path, opts = {}, ms = 30000) {
  try {
    const r = await fetch(env.mlUrl + path, { ...opts, headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(ms) });
    if (!r.ok) throw new HttpError(502, `ML service error (${r.status})`);
    return r.json();
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(503, 'ML service is not reachable. Start it: cd ml-service && uvicorn app.main:app --port 8000');
  }
}
export const mlHealth = async () => { try { return { up: true, ...(await call('/health', {}, 2000)) }; } catch { return { up: false }; } };
export const mlPredict = (events, includeShap = true) => call('/predict', { method: 'POST', body: JSON.stringify({ events, include_shap: includeShap }) }).then((r) => r.results);
export const mlMetrics = () => call('/metrics', {}, 5000);
