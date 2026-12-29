import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { api, useFetch, label, fmtTime } from '../services/api.js';
import {
  Panel,
  PageHeader,
  Loading,
  ErrorBox,
  ShapChart,
  Mono,
  Risk,
  Empty,
  Stat,
  useChartColors,
} from '../components/ui.jsx';

export default function Shap() {
  const [params, setParams] = useSearchParams();
  const alertId = params.get('alert') || '';
  const { data: alerts } = useFetch('/alerts?sort=risk&limit=100');
  const glob = useFetch('/explainability/global');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const c = useChartColors();

  useEffect(() => {
    if (!alertId) {
      setRes(null);
      return;
    }
    setBusy(true);
    setErr('');
    api
      .post('/explainability/shap', { alertId })
      .then(setRes)
      .catch((e) => {
        setErr(e.message);
        setRes(null);
      })
      .finally(() => setBusy(false));
  }, [alertId]);

  return (
    <>
      <PageHeader
        kicker="INTELLIGENCE // EXPLAINABLE AI"
        title="SHAP Explainability"
        subtitle="Live TreeSHAP feature attribution from the Random Forest classifier. Orange bars push toward the predicted class; teal bars push away."
      />

      <div className="panel p-4 mb-5 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[260px]">
          <label className="label" htmlFor="al">
            Target Alert (sorted by highest risk)
          </label>
          <select
            id="al"
            className="input w-full max-w-xl"
            value={alertId}
            onChange={(e) => setParams(e.target.value ? { alert: e.target.value } : {})}
          >
            <option value="">Select an alert…</option>
            {alerts?.map((a) => (
              <option key={a._id} value={a._id}>
                {a.alertId} · {label(a.threatCategory)} · {a.sourceIp} · risk {a.riskScore}
              </option>
            ))}
          </select>
        </div>
      </div>

      {err && <ErrorBox message={err} />}
      {busy && <Loading label="Computing SHAP values…" />}

      {!alertId && !busy && (
        <Panel>
          <Empty
            title="No alert selected"
            text="Choose an alert above, or open any alert row and click “Explain with SHAP”."
          />
        </Panel>
      )}

      {res && !busy && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Stat
              name="Predicted Class"
              value={<span className="text-xl capitalize">{label(res.predictedClass)}</span>}
              tone={c.accent}
            />
            <Stat name="Confidence" value={`${(res.confidence * 100).toFixed(0)}%`} />
            <Stat name="Anomaly Score" value={res.anomalyScore} tone="#0284c7" />
            <Stat name="Risk Score" value={<Risk v={res.riskScore} />} sub={res.riskLevel} tone="#ea580c" />
          </div>

          <Panel
            title={`Feature Contributions → “${label(res.predictedClass)}”`}
            subtitle={`Model base value: ${res.baseValue}`}
          >
            <ShapChart items={res.contributions} />
          </Panel>

          <div className="grid lg:grid-cols-2 gap-4">
            <Panel title="Positive Contributors" subtitle="Features increasing predicted class score">
              {res.increasing.length ? (
                <div className="divide-y divide-line-subtle">
                  {res.increasing.slice(0, 6).map((item) => (
                    <div
                      key={item.feature}
                      className="flex justify-between items-center text-[13px] py-2 first:pt-0 last:pb-0"
                    >
                      <span className="capitalize text-body">
                        {label(item.feature)} = <Mono className="text-ink">{item.value}</Mono>
                      </span>
                      <Mono className="text-orange-700 dark:text-orange-300 font-semibold">+{item.shap}</Mono>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-mute">None</p>
              )}
            </Panel>

            <Panel title="Negative Contributors" subtitle="Features decreasing predicted class score">
              {res.decreasing.length ? (
                <div className="divide-y divide-line-subtle">
                  {res.decreasing.slice(0, 6).map((item) => (
                    <div
                      key={item.feature}
                      className="flex justify-between items-center text-[13px] py-2 first:pt-0 last:pb-0"
                    >
                      <span className="capitalize text-body">
                        {label(item.feature)} = <Mono className="text-ink">{item.value}</Mono>
                      </span>
                      <Mono className="text-signal-bright font-semibold">{item.shap}</Mono>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-mute">None</p>
              )}
            </Panel>
          </div>

          <Panel title="Plain-Language Analyst Reading" subtitle="Synthesized directly from the SHAP attribution vector">
            <ul className="list-disc pl-5 text-[13.5px] space-y-1.5 text-body leading-relaxed">
              {res.reading.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="font-mono text-xs text-mute mt-4 pt-3 border-t border-line-subtle">
              {res.note} Event: {res.log && `${label(res.log.eventType)} from ${res.log.sourceIp} at ${fmtTime(res.log.timestamp)}`}
            </p>
          </Panel>
        </div>
      )}

      {glob.data && (
        <Panel
          title="Global Random Forest Feature Importance"
          subtitle="Mean feature contribution across all trained classes"
          className="mt-5"
        >
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart
                data={glob.data.featureImportance.map((f) => ({ ...f, feature: label(f.feature) }))}
                layout="vertical"
                margin={{ left: 24, right: 20 }}
              >
                <XAxis type="number" stroke={c.axis} fontSize={11} tickLine={false} axisLine={{ stroke: c.line }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  stroke={c.axisLabel}
                  fontSize={11}
                  width={160}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip {...c.tip} cursor={{ fill: c.cursor }} />
                <Bar dataKey="importance" fill={c.accent} radius={[0, 3, 3, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}
    </>
  );
}
