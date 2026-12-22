import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, X } from 'lucide-react';
import {
  fetchDevAccounts,
  getInitials,
  getRecentAccounts,
  removeRecentAccount,
} from '../lib/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function BrandLogo() {
  return (
    <svg viewBox="0 0 32 32" className="w-8 h-8 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#0F172A" />
      <path
        d="M16 6.5L23.5 9.6V15.4C23.5 20.1 20.3 24.1 16 25.5C11.7 24.1 8.5 20.1 8.5 15.4V9.6L16 6.5Z"
        fill="#FFFFFF"
        fillOpacity="0.14"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M13 16.1L15.1 18.2L19.4 13.8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LocalIapGate({ authMode, onSelectEmail }) {
  const [recentAccounts, setRecentAccounts] = useState(() => getRecentAccounts());
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState('');

  const [sampleOpen, setSampleOpen] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [sampleAccounts, setSampleAccounts] = useState([]);

  if (authMode !== 'local') return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = emailInput.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError('Vui lòng nhập định dạng email hợp lệ.');
      return;
    }
    setEmailError('');
    onSelectEmail(trimmed);
  };

  const handleRemoveRecent = (e, email) => {
    e.stopPropagation();
    setRecentAccounts(removeRecentAccount(email));
  };

  const handleToggleSamples = async () => {
    const next = !sampleOpen;
    setSampleOpen(next);
    if (next && sampleAccounts.length === 0) {
      setSampleLoading(true);
      try {
        const list = await fetchDevAccounts();
        setSampleAccounts(list);
      } catch {
        setSampleAccounts([]);
      } finally {
        setSampleLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 pt-6 pb-5 border-b border-slate-200/80 flex items-center gap-3">
          <BrandLogo />
          <div className="leading-tight">
            <h1 className="text-base font-semibold text-slate-900 tracking-tight">SME_IAP</h1>
            <p className="text-xs text-slate-500 mt-0.5">Offline Preview · Mô phỏng cổng IAP</p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {recentAccounts.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500">Tài khoản gần đây</div>
              <div className="border border-slate-200/80 rounded-lg divide-y divide-slate-100 overflow-hidden">
                {recentAccounts.map((acc) => (
                  <div
                    key={acc.email}
                    onClick={() => onSelectEmail(acc.email)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onSelectEmail(acc.email);
                    }}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                        {getInitials(acc.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {acc.name}
                        </div>
                        <div className="text-xs font-mono text-slate-500 truncate">{acc.email}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleRemoveRecent(e, acc.email)}
                      aria-label={`Gỡ nhớ ${acc.email}`}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="local-iap-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email Google công ty
              </label>
              <input
                id="local-iap-email"
                type="email"
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  if (emailError) setEmailError('');
                }}
                placeholder="VD: an.nguyen@novasme.vn"
                className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
              />
              {emailError && <p className="mt-1 text-xs text-rose-700">{emailError}</p>}
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white transition-colors"
            >
              <span>Tiếp tục</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Khi triển khai lên Google Cloud Run, bước xác thực mật khẩu và MFA do Google Cloud IAP đảm nhiệm.
            </p>
          </form>
        </div>

        <div className="border-t border-slate-200/80 bg-slate-50/70">
          <button
            type="button"
            onClick={handleToggleSamples}
            aria-expanded={sampleOpen}
            className="w-full px-6 py-3 flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <span>Xem danh sách nhân sự mẫu (Local)</span>
            {sampleOpen ? (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          {sampleOpen && (
            <div className="px-4 pb-3 space-y-1">
              {sampleLoading ? (
                <div className="py-3 text-center text-xs text-slate-500">Đang tải...</div>
              ) : (
                sampleAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => onSelectEmail(acc.email)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-white transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-[11px] font-semibold shrink-0">
                      {getInitials(acc.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {acc.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 truncate">
                        {acc.email}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
