import { useEffect } from 'react';
import { SEV_COLOR, label } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { Loader2, AlertTriangle, Inbox, X, CheckCircle2, Info, Sun, Moon } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer, ReferenceLine } from 'recharts';

export function useChartColors() {
  const { isDark } = useTheme();
  return {
    isDark,
    axis: isDark ? '#7d8ca3' : '#64748b',
    axisLabel: isDark ? '#94a3b8' : '#475569',
    grid: isDark ? '#1d2736' : '#e2e8f0',
    line: isDark ? '#222d3d' : '#cbd5e1',
    cursor: isDark ? '#19222f' : '#f1f5f9',
    donutStroke: isDark ? '#10151d' : '#ffffff',
    accent: isDark ? '#2dd4bf' : '#0d9488',
    tip: {
      contentStyle: {
        background: isDark ? '#10151d' : '#ffffff',
        border: `1px solid ${isDark ? '#2f3e54' : '#cbd5e1'}`,
        borderRadius: 8,
        fontSize: 12,
        boxShadow: isDark ? '0 10px 30px -10px rgba(0,0,0,0.75)' : '0 10px 24px -8px rgba(15,23,42,0.14)',
      },
      labelStyle: { color: isDark ? '#f1f5f9' : '#0f172a', fontWeight: 600, marginBottom: 4 },
      itemStyle: { color: isDark ? '#cbd5e1' : '#334155' },
    },
  };
}

export function ThemeToggle({ showLabel = false, className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-line bg-surface-900 hover:bg-surface-800 text-body hover:text-ink text-xs font-medium transition-colors ${className}`}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-signal-bright" />}
      {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}

export function BrandMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 text-signal-bright"
    >
      <path
        d="M16 2.5L27.5 8.5V16.8C27.5 23.2 22.6 27.9 16 29.5C9.4 27.9 4.5 23.2 4.5 16.8V8.5L16 2.5Z"
        fill="rgb(var(--bg-surface-900))"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M16 7.5L22.5 11V16.4C22.5 20.5 19.7 23.7 16 25C12.3 23.7 9.5 20.5 9.5 16.4V11L16 7.5Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.1"
      />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" />
      <path
        d="M16 10.5V12.6M16 19.4V21.5M10.5 16H12.6M19.4 16H21.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SeverityBadge({ level }) {
  const c = SEV_COLOR[level] || '#64748b';
  return (
    <span
      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-md border"
      style={{ color: c, borderColor: c + '4d', background: c + '14' }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />
      {level}
    </span>
  );
}

const STATUS_TONE = {
  new: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  open: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  acknowledged: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  investigating: 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  resolved: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  ingested: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  closed: 'border-slate-400/40 bg-slate-500/10 text-slate-700 dark:text-slate-300',
  false_positive: 'border-slate-400/40 bg-slate-500/10 text-slate-700 dark:text-slate-300',
};

export function StatusBadge({ s }) {
  const tone = STATUS_TONE[s] || 'border-line bg-surface-800 text-body';
  return (
    <span className={`inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-md border capitalize whitespace-nowrap ${tone}`}>
      {label(s)}
    </span>
  );
}

export const Mono = ({ children, className = '' }) => (
  <span className={`font-mono text-[12.5px] tracking-tight ${className}`}>{children}</span>
);

export function Risk({ v, bar = false }) {
  const n = Number(v) || 0;
  const c = n >= 75 ? SEV_COLOR.critical : n >= 50 ? SEV_COLOR.high : n >= 25 ? SEV_COLOR.medium : SEV_COLOR.low;
  if (!bar) {
    return (
      <span className="font-mono tabular-nums font-semibold" style={{ color: c }}>
        {n}
      </span>
    );
  }
  return (
    <div className="inline-flex items-center gap-2 min-w-[74px]">
      <span className="font-mono tabular-nums font-semibold text-xs w-6" style={{ color: c }}>
        {n}
      </span>
      <div className="h-1.5 w-12 rounded-full bg-surface-800 border border-line-subtle overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, n))}%`, background: c }} />
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, kicker, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-5 border-b border-line">
      <div className="min-w-0">
        {kicker && (
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal-bright font-semibold mb-1">
            {kicker}
          </div>
        )}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="text-[13.5px] text-mute mt-1 max-w-3xl leading-relaxed">{subtitle}</p>}
      </div>
      {children && <div className="flex gap-2 flex-wrap no-print">{children}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, action, children, className = '', bodyClassName = '' }) {
  return (
    <section className={`panel overflow-hidden ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line bg-surface-950/60">
          <div className="min-w-0">
            {title && <h2 className="text-[13.5px] font-semibold text-ink truncate">{title}</h2>}
            {subtitle && <p className="text-xs text-mute mt-0.5 truncate">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={`p-4 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

export function Stat({ name, value, sub, tone, icon: Icon }) {
  const accent = tone || 'rgb(var(--signal-bright))';
  return (
    <div className="panel relative overflow-hidden p-4">
      <div className="absolute inset-x-0 top-0 h-[3px]" style={{ background: accent, opacity: 0.9 }} />
      <div className="flex items-start justify-between gap-2">
        <div className="font-mono text-[11px] uppercase tracking-wider text-mute">{name}</div>
        {Icon && <Icon size={15} className="text-mute/80 shrink-0" />}
      </div>
      <div
        className="font-display text-3xl font-semibold mt-2 tabular-nums tracking-tight text-ink"
        style={tone ? { color: tone } : undefined}
      >
        {value}
      </div>
      {sub && <div className="text-xs text-mute mt-1.5">{sub}</div>}
    </div>
  );
}

export const Loading = ({ label: text = 'Loading telemetry…' }) => (
  <div className="flex items-center gap-2.5 text-mute text-sm py-14 justify-center">
    <Loader2 className="animate-spin text-signal-bright" size={17} />
    <span className="font-mono text-xs uppercase tracking-wider">{text}</span>
  </div>
);

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="panel p-4 border-rose-500/40 bg-rose-500/[0.06] flex items-start gap-3">
      <AlertTriangle className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" size={18} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-ink">Request failed</div>
        <div className="text-xs text-rose-700 dark:text-rose-200/85 mt-0.5 break-words">{message}</div>
      </div>
      {onRetry && (
        <button className="btn-ghost btn-sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function Notice({ children, tone = 'ok' }) {
  const isOk = tone === 'ok';
  const Icon = isOk ? CheckCircle2 : Info;
  return (
    <div
      className={`flex items-start gap-2.5 text-[13px] rounded-lg px-3.5 py-2.5 border ${
        isOk
          ? 'border-emerald-500/35 text-emerald-800 dark:text-emerald-200 bg-emerald-500/10'
          : 'border-amber-500/40 text-amber-900 dark:text-amber-200 bg-amber-500/10'
      }`}
    >
      <Icon
        size={16}
        className={`shrink-0 mt-0.5 ${isOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}
      />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

export function Empty({ title, text, children }) {
  return (
    <div className="text-center py-14 px-4">
      <div className="w-11 h-11 rounded-xl bg-surface-800 border border-line mx-auto mb-3 grid place-items-center text-mute">
        <Inbox size={20} />
      </div>
      <div className="text-ink font-medium text-sm">{title}</div>
      <p className="text-[13px] text-mute mt-1 mb-5 max-w-md mx-auto leading-relaxed">{text}</p>
      {children}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/75 backdrop-blur-sm grid place-items-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`panel w-full ${wide ? 'max-w-4xl' : 'max-w-xl'} max-h-[90vh] overflow-y-auto border-line-strong`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-line sticky top-0 z-10 bg-surface-900/95 backdrop-blur">
          <h2 className="text-ink font-semibold text-sm font-mono tracking-tight">{title}</h2>
          <button
            className="p-1.5 rounded-md text-mute hover:text-ink hover:bg-surface-800 transition-colors"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// SHAP bar chart: orange = pushes toward predicted class, teal = pushes away
export function ShapChart({ items, height }) {
  const c = useChartColors();
  const data = items.slice(0, 10).map((item) => ({ name: `${label(item.feature)} = ${item.value}`, shap: item.shap }));
  return (
    <div style={{ height: height || Math.max(200, 32 * data.length + 40) }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 10, right: 24, top: 4, bottom: 4 }}>
          <XAxis type="number" stroke={c.axis} fontSize={11} tickLine={false} axisLine={{ stroke: c.line }} />
          <YAxis
            type="category"
            dataKey="name"
            stroke={c.axisLabel}
            fontSize={11}
            width={200}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip {...c.tip} cursor={{ fill: c.cursor }} />
          <ReferenceLine x={0} stroke={c.axis} strokeDasharray="3 3" />
          <Bar dataKey="shap" radius={[3, 3, 3, 3]} barSize={16}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.shap >= 0 ? '#ea580c' : c.accent} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IncidentPicker({ incidents, value, onChange }) {
  return (
    <select
      className="input min-w-72"
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Select incident"
    >
      <option value="">Select an incident…</option>
      {incidents?.map((i) => (
        <option key={i._id} value={i.incidentId}>
          {i.incidentId} · {i.title} · risk {i.riskScore}
        </option>
      ))}
    </select>
  );
}

const PIPELINE_STEPS = ['Ingest', 'Normalize', 'Rules + ML', 'Risk Score', 'Alerts', 'Correlate', 'Incidents'];

export function PipelineStrip({ active = -1 }) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
      {PIPELINE_STEPS.map((step, idx) => (
        <div key={step} className="flex items-center gap-1.5 shrink-0">
          <span
            className={`font-mono text-[11px] px-2.5 py-1 rounded-md border ${
              idx <= active
                ? 'border-signal-bright/40 bg-signal/10 text-signal-bright font-semibold'
                : 'border-line bg-surface-900 text-body'
            }`}
          >
            <span className="text-mute mr-1.5">0{idx + 1}</span>
            {step}
          </span>
          {idx < PIPELINE_STEPS.length - 1 && <span className="text-line-strong text-xs">→</span>}
        </div>
      ))}
    </div>
  );
}
