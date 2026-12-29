import { useState } from 'react';
import { Eye, EyeOff, Lock, Cpu, ShieldAlert, GitBranch } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandMark, PipelineStrip, ThemeToggle } from '../components/ui.jsx';

const HIGHLIGHTS = [
  {
    icon: Cpu,
    title: 'Hybrid Rule + ML Detection',
    text: 'Deterministic time-window rules paired with Isolation Forest anomaly scoring and Random Forest classification.',
  },
  {
    icon: GitBranch,
    title: 'Automated Alert Correlation',
    text: 'Clusters related detections across shared source IPs, users, and lateral hosts into unified incident timelines.',
  },
  {
    icon: ShieldAlert,
    title: 'Explainable Analyst Guidance',
    text: 'Live SHAP feature attribution, MITRE ATT&CK technique mapping, and structured L1 investigation playbooks.',
  },
];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await login(email, password);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-canvas relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <div className="hidden lg:flex lg:col-span-7 flex-col justify-between p-12 border-r border-line bg-surface-900/75 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-28 -left-28 w-96 h-96 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #14b8a6 0%, transparent 70%)' }}
        />
        <div className="relative flex items-center gap-3">
          <BrandMark size={34} />
          <div>
            <div className="font-display text-lg font-semibold text-ink tracking-tight">SentinelAI SOC</div>
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-mute">
              Security Operations Workbench
            </div>
          </div>
        </div>

        <div className="relative max-w-xl space-y-8">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-signal-bright/30 bg-signal/10 font-mono text-[11px] font-semibold text-signal-bright mb-4">
              TELEMETRY · DETECTION · CORRELATION · XAI
            </div>
            <h1 className="font-display text-4xl font-semibold text-ink tracking-tight leading-[1.15]">
              Built for analysts who need signal, not noise.
            </h1>
            <p className="text-sm text-mute mt-3 leading-relaxed">
              Full-pipeline security event processing from raw log ingestion and schema normalization through
              correlation, ATT&amp;CK mapping, and SHAP-backed triage.
            </p>
          </div>

          <div className="space-y-3.5">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3.5 p-3.5 rounded-xl bg-surface-950 border border-line">
                <div className="w-9 h-9 rounded-lg bg-surface-900 border border-line-strong grid place-items-center text-signal-bright shrink-0">
                  <Icon size={17} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-ink">{title}</div>
                  <div className="text-xs text-mute mt-0.5 leading-relaxed">{text}</div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-mute mb-2">Processing Pipeline</div>
            <PipelineStrip active={6} />
          </div>
        </div>

        <div className="relative font-mono text-xs text-mute flex items-center justify-between border-t border-line pt-4">
          <span>SENTINEL-AI // INTERNAL SOC CONSOLE</span>
          <span>RBAC · JWT · FASTAPI ML</span>
        </div>
      </div>

      <div className="lg:col-span-5 grid place-items-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <BrandMark size={30} />
            <div>
              <div className="font-display text-lg font-semibold text-ink">SentinelAI SOC</div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-mute">Security Console</div>
            </div>
          </div>

          <div className="panel p-6 sm:p-7">
            <div className="flex items-center gap-2 text-signal-bright font-mono text-[11px] font-semibold uppercase tracking-wider mb-1.5">
              <Lock size={12} /> Operator Authentication
            </div>
            <h2 className="font-display text-xl font-semibold text-ink">Sign in to console</h2>
            <p className="text-[13px] text-mute mt-1 mb-6">Enter your analyst or administrator credentials.</p>

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="label" htmlFor="em">
                  Email address
                </label>
                <input
                  id="em"
                  className="input w-full"
                  type="email"
                  required
                  placeholder="analyst@sentinel.local"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                />
              </div>

              <div>
                <label className="label" htmlFor="pw">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="pw"
                    className="input w-full pr-10"
                    type={showPw ? 'text' : 'password'}
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mute hover:text-ink p-1"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {err && (
                <div
                  className="text-xs text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/35 rounded-lg px-3 py-2"
                  role="alert"
                >
                  {err}
                </div>
              )}

              <button className="btn-primary w-full justify-center py-2.5" disabled={busy}>
                {busy ? 'Authenticating…' : 'Sign in'}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-line-subtle text-xs text-mute leading-relaxed">
              Seeded demo accounts are documented in the project <span className="font-mono text-ink">README.md</span>{' '}
              and initialized on first backend startup.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
