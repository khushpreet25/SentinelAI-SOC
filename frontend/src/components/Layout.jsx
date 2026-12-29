import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  ScrollText,
  Radar,
  Bell,
  ShieldAlert,
  Grid3x3,
  BrainCircuit,
  Search,
  Wrench,
  Users,
  FileBarChart,
  LogOut,
  SlidersHorizontal,
  Menu,
  X,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useFetch } from '../services/api.js';
import { BrandMark, ThemeToggle } from './ui.jsx';

const NAV_GROUPS = [
  {
    group: 'Monitor',
    items: [
      ['/', 'Dashboard', LayoutDashboard],
      ['/alerts', 'Alerts', Bell],
      ['/incidents', 'Incidents', ShieldAlert],
    ],
  },
  {
    group: 'Telemetry',
    items: [
      ['/ingest', 'Ingest', Upload],
      ['/logs', 'Logs', ScrollText],
      ['/detection', 'Detection', Radar],
      ['/rules', 'Rules', SlidersHorizontal],
    ],
  },
  {
    group: 'Intelligence',
    items: [
      ['/mitre', 'MITRE', Grid3x3],
      ['/shap', 'SHAP', BrainCircuit],
      ['/investigation', 'Investigate', Search],
    ],
  },
  {
    group: 'Ops',
    items: [
      ['/remediation', 'Remediate', Wrench],
      ['/reports', 'Reports', FileBarChart],
      ['/users', 'Users', Users, true],
    ],
  },
];

function IstClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  });
  return (
    <span className="font-mono text-xs text-ink tabular-nums">
      {timeStr} <span className="text-mute">IST</span>
    </span>
  );
}

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const { connected, liveHealth } = useSocket();
  const { data: h } = useFetch('/health');
  const health = liveHealth || h;
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const initials = (user?.name || 'S')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const mlUp = health?.ml?.up;
  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((n) => !n[3] || isAdmin),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <header className="topbar sticky top-0 z-40 bg-surface-900/90 backdrop-blur-md border-b border-line">
        {/* Top utility row */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <BrandMark size={28} />
              <div className="leading-tight">
                <div className="font-display text-[15px] font-semibold text-ink tracking-tight group-hover:text-signal-bright transition-colors">
                  SentinelAI
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-mute">SOC Workbench</div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-950 border border-line"
              title={connected ? 'Real-time Socket.IO stream connected' : 'Real-time stream disconnected'}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  connected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <span
                className={`font-mono text-[11px] font-semibold ${
                  connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-mute'
                }`}
              >
                {connected ? 'LIVE' : 'SYNC'}
              </span>
            </div>

            <div className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-surface-950 border border-line">
              <span
                className={`w-2 h-2 rounded-full ${
                  health
                    ? mlUp
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]'
                      : 'bg-rose-500'
                    : 'bg-slate-400'
                }`}
              />
              <span className="text-xs text-sub font-medium">ML</span>
              <span
                className={`font-mono text-[11px] font-semibold ${
                  health ? (mlUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400') : 'text-mute'
                }`}
              >
                {health ? (mlUp ? 'ONLINE' : 'OFFLINE') : 'CHECK'}
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-surface-950 border border-line">
              <Activity size={13} className="text-signal-bright" />
              <IstClock />
            </div>

            <ThemeToggle showLabel />

            <div className="flex items-center gap-2 pl-2 sm:border-l border-line">
              <div className="w-7 h-7 rounded-lg bg-signal/15 border border-signal-bright/30 grid place-items-center font-mono text-[11px] font-semibold text-signal-bright shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-medium text-ink">{user.name}</div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-mute">{user.role}</div>
              </div>
              <button
                className="p-1.5 rounded-lg text-mute hover:text-rose-600 dark:hover:text-rose-300 hover:bg-surface-800 transition-colors"
                onClick={logout}
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={15} />
              </button>
            </div>

            <button
              className="lg:hidden p-1.5 rounded-lg bg-surface-800 border border-line text-ink"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Desktop top navigation bar (all sections inline) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:block border-t border-line-subtle bg-surface-950/75"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto py-1.5">
            {groups.map((g, gi) => (
              <div key={g.group} className="flex items-center gap-1 shrink-0">
                {gi > 0 && <span className="h-4 w-px bg-line mx-1.5 shrink-0" aria-hidden="true" />}
                {g.items.map(([to, name, Icon]) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    className={({ isActive }) =>
                      `relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-signal/15 text-signal-bright border border-signal-bright/35 font-semibold'
                          : 'text-sub hover:text-ink hover:bg-surface-800 border border-transparent'
                      }`
                    }
                  >
                    <Icon size={14} />
                    <span>{name}</span>
                  </NavLink>
                ))}
              </div>
            ))}
          </div>
        </nav>

        {/* Mobile / tablet dropdown navigation */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-line bg-surface-900 px-4 py-4 space-y-4 max-h-[75vh] overflow-y-auto"
          >
            {groups.map((g) => (
              <div key={g.group}>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-mute mb-2 px-1">
                  {g.group}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {g.items.map(([to, name, Icon]) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/'}
                      className={({ isActive }) =>
                        `flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium border ${
                          isActive
                            ? 'bg-signal/15 text-signal-bright border-signal-bright/35 font-semibold'
                            : 'bg-surface-950 text-body border-line hover:bg-surface-800'
                        }`
                      }
                    >
                      <Icon size={14} />
                      <span className="truncate">{name}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
