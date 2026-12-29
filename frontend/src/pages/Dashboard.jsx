import { Link } from 'react-router-dom';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  RefreshCw,
  Activity,
  Bell,
  AlertOctagon,
  ShieldAlert,
  CheckCircle2,
  Cpu,
  ArrowUpRight,
  Upload,
} from 'lucide-react';
import { useFetch, SEV_COLOR, fmtTime, label } from '../services/api.js';
import {
  Panel,
  Stat,
  PageHeader,
  Loading,
  ErrorBox,
  Empty,
  SeverityBadge,
  Mono,
  Risk,
  StatusBadge,
  PipelineStrip,
  useChartColors,
} from '../components/ui.jsx';

export default function Dashboard() {
  const { data: s, error, loading, reload } = useFetch('/dashboard/stats');
  const c = useChartColors();
  if (loading && !s) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const t = s.totals;

  return (
    <>
      <PageHeader
        kicker="MONITOR // LIVE TELEMETRY"
        title="Security Operations Dashboard"
        subtitle="Real-time posture computed from normalized security events, rule + ML detections, alerts, and correlated incidents."
      >
        <Link to="/ingest" className="btn-primary">
          <Upload size={14} /> Ingest logs
        </Link>
        <button className="btn-ghost" onClick={reload}>
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5 mb-6">
        <Stat name="Security events" value={t.events} icon={Activity} />
        <Stat name="Total alerts" value={t.alerts} icon={Bell} tone="#ea580c" />
        <Stat name="Critical alerts" value={t.criticalAlerts} icon={AlertOctagon} tone={SEV_COLOR.critical} />
        <Stat name="Active incidents" value={t.activeIncidents} icon={ShieldAlert} tone={c.accent} />
        <Stat name="Resolved" value={t.resolvedIncidents} icon={CheckCircle2} tone="#059669" />
        <Stat name="Anomalies" value={t.anomalies} sub="Isolation Forest" icon={Cpu} tone="#0284c7" />
      </div>

      {t.events === 0 ? (
        <Panel>
          <div className="mb-4 flex justify-center">
            <PipelineStrip />
          </div>
          <Empty
            title="No security telemetry ingested yet"
            text="Run a synthetic attack scenario or upload a CSV log batch to watch events move through normalization, rules + ML, alerts, and incident correlation."
          >
            <Link to="/ingest" className="btn-primary">
              Go to Log Ingestion
            </Link>
          </Empty>
        </Panel>
      ) : (
        <>
          <div className="grid lg:grid-cols-3 gap-4 mb-4">
            <Panel
              title="Risk Score Trajectory"
              subtitle="Hourly average & peak risk across normalized events (IST)"
              className="lg:col-span-2"
            >
              <div className="h-64">
                <ResponsiveContainer>
                  <AreaChart data={s.riskTrend} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="avgRiskFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={c.accent} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={c.accent} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="maxRiskFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#e11d48" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#e11d48" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="time" stroke={c.axis} fontSize={11} tickLine={false} axisLine={{ stroke: c.line }} />
                    <YAxis stroke={c.axis} fontSize={11} domain={[0, 100]} tickLine={false} axisLine={false} />
                    <Tooltip {...c.tip} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="avgRisk"
                      name="Average risk"
                      stroke={c.accent}
                      fill="url(#avgRiskFill)"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="maxRisk"
                      name="Peak risk"
                      stroke="#e11d48"
                      fill="url(#maxRiskFill)"
                      strokeWidth={2}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Alerts by Severity" subtitle="Distribution of active & historical alerts">
              {s.severity.length ? (
                <div className="h-64">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        isAnimationActive={false}
                        data={s.severity}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={54}
                        outerRadius={84}
                        paddingAngle={3}
                        stroke={c.donutStroke}
                        strokeWidth={2}
                      >
                        {s.severity.map((d) => (
                          <Cell key={d.name} fill={SEV_COLOR[d.name]} />
                        ))}
                      </Pie>
                      <Tooltip {...c.tip} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-mute py-20 text-center">No alerts generated yet.</p>
              )}
            </Panel>
          </div>

          <div className="grid lg:grid-cols-2 gap-4 mb-4">
            <Panel title="Threat Category Distribution" subtitle="Grouped alert counts by detected threat type">
              <div className="h-60">
                <ResponsiveContainer>
                  <BarChart
                    data={s.categories.map((cat) => ({ ...cat, name: label(cat.name) }))}
                    layout="vertical"
                    margin={{ left: 24, right: 16 }}
                  >
                    <XAxis type="number" hide allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      stroke={c.axisLabel}
                      fontSize={12}
                      width={145}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip {...c.tip} cursor={{ fill: c.cursor }} />
                    <Bar dataKey="value" fill={c.accent} radius={[0, 4, 4, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Random Forest Event Classification" subtitle="ML predicted class breakdown across all events">
              <div className="h-60">
                <ResponsiveContainer>
                  <BarChart
                    data={s.mlClasses.map((m) => ({ ...m, name: label(m.name) }))}
                    layout="vertical"
                    margin={{ left: 24, right: 16 }}
                  >
                    <XAxis type="number" hide allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      stroke={c.axisLabel}
                      fontSize={12}
                      width={145}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip {...c.tip} cursor={{ fill: c.cursor }} />
                    <Bar dataKey="value" fill="#0284c7" radius={[0, 4, 4, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <Panel
              title="Recent Security Activity"
              subtitle="Latest alerts entering triage"
              action={
                <Link to="/alerts" className="inline-flex items-center gap-1 text-xs font-medium text-signal-bright hover:underline">
                  All alerts <ArrowUpRight size={13} />
                </Link>
              }
            >
              <div className="divide-y divide-line-subtle">
                {s.recent.map((a) => (
                  <div key={a.alertId} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0 text-[13px]">
                    <Mono className="text-signal-bright font-semibold shrink-0">{a.alertId}</Mono>
                    <span className="flex-1 truncate text-body">
                      <span className="capitalize">{label(a.threatCategory)}</span>{' '}
                      <span className="text-mute">from</span> <Mono className="text-ink font-medium">{a.sourceIp}</Mono>
                    </span>
                    <Risk v={a.riskScore} />
                    <SeverityBadge level={a.severity} />
                  </div>
                ))}
              </div>
              {!s.recent.length && <p className="text-sm text-mute py-6 text-center">No alerts yet.</p>}
            </Panel>

            <Panel
              title="Incident Timeline"
              subtitle="Correlated multi-stage attack threads"
              action={
                <Link to="/incidents" className="inline-flex items-center gap-1 text-xs font-medium text-signal-bright hover:underline">
                  All incidents <ArrowUpRight size={13} />
                </Link>
              }
            >
              {s.incidentTimeline.length ? (
                <ol className="relative border-l border-line ml-2.5 space-y-4">
                  {s.incidentTimeline.map((i) => (
                    <li key={i.incidentId} className="pl-5 relative">
                      <span
                        className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-surface-900"
                        style={{ background: SEV_COLOR[i.severity] }}
                      />
                      <Link
                        to={`/incidents/${i.incidentId}`}
                        className="text-[13.5px] font-medium text-ink hover:text-signal-bright transition-colors block"
                      >
                        <Mono className="text-signal-bright font-semibold mr-1.5">{i.incidentId}</Mono>
                        {i.title}
                      </Link>
                      <div className="text-xs text-mute flex flex-wrap gap-2.5 items-center mt-1">
                        <span className="font-mono">{fmtTime(i.firstSeen)}</span>
                        <StatusBadge s={i.status} />
                        <span>
                          risk <Risk v={i.riskScore} />
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-mute py-6 text-center">No incidents correlated yet.</p>
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
