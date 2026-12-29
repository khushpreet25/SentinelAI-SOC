import { useState } from 'react';
import { RefreshCw, BarChart2 } from 'lucide-react';
import { useFetch, fmtTime, label } from '../services/api.js';
import { Panel, PageHeader, Loading, ErrorBox, Empty, SeverityBadge, Mono, Risk, Stat, Notice } from '../components/ui.jsx';

export default function Detection() {
  const [cls, setCls] = useState('');
  const [level, setLevel] = useState('');
  const [ruleOnly, setRuleOnly] = useState(false);
  const [anom, setAnom] = useState(false);
  const [showEval, setShowEval] = useState(false);
  const { data, error, loading, reload } = useFetch(
    `/detection/results?predictedClass=${cls}&level=${level}&ruleOnly=${ruleOnly}&anomaly=${anom}`
  );
  const m = useFetch('/detection/metrics');
  const rf = m.data?.random_forest;
  const iso = m.data?.isolation_forest;

  return (
    <>
      <PageHeader
        kicker="DETECTION // HYBRID ENGINE"
        title="Detection Engine & Metrics"
        subtitle="Per-event scoring across deterministic rules, Isolation Forest anomaly detection, Random Forest classification, and composite risk."
      >
        <button className="btn-ghost" onClick={() => setShowEval(!showEval)}>
          <BarChart2 size={14} /> {showEval ? 'Hide' : 'Show'} model evaluation
        </button>
        <button className="btn-ghost" onClick={reload}>
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>

      {m.data && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 mb-4">
          <Stat
            name="RF Accuracy"
            value={(rf.accuracy * 100).toFixed(1) + '%'}
            sub="held-out synthetic test"
            tone="#0d9488"
          />
          <Stat name="Macro F1" value={rf.macro_f1} />
          <Stat
            name="5-Fold CV"
            value={(rf.cv5_accuracy_mean * 100).toFixed(1) + '%'}
            sub={`± ${(rf.cv5_accuracy_std * 100).toFixed(1)}%`}
            tone="#0284c7"
          />
          <Stat
            name="IsoForest FPR"
            value={(iso.false_positive_rate_on_normal_test * 100).toFixed(1) + '%'}
            sub="normal events flagged"
            tone="#ea580c"
          />
          <Stat
            name="IsoForest Recall"
            value={(iso.detection_rate_on_attack_test * 100).toFixed(1) + '%'}
            sub="attack events flagged"
            tone="#059669"
          />
        </div>
      )}

      {m.data && (
        <div className="mb-4">
          <Notice tone="warn">
            {m.data.dataset.note} ({m.data.dataset.rows} rows, seed {m.data.dataset.seed}). Isolation Forest is trained
            only on normal baseline traffic, so statistically ordinary attacks rely on rules and the Random Forest
            classifier.
          </Notice>
        </div>
      )}

      {showEval && rf && (
        <div className="grid lg:grid-cols-2 gap-4 mb-5">
          <Panel title="Random Forest: Per-Class Metrics" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    {['Class', 'Precision', 'Recall', 'F1', 'Support'].map((h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rf.labels.map((c) => (
                    <tr key={c} className="tr-hover">
                      <td className="td capitalize font-medium text-ink">{label(c)}</td>
                      <td className="td font-mono">{rf.per_class[c].precision}</td>
                      <td className="td font-mono">{rf.per_class[c].recall}</td>
                      <td className="td font-mono text-signal-bright font-semibold">{rf.per_class[c]['f1-score']}</td>
                      <td className="td font-mono text-mute">{rf.per_class[c].support}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Confusion Matrix" subtitle="Rows = true class · Columns = predicted class">
            <div className="overflow-x-auto">
              <table className="text-xs w-full">
                <thead>
                  <tr>
                    <th className="th" />
                    {rf.labels.map((c) => (
                      <th key={c} className="th text-center" title={label(c)}>
                        {label(c).slice(0, 8)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rf.confusion_matrix.map((row, i) => {
                    const mx = Math.max(...row, 1);
                    return (
                      <tr key={i}>
                        <td className="td whitespace-nowrap font-medium capitalize text-xs text-ink">
                          {label(rf.labels[i])}
                        </td>
                        {row.map((v, j) => (
                          <td
                            key={j}
                            className="td text-center font-mono tabular-nums text-xs"
                            style={{
                              background: v
                                ? `rgba(20, 184, 166, ${0.12 + 0.45 * (v / mx) * (i === j ? 1 : 0.4)})`
                                : 'transparent',
                              color: i !== j && v ? '#ea580c' : undefined,
                            }}
                          >
                            {v}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="text-xs text-mute mt-3 pt-3 border-t border-line-subtle leading-relaxed">
              <span className="font-mono uppercase text-[10px] tracking-wider text-sub font-semibold mr-2">
                IsoForest detection by class:
              </span>
              {Object.entries(iso.detection_rate_by_class)
                .map(([k, v]) => `${label(k)} ${(v * 100).toFixed(0)}%`)
                .join(' · ')}
            </div>
          </Panel>
        </div>
      )}

      <div className="panel p-3.5 mb-4 flex flex-wrap gap-3 items-center">
        <select className="input" value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Predicted class">
          <option value="">All predicted classes</option>
          {[
            'normal',
            'brute_force',
            'port_scan',
            'suspicious_login',
            'privilege_escalation',
            'lateral_movement',
            'suspicious_process',
            'unusual_network',
          ].map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
        <select className="input" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Risk level">
          <option value="">All risk levels</option>
          {['low', 'medium', 'high', 'critical'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <label className="text-[13px] text-body flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-950 border border-line cursor-pointer">
          <input
            type="checkbox"
            className="accent-teal-600 dark:accent-teal-400"
            checked={ruleOnly}
            onChange={(e) => setRuleOnly(e.target.checked)}
          />
          Rule triggered
        </label>
        <label className="text-[13px] text-body flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-950 border border-line cursor-pointer">
          <input
            type="checkbox"
            className="accent-teal-600 dark:accent-teal-400"
            checked={anom}
            onChange={(e) => setAnom(e.target.checked)}
          />
          Anomalies only
        </label>
        {data && (
          <div className="ml-auto font-mono text-xs text-mute">
            {data.length} {data.length === 1 ? 'event' : 'events'}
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
              <Empty title="No detection results" text="Ingest logs first or relax the active filters." />
            ) : (
              <table className="w-full">
                <thead>
                  <tr>
                    {[
                      'Event Time',
                      'Source',
                      'Event Type',
                      'Rules Fired',
                      'Anomaly',
                      'Predicted Class',
                      'Conf.',
                      'Risk',
                      'Level',
                    ].map((h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((d) => (
                    <tr key={d._id} className="tr-hover">
                      <td className="td whitespace-nowrap font-mono text-xs text-mute">{fmtTime(d.log?.timestamp)}</td>
                      <td className="td">
                        <Mono className="text-ink">{d.log?.sourceIp}</Mono>
                      </td>
                      <td className="td capitalize">{label(d.log?.eventType)}</td>
                      <td className="td font-mono text-xs text-orange-700 dark:text-orange-300">
                        {d.rules.length ? d.rules.map((r) => r.ruleId).join(', ') : <span className="text-mute">-</span>}
                      </td>
                      <td className="td font-mono tabular-nums text-xs">
                        {d.anomalyScore.toFixed(2)}{' '}
                        {d.isAnomaly && (
                          <span className="inline-block w-2 h-2 rounded-full bg-orange-500 ml-1" title="Anomaly" />
                        )}
                      </td>
                      <td className="td capitalize">{label(d.predictedClass)}</td>
                      <td className="td font-mono tabular-nums text-xs text-sub">
                        {(d.confidence * 100).toFixed(0)}%
                      </td>
                      <td className="td">
                        <Risk v={d.riskScore} bar />
                      </td>
                      <td className="td">
                        <SeverityBadge level={d.riskLevel} />
                      </td>
                    </tr>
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
