import { useEffect, useState } from 'react';
import { Check, Clock, Eye, FileLock2, FileText, Plus, Search, Users, X } from 'lucide-react';
import { api, formatDate, formatVnd } from '../lib/api';

function StatusBadge({ status }) {
  if (status === 'Đã duyệt') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
        Đã duyệt
      </span>
    );
  }
  if (status === 'Từ chối') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-rose-50 text-rose-700 border-rose-200">
        Từ chối
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200">
      Chờ duyệt
    </span>
  );
}

export default function DashboardPage({ user, onNotify, onAuthError }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedDoc, setSelectedDoc] = useState(null);
  const [docLoadingId, setDocLoadingId] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [decidingId, setDecidingId] = useState(null);

  const [reqSearch, setReqSearch] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState('');
  const [docSearch, setDocSearch] = useState('');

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
        setError(err.message || 'Không thể tải dữ liệu.');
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
      onNotify(status === 'Đã duyệt' ? `Đã duyệt ${reqId}.` : `Đã từ chối ${reqId}.`);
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

    if (trimmedTitle.length < 5) nextErrors.title = 'Tiêu đề cần ít nhất 5 ký tự.';
    if (!/^\d+$/.test(cleanedAmount) || !Number.isInteger(numericAmount) || numericAmount <= 0) {
      nextErrors.amount = 'Số tiền phải là số nguyên dương (VNĐ).';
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
      onNotify('Đã tạo đề xuất mới.');
      await loadDashboard();
    } catch (err) {
      onNotify(err.message || 'Không thể tạo đề xuất.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200/80 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-56 bg-white border border-slate-200/80 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm">
        {error}
      </div>
    );
  }

  const normalizedReqSearch = reqSearch.trim().toLowerCase();
  const filteredRequests = (data?.requests || []).filter((req) => {
    if (reqStatusFilter && req.status !== reqStatusFilter) return false;
    if (!normalizedReqSearch) return true;
    return (
      req.title.toLowerCase().includes(normalizedReqSearch) ||
      req.requesterName.toLowerCase().includes(normalizedReqSearch) ||
      req.id.toLowerCase().includes(normalizedReqSearch)
    );
  });

  const normalizedDocSearch = docSearch.trim().toLowerCase();
  const filteredDocs = (data?.documents || []).filter((doc) =>
    !normalizedDocSearch
      ? true
      : doc.title.toLowerCase().includes(normalizedDocSearch) ||
        doc.category.toLowerCase().includes(normalizedDocSearch)
  );

  return (
    <div className="space-y-6">
      {/* Page Header với nút Primary CTA */}
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">Tổng quan</h2>
        <button
          type="button"
          onClick={() => {
            setFormErrors({});
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Tạo đề xuất
        </button>
      </div>

      {/* 3 thẻ KPI tính thật từ DB */}
      <div className={`grid grid-cols-1 ${isPrivileged ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-4`}>
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Đề xuất chờ duyệt</div>
            <div className="mt-2 text-3xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {data?.stats?.pendingRequests ?? 0}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Tài liệu được phép xem</div>
            <div className="mt-2 text-3xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {data?.stats?.allowedDocuments ?? 0}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        {isPrivileged && (
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Nhân sự đang hoạt động</div>
              <div className="mt-2 text-3xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
                {data?.stats?.activeUsers ?? 0}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>
        )}
      </div>

      {/* Bảng Đề xuất */}
      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">Đề xuất</h3>
          <div className="flex flex-wrap items-center gap-2">
            {['', 'Chờ duyệt', 'Đã duyệt', 'Từ chối'].map((st) => (
              <button
                key={st || 'all'}
                type="button"
                onClick={() => setReqStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  reqStatusFilter === st
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st || 'Tất cả'}
              </button>
            ))}
            <div className="relative w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={reqSearch}
                onChange={(e) => setReqSearch(e.target.value)}
                placeholder="Tìm đề xuất..."
                aria-label="Tìm đề xuất"
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 text-xs">
                <th className="text-left font-semibold px-5 py-2.5">Nội dung</th>
                <th className="text-left font-semibold px-5 py-2.5">Người gửi</th>
                <th className="text-right font-semibold px-5 py-2.5">Số tiền</th>
                <th className="text-left font-semibold px-5 py-2.5">Trạng thái</th>
                {isPrivileged && <th className="text-right font-semibold px-5 py-2.5">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {filteredRequests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{req.title}</div>
                    <div className="text-xs font-mono text-slate-400">
                      {req.id} · {formatDate(req.createdAt)}
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-700 whitespace-nowrap">{req.requesterName}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {formatVnd(req.amount)}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <StatusBadge status={req.status} />
                  </td>
                  {isPrivileged && (
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      {req.status === 'Chờ duyệt' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={decidingId === req.id}
                            onClick={() => handleDecision(req.id, 'Đã duyệt')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Duyệt
                          </button>
                          <button
                            type="button"
                            disabled={decidingId === req.id}
                            onClick={() => handleDecision(req.id, 'Từ chối')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            Từ chối
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bảng Tài liệu */}
      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">Tài liệu</h3>
          <div className="relative w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder="Tìm tài liệu..."
              aria-label="Tìm tài liệu"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 text-xs">
                <th className="text-left font-semibold px-5 py-2.5">Tiêu đề</th>
                <th className="text-left font-semibold px-5 py-2.5">Danh mục</th>
                <th className="text-left font-semibold px-5 py-2.5">Phân loại</th>
                <th className="text-left font-semibold px-5 py-2.5">Cập nhật</th>
                <th className="text-right font-semibold px-5 py-2.5">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3 font-medium text-slate-900">{doc.title}</td>
                  <td className="px-5 py-3 text-slate-600 whitespace-nowrap">{doc.category}</td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    {doc.accessLevel === 'CONFIDENTIAL' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200">
                        <FileLock2 className="w-3 h-3" />
                        Mật
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                        Công khai
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(doc.updatedAt)}
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      disabled={docLoadingId === doc.id}
                      onClick={() => handleViewDocument(doc.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Xem
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal: Chi tiết tài liệu */}
      {selectedDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          onClick={() => setSelectedDoc(null)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200/80 rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">{selectedDoc.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-4 space-y-3 text-sm">
              <p className="text-slate-500">{selectedDoc.summary}</p>
              <p className="text-slate-800 leading-relaxed">{selectedDoc.content}</p>
              <div className="pt-2 border-t border-slate-100 flex justify-between text-xs text-slate-400 font-mono">
                <span>{selectedDoc.id} · {selectedDoc.accessLevel}</span>
                <span>{formatDate(selectedDoc.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tạo đề xuất */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          onClick={() => !submitting && setCreateOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200/80 rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Tạo đề xuất mới</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="px-5 py-4 space-y-4">
              <div>
                <label htmlFor="req-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Tiêu đề
                </label>
                <input
                  id="req-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Mua máy quét mã vạch kho Bình Dương"
                  className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
                />
                {formErrors.title && <p className="mt-1 text-xs text-rose-700">{formErrors.title}</p>}
              </div>
              <div>
                <label htmlFor="req-amount" className="block text-xs font-medium text-slate-700 mb-1">
                  Số tiền (VNĐ)
                </label>
                <input
                  id="req-amount"
                  type="text"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="15000000"
                  className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
                />
                {formErrors.amount && <p className="mt-1 text-xs text-rose-700">{formErrors.amount}</p>}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : 'Gửi đề xuất'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
