import { Fragment, useState } from 'react';
import { RefreshCw, Search, ChevronDown, ChevronRight } from 'lucide-react';
import { api, useFetch, fmtTime, label } from '../services/api.js';
import { PageHeader, Loading, ErrorBox, Empty, SeverityBadge, Mono, StatusBadge } from '../components/ui.jsx';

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

export default function Logs() {
  const [view, setView] = useState('normalized');
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [sev, setSev] = useState('');
  const [open, setOpen] = useState(null);
  const [detail, setDetail] = useState(null);
  const { data, error, loading, reload } = useFetch(
    `/logs?view=${view}&search=${encodeURIComponent(q)}&eventType=${type}&severity=${sev}&limit=200`
  );

  async function toggle(id) {
    if (open === id) return setOpen(null);
    setOpen(id);
    setDetail(null);
    try {
      setDetail(await api.get(`/logs/${id}`));
    } catch (e) {
      setDetail({ error: e.message });
    }
  }

  return (
    <>
      <PageHeader
        kicker="TELEMETRY // LOG EXPLORER"
        title="Raw & Normalized Logs"
        subtitle="Inspect raw ingested payloads alongside standardized schema fields. Click any normalized event row to inspect raw origin and ML/rule scoring."
      >
        <button className="btn-ghost" onClick={reload}>
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>

      <div className="panel p-3.5 mb-4 flex flex-wrap gap-3 items-center">
        <div className="inline-flex rounded-lg p-1 bg-surface-950 border border-line">
          {[
            ['normalized', 'Normalized'],
            ['raw', 'Raw Payloads'],
          ].map(([v, title]) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                view === v ? 'bg-signal-bright text-signal-ink font-semibold' : 'text-mute hover:text-ink'
              }`}
            >
              {title}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute pointer-events-none" />
          <input
            className="input w-full pl-9"
            placeholder="Search IP, user, description…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search logs"
          />
        </div>

        {view === 'normalized' && (
          <>
            <select className="input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Event type">
              <option value="">All event types</option>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select className="input" value={sev} onChange={(e) => setSev(e.target.value)} aria-label="Severity">
              <option value="">All severities</option>
              {['low', 'medium', 'high', 'critical'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </>
        )}

        {data && (
          <div className="ml-auto font-mono text-xs text-mute">
            {data.length} {data.length === 1 ? 'record' : 'records'}
          </div>
        )}
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <div className="panel overflow-x-auto">
            {data.length === 0 ? (
              <Empty title="No log records" text="Ingest logs from the Log Ingestion page to inspect telemetry." />
            ) : view === 'raw' ? (
              <table className="w-full">
                <thead>
                  <tr>
                    {['Received', 'Source', 'Format', 'Status', 'Raw Payload'].map((h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((l) => (
                    <tr key={l._id} className="tr-hover">
                      <td className="td whitespace-nowrap font-mono text-xs text-mute">{fmtTime(l.createdAt)}</td>
                      <td className="td">{l.source}</td>
                      <td className="td font-mono text-xs uppercase text-sub">{l.format}</td>
                      <td className="td">
                        {l.status === 'rejected' ? (
                          <span className="text-xs text-rose-700 dark:text-rose-300" title={l.error}>
                            rejected: {l.error}
                          </span>
                        ) : (
                          <StatusBadge s="ingested" />
                        )}
                      </td>
                      <td className="td">
                        <Mono className="break-all text-body">{l.rawText}</Mono>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full">
                <thead>
                  <tr>
                    {[
                      '',
                      'Timestamp',
                      'Source IP',
                      'Destination',
                      'User',
                      'Event Type',
                      'Proto/Port',
                      'Device',
                      'Severity',
                      'Description',
                    ].map((h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((l) => (
                    <Fragment key={l._id}>
                      <tr className="tr-hover cursor-pointer" onClick={() => toggle(l._id)}>
                        <td className="td w-8 text-mute">
                          {open === l._id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </td>
                        <td className="td whitespace-nowrap font-mono text-xs text-mute">{fmtTime(l.timestamp)}</td>
                        <td className="td">
                          <Mono className="text-ink font-medium">{l.sourceIp}</Mono>
                        </td>
                        <td className="td">
                          <Mono className="text-mute">{l.destinationIp || '-'}</Mono>
                        </td>
                        <td className="td font-mono text-xs">{l.username || '-'}</td>
                        <td className="td capitalize">{label(l.eventType)}</td>
                        <td className="td font-mono text-xs text-mute">
                          {l.protocol}
                          {l.port != null ? `:${l.port}` : ''}
                        </td>
                        <td className="td font-mono text-xs">{l.device || '-'}</td>
                        <td className="td">
                          <SeverityBadge level={l.severity} />
                        </td>
                        <td className="td max-w-xs truncate text-mute">{l.description}</td>
                      </tr>
                      {open === l._id && (
                        <tr>
                          <td colSpan={10} className="bg-surface-950 p-4 border-b border-line">
                            {!detail ? (
                              <span className="font-mono text-xs text-mute">Loading record details…</span>
                            ) : detail.error ? (
                              <span className="text-xs text-rose-700 dark:text-rose-300">{detail.error}</span>
                            ) : (
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="p-3.5 rounded-lg bg-surface-900 border border-line">
                                  <div className="label">Raw Payload ({detail.rawLog?.format})</div>
                                  <pre className="font-mono text-xs whitespace-pre-wrap break-all text-body leading-relaxed">
                                    {detail.rawLog?.rawText}
                                  </pre>
                                </div>
                                <div className="p-3.5 rounded-lg bg-surface-900 border border-line">
                                  <div className="label">Detection Engine Output</div>
                                  {detail.detection ? (
                                    <div className="space-y-2 text-xs">
                                      <div className="text-body">
                                        Class:{' '}
                                        <span className="font-semibold text-ink capitalize">
                                          {label(detail.detection.predictedClass)}
                                        </span>{' '}
                                        <span className="font-mono text-signal-bright font-semibold">
                                          ({(detail.detection.confidence * 100).toFixed(0)}%)
                                        </span>{' '}
                                        · anomaly <Mono>{detail.detection.anomalyScore}</Mono> · risk{' '}
                                        <Mono>{detail.detection.riskScore}</Mono> ({detail.detection.riskLevel})
                                      </div>
                                      {detail.detection.rules.map((r) => (
                                        <div key={r.ruleId} className="text-orange-700 dark:text-orange-300 font-mono">
                                          Rule {r.ruleId}: {r.reason}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-xs text-mute">No detection result recorded.</div>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )
      )}
    </>
  );
}
