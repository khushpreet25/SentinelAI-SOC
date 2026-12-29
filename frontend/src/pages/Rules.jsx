import { useState } from 'react';
import { Save } from 'lucide-react';
import { api, useFetch, label } from '../services/api.js';
import { PageHeader, Loading, ErrorBox, Notice, Mono } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function Row({ r, canEdit, onSaved }) {
  const [thr, setThr] = useState(r.threshold);
  const [sev, setSev] = useState(r.severity);
  const [en, setEn] = useState(r.enabled);
  const [msg, setMsg] = useState('');
  const dirty = thr !== r.threshold || sev !== r.severity || en !== r.enabled;

  async function save() {
    setMsg('');
    try {
      await api.patch(`/detection/rules/${r.ruleId}`, {
        threshold: Number(thr),
        severity: sev,
        enabled: en,
      });
      setMsg('Saved');
      onSaved();
    } catch (e) {
      setMsg(e.message);
    }
  }

  return (
    <tr className="tr-hover">
      <td className="td">
        <Mono className="text-signal-bright font-semibold">{r.ruleId}</Mono>
      </td>
      <td className="td">
        <div className="text-ink font-medium">{r.name}</div>
        <div className="text-xs text-mute mt-0.5 max-w-md">{r.description}</div>
      </td>
      <td className="td capitalize">{label(r.category)}</td>
      <td className="td">
        <input
          type="checkbox"
          className="accent-teal-600 dark:accent-teal-400 w-4 h-4 cursor-pointer disabled:cursor-not-allowed"
          checked={en}
          disabled={!canEdit}
          onChange={(e) => setEn(e.target.checked)}
          aria-label={`Enable ${r.ruleId}`}
        />
      </td>
      <td className="td">
        {['failed_login_burst', 'port_scan', 'success_after_failures', 'lateral_spread'].includes(r.kind) ? (
          <input
            type="number"
            min="1"
            max="1000"
            className="input w-20 font-mono"
            value={thr}
            disabled={!canEdit}
            onChange={(e) => setThr(e.target.value)}
            aria-label="Threshold"
          />
        ) : (
          <span className="font-mono text-xs text-mute">n/a</span>
        )}
      </td>
      <td className="td">
        <select
          className="input capitalize"
          value={sev}
          disabled={!canEdit}
          onChange={(e) => setSev(e.target.value)}
          aria-label="Severity"
        >
          {['low', 'medium', 'high', 'critical'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </td>
      <td className="td whitespace-nowrap">
        <div className="flex items-center gap-2">
          {canEdit && (
            <button className="btn-primary btn-sm" disabled={!dirty} onClick={save}>
              <Save size={12} /> Save
            </button>
          )}
          {msg && <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">{msg}</span>}
        </div>
      </td>
    </tr>
  );
}

export default function Rules() {
  const { isAdmin } = useAuth();
  const { data, error, loading, reload } = useFetch('/detection/rules');

  return (
    <>
      <PageHeader
        kicker="TELEMETRY // RULE CONFIGURATION"
        title="Detection Rules"
        subtitle="Deterministic rule signatures run alongside ML models. Time windows are fixed (5 / 10 / 30 min); thresholds, severity, and enablement are configurable by Admin."
      />
      {!isAdmin && (
        <div className="mb-4">
          <Notice tone="warn">Read-only mode: only Admin operators can modify detection rules.</Notice>
        </div>
      )}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <div className="panel overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Rule ID', 'Rule & Description', 'Category', 'Active', 'Threshold', 'Severity', 'Action'].map(
                    (h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <Row key={r.ruleId + r.updatedAt} r={r} canEdit={isAdmin} onSaved={reload} />
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </>
  );
}
