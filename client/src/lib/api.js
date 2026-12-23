const DEV_EMAIL_KEY = 'sme_iap_dev_email';
const RECENT_ACCOUNTS_KEY = 'sme_iap_recent_accounts';

export function getDevEmail() {
  try {
    return localStorage.getItem(DEV_EMAIL_KEY)?.trim().toLowerCase() || '';
  } catch {
    return '';
  }
}

export function setDevEmail(email) {
  const normalized = (email || '').trim().toLowerCase();
  try {
    if (normalized) localStorage.setItem(DEV_EMAIL_KEY, normalized);
    else localStorage.removeItem(DEV_EMAIL_KEY);
  } catch {
    // ignore storage errors
  }
  return normalized;
}

export function clearDevEmail() {
  try {
    localStorage.removeItem(DEV_EMAIL_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getRecentAccounts() {
  try {
    const raw = localStorage.getItem(RECENT_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.email === 'string' && typeof item.name === 'string')
      .map(({ name, email }) => ({ name, email: email.trim().toLowerCase() }));
  } catch {
    return [];
  }
}

export function rememberAccount({ name, email }) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const cleanName = (name || '').trim();
  if (!normalizedEmail || !cleanName) return getRecentAccounts();

  const existing = getRecentAccounts().filter((a) => a.email !== normalizedEmail);
  const next = [{ name: cleanName, email: normalizedEmail }, ...existing].slice(0, 6);
  try {
    localStorage.setItem(RECENT_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function removeRecentAccount(email) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const next = getRecentAccounts().filter((a) => a.email !== normalizedEmail);
  try {
    localStorage.setItem(RECENT_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

let currentAuthMode = null;

export function setAuthMode(mode) {
  if (mode === 'iap' || mode === 'local') {
    currentAuthMode = mode;
  }
}

export async function fetchDevAccounts() {
  const res = await fetch('/api/dev/accounts');
  if (!res.ok) {
    throw {
      status: res.status,
      error: 'REQUEST_FAILED',
      message: 'Không thể tải danh sách tài khoản cục bộ.',
    };
  }
  const data = await res.json();
  return Array.isArray(data?.accounts) ? data.accounts : [];
}

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (currentAuthMode === 'local' && !headers.has('x-dev-email')) {
    const email = getDevEmail();
    if (email) {
      headers.set('x-dev-email', email);
    }
  }

  let res;
  try {
    res = await fetch(path, { ...options, headers });
  } catch {
    throw {
      status: 0,
      error: 'NETWORK_ERROR',
      message: 'Không thể kết nối tới máy chủ SME_IAP. Hãy kiểm tra dịch vụ đang chạy.',
    };
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw {
      status: res.status,
      error: data?.error || 'REQUEST_FAILED',
      message: data?.message || `Yêu cầu thất bại (HTTP ${res.status}).`,
      data,
    };
  }

  return data;
}

export const api = {
  getMe: () => apiFetch('/api/me'),
  getDashboard: () => apiFetch('/api/dashboard'),
  getDocument: (id) => apiFetch(`/api/documents/${encodeURIComponent(id)}`),
  createRequest: (payload) =>
    apiFetch('/api/requests', { method: 'POST', body: JSON.stringify(payload) }),
  decideRequest: (id, decision, reason = '') =>
    apiFetch(`/api/requests/${encodeURIComponent(id)}/decision`, {
      method: 'PATCH',
      body: JSON.stringify(reason ? { decision, reason } : { decision }),
    }),
  getUsers: () => apiFetch('/api/admin/users'),
  createUser: (payload) =>
    apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
  toggleUserStatus: (id) =>
    apiFetch(`/api/admin/users/${encodeURIComponent(id)}/status`, { method: 'PATCH' }),
  updateUserRole: (id, role) =>
    apiFetch(`/api/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  getSecurityInspect: () => apiFetch('/api/security/inspect'),
  testSpoof: () => apiFetch('/api/security/test-spoof', { method: 'POST' }),
  getAuditLogs: (filter = '') =>
    apiFetch(`/api/audit-logs${filter ? `?filter=${encodeURIComponent(filter)}` : ''}`),
};

export function formatVnd(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '0 ₫';
  return `${amount.toLocaleString('vi-VN')} ₫`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1]?.[0]?.toUpperCase() || '?';
}
