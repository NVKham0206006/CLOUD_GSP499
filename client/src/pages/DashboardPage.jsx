import { useEffect, useState } from 'react';
import {
  Check,
  Eye,
  FileLock2,
  FileText,
  Lock,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { api, formatCompactVnd, formatDate, formatVnd } from '../lib/api';

function Sparkline({ points }) {
  return (
    <svg viewBox="0 0 72 28" className="w-[72px] h-7 shrink-0" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        stroke="#1D4ED8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="dark:stroke-blue-400"
      />
    </svg>
  );
}

function StatusBadge({ status }) {
  if (status === 'Đã duyệt') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
        <span className="w-1.5 h-1.5 rounded-full bg-current" />
        Đã duyệt
      </span>
    );
  }
  if (status === 'Từ chối') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
        <span className="w-1.5 h-1.5 rounded-full bg-current" />
        Từ chối
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      Chờ duyệt
    </span>
  );
}

export default function DashboardPage({ user, onNotify, onAuthError }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Document detail modal
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [docLoadingId, setDocLoadingId] = useState(null);

  // Create request modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Row decision busy state
  const [decidingId, setDecidingId] = useState(null);

  // Search & Filter states
  const [docSearch, setDocSearch] = useState('');
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState('');

  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onAuthError(err);
      } else {
        setError(err.message || 'Không thể tải dữ liệu bảng điều khiển.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.email, user?.role]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedDoc) setSelectedDoc(null);
        else if (createOpen && !submitting) setCreateOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDoc, createOpen, submitting]);

  const handleViewDocument = async (id) => {
    setDocLoadingId(id);
    try {
      const res = await api.getDocument(id);
      setSelectedDoc(res.document);
    } catch (err) {
      onNotify(err.message || 'Không thể mở tài liệu.', 'error');
    } finally {
      setDocLoadingId(null);
    }
  };

  const handleDecision = async (reqId, status) => {
    setDecidingId(reqId);
    try {
      await api.decideRequest(reqId, status);
      onNotify(
        status === 'Đã duyệt'
          ? `Đã phê duyệt đề xuất ${reqId}.`
          : `Đã từ chối đề xuất ${reqId}.`
      );
      await loadDashboard();
    } catch (err) {
      onNotify(err.message || 'Không thể cập nhật đề xuất.', 'error');
    } finally {
      setDecidingId(null);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const cleanedAmount = amountInput.replace(/[.,\s]/g, '');
    const numericAmount = Number(cleanedAmount);
    const nextErrors = {};

    if (trimmedTitle.length < 5) {
      nextErrors.title = 'Tiêu đề đề xuất phải có ít nhất 5 ký tự.';
    }
    if (!/^\d+$/.test(cleanedAmount) || !Number.isInteger(numericAmount) || numericAmount <= 0) {
      nextErrors.amount = 'Số tiền phải là số nguyên dương lớn hơn 0 (VNĐ).';
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await api.createRequest({ title: trimmedTitle, amount: numericAmount });
      setCreateOpen(false);
      setTitle('');
      setAmountInput('');
      setFormErrors({});
      onNotify('Đã gửi đề xuất chi phí mới thành công.');
      await loadDashboard();
    } catch (err) {
      onNotify(err.message || 'Không thể tạo đề xuất.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] rounded-xl p-5 text-sm">
        {error}
      </div>
    );
  }

  const latestFinancial = data?.financialReport?.[data.financialReport.length - 1] || null;
  const prevFinancial =
    data?.financialReport?.length >= 2
      ? data.financialReport[data.financialReport.length - 2]
      : null;
  const revenueGrowthPercent =
    latestFinancial && prevFinancial && prevFinancial.revenue > 0
      ? (((latestFinancial.revenue - prevFinancial.revenue) / prevFinancial.revenue) * 100).toFixed(1)
      : null;
  const latestMarginPercent =
    latestFinancial && latestFinancial.revenue > 0
      ? ((latestFinancial.grossProfit / latestFinancial.revenue) * 100).toFixed(1)
      : null;

  const normalizedDocSearch = docSearch.trim().toLowerCase();
  const filteredDocs = (data?.documents || []).filter((doc) =>
    !normalizedDocSearch
      ? true
      : doc.title.toLowerCase().includes(normalizedDocSearch) ||
        doc.category.toLowerCase().includes(normalizedDocSearch)
  );

  const normalizedReqSearch = reqSearch.trim().toLowerCase();
  const filteredRequests = (data?.requests || []).filter((req) => {
    if (reqStatusFilter && req.status !== reqStatusFilter) return false;
    if (!normalizedReqSearch) return true;
    return (
      req.title.toLowerCase().includes(normalizedReqSearch) ||
      req.requesterName.toLowerCase().includes(normalizedReqSearch) ||
      req.requesterEmail.toLowerCase().includes(normalizedReqSearch) ||
      req.id.toLowerCase().includes(normalizedReqSearch)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Tổng quan &amp; Công việc
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isPrivileged
              ? `Không gian điều hành ${data?.company?.name || 'NovaSME Logistics'} (${data?.company?.headcount || 80} nhân sự) — hiển thị đầy đủ KPI và tài liệu mật.`
              : 'Chế độ nhân viên (STAFF): dữ liệu tài chính mật được ẩn theo phân quyền Zero-Trust RBAC.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormErrors({});
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          Tạo đề xuất mới
        </button>
      </div>

      {/* KPIs + Financial Report (ADMIN & MANAGER only) */}
      {data?.kpis && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
              <div className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Doanh thu tháng
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <span className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                  {formatCompactVnd(data.kpis.monthlyRevenue)}
                </span>
                <Sparkline points="0,22 12,18 24,19 36,12 48,13 60,7 72,4" />
              </div>
              <div className="mt-2 text-xs font-medium text-[#047857] dark:text-emerald-400">
                {revenueGrowthPercent !== null
                  ? `${Number(revenueGrowthPercent) >= 0 ? '+' : ''}${revenueGrowthPercent.replace('.', ',')}% so với quý trước`
                  : 'Cập nhật theo quý mới nhất'}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
              <div className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Chi phí tháng
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <span className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                  {formatCompactVnd(data.kpis.monthlyExpense)}
                </span>
                <Sparkline points="0,10 12,14 24,12 36,16 48,14 60,18 72,15" />
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Vận hành &amp; kho bãi
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
              <div className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Đề xuất chờ duyệt
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <span className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                  {data.kpis.pendingRequests}
                </span>
                <Sparkline points="0,18 14,14 28,20 42,10 56,12 72,8" />
              </div>
              <div className="mt-2 text-xs font-medium text-[#B45309] dark:text-amber-400">
                Cần Ban Giám đốc / Quản lý xử lý
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
              <div className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Lợi nhuận gộp
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <span className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                  {formatCompactVnd(data.kpis.grossProfit)}
                </span>
                <Sparkline points="0,21 12,17 24,18 36,11 48,12 60,7 72,5" />
              </div>
              <div className="mt-2 text-xs font-medium text-[#047857] dark:text-emerald-400">
                {latestMarginPercent !== null
                  ? `Biên lợi nhuận ${latestMarginPercent.replace('.', ',')}%`
                  : 'Biên lợi nhuận ổn định'}
              </div>
            </div>
          </div>

          {data.financialReport && (
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
                  <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
                    Báo cáo tài chính Q3 – Q4
                  </h2>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
                  Mật
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                      <th className="text-left font-semibold px-5 py-3">Kỳ báo cáo</th>
                      <th className="text-right font-semibold px-5 py-3">Doanh thu (VNĐ)</th>
                      <th className="text-right font-semibold px-5 py-3">Chi phí (VNĐ)</th>
                      <th className="text-right font-semibold px-5 py-3">Lợi nhuận gộp (VNĐ)</th>
                      <th className="text-right font-semibold px-5 py-3">Biên LN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {data.financialReport.map((row) => (
                      <tr
                        key={row.period}
                        className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                          {row.period}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {formatVnd(row.revenue)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatVnd(row.expense)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-[#047857] dark:text-emerald-400">
                          {formatVnd(row.grossProfit)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {row.marginPercent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {/* Kho tài liệu nội bộ */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" />
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              Kho tài liệu nội bộ
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ({filteredDocs.length}/{data?.documents?.length || 0})
            </span>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder="Tìm tiêu đề, danh mục..."
              aria-label="Tìm kiếm tài liệu"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="text-left font-semibold px-5 py-3">Tiêu đề</th>
                <th className="text-left font-semibold px-5 py-3">Danh mục</th>
                <th className="text-left font-semibold px-5 py-3">Mức bảo mật</th>
                <th className="text-left font-semibold px-5 py-3">Cập nhật</th>
                <th className="text-right font-semibold px-5 py-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredDocs.map((doc) => (
                <tr
                  key={doc.id}
                  className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                    {doc.title}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                    {doc.category}
                  </td>
                  <td className="px-5 py-3.5">
                    {doc.accessLevel === 'CONFIDENTIAL' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
                        <FileLock2 className="w-3 h-3" />
                        Mật
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                        Công khai
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                    {formatDate(doc.updatedAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      disabled={docLoadingId === doc.id}
                      onClick={() => handleViewDocument(doc.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {docLoadingId === doc.id ? 'Đang tải...' : 'Xem chi tiết'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Danh sách đề xuất chi phí */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              Danh sách đề xuất chi phí
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ({filteredRequests.length}/{data?.requests?.length || 0})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {['', 'Chờ duyệt', 'Đã duyệt', 'Từ chối'].map((st) => (
                <button
                  key={st || 'all'}
                  type="button"
                  onClick={() => setReqStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    reqStatusFilter === st
                      ? 'bg-[#EFF6FF] text-[#1D4ED8] border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {st || 'Tất cả'}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={reqSearch}
                onChange={(e) => setReqSearch(e.target.value)}
                placeholder="Tìm đề xuất, người gửi..."
                aria-label="Tìm kiếm đề xuất"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="text-left font-semibold px-5 py-3">Đề xuất</th>
                <th className="text-left font-semibold px-5 py-3">Người gửi</th>
                <th className="text-right font-semibold px-5 py-3">Số tiền (VNĐ)</th>
                <th className="text-left font-semibold px-5 py-3">Trạng thái</th>
                {isPrivileged && (
                  <th className="text-right font-semibold px-5 py-3">Phê duyệt</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredRequests.map((req) => (
                <tr
                  key={req.id}
                  className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-900 dark:text-white">{req.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                      {req.id} · {formatDate(req.createdAt)}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="text-slate-900 dark:text-slate-100 font-medium">
                      {req.requesterName}
                    </div>
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {req.requesterEmail}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {formatVnd(req.amount)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={req.status} />
                  </td>
                  {isPrivileged && (
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {req.status === 'Chờ duyệt' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={decidingId === req.id}
                            onClick={() => handleDecision(req.id, 'Đã duyệt')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 transition-colors disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Phê duyệt
                          </button>
                          <button
                            type="button"
                            disabled={decidingId === req.id}
                            onClick={() => handleDecision(req.id, 'Từ chối')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C] hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 transition-colors disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            Từ chối
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Đã xử lý</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal: Chi tiết tài liệu */}
      {selectedDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setSelectedDoc(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
                      selectedDoc.accessLevel === 'CONFIDENTIAL'
                        ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                        : 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                    }`}
                  >
                    {selectedDoc.accessLevel === 'CONFIDENTIAL' ? 'Mật (CONFIDENTIAL)' : 'Công khai'}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedDoc.category}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                  {selectedDoc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Tóm tắt
                </div>
                {selectedDoc.summary}
              </div>
              <div className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {selectedDoc.content}
              </div>
              <div className="pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
                <span>Mã tài liệu: <strong className="font-mono">{selectedDoc.id}</strong></span>
                <span>Cập nhật: <strong className="font-mono">{formatDate(selectedDoc.updatedAt)}</strong></span>
              </div>
            </div>
            <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tạo đề xuất mới */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => !submitting && setCreateOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Tạo đề xuất chi phí mới
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="px-6 py-5 space-y-4">
              <div>
                <label
                  htmlFor="req-title"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Tiêu đề đề xuất
                </label>
                <input
                  id="req-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Mua 05 máy quét mã vạch kho Bình Dương"
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
                />
                {formErrors.title && (
                  <p className="mt-1.5 text-xs font-medium text-[#BE123C] dark:text-rose-400">
                    {formErrors.title}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="req-amount"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Số tiền (VNĐ)
                </label>
                <input
                  id="req-amount"
                  type="text"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="15000000"
                  className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
                />
                {formErrors.amount && (
                  <p className="mt-1.5 text-xs font-medium text-[#BE123C] dark:text-rose-400">
                    {formErrors.amount}
                  </p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white disabled:opacity-50"
                >
                  {submitting ? 'Đang gửi...' : 'Gửi đề xuất'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
