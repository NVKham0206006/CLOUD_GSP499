import { useState } from 'react';
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Users,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { getInitials } from '../lib/api';

export const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Tổng quan & Công việc',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'MANAGER', 'STAFF'],
  },
  {
    id: 'admin',
    label: 'Quản trị nhân sự',
    icon: Users,
    roles: ['ADMIN'],
  },
  {
    id: 'security',
    label: 'Trung tâm Bảo mật',
    icon: ShieldCheck,
    roles: ['ADMIN', 'MANAGER', 'STAFF'],
  },
  {
    id: 'audit',
    label: 'Nhật ký kiểm toán',
    icon: FileText,
    roles: ['ADMIN', 'MANAGER'],
  },
];

function BrandLogo() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="w-8 h-8 shrink-0"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#1D4ED8" />
      <path
        d="M16 6.5L23.5 9.6V15.4C23.5 20.1 20.3 24.1 16 25.5C11.7 24.1 8.5 20.1 8.5 15.4V9.6L16 6.5Z"
        fill="#EFF6FF"
        fillOpacity="0.18"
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

const ROLE_BADGE_STYLES = {
  ADMIN: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  MANAGER: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  STAFF: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export default function Layout({
  activePage,
  onNavigate,
  user,
  auth,
  authMode,
  authError,
  theme,
  onToggleTheme,
  onNotify,
  toasts,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = user
    ? NAV_ITEMS.filter((item) => item.roles.includes(user.role))
    : NAV_ITEMS.filter((item) => item.id === 'dashboard');

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  const handleSelectPage = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-2 pt-1 pb-5">
        <div className="flex items-center gap-2.5">
          <BrandLogo />
          <div className="leading-tight">
            <div className="font-semibold text-[15px] text-slate-900 dark:text-white tracking-tight">
              SME_IAP
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Zero-Trust Enterprise Workspace
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Đóng menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        Điều hướng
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
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors text-left ${
                isActive
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
          <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center justify-center font-semibold text-xs shrink-0">
            {user ? getInitials(user.name) : '?'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {user ? user.name : 'Chưa xác thực'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {user ? user.department : authError ? `HTTP ${authError.status}` : 'Đang tải...'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const iapBadge =
    authError?.status === 401
      ? {
          label: 'IAP • Chữ ký không hợp lệ',
          cls: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
        }
      : authError?.status === 403 && !user
        ? {
            label: 'Tài khoản đã bị khóa',
            cls: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
          }
        : authMode === 'iap'
          ? {
              label: 'IAP • ES256 Verified',
              cls: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
            }
          : {
              label: 'Local Sim • ES256',
              cls: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
            };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop fixed 240px Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 px-3 py-4 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-60 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 px-3 py-4 h-full shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Right Column: Topbar + Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
              <span>SME_IAP</span>
              <span className="mx-2 text-slate-300 dark:text-slate-600">/</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {authError ? `Lỗi truy cập (${authError.status})` : currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap justify-end">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${iapBadge.cls}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {iapBadge.label}
            </span>

            {user && (
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                  ROLE_BADGE_STYLES[user.role] || ROLE_BADGE_STYLES.STAFF
                }`}
              >
                {user.role}
              </span>
            )}

            <span className="hidden sm:inline-block font-mono text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700">
              {user?.email || auth?.email || 'chưa xác thực'}
            </span>

            <button
              type="button"
              onClick={() => {
                if (authMode === 'iap') {
                  window.location.href = '/_gcp_iap/clear_login_cookie';
                } else {
                  onNotify?.('Đang ở chế độ Local: hãy đổi tài khoản hoặc vai trò ở thanh Dev Mode phía dưới.');
                }
              }}
              title="Đăng xuất / Đổi tài khoản Google"
              className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Đăng xuất / Đổi tài khoản</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Đổi giao diện sáng tối"
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24">
          {children}
        </main>
      </div>

      {/* Toast Notifications (Top Right) */}
      <div
        className="fixed top-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium transition-all ${
              t.type === 'error'
                ? 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
                : 'bg-white text-slate-900 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#BE123C] dark:text-rose-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#047857] dark:text-emerald-400" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
