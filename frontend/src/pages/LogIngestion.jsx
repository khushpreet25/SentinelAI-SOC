import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Upload, Send, Download, FileSpreadsheet, Terminal, PlusCircle, ArrowRight } from 'lucide-react';
import { api, useFetch } from '../services/api.js';
import { Panel, PageHeader, ErrorBox, Notice, PipelineStrip, Mono } from '../components/ui.jsx';

const TYPES = [
  'login_failed',
  'login_success',
  'suspicious_ip_activity',
  'port_scan',
  'brute_force_attempt',
  'privilege_escalation',
  'unusual_network_connection',
  'suspicious_process',
  'lateral_movement_indicator',
];
const nowIst = () => {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const g = (t) => parts.find((p) => p.type === t)?.value;
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}`;
};
const EMPTY = {
  timestamp: nowIst(),
  source_ip: '',
  destination_ip: '',
  username: '',
  event_type: 'login_failed',
  protocol: 'TCP',
  port: '',
  device: '',
  severity: '',
  description: '',
};
const PASTE = `2026-11-22T10:15:00Z event=login_failed src=185.220.101.9 dst=10.10.0.5 user=admin port=22 host=SRV-AUTH01 msg="Failed password"`;

export default function LogIngestion() {
  const { data: scenarios } = useFetch('/logs/scenarios');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [text, setText] = useState(PASTE);
  const [fileName, setFileName] = useState('');
  const fileRef = useRef();

  async function run(key, fn) {
    setBusy(key);
    setError('');
    setResult(null);
    try {
      setResult(await fn());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submitManual(e) {
    e.preventDefault();
    const log = { ...form, timestamp: new Date(form.timestamp + '+05:30').toISOString() };
    Object.keys(log).forEach((k) => log[k] === '' && delete log[k]);
    run('manual', () => api.post('/logs/ingest', { log }));
  }

  return (
    <>
      <PageHeader
        kicker="TELEMETRY // INGESTION PIPELINE"
        title="Log Ingestion"
        subtitle="Every ingestion path executes the complete detection pipeline: validate, normalize, store, evaluate rules & ML, score risk, and correlate alerts."
      />

      <div className="mb-5">
        <PipelineStrip active={result ? 6 : 0} />
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBox message={error} />
        </div>
      )}

      {result && (
        <Panel title="Pipeline Execution Summary" className="mb-5 border-signal-bright/45">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="p-3 rounded-lg bg-surface-950 border border-line">
              <div className="font-mono text-[11px] uppercase text-mute">Received</div>
              <div className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">{result.received}</div>
            </div>
            <div className="p-3 rounded-lg bg-surface-950 border border-line">
              <div className="font-mono text-[11px] uppercase text-mute">Normalized &amp; Stored</div>
              <div className="font-display text-2xl font-semibold text-signal-bright mt-1 tabular-nums">
                {result.accepted}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-surface-950 border border-line">
              <div className="font-mono text-[11px] uppercase text-mute">Alerts New / Updated</div>
              <div className="font-display text-2xl font-semibold text-orange-600 dark:text-orange-300 mt-1 tabular-nums">
                {result.alertsCreated} <span className="text-mute text-lg">/</span> {result.alertsUpdated}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-surface-950 border border-line">
              <div className="font-mono text-[11px] uppercase text-mute">Rejected</div>
              <div className="font-display text-2xl font-semibold text-ink mt-1 tabular-nums">
                {result.rejected?.length || 0}
              </div>
            </div>
          </div>

          {result.rejected?.length > 0 && (
            <ul className="text-xs text-rose-700 dark:text-rose-300 mb-3 list-disc pl-5 space-y-1">
              {result.rejected.slice(0, 15).map((r) => (
                <li key={r.index}>
                  Row {r.index}: {r.error}
                </li>
              ))}
            </ul>
          )}

          {result.incidents?.length > 0 && (
            <Notice>
              Correlated incident(s):{' '}
              {result.incidents.map((i) => (
                <Link key={i} to={`/incidents/${i}`} className="font-mono text-signal-bright font-semibold underline mr-3">
                  {i}
                </Link>
              ))}
            </Notice>
          )}

          <div className="flex flex-wrap gap-2 mt-4">
            <Link className="btn-ghost btn-sm" to="/logs">
              Inspect logs <ArrowRight size={13} />
            </Link>
            <Link className="btn-ghost btn-sm" to="/alerts">
              Triage alerts <ArrowRight size={13} />
            </Link>
            <Link className="btn-primary btn-sm" to="/incidents">
              Open incidents <ArrowRight size={13} />
            </Link>
          </div>
        </Panel>
      )}

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Panel
          title="1. Sample Security Scenarios"
          subtitle="Synthetic educational event streams anchored to today (UTC)"
        >
          <div className="space-y-2">
            {scenarios?.map((s) => {
              const isStory = s.id === 'full_attack_story';
              return (
                <button
                  key={s.id}
                  disabled={!!busy}
                  onClick={() => run(s.id, () => api.post('/logs/sample', { scenario: s.id }))}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left text-[13px] font-medium transition-all disabled:opacity-50 ${
                    isStory
                      ? 'bg-signal/10 border-signal-bright/45 text-ink hover:bg-signal/15'
                      : 'bg-surface-950 border-line text-body hover:bg-surface-850 hover:border-line-strong'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="truncate">{s.label}</span>
                    {isStory && (
                      <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-signal-bright text-signal-ink font-semibold shrink-0">
                        Full Demo
                      </span>
                    )}
                  </div>
                  {busy === s.id ? (
                    <span className="font-mono text-xs text-signal-bright shrink-0">Running…</span>
                  ) : (
                    <Play size={14} className={isStory ? 'text-signal-bright shrink-0' : 'text-mute shrink-0'} />
                  )}
                </button>
              );
            })}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel
            title="2. CSV Batch Upload"
            subtitle="Max 1,000 rows · 2 MB · columns: timestamp, source_ip, destination_ip, username, event_type…"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
              <label className="flex-1 flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-dashed border-line-strong bg-surface-950 hover:border-signal-bright/60 cursor-pointer text-xs text-mute transition-colors">
                <FileSpreadsheet size={16} className="text-signal-bright shrink-0" />
                <span className="truncate text-body">{fileName || 'Select a .csv telemetry file…'}</span>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  className="sr-only"
                  aria-label="CSV file"
                  onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="btn-primary"
                disabled={!!busy}
                onClick={() => {
                  const f = fileRef.current.files[0];
                  if (!f) return setError('Choose a CSV file first');
                  run('csv', () => api.upload('/logs/upload', f));
                }}
              >
                <Upload size={14} /> {busy === 'csv' ? 'Uploading…' : 'Upload & analyse'}
              </button>
              <button
                className="btn-ghost"
                onClick={() =>
                  api.download('/logs/sample-csv', 'sample_logs.csv').catch((e) => setError(e.message))
                }
              >
                <Download size={14} /> Sample CSV
              </button>
            </div>
          </Panel>

          <Panel
            title="3. Raw Stream Paste"
            subtitle="One event per line: JSON object or timestamp key=value pairs"
          >
            <div className="relative">
              <Terminal size={13} className="absolute right-3 top-3 text-mute/60 pointer-events-none" />
              <textarea
                className="input w-full h-24 font-mono text-xs leading-relaxed"
                value={text}
                onChange={(e) => setText(e.target.value)}
                spellCheck={false}
                aria-label="Raw logs"
              />
            </div>
            <div className="flex items-center justify-between gap-2 mt-3">
              <Mono className="text-[11px] text-mute">Supported: JSON / syslog-kv</Mono>
              <button
                className="btn-primary"
                disabled={!!busy || !text.trim()}
                onClick={() => run('paste', () => api.post('/logs/ingest', { text }))}
              >
                <Send size={14} /> {busy === 'paste' ? 'Processing…' : 'Ingest pasted logs'}
              </button>
            </div>
          </Panel>
        </div>
      </div>

      <Panel title="4. Manual Event Builder" subtitle="Craft and inject a single normalized security event">
        <form onSubmit={submitManual} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="label" htmlFor="ts">
              Timestamp (IST)
            </label>
            <input
              id="ts"
              type="datetime-local"
              required
              className="input w-full"
              value={form.timestamp}
              onChange={set('timestamp')}
            />
          </div>
          <div>
            <label className="label" htmlFor="si">
              Source IP *
            </label>
            <input
              id="si"
              required
              className="input w-full font-mono"
              placeholder="185.220.101.9"
              value={form.source_ip}
              onChange={set('source_ip')}
            />
          </div>
          <div>
            <label className="label" htmlFor="di">
              Destination IP
            </label>
            <input
              id="di"
              className="input w-full font-mono"
              placeholder="10.10.0.5"
              value={form.destination_ip}
              onChange={set('destination_ip')}
            />
          </div>
          <div>
            <label className="label" htmlFor="un">
              Username
            </label>
            <input id="un" className="input w-full" placeholder="admin" value={form.username} onChange={set('username')} />
          </div>
          <div>
            <label className="label" htmlFor="et">
              Event type *
            </label>
            <select id="et" className="input w-full" value={form.event_type} onChange={set('event_type')}>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="pr">
              Protocol
            </label>
            <input id="pr" className="input w-full font-mono" value={form.protocol} onChange={set('protocol')} />
          </div>
          <div>
            <label className="label" htmlFor="po">
              Port
            </label>
            <input
              id="po"
              type="number"
              min="0"
              max="65535"
              className="input w-full font-mono"
              placeholder="22"
              value={form.port}
              onChange={set('port')}
            />
          </div>
          <div>
            <label className="label" htmlFor="dv">
              Device
            </label>
            <input id="dv" className="input w-full" placeholder="SRV-AUTH01" value={form.device} onChange={set('device')} />
          </div>
          <div>
            <label className="label" htmlFor="sv">
              Severity (optional)
            </label>
            <select id="sv" className="input w-full" value={form.severity} onChange={set('severity')}>
              <option value="">auto</option>
              {['low', 'medium', 'high', 'critical'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-2">
            <label className="label" htmlFor="ds">
              Description
            </label>
            <input
              id="ds"
              className="input w-full"
              placeholder="Failed SSH password attempt"
              value={form.description}
              onChange={set('description')}
            />
          </div>
          <div className="flex items-end">
            <button className="btn-primary w-full justify-center" disabled={!!busy}>
              <PlusCircle size={14} /> {busy === 'manual' ? 'Processing…' : 'Ingest event'}
            </button>
          </div>
        </form>
      </Panel>
    </>
  );
}
