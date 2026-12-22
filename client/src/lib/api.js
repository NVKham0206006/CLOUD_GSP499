const DEV_ROLE_KEY = 'novasme_dev_role';
const VALID_DEV_ROLES = ['ADMIN', 'MANAGER', 'STAFF', 'REVOKED', 'NONE'];

export function getDevRole() {
  try {
    const saved = localStorage.getItem(DEV_ROLE_KEY);
    if (saved && VALID_DEV_ROLES.includes(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'ADMIN';
}

export function setDevRole(role) {
  const normalized = VALID_DEV_ROLES.includes(role) ? role : 'ADMIN';
  try {
    localStorage.setItem(DEV_ROLE_KEY, normalized);
  } catch {
    // ignore storage errors
  }
  return normalized;
}

let currentAuthMode = null;

export function setAuthMode(mode) {
  if (mode === 'iap' || mode === 'local') {
    currentAuthMode = mode;
  }
}

export function setAuthModeHint(mode) {
  setAuthMode(mode);
}

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (currentAuthMode === 'local' && !headers.has('x-dev-role')) {
    headers.set('x-dev-role', getDevRole());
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
  decideRequest: (id, status) =>
    apiFetch(`/api/requests/${encodeURIComponent(id)}/decision`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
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

export function formatCompactVnd(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '0 ₫';
  if (Math.abs(amount) >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
  }
  if (Math.abs(amount) >= 1_000_000) {
    return `${(amount / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 0 })} tr`;
  }
  return formatVnd(amount);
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
