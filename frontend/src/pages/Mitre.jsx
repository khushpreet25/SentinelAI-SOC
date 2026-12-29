import { ExternalLink } from 'lucide-react';
import { useFetch } from '../services/api.js';
import { Panel, PageHeader, Loading, ErrorBox, Mono, Empty } from '../components/ui.jsx';

export default function Mitre() {
  const ref = useFetch('/mitre/mapping');
  const obs = useFetch('/mitre/observed');

  if ((ref.loading && !ref.data) || (obs.loading && !obs.data)) return <Loading />;
  if (ref.error || obs.error) {
    return (
      <ErrorBox
        message={ref.error || obs.error}
        onRetry={() => {
          ref.reload();
          obs.reload();
        }}
      />
    );
  }

  const seen = Object.fromEntries(obs.data.map((o) => [o.techniqueId, o]));

  return (
    <>
      <PageHeader
        kicker="INTELLIGENCE // ATT&CK MATRIX"
        title="MITRE ATT&CK Mapping"
        subtitle="Each threat category maps to an Enterprise ATT&CK technique. Highlighted cells indicate techniques observed in active alerts."
      />

      <div className="panel p-4 mb-6 overflow-x-auto">
        <div
          className="grid gap-3 min-w-[780px]"
          style={{ gridTemplateColumns: `repeat(${ref.data.tacticOrder.length}, minmax(150px, 1fr))` }}
        >
          {ref.data.tacticOrder.map((tac) => (
            <div key={tac} className="space-y-2">
              <div className="px-2.5 py-2 rounded-lg bg-surface-950 border border-line font-mono text-[11px] font-semibold uppercase tracking-wider text-signal-bright">
                {tac}
              </div>
              {ref.data.mapping
                .filter((m) => m.tactic === tac)
                .map((m) => {
                  const o = seen[m.techniqueId];
                  return (
                    <a
                      key={m.techniqueId}
                      href={m.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`block rounded-lg border p-3 text-sm transition-all ${
                        o
                          ? 'border-orange-500/60 bg-orange-500/[0.08] hover:border-orange-500'
                          : 'border-line bg-surface-950 opacity-65 hover:opacity-95'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <Mono className="text-signal-bright font-semibold text-xs">{m.techniqueId}</Mono>
                        <ExternalLink size={11} className="text-mute" />
                      </div>
                      <div className="text-ink font-medium text-[13px] mt-1 leading-snug">{m.techniqueName}</div>
                      <div
                        className={`font-mono text-[11px] mt-2 font-medium ${
                          o ? 'text-orange-700 dark:text-orange-300' : 'text-mute'
                        }`}
                      >
                        {o ? `${o.count} alert${o.count > 1 ? 's' : ''} observed` : 'not observed'}
                      </div>
                    </a>
                  );
                })}
            </div>
          ))}
        </div>
      </div>

      <Panel title="Observed Techniques & Evidence" subtitle="Attribution derived from triggered rules and ML detections" bodyClassName="p-0">
        {obs.data.length === 0 ? (
          <Empty title="No techniques observed yet" text="Ingest an attack scenario to populate ATT&CK telemetry." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Tactic', 'Technique ID', 'Technique', 'Alerts', 'Attribution Evidence'].map((h) => (
                    <th key={h} className="th">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {obs.data.map((o) => (
                  <tr key={o.techniqueId} className="tr-hover">
                    <td className="td">
                      <span className="chip">{o.tactic}</span>
                    </td>
                    <td className="td">
                      <a
                        className="text-signal-bright font-mono text-xs font-semibold inline-flex items-center gap-1 hover:underline"
                        href={o.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {o.techniqueId} <ExternalLink size={11} />
                      </a>
                    </td>
                    <td className="td font-medium text-ink">{o.techniqueName}</td>
                    <td className="td font-mono">{o.count}</td>
                    <td className="td text-xs text-mute space-y-1">
                      {o.alerts.slice(0, 2).map((a) => (
                        <div key={a.alertId}>
                          <Mono className="text-ink font-medium">{a.alertId}</Mono>{' '}
                          {a.incident && <span className="font-mono text-signal-bright font-semibold">({a.incident})</span>}: {a.reason}
                        </div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
