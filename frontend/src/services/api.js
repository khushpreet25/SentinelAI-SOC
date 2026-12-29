import { useCallback, useEffect, useState } from 'react';

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };
export const getToken = () => localStorage.getItem('sentinel_token');

async function request(path, opts = {}) {
  let res;
  try {
    res = await fetch('/api' + path, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        ...(opts.headers || {}),
      },
    });
  } catch {
    throw new Error('Cannot reach the backend on port 5000. Is it running?');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/auth/login')) onUnauthorized();
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, b) => request(p, { method: 'POST', body: JSON.stringify(b || {}) }),
  patch: (p, b) => request(p, { method: 'PATCH', body: JSON.stringify(b || {}) }),
  upload: async (p, file) => {
    const fd = new FormData();
    fd.append('file', file);
    let res;
    try {
      res = await fetch('/api' + p, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
    } catch {
      throw new Error('Cannot reach the backend');
    }
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || 'Upload failed');
    return d;
  },
  download: async (p, name) => {
    const res = await fetch('/api' + p, { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) throw new Error('Download failed');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await res.blob());
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  },
};

function inferTopic(path) {
  if (path.startsWith('/dashboard')) return 'dashboard';
  if (path.startsWith('/alerts')) return 'alerts';
  if (path.startsWith('/incidents')) return 'incidents';
  if (path.startsWith('/logs')) return 'logs';
  if (path.startsWith('/detection/rules')) return 'rules';
  if (path.startsWith('/detection')) return 'detection';
  if (path.startsWith('/mitre')) return 'mitre';
  if (path.startsWith('/reports')) return 'reports';
  if (path.startsWith('/users')) return 'users';
  if (path.startsWith('/admin/audit')) return 'audit';
  return null;
}

export function useFetch(path, enabled = true) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(enabled);

  const load = useCallback(
    (silent = false) => {
      if (!enabled) return;
      if (!silent) setLoading(true);
      api
        .get(path)
        .then((d) => {
          setData(d);
          setError('');
        })
        .catch((e) => setError(e.message))
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [path, enabled]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(() => {
    if (!enabled) return;
    const topic = inferTopic(path);
    if (!topic) return;

    const onUpdate = (e) => {
      const topics = e.detail?.topics || [];
      if (topics.includes(topic)) {
        load(true);
      }
    };
    window.addEventListener('sentinel:soc-update', onUpdate);
    return () => window.removeEventListener('sentinel:soc-update', onUpdate);
  }, [path, enabled, load]);

  return { data, error, loading, reload: () => load(false) };
}

export const SEV_COLOR = { critical: '#e11d48', high: '#ea580c', medium: '#d97706', low: '#0284c7' };
export const fmtTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      }) + ' IST'
    : '-';
export const label = (s) => String(s ?? '').replace(/_/g, ' ');
export function downloadCsv(name, rows) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([[keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n')], {
      type: 'text/csv',
    })
  );
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
