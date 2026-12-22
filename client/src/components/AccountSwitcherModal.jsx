import { useEffect, useState } from 'react';
import { ArrowRight, Check, UserPlus, X } from 'lucide-react';
import { fetchDevAccounts, getInitials } from '../lib/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AccountSwitcherModal({ open, currentEmail, onSelectEmail, onClose }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    setLoading(true);
    setEmailError('');
    setCustomEmail('');

    fetchDevAccounts()
      .then((list) => {
        if (!cancelled) setAccounts(list);
      })
      .catch(() => {
        if (!cancelled) setAccounts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const normalizedCurrent = (currentEmail || '').trim().toLowerCase();

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const trimmed = customEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError('Vui lòng nhập định dạng email hợp lệ.');
      return;
    }
    setEmailError('');
    onSelectEmail(trimmed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200/80 rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Chọn tài khoản</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tiếp tục với tài khoản Google nội bộ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-2 divide-y divide-slate-100">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Đang tải tài khoản...</div>
          ) : (
            accounts.map((acc) => {
              const active = acc.email.toLowerCase() === normalizedCurrent;
              return (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    onSelectEmail(acc.email);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-lg text-left transition-colors ${
                    active ? 'bg-slate-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                      {getInitials(acc.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{acc.name}</div>
                      <div className="text-xs font-mono text-slate-500 truncate">{acc.email}</div>
                    </div>
                  </div>

                  {active && <Check className="w-4 h-4 text-slate-900 shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleCustomSubmit}
          className="px-4 py-3.5 bg-slate-50/70 border-t border-slate-200/80 space-y-2"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <UserPlus className="w-3.5 h-3.5 text-slate-500" />
            <span>Sử dụng tài khoản khác</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={customEmail}
              onChange={(e) => {
                setCustomEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
              placeholder="VD: nguoila@gmail.com"
              aria-label="Nhập email tài khoản khác"
              className="flex-1 px-3 py-1.5 rounded-lg text-xs font-mono bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors shrink-0"
            >
              <span>Tiếp tục</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {emailError && <p className="text-xs text-rose-700">{emailError}</p>}
        </form>
      </div>
    </div>
  );
}
