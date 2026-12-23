import { useEffect, useState } from 'react';
import { Eye, FileLock2, Search, X } from 'lucide-react';
import { api, formatDate } from '../lib/api';

const CATEGORIES = ['Tất cả', 'Tài chính', 'Nhân sự', 'Kế toán', 'Vận hành'];

export default function DocumentsPage({ user, onNotify, onAuthError }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [categoryFilter, setCategoryFilter] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [docLoadingId, setDocLoadingId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.getDashboard();
        if (!cancelled) setDocuments(res.documents || []);
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401 || err.status === 403) {
          onAuthError(err);
        } else {
          setError(err.message || 'Không thể tải danh sách tài liệu.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [user?.email, user?.role]);

  useEffect(() => {
    if (!selectedDoc) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedDoc(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDoc]);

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

  if (loading && documents.length === 0) {
    return <div className="h-64 bg-white border border-slate-200/80 rounded-xl animate-pulse" />;
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm">
        {error}
      </div>
    );
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredDocs = documents.filter((doc) => {
    if (categoryFilter !== 'Tất cả') {
      const match =
        doc.category === categoryFilter ||
        (categoryFilter === 'Vận hành' && doc.category === 'IT & Bảo mật');
      if (!match) return false;
    }
    if (!normalizedSearch) return true;
    return (
      doc.title.toLowerCase().includes(normalizedSearch) ||
      doc.category.toLowerCase().includes(normalizedSearch)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">Tài liệu</h2>
      </div>

      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  categoryFilter === cat
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tài liệu..."
              aria-label="Tìm tài liệu"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredDocs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">Không có tài liệu phù hợp.</div>
          ) : (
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
                          Nội bộ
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
          )}
        </div>
      </section>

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
                <span>
                  {selectedDoc.id} · {selectedDoc.accessLevel === 'CONFIDENTIAL' ? 'Mật' : 'Nội bộ'}
                </span>
                <span>{formatDate(selectedDoc.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
