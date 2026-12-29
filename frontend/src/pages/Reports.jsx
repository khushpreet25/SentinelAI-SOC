import { Printer, Download } from 'lucide-react';
import { useFetch, fmtTime, label, downloadCsv } from '../services/api.js';
import {
  Panel,
  PageHeader,
  Loading,
  ErrorBox,
  Empty,
  SeverityBadge,
  Stat,
  Mono,
  StatusBadge,
  Risk,
} from '../components/ui.jsx';

export default function Reports() {
  const { data: r, error, loading, reload } = useFetch('/reports/summary');
  if (loading && !r) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader
        kicker="OPERATIONS // EXECUTIVE SUMMARY"
        title="Security Posture Report"
        subtitle={`Snapshot generated ${fmtTime(r.generatedAt)}`}
      >
        <button
          className="btn-ghost"
          disabled={!r.incidents.length}
          onClick={() =>
            downloadCsv(
              'incidents.csv',
              r.incidents.map((i) => ({
                id: i.incidentId,
                title: i.title,
                severity: i.severity,
                risk: i.riskScore,
                status: i.status,
                alerts: i.alertCount,
                techniques: i.techniques.join(' '),
                first_seen: i.firstSeen,
                last_seen: i.lastSeen,
              }))
            )
          }
        >
          <Download size={14} /> Incidents CSV
        </button>
        <button className="btn-primary" onClick={() => window.print()}>
          <Printer size={14} /> Print / Save PDF
        </button>
      </PageHeader>

      {r.totals.events === 0 ? (
        <div className="panel">
          <Empty title="Nothing to report yet" text="Ingest security logs first to generate an operational report." />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 mb-5">
            <Stat name="Events Analysed" value={r.totals.events} />
            <Stat name="Rejected Logs" value={r.totals.rejectedLogs} tone="#64748b" />
            <Stat name="Alerts" value={r.totals.alerts} tone="#ea580c" />
            <Stat name="Incidents" value={r.totals.incidents} tone="#0d9488" />
            <Stat name="Average Risk" value={r.averageRisk} tone="#0284c7" />
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-4">
            <Panel title="Alerts by Status">
              <div className="divide-y divide-line-subtle">
                {r.alertsByStatus.map((x) => (
                  <div key={x.name} className="flex justify-between items-center text-[13px] py-2 first:pt-0 last:pb-0">
                    <span className="capitalize text-body">{label(x.name)}</span>
                    <Mono className="text-ink font-semibold">{x.value}</Mono>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Incidents by Status">
              {r.incidentsByStatus.length ? (
                <div className="divide-y divide-line-subtle">
                  {r.incidentsByStatus.map((x) => (
                    <div key={x.name} className="flex justify-between items-center text-[13px] py-2 first:pt-0 last:pb-0">
                      <span className="capitalize text-body">{label(x.name)}</span>
                      <Mono className="text-ink font-semibold">{x.value}</Mono>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-mute">None</p>
              )}
            </Panel>

            <Panel title="ATT&CK Tactics Observed">
              {r.tactics.length ? (
                <div className="divide-y divide-line-subtle">
                  {r.tactics.map((x) => (
                    <div key={x.name} className="flex justify-between items-center text-[13px] py-2 first:pt-0 last:pb-0">
                      <span className="text-body">{x.name}</span>
                      <Mono className="text-signal-bright font-semibold">{x.value}</Mono>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-mute">None</p>
              )}
            </Panel>
          </div>

          <div className="grid lg:grid-cols-2 gap-4 mb-4">
            <Panel title="Top Sources by Peak Risk">
              <div className="divide-y divide-line-subtle">
                {r.topSources.map((s) => (
                  <div key={s.ip} className="flex justify-between items-center text-[13px] py-2 first:pt-0 last:pb-0">
                    <Mono className="text-ink font-medium">{s.ip}</Mono>
                    <span className="text-xs text-mute">
                      {s.alerts} alert(s) · peak <Risk v={s.maxRisk} />
                    </span>
                  </div>
                ))}
              </div>
            </Panel>

            {r.modelMetrics && (
              <Panel title="Model Evaluation Summary" subtitle="Measured on synthetic validation dataset">
                <div className="text-[13px] space-y-2 text-body">
                  <div>
                    Random Forest accuracy:{' '}
                    <span className="font-mono font-semibold text-signal-bright">
                      {(r.modelMetrics.randomForest.accuracy * 100).toFixed(1)}%
                    </span>{' '}
                    · macro F1 <Mono>{r.modelMetrics.randomForest.macroF1}</Mono>
                  </div>
                  <div>
                    Isolation Forest: FPR{' '}
                    <Mono>{(r.modelMetrics.isolationForest.false_positive_rate_on_normal_test * 100).toFixed(1)}%</Mono>,
                    attack recall{' '}
                    <Mono>{(r.modelMetrics.isolationForest.detection_rate_on_attack_test * 100).toFixed(1)}%</Mono>
                  </div>
                  <div className="text-xs text-amber-800 dark:text-amber-200/90 pt-2 border-t border-line-subtle leading-relaxed">
                    {r.modelMetrics.dataset.note}
                  </div>
                </div>
              </Panel>
            )}
          </div>

          <Panel title="Incident Summary" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    {['ID', 'Title', 'Severity', 'Risk', 'Status', 'Alerts', 'Techniques', 'Last Seen'].map((h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.incidents.map((i) => (
                    <tr key={i._id} className="tr-hover">
                      <td className="td">
                        <Mono className="text-signal-bright font-semibold">{i.incidentId}</Mono>
                      </td>
                      <td className="td font-medium text-ink">{i.title}</td>
                      <td className="td">
                        <SeverityBadge level={i.severity} />
                      </td>
                      <td className="td">
                        <Risk v={i.riskScore} bar />
                      </td>
                      <td className="td">
                        <StatusBadge s={i.status} />
                      </td>
                      <td className="td font-mono">{i.alertCount}</td>
                      <td className="td font-mono text-xs text-mute">{i.techniques.join(', ')}</td>
                      <td className="td whitespace-nowrap font-mono text-xs text-mute">{fmtTime(i.lastSeen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </>
  );
}
