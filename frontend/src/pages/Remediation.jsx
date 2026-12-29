import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { PageHeader, Panel, Loading, ErrorBox, IncidentPicker, Empty, Notice } from '../components/ui.jsx';
import { useInvestigation } from './Investigation.jsx';
import { label } from '../services/api.js';

const PRI = {
  immediate: '#e11d48',
  soon: '#ea580c',
  'follow-up': '#0d9488',
};

export default function Remediation() {
  const { id, setId, incs, res, err, busy } = useInvestigation();

  return (
    <>
      <PageHeader
        kicker="OPERATIONS // CONTAINMENT PLAYBOOK"
        title="Remediation Recommendations"
        subtitle="Human-in-the-loop response actions derived from incident threat categories. SentinelAI never blocks IPs, disables accounts, or isolates hosts automatically."
      />

      <div className="panel p-4 mb-5">
        <div className="label">Target Incident</div>
        <IncidentPicker incidents={incs} value={id} onChange={setId} />
      </div>

      {err && <ErrorBox message={err} />}
      {busy && <Loading label="Generating containment steps…" />}

      {!id && !busy && (
        <Panel>
          <Empty
            title="Select an incident"
            text="Pick an incident above to view prioritized containment and hardening recommendations."
          />
        </Panel>
      )}

      {res && !busy && (
        <div className="space-y-4">
          <Notice tone="warn">{res.disclaimer}</Notice>

          <Panel
            title={`${res.incident.incidentId} · ${res.incident.title}`}
            action={
              <Link className="btn-ghost btn-sm" to={`/incidents/${res.incident.incidentId}`}>
                Open incident <ArrowUpRight size={13} />
              </Link>
            }
          >
            <div className="space-y-2.5">
              {res.remediation.map((r) => {
                const c = PRI[r.priority] || '#0d9488';
                return (
                  <div
                    key={r.action}
                    className="flex flex-wrap items-center gap-3 bg-surface-950 border border-line rounded-xl p-3.5"
                  >
                    <span
                      className="font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-md border font-semibold"
                      style={{ color: c, borderColor: c + '55', background: c + '12' }}
                    >
                      {r.priority}
                    </span>
                    <span className="flex-1 text-sm text-ink min-w-[220px]">{r.action}</span>
                    <span className="chip capitalize">{label(r.category)}</span>
                    {r.requiresApproval ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/35">
                        <ShieldCheck size={12} /> Requires Approval
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-mute">Analyst Action</span>
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      )}
    </>
  );
}
