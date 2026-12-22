import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { getInitials } from '../lib/api';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { id: 'admin', label: 'Nhân sự', icon: Users, roles: ['ADMIN'] },
  { id: 'security', label: 'Xác thực IAP', icon: ShieldCheck, roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { id: 'audit', label: 'Nhật ký', icon: FileText, roles: ['ADMIN', 'MANAGER'] },
];

export const ROLE_BADGE_STYLES = {
  ADMIN: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  MANAGER: 'bg-sky-50 text-sky-700 border-sky-200',
  STAFF: 'bg-slate-100 text-slate-700 border-slate-200',
};

function BrandLogo() {
  return (
    <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" aria-hidden="true">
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

export default function Layout({
  activePage,
  onNavigate,
  user,
  auth,
  authMode,
  authError,
  onOpenAccountSwitcher,
  onLogout,
  toasts,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const closeTimerRef = useRef(null);
  const popoverRef = useRef(null);

  const visibleNav = user
    ? NAV_ITEMS.filter((item) => item.roles.includes(user.role))
    : NAV_ITEMS.filter((item) => item.id === 'dashboard');

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleMouseEnter = () => {
    clearCloseTimer();
    setPopoverOpen(true);
  };

  const handleMouseLeave = () => {
    if (pinnedOpen) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setPopoverOpen(false);
    }, 150);
  };

  const handleTogglePin = () => {
    clearCloseTimer();
    setPinnedOpen((prev) => {
      const next = !prev;
      setPopoverOpen(next);
      return next;
    });
  };

  const closePopover = () => {
    clearCloseTimer();
    setPinnedOpen(false);
    setPopoverOpen(false);
  };

  useEffect(() => {
    if (!popoverOpen) return undefined;
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        closePopover();
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closePopover();
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOpen]);

  useEffect(() => () => clearCloseTimer(), []);

  const handleSelectPage = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const handleIapSignOut = () => {
    closePopover();
    window.location.href = '/_gcp_iap/clear_login_cookie';
  };

  const handleOpenSwitcher = () => {
    closePopover();
    onOpenAccountSwitcher?.();
  };

  const handleLocalLogout = () => {
    closePopover();
    onLogout?.();
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-2 pb-5">
        <div className="flex items-center gap-2.5">
          <BrandLogo />
          <span className="font-semibold text-[15px] text-slate-900 tracking-tight">SME_IAP</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Đóng menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="space-y-1 flex-1" aria-label="Điều hướng chính">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id && !authError;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPage(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Trạng thái tối giản ở đáy Sidebar */}
      <div className="mt-4 pt-3 border-t border-slate-200/80 px-2">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
          <span
            className={`w-2 h-2 rounded-full ${
              authMode === 'iap' ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          <span>{authMode === 'iap' ? 'IAP • ES256 Active' : 'Offline Preview'}</span>
        </div>
      </div>
    </div>
  );

  const displayName = user?.name || 'Chưa xác thực';
  const displayRole = user?.role || (authError?.status ? `HTTP ${authError.status}` : 'GUEST');
  const displayEmail = user?.email || auth?.email || 'anonymous';

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <aside className="hidden lg:flex flex-col w-56 shrink-0 bg-white border-r border-slate-200/80 px-3 py-4 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-56 max-w-[80vw] bg-white border-r border-slate-200/80 px-3 py-4 h-full shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
              aria-label="Mở menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-base font-semibold text-slate-900 truncate">
              {authError ? `Lỗi truy cập (${authError.status})` : currentNav.label}
            </h1>
          </div>

          {/* Điểm neo tài khoản duy nhất: Avatar + Popover */}
          <div
            ref={popoverRef}
            className="relative"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <button
              type="button"
              onClick={handleTogglePin}
              aria-haspopup="menu"
              aria-expanded={popoverOpen}
              className="flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-lg hover:bg-slate-100 transition-colors text-left"
            >
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                {user ? getInitials(user.name) : '?'}
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-sm font-semibold text-slate-900">{displayName}</div>
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  {displayRole}
                </div>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  popoverOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {popoverOpen && (
              <div className="absolute right-0 top-full pt-2 z-50">
                <div
                  role="menu"
                  className="w-72 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden"
                >
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {displayName}
                        </div>
                        <div className="font-mono text-xs text-slate-500 truncate mt-0.5">
                          {displayEmail}
                        </div>
                      </div>
                      {user && (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                            ROLE_BADGE_STYLES[user.role] || ROLE_BADGE_STYLES.STAFF
                          }`}
                        >
                          {user.role}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                      <span className="truncate">{user?.department || 'Chưa phân phòng ban'}</span>
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium shrink-0 ${
                          authMode === 'iap' ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            authMode === 'iap' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {authMode === 'iap' ? 'ES256 Verified' : 'Offline Preview'}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-slate-200/80 p-1.5 space-y-0.5">
                    {authMode === 'iap' ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleIapSignOut}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>Đổi tài khoản / Đăng xuất</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleOpenSwitcher}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                          <span>Đổi tài khoản</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLocalLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5 shrink-0" />
                          <span>Đăng xuất</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16">
          {children}
        </main>
      </div>

      {/* Toast Notifications */}
      <div
        className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2 px-3.5 py-2.5 rounded-xl border shadow-md text-sm font-medium ${
              t.type === 'error'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-white text-slate-900 border-slate-200'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
