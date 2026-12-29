import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Search, Wrench, ExternalLink } from 'lucide-react';
import { api, useFetch, fmtTime, label, SEV_COLOR } from '../services/api.js';
import {
  Panel,
  Loading,
  ErrorBox,
  SeverityBadge,
  StatusBadge,
  Mono,
  Risk,
  Notice,
} from '../components/ui.jsx';

export default function IncidentDetail() {
  const { id } = useParams();
  const { data: inc, error, loading, reload } = useFetch(`/incidents/${id}`);
  const { data: users } = useFetch('/users/assignable');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  async function save(body) {
    setErr('');
    try {
      await api.patch(`/incidents/${id}`, body);
      setNote('');
      reload();
    } catch (e) {
      setErr(e.message);
    }
  }

  if (loading && !inc) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <>
      <Link
        to="/incidents"
        className="text-xs font-mono uppercase tracking-wider text-mute hover:text-signal-bright inline-flex items-center gap-1.5 mb-4"
      >
        <ArrowLeft size={13} /> All incidents
      </Link>

      <div className="panel p-5 mb-5">
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <Mono className="text-signal-bright text-sm font-semibold">{inc.incidentId}</Mono>
          <SeverityBadge level={inc.severity} />
          <StatusBadge s={inc.status} />
          <div className="flex items-center gap-2 text-xs text-mute">
            <span>Risk</span>
            <Risk v={inc.riskScore} bar />
            <span>· created {fmtTime(inc.createdAt)}</span>
          </div>
        </div>

        <h1 className="font-display text-2xl font-semibold text-ink">{inc.title}</h1>
        {inc.description && <p className="text-sm text-mute mt-1.5 leading-relaxed">{inc.description}</p>}

        <div className="flex flex-wrap gap-4 items-end mt-5 pt-4 border-t border-line-subtle no-print">
          <div>
            <div className="label">Case Status</div>
            <div className="flex flex-wrap gap-1.5">
              {['open', 'investigating', 'resolved', 'closed'].map((s) => (
                <button
                  key={s}
                  onClick={() => save({ status: s })}
                  className={`capitalize ${inc.status === s ? 'btn-primary btn-sm' : 'btn-ghost btn-sm'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="as">
              Assigned Analyst
            </label>
            <select
              id="as"
              className="input"
              value={inc.assignedTo?._id || ''}
              onChange={(e) => save({ assignedTo: e.target.value || null })}
            >
              <option value="">Unassigned</option>
              {users?.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 ml-auto">
            <Link className="btn-ghost" to={`/investigation?incident=${inc.incidentId}`}>
              <Search size={14} /> Investigation assistant
            </Link>
            <Link className="btn-primary" to={`/remediation?incident=${inc.incidentId}`}>
              <Wrench size={14} /> Remediation
            </Link>
          </div>
        </div>
      </div>

      {err && (
        <div className="mb-4">
          <Notice tone="warn">{err}</Notice>
        </div>
      )}

      <Panel title="Attack Sequence" subtitle="Chronological progression of correlated alerts" className="mb-4">
        <div className="flex items-stretch gap-1.5 overflow-x-auto pb-2">
          {inc.timeline.map((t, i) => (
            <div key={t.alertId} className="flex items-center gap-1.5 shrink-0">
              <div
                className="rounded-xl border p-3.5 w-48 bg-surface-950"
                style={{ borderColor: SEV_COLOR[t.severity] + '88' }}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-mute mb-1">
                  <span>STEP 0{i + 1}</span>
                  <span>
                    {new Date(t.time).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                      timeZone: 'Asia/Kolkata',
                    })}{' '}
                    IST
                  </span>
                </div>
                <div className="text-[11px] font-mono uppercase tracking-wider font-semibold" style={{ color: SEV_COLOR[t.severity] }}>
                  {t.tactic || 'Unmapped'}
                </div>
                <div className="text-[13.5px] text-ink font-semibold mt-0.5 capitalize">{label(t.category)}</div>
                <div className="font-mono text-[11px] text-mute mt-1.5">{t.techniqueId || 'no technique'}</div>
              </div>
              {i < inc.timeline.length - 1 && <ChevronRight className="text-line-strong shrink-0" size={18} />}
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Panel title="Attack Story" subtitle="Rule-synthesized incident narrative">
          <div className="inline-block font-mono text-[11px] px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/35 text-amber-800 dark:text-amber-200 mb-3">
            {inc.story?.label}
          </div>
          <p className="text-sm text-body leading-relaxed">{inc.story?.intro}</p>
          <ol className="mt-3 space-y-2 text-[13px] list-decimal pl-5 text-body">
            {inc.story?.steps.map((s) => (
              <li key={s.alertId}>
                <Mono className="text-mute mr-1.5">{s.time}</Mono>
                {s.text}
              </li>
            ))}
          </ol>
          {inc.story?.link && <p className="text-xs text-mute mt-3 pt-3 border-t border-line-subtle">{inc.story.link}</p>}
          {inc.story?.outro && <p className="text-sm text-ink font-medium mt-1.5">{inc.story.outro}</p>}
        </Panel>

        <Panel title="MITRE ATT&CK Mapping" subtitle="Observed Enterprise techniques">
          <div className="space-y-3">
            {inc.mitre.map((m) => (
              <div key={m.techniqueId} className="p-3 rounded-lg bg-surface-950 border border-line">
                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-signal-bright font-mono text-xs font-semibold inline-flex items-center gap-1 hover:underline"
                  >
                    {m.techniqueId} <ExternalLink size={11} />
                  </a>
                  <span className="text-sm font-semibold text-ink">{m.techniqueName}</span>
                  <span className="chip ml-auto">{m.tactic}</span>
                </div>
                <div className="text-xs text-mute mt-1.5 leading-relaxed">{m.reason}</div>
              </div>
            ))}
            {!inc.mitre.length && <p className="text-sm text-mute">No techniques mapped.</p>}
          </div>
        </Panel>
      </div>

      <Panel title={`Related Alerts (${inc.alerts.length})`} className="mb-4" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                {['Alert ID', 'Time (IST)', 'Source IP', 'Category', 'Severity', 'Risk', 'Status'].map((h) => (
                  <th key={h} className="th">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inc.alerts.map((a) => (
                <tr key={a._id} className="tr-hover">
                  <td className="td">
                    <Mono className="text-signal-bright font-semibold">{a.alertId}</Mono>
                  </td>
                  <td className="td font-mono text-xs text-mute whitespace-nowrap">{fmtTime(a.timestamp)}</td>
                  <td className="td">
                    <Mono className="text-ink">{a.sourceIp}</Mono>
                  </td>
                  <td className="td capitalize">{label(a.threatCategory)}</td>
                  <td className="td">
                    <SeverityBadge level={a.severity} />
                  </td>
                  <td className="td">
                    <Risk v={a.riskScore} bar />
                  </td>
                  <td className="td">
                    <StatusBadge s={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Analyst Notes">
        <div className="flex gap-2 mb-4 no-print">
          <input
            className="input flex-1"
            placeholder="Document investigation notes or handoff context…"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            aria-label="Note"
          />
          <button className="btn-primary" disabled={!note.trim()} onClick={() => save({ note })}>
            Add note
          </button>
        </div>
        <div className="space-y-2">
          {inc.notes.map((n, i) => (
            <div key={i} className="p-3 rounded-lg bg-surface-950 border border-line-subtle text-sm">
              <div className="font-mono text-[11px] text-mute">
                {fmtTime(n.at)} · <span className="text-sub font-medium">{n.by}</span>
              </div>
              <div className="text-ink mt-1">{n.text}</div>
            </div>
          ))}
          {!inc.notes.length && <p className="text-sm text-mute">No notes recorded yet.</p>}
        </div>
      </Panel>
    </>
  );
}
