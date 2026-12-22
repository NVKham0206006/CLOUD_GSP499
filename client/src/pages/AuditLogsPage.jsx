import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import { api } from '../lib/api';

const FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'Success', label: 'Success' },
  { value: 'Denied', label: 'Denied 403' },
  { value: 'Blocked', label: 'Blocked 401' },
];

const ROLE_BADGE_STYLES = {
  ADMIN: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  MANAGER: 'bg-sky-50 text-sky-700 border-sky-200',
  STAFF: 'bg-slate-100 text-slate-700 border-slate-200',
};

function ResultBadge({ result }) {
  if (result?.startsWith('Success')) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] whitespace-nowrap">
        {result}
      </span>
    );
  }
  if (result?.startsWith('Denied')) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] whitespace-nowrap">
        {result}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] whitespace-nowrap">
      {result || 'Blocked 401'}
    </span>
  );
}

function formatTimestamp(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export default function AuditLogsPage({ onNotify, onAuthError }) {
  const [filter, setFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchLogs = useCallback(
    async (activeFilter, showToast = false) => {
      if (showToast) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const res = await api.getAuditLogs(activeFilter);
        setLogs(res.auditLogs || []);
        if (showToast) onNotify('Đã làm mới nhật ký.');
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          onAuthError(err);
        } else {
          setError(err.message || 'Không thể tải nhật ký.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onAuthError, onNotify]
  );

  useEffect(() => {
    fetchLogs(filter, false);
  }, [filter, fetchLogs]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleLogs = normalizedSearch
    ? logs.filter(
        (entry) =>
          (entry.email || '').toLowerCase().includes(normalizedSearch) ||
          (entry.role || '').toLowerCase().includes(normalizedSearch) ||
          (entry.action || '').toLowerCase().includes(normalizedSearch) ||
          (entry.detail || '').toLowerCase().includes(normalizedSearch)
      )
    : logs;

  const handleExportCsv = () => {
    if (visibleLogs.length === 0) {
      onNotify('Không có dữ liệu để xuất CSV.', 'error');
      return;
    }
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = ['ID', 'Thời gian', 'Email', 'Vai trò', 'Hành động', 'Kết quả', 'Chi tiết'];
    const rows = visibleLogs.map((e) =>
      [e.id, e.timestamp, e.email, e.role, e.action, e.result, e.detail].map(escapeCell).join(',')
    );
    const csvContent = `\uFEFF${[header.map(escapeCell).join(','), ...rows].join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sme-iap-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Đã xuất ${visibleLogs.length} bản ghi CSV.`);
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {FILTERS.map((chip) => {
              const pressed = filter === chip.value;
              return (
                <button
                  key={chip.value || 'all'}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => setFilter(chip.value)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    pressed
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm email, hành động..."
                aria-label="Tìm kiếm nhật ký"
                className="w-full pl-8 pr-2.5 py-1 rounded-lg text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất CSV
            </button>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => fetchLogs(filter, true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Đang tải...</div>
          ) : visibleLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">Không có bản ghi.</div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Thời gian</th>
                  <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Email</th>
                  <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Vai trò</th>
                  <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Hành động</th>
                  <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Kết quả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {visibleLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatTimestamp(entry.timestamp)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-900 max-w-[200px] truncate" title={entry.email}>
                      {entry.email}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          ROLE_BADGE_STYLES[entry.role] || 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {entry.role}
                      </span>
                    </td>
                    <td
                      className="px-4 py-2.5 font-mono text-slate-800 max-w-[280px] truncate"
                      title={entry.detail ? `${entry.action} — ${entry.detail}` : entry.action}
                    >
                      {entry.action}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <ResultBadge result={entry.result} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
