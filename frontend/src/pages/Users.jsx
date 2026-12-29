import { useState } from 'react';
import { UserPlus, Trash2, KeyRound } from 'lucide-react';
import { api, useFetch, fmtTime } from '../services/api.js';
import { Panel, PageHeader, Loading, ErrorBox, Notice, Mono } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Users() {
  const { user: me } = useAuth();
  const { data, error, loading, reload } = useFetch('/users');
  const [tab, setTab] = useState('users');
  const audit = useFetch('/admin/audit', tab === 'audit');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'analyst' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);

  const wrap = async (fn, ok) => {
    setErr('');
    setMsg('');
    try {
      await fn();
      setMsg(ok);
      reload();
    } catch (e) {
      setErr(e.message);
    }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageHeader
        kicker="OPERATIONS // ACCESS CONTROL"
        title="User Management & Audit"
        subtitle="Admin only. Credentials use bcrypt hashing and all endpoints are enforced via JWT role-based access control."
      />

      <div className="inline-flex rounded-lg p-1 bg-surface-950 border border-line mb-5">
        {[
          ['users', 'Operators'],
          ['audit', 'Audit Log'],
          ['data', 'Data Tools'],
        ].map(([k, n]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              tab === k ? 'bg-signal-bright text-signal-ink font-semibold' : 'text-mute hover:text-ink'
            }`}
          >
            {n}
          </button>
        ))}
      </div>

      {msg && (
        <div className="mb-4">
          <Notice>{msg}</Notice>
        </div>
      )}
      {err && (
        <div className="mb-4">
          <Notice tone="warn">{err}</Notice>
        </div>
      )}

      {tab === 'users' && (
        <>
          <Panel title="Provision Operator Account" className="mb-4">
            <form
              className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              onSubmit={(e) => {
                e.preventDefault();
                wrap(async () => {
                  await api.post('/auth/register', form);
                  setForm({ name: '', email: '', password: '', role: 'analyst' });
                }, 'User created');
              }}
            >
              <div>
                <label className="label" htmlFor="n">
                  Name
                </label>
                <input id="n" className="input w-full" required value={form.name} onChange={set('name')} />
              </div>
              <div>
                <label className="label" htmlFor="e">
                  Email
                </label>
                <input id="e" type="email" className="input w-full" required value={form.email} onChange={set('email')} />
              </div>
              <div>
                <label className="label" htmlFor="p">
                  Password (8+, letters &amp; digits)
                </label>
                <input
                  id="p"
                  type="password"
                  className="input w-full"
                  required
                  value={form.password}
                  onChange={set('password')}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="label" htmlFor="r">
                  Role
                </label>
                <select id="r" className="input w-full" value={form.role} onChange={set('role')}>
                  <option>analyst</option>
                  <option>admin</option>
                </select>
              </div>
              <button className="btn-primary justify-center">
                <UserPlus size={14} /> Create
              </button>
            </form>
          </Panel>

          {error && <ErrorBox message={error} onRetry={reload} />}
          {loading && !data ? (
            <Loading />
          ) : (
            data && (
              <div className="panel overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      {['Operator', 'Email', 'Role', 'Status', 'Created', 'Actions'].map((h) => (
                        <th key={h} className="th">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((u) => (
                      <tr key={u.id} className="tr-hover">
                        <td className="td font-medium text-ink">
                          {u.name}
                          {u.id === me.id && (
                            <span className="ml-2 font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-signal/15 text-signal-bright border border-signal-bright/30 font-semibold">
                              you
                            </span>
                          )}
                        </td>
                        <td className="td">
                          <Mono>{u.email}</Mono>
                        </td>
                        <td className="td">
                          <select
                            className="input"
                            value={u.role}
                            disabled={u.id === me.id}
                            onChange={(e) =>
                              wrap(() => api.patch(`/users/${u.id}`, { role: e.target.value }), 'Role updated')
                            }
                            aria-label="Role"
                          >
                            <option>analyst</option>
                            <option>admin</option>
                          </select>
                        </td>
                        <td className="td">
                          <span
                            className={`font-mono text-xs font-semibold ${
                              u.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {u.active ? 'ACTIVE' : 'DISABLED'}
                          </span>
                        </td>
                        <td className="td whitespace-nowrap font-mono text-xs text-mute">{fmtTime(u.createdAt)}</td>
                        <td className="td">
                          <div className="flex gap-2">
                            <button
                              className="btn-ghost btn-sm"
                              disabled={u.id === me.id}
                              onClick={() =>
                                wrap(
                                  () => api.patch(`/users/${u.id}`, { active: !u.active }),
                                  u.active ? 'User disabled' : 'User enabled'
                                )
                              }
                            >
                              {u.active ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              className="btn-ghost btn-sm"
                              onClick={() => {
                                const p = window.prompt(
                                  `New password for ${u.email} (8+ chars, letters and digits):`
                                );
                                if (p) wrap(() => api.patch(`/users/${u.id}`, { password: p }), 'Password reset');
                              }}
                            >
                              <KeyRound size={12} /> Reset pw
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </>
      )}

      {tab === 'audit' &&
        (audit.loading && !audit.data ? (
          <Loading />
        ) : audit.error ? (
          <ErrorBox message={audit.error} />
        ) : (
          <div className="panel overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Time (IST)', 'Operator', 'Action', 'Target', 'Details'].map((h) => (
                    <th key={h} className="th">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {audit.data?.map((a) => (
                  <tr key={a._id} className="tr-hover">
                    <td className="td whitespace-nowrap font-mono text-xs text-mute">{fmtTime(a.createdAt)}</td>
                    <td className="td">{a.userEmail}</td>
                    <td className="td">
                      <Mono className="text-signal-bright font-semibold">{a.action}</Mono>
                    </td>
                    <td className="td font-mono text-xs">{a.target}</td>
                    <td className="td font-mono text-xs text-mute">
                      {a.details ? JSON.stringify(a.details) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {tab === 'data' && (
        <Panel title="Reset Security Telemetry" className="max-w-xl border-rose-500/35">
          <p className="text-sm text-mute mb-4 leading-relaxed">
            Permanently deletes all raw logs, normalized events, detection outputs, alerts, and incidents. Operator
            accounts and detection rules remain intact.
          </p>
          {confirm ? (
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button
                className="btn-danger"
                onClick={() =>
                  wrap(async () => {
                    await api.post('/admin/reset');
                    setConfirm(false);
                  }, 'All security data deleted')
                }
              >
                <Trash2 size={14} /> Confirm permanent deletion
              </button>
            </div>
          ) : (
            <button className="btn-danger" onClick={() => setConfirm(true)}>
              <Trash2 size={14} /> Reset telemetry data…
            </button>
          )}
        </Panel>
      )}
    </>
  );
}
