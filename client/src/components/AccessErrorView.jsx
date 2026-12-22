import { ArrowLeft, ArrowLeftRight, LogOut, ShieldAlert, ShieldBan } from 'lucide-react';

export default function AccessErrorView({
  error,
  authMode,
  canGoHome = false,
  onGoHome,
  onOpenAccountSwitcher,
  onLogout,
}) {
  const is401 = error?.status === 401;
  const Icon = is401 ? ShieldAlert : ShieldBan;

  const handleIapSignOut = () => {
    window.location.href = '/_gcp_iap/clear_login_cookie';
  };

  return (
    <div className="max-w-lg mx-auto my-12 bg-white border border-rose-200 rounded-xl p-8 text-center shadow-xs space-y-5">
      <div className="mx-auto w-12 h-12 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center">
        <Icon className="w-6 h-6" />
      </div>

      <div className="space-y-2">
        <h1 className="text-lg font-semibold text-slate-900">
          {is401
            ? 'Xác thực thất bại — Truy cập bị chặn'
            : 'Không có quyền truy cập nội bộ'}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {is401
            ? 'Hệ thống phát hiện yêu cầu thiếu hoặc sai chữ ký mật mã JWT ES256 từ Google Cloud IAP. Mọi header giả mạo danh tính đều bị từ chối ở tầng ứng dụng.'
            : 'Tài khoản Google của bạn chưa được Quản trị viên cấp quyền trong SME_IAP hoặc đã bị khóa truy cập (Offboarded) theo chính sách Zero-Trust.'}
        </p>
      </div>

      <div>
        <span className="inline-block font-mono text-xs font-semibold px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
          {is401 ? 'HTTP 401 · UNAUTHORIZED' : 'HTTP 403 · FORBIDDEN'}
        </span>
      </div>

      {is401 && (
        <div className="text-left rounded-lg bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 leading-relaxed">
          <strong className="text-slate-900">Cơ chế phòng thủ tầng ứng dụng (JWT ES256):</strong>{' '}
          SME_IAP bắt buộc kiểm tra chữ ký mật mã <code className="font-mono">x-goog-iap-jwt-assertion</code> bằng khóa công khai Google và <code className="font-mono">IAP_AUDIENCE</code>.
        </div>
      )}

      {!is401 && (
        <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
          {authMode === 'iap' ? (
            <button
              type="button"
              onClick={handleIapSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Đổi tài khoản / Đăng xuất
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenAccountSwitcher}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" />
                Đổi tài khoản
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </button>
            </>
          )}

          {canGoHome && onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay về Tổng quan
            </button>
          )}
        </div>
      )}
    </div>
  );
}
