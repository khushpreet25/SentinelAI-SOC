import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, ArrowRight, UserCheck, Clock } from 'lucide-react';
import { api, useFetch, fmtTime, label, SEV_COLOR } from '../services/api.js';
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

function CreateModal({ onClose }) {
  const { data: alerts } = useFetch('/alerts?sort=time&limit=200');
  const nav = useNavigate();
  const [sel, setSel] = useState([]);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [err, setErr] = useState('');
  const free = (alerts || []).filter((a) => !a.incident);

  async function create() {
    setErr('');
    try {
      const i = await api.post('/incidents', { title, description: desc, alertIds: sel });
      nav(`/incidents/${i.incidentId}`);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <Modal title="Create Correlated Incident" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="it">
            Incident Title *
          </label>
          <input
            id="it"
            className="input w-full"
            placeholder="e.g. Multi-stage SSH brute force to lateral pivot"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
          />
        </div>
        <div>
          <label className="label" htmlFor="id">
            Description
          </label>
          <input
            id="id"
            className="input w-full"
            placeholder="Optional context for analysts"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>
        <div>
          <div className="label">Unassigned Alerts ({free.length})</div>
          <div className="max-h-56 overflow-y-auto border border-line rounded-lg bg-surface-950 divide-y divide-line-subtle">
            {free.map((a) => (
              <label
                key={a._id}
                className="flex items-center gap-3 px-3 py-2.5 text-[13px] cursor-pointer hover:bg-surface-850"
              >
                <input
                  type="checkbox"
                  className="accent-teal-600 dark:accent-teal-400"
                  checked={sel.includes(a._id)}
                  onChange={(e) =>
                    setSel(e.target.checked ? [...sel, a._id] : sel.filter((x) => x !== a._id))
                  }
                />
                <Mono className="text-signal-bright font-semibold">{a.alertId}</Mono>
                <span className="flex-1 truncate capitalize">
                  {label(a.threatCategory)} · <Mono>{a.sourceIp}</Mono>
                </span>
                <SeverityBadge level={a.severity} />
              </label>
            ))}
            {!free.length && (
              <div className="p-4 text-xs text-mute text-center">All alerts are already linked to incidents.</div>
            )}
          </div>
        </div>
        {err && <Notice tone="warn">{err}</Notice>}
        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={!title.trim() || !sel.length} onClick={create}>
            Create incident ({sel.length})
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function Incidents() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [sev, setSev] = useState('');
  const [show, setShow] = useState(false);
  const { data, error, loading, reload } = useFetch(
    `/incidents?search=${encodeURIComponent(q)}&status=${status}&severity=${sev}`
  );

  return (
    <>
      <PageHeader
        kicker="RESPONSE // CORRELATED INCIDENTS"
        title="Incidents"
        subtitle="Automatically groups alerts sharing a source IP, username, or previously accessed host within a 60-minute correlation window."
      >
        <button className="btn-primary" onClick={() => setShow(true)}>
          <Plus size={15} /> New incident
        </button>
      </PageHeader>

      <div className="panel p-3.5 mb-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute pointer-events-none" />
          <input
            className="input w-full pl-9"
            placeholder="Search incident ID or title…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search incidents"
          />
        </div>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {['open', 'investigating', 'resolved', 'closed'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className="input" value={sev} onChange={(e) => setSev(e.target.value)} aria-label="Severity">
          <option value="">All severities</option>
          {['critical', 'high', 'medium', 'low'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {data && (
          <div className="ml-auto font-mono text-xs text-mute">
            {data.length} {data.length === 1 ? 'incident' : 'incidents'}
          </div>
        )}
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? (
        <Loading />
      ) : (
        data &&
        (data.length === 0 ? (
          <div className="panel">
            <Empty
              title="No incidents found"
              text="Incidents are created automatically when alerts correlate, or can be grouped manually above."
            />
          </div>
        ) : (
          <div className="space-y-3">
            {data.map((i) => (
              <Link
                key={i._id}
                to={`/incidents/${i.incidentId}`}
                className="panel-interactive p-4 block relative overflow-hidden group"
              >
                <span
                  className="absolute left-0 top-0 bottom-0 w-1"
                  style={{ background: SEV_COLOR[i.severity] || '#64748b' }}
                />
                <div className="pl-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Mono className="text-signal-bright font-semibold">{i.incidentId}</Mono>
                    <SeverityBadge level={i.severity} />
                    <StatusBadge s={i.status} />
                    <div className="ml-auto flex items-center gap-3 text-xs">
                      <span className="text-mute">Risk</span>
                      <Risk v={i.riskScore} bar />
                      <ArrowRight size={14} className="text-mute group-hover:text-signal-bright transition-colors" />
                    </div>
                  </div>

                  <div className="text-[15px] font-semibold text-ink mt-2 group-hover:text-signal-bright transition-colors">
                    {i.title}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-mute mt-2">
                    <span className="font-mono text-sub font-medium">{i.alerts.length} alerts</span>
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Clock size={12} /> {fmtTime(i.firstSeen)} → {fmtTime(i.lastSeen)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck size={12} /> {i.assignedTo?.name || 'Unassigned'}
                    </span>
                  </div>

                  {i.mitre?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {i.mitre.map((m) => (
                        <span
                          key={m.techniqueId}
                          className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-surface-950 border border-line text-signal-bright font-medium"
                        >
                          {m.techniqueId} · {m.techniqueName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ))
      )}
      {show && (
        <CreateModal
          onClose={() => {
            setShow(false);
            reload();
          }}
        />
      )}
    </>
  );
}
