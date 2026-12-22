import { useCallback, useEffect, useState } from 'react';
import { Download, FileSearch, RefreshCw, Search } from 'lucide-react';
import { api } from '../lib/api';

const FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'Success', label: 'Success' },
  { value: 'Denied', label: 'Denied 403' },
  { value: 'Blocked', label: 'Blocked 401' },
];

function ResultBadge({ result }) {
  if (result?.startsWith('Success')) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-current" />
        {result}
      </span>
    );
  }
  if (result?.startsWith('Denied')) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-current" />
        {result}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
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
        if (showToast) {
          onNotify('Đã làm mới nhật ký kiểm toán.');
        }
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          onAuthError(err);
        } else {
          setError(err.message || 'Không thể tải nhật ký kiểm toán.');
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
      onNotify('Không có dữ liệu nhật ký để xuất CSV.', 'error');
      return;
    }
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = ['ID', 'Thời gian (ISO)', 'Email', 'Vai trò', 'Hành động', 'Kết quả', 'Chi tiết'];
    const rows = visibleLogs.map((e) =>
      [e.id, e.timestamp, e.email, e.role, e.action, e.result, e.detail].map(escapeCell).join(',')
    );
    const csvContent = `\uFEFF${[header.map(escapeCell).join(','), ...rows].join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `novasme-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Đã xuất ${visibleLogs.length} bản ghi nhật ký kiểm toán ra file CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Nhật ký kiểm toán
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Đồng bộ theo thời gian thực với luồng <code className="font-mono text-xs">stdout [AUDIT]</code> trên Google Cloud Logging (đáp ứng truy vết ISO 27001 / SOC 2).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 shadow-xs transition-colors"
          >
            <Download className="w-4 h-4" />
            Xuất CSV
          </button>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => fetchLogs(filter, true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 shadow-xs transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] rounded-xl p-5 text-sm">
          {error}
        </div>
      )}

      {/* Card with Filter Chips + Audit Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        {/* Filter Chips */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Lọc theo kết quả">
            {FILTERS.map((chip) => {
              const pressed = filter === chip.value;
              return (
                <button
                  key={chip.value || 'all'}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => setFilter(chip.value)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    pressed
                      ? 'bg-[#EFF6FF] text-[#1D4ED8] border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm email, hành động, chi tiết..."
                aria-label="Tìm kiếm nhật ký kiểm toán"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
              />
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {visibleLogs.length} bản ghi
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Đang tải nhật ký kiểm toán...
            </div>
          ) : visibleLogs.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <div className="mx-auto w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                <FileSearch className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Không có bản ghi phù hợp
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thử chọn bộ lọc khác hoặc thực hiện thao tác mới để sinh log [AUDIT].
              </p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <th className="text-left font-semibold px-5 py-3">Thời gian</th>
                  <th className="text-left font-semibold px-5 py-3">Người dùng (Email)</th>
                  <th className="text-left font-semibold px-5 py-3">Vai trò</th>
                  <th className="text-left font-semibold px-5 py-3">Hành động &amp; Chi tiết</th>
                  <th className="text-left font-semibold px-5 py-3">Kết quả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {visibleLogs.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatTimestamp(entry.timestamp)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-900 dark:text-slate-100">
                      {entry.email}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {entry.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                        {entry.action}
                      </div>
                      {entry.detail && (
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          {entry.detail}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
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
