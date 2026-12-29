import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Wrench, ArrowUpRight } from 'lucide-react';
import { api, useFetch } from '../services/api.js';
import {
  Panel,
  PageHeader,
  Loading,
  ErrorBox,
  IncidentPicker,
  Empty,
  Mono,
  SeverityBadge,
  Notice,
} from '../components/ui.jsx';

export function useInvestigation() {
  const [params, setParams] = useSearchParams();
  const id = params.get('incident') || '';
  const { data: incs } = useFetch('/incidents');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) {
      setRes(null);
      return;
    }
    setBusy(true);
    setErr('');
    api
      .post('/investigation/analyze', { incidentId: id })
      .then(setRes)
      .catch((e) => {
        setErr(e.message);
        setRes(null);
      })
      .finally(() => setBusy(false));
  }, [id]);

  return {
    id,
    setId: (v) => setParams(v ? { incident: v } : {}),
    incs,
    res,
    err,
    busy,
  };
}

export default function Investigation() {
  const { id, setId, incs, res, err, busy } = useInvestigation();

  return (
    <>
      <PageHeader
        kicker="INTELLIGENCE // L1 PLAYBOOK"
        title="Investigation Assistant"
        subtitle="Structured triage guidance derived from the selected incident's alerts, triggered rules, and SHAP attributions. Advisory only."
      />

      <div className="panel p-4 mb-5">
        <div className="label">Target Incident</div>
        <IncidentPicker incidents={incs} value={id} onChange={setId} />
      </div>

      {err && <ErrorBox message={err} />}
      {busy && <Loading label="Synthesizing investigation brief…" />}

      {!id && !busy && (
        <Panel>
          <Empty
            title="Select an incident to investigate"
            text="Generates a 5-point L1 briefing: what happened, why it is suspicious, which logs to check, extracted indicators, and next steps."
          />
        </Panel>
      )}

      {res && !busy && (
        <div className="space-y-4">
          <Notice tone="warn">{res.disclaimer}</Notice>

          <div className="panel p-4 flex flex-wrap items-center gap-3">
            <Mono className="text-signal-bright font-semibold">{res.incident.incidentId}</Mono>
            <span className="text-ink font-semibold">{res.incident.title}</span>
            <SeverityBadge level={res.incident.severity} />
            <div className="flex gap-2 ml-auto">
              <Link className="btn-ghost btn-sm" to={`/incidents/${res.incident.incidentId}`}>
                Open incident <ArrowUpRight size={13} />
              </Link>
              <Link className="btn-primary btn-sm" to={`/remediation?incident=${res.incident.incidentId}`}>
                <Wrench size={13} /> Remediation
              </Link>
            </div>
          </div>

          <Panel title="01 // What Happened?">
            <div className="inline-block font-mono text-[11px] px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/35 text-amber-800 dark:text-amber-200 mb-2.5">
              {res.story?.label}
            </div>
            <p className="text-sm text-body leading-relaxed">{res.whatHappened}</p>
          </Panel>

          <Panel title="02 // Why Is This Suspicious?">
            <ul className="list-disc pl-5 text-[13.5px] space-y-2 text-body leading-relaxed">
              {res.whySuspicious.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </Panel>

          <div className="grid lg:grid-cols-2 gap-4">
            <Panel title="03 // Which Logs Should Be Checked Next?">
              <ul className="list-disc pl-5 text-[13.5px] space-y-2 text-body leading-relaxed">
                {res.logsToCheck.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </Panel>

            <Panel title="04 // Extracted Indicators (IOCs)">
              <div className="divide-y divide-line-subtle">
                {res.indicators.map((x, i) => (
                  <div key={i} className="flex justify-between items-center py-2 first:pt-0 last:pb-0 text-[13px]">
                    <span className="font-mono text-xs uppercase text-mute">{x.type}</span>
                    <Mono className="text-signal-bright font-semibold">{x.value}</Mono>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          <Panel title="05 // Recommended Analyst Next Steps">
            <ol className="list-decimal pl-5 text-[13.5px] space-y-2 text-body leading-relaxed">
              {res.nextSteps.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ol>
          </Panel>
        </div>
      )}
    </>
  );
}
