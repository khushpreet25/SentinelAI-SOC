import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Search, BrainCircuit, ArrowUpRight } from 'lucide-react';
import { api, useFetch, fmtTime, label, downloadCsv } from '../services/api.js';
import {
  PageHeader,
  Loading,
  ErrorBox,
  Empty,
  SeverityBadge,
  StatusBadge,
  Mono,
  Risk,
  Modal,
  Notice,
} from '../components/ui.jsx';

const STATUSES = ['new', 'acknowledged', 'investigating', 'resolved', 'false_positive'];

export function AlertDetail({ id, onClose, onChanged }) {
  const { data: a, error, loading, reload } = useFetch(`/alerts/${id}`);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function save(body) {
    setErr('');
    setMsg('');
    try {
      await api.patch(`/alerts/${id}`, body);
      setMsg('Alert updated');
      setNote('');
      reload();
      onChanged?.();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <Modal title={a ? `${a.alertId} · ${label(a.threatCategory)}` : 'Alert Inspector'} onClose={onClose} wide>
      {loading && !a ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-3 items-center p-3.5 rounded-xl bg-surface-950 border border-line">
            <SeverityBadge level={a.severity} />
            <div className="text-xs text-mute">
              Risk <Risk v={a.riskScore} /> <span className="capitalize">({a.riskLevel})</span>
            </div>
            <StatusBadge s={a.status} />
            {a.incident && (
              <Link
                to={`/incidents/${a.incident.incidentId}`}
                className="inline-flex items-center gap-1 font-mono text-xs text-signal-bright font-semibold hover:underline"
              >
                {a.incident.incidentId} <ArrowUpRight size={12} />
              </Link>
            )}
            <Link to={`/shap?alert=${a._id}`} className="btn-primary btn-sm ml-auto">
              <BrainCircuit size={14} /> Explain with SHAP
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              ['First seen', fmtTime(a.timestamp)],
              ['Last seen', fmtTime(a.lastSeen)],
              ['Merged events', a.eventCount],
              ['Source IP', a.sourceIp],
              ['Destination IP', a.destinationIp || '-'],
              ['Username', a.username || '-'],
              ['Device', a.device || '-'],
              ['Detection method', a.detectionMethod],
              ['Event type', label(a.eventType)],
            ].map(([k, v]) => (
              <div key={k} className="p-2.5 rounded-lg bg-surface-950 border border-line-subtle">
                <div className="font-mono text-[10px] uppercase tracking-wider text-mute">{k}</div>
                <div className="text-[13px] text-ink mt-1 font-mono truncate">{v}</div>
              </div>
            ))}
          </div>

          {a.rules?.length > 0 && (
            <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/30 text-xs">
              <span className="font-mono uppercase tracking-wider text-orange-700 dark:text-orange-300 font-semibold mr-2">
                Triggered Rules:
              </span>
              <span className="text-body">{a.rules.join('; ')}</span>
            </div>
          )}

          {a.mitre?.techniqueId && (
            <div className="p-3.5 rounded-xl bg-surface-950 border border-line text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <Mono className="text-signal-bright font-semibold">{a.mitre.techniqueId}</Mono>
                <span className="text-ink font-medium">{a.mitre.techniqueName}</span>
                <span className="chip">{a.mitre.tactic}</span>
              </div>
              <div className="text-xs text-mute mt-1.5 leading-relaxed">{a.mitre.reason}</div>
            </div>
          )}

          <div>
            <div className="label">Triage Status</div>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  className={a.status === s ? 'btn-primary btn-sm' : 'btn-ghost btn-sm'}
                  onClick={() => save({ status: s })}
                >
                  {label(s)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="nt">
              Analyst Note
            </label>
            <div className="flex gap-2">
              <input
                id="nt"
                className="input flex-1"
                placeholder="Record triage findings or verification notes…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
              />
              <button className="btn-primary" disabled={!note.trim()} onClick={() => save({ note })}>
                Add note
              </button>
            </div>
          </div>

          {a.notes?.length > 0 && (
            <div className="space-y-2 border-t border-line-subtle pt-3">
              {a.notes.map((n, i) => (
                <div key={i} className="text-xs text-mute bg-surface-950 border border-line-subtle rounded-lg px-3 py-2">
                  <span className="font-mono">{fmtTime(n.at)}</span> · <span className="text-sub font-medium">{n.by}</span>:{' '}
                  <span className="text-ink">{n.text}</span>
                </div>
              ))}
            </div>
          )}

          {msg && <Notice>{msg}</Notice>}
          {err && <Notice tone="warn">{err}</Notice>}
        </div>
      )}
    </Modal>
  );
}

export default function Alerts() {
  const [q, setQ] = useState('');
  const [sev, setSev] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('risk');
  const [openId, setOpenId] = useState(null);
  const { data, error, loading, reload } = useFetch(
    `/alerts?search=${encodeURIComponent(q)}&severity=${sev}&status=${status}&sort=${sort}`
  );

  return (
    <>
      <PageHeader
        kicker="TRIAGE // ALERT QUEUE"
        title="Security Alerts"
        subtitle="Generated by deterministic rules and ML classifiers. Repeated events from the same source and threat category merge automatically."
      >
        <button
          className="btn-ghost"
          disabled={!data?.length}
          onClick={() =>
            downloadCsv(
              'alerts.csv',
              data.map((a) => ({
                id: a.alertId,
                time: a.timestamp,
                source_ip: a.sourceIp,
                category: a.threatCategory,
                severity: a.severity,
                risk: a.riskScore,
                method: a.detectionMethod,
                status: a.status,
                events: a.eventCount,
                incident: a.incident?.incidentId || '',
              }))
            )
          }
        >
          <Download size={14} /> Export CSV
        </button>
      </PageHeader>

      <div className="panel p-3.5 mb-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute pointer-events-none" />
          <input
            className="input w-full pl-9"
            placeholder="Search ID, IP, user, category…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search alerts"
          />
        </div>
        <select className="input" value={sev} onChange={(e) => setSev(e.target.value)} aria-label="Severity">
          <option value="">All severities</option>
          {['critical', 'high', 'medium', 'low'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="risk">Priority (highest risk)</option>
          <option value="time">Newest first</option>
        </select>
        {data && (
          <div className="ml-auto font-mono text-xs text-mute">
            {data.length} {data.length === 1 ? 'alert' : 'alerts'}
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
              <Empty
                title="No matching alerts"
                text="Alerts appear when detection rules or ML models flag suspicious activity."
              />
            ) : (
              <table className="w-full">
                <thead>
                  <tr>
                    {[
                      'Alert ID',
                      'Time (IST)',
                      'Source IP',
                      'Event Type',
                      'Threat Category',
                      'Severity',
                      'Risk',
                      'Method',
                      'Status',
                      'Incident',
                    ].map((h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((a) => (
                    <tr key={a._id} className="tr-hover cursor-pointer" onClick={() => setOpenId(a._id)}>
                      <td className="td">
                        <Mono className="text-signal-bright font-semibold">{a.alertId}</Mono>
                      </td>
                      <td className="td whitespace-nowrap font-mono text-xs text-mute">{fmtTime(a.timestamp)}</td>
                      <td className="td">
                        <Mono className="text-ink">{a.sourceIp}</Mono>
                      </td>
                      <td className="td capitalize">
                        {label(a.eventType)}
                        {a.eventCount > 1 && (
                          <span className="ml-1.5 font-mono text-[11px] px-1.5 py-0.5 rounded bg-surface-800 border border-line text-sub">
                            ×{a.eventCount}
                          </span>
                        )}
                      </td>
                      <td className="td capitalize">{label(a.threatCategory)}</td>
                      <td className="td">
                        <SeverityBadge level={a.severity} />
                      </td>
                      <td className="td">
                        <Risk v={a.riskScore} bar />
                      </td>
                      <td className="td font-mono text-xs text-mute">{a.detectionMethod}</td>
                      <td className="td">
                        <StatusBadge s={a.status} />
                      </td>
                      <td className="td" onClick={(e) => e.stopPropagation()}>
                        {a.incident ? (
                          <Link
                            to={`/incidents/${a.incident.incidentId}`}
                            className="text-signal-bright font-semibold hover:underline font-mono text-[12.5px]"
                          >
                            {a.incident.incidentId}
                          </Link>
                        ) : (
                          <span className="text-mute">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )
      )}
      {openId && <AlertDetail id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}
