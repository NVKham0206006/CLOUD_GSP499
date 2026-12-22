import { ArrowLeft, ShieldAlert, ShieldBan } from 'lucide-react';

export default function AccessErrorView({ error, canGoHome = false, onGoHome }) {
  const is401 = error?.status === 401;
  const Icon = is401 ? ShieldAlert : ShieldBan;

  return (
    <div className="max-w-lg mx-auto my-12 bg-white dark:bg-slate-900 border border-[#FECDD3] dark:border-rose-800/80 rounded-2xl p-8 text-center shadow-xs space-y-5">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FFF1F2] dark:bg-rose-950/60 text-[#BE123C] dark:text-rose-400 border border-[#FECDD3] dark:border-rose-800 flex items-center justify-center">
        <Icon className="w-7 h-7" />
      </div>

      <div className="space-y-2">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          {is401
            ? 'Xác thực thất bại — Truy cập bị chặn'
            : 'Không có quyền truy cập nội bộ'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {is401
            ? 'Hệ thống phát hiện yêu cầu thiếu hoặc sai chữ ký mật mã JWT ES256 từ Google Cloud IAP. Mọi header giả mạo danh tính đều bị từ chối ở tầng ứng dụng.'
            : 'Email đã vượt qua cổng đăng nhập Google nhưng chưa được Quản trị viên cấp quyền trong SME_IAP, hoặc tài khoản đã bị khóa (Offboarded).'}
        </p>
      </div>

      <div>
        <span className="inline-block font-mono text-xs font-semibold px-3 py-1 rounded-full bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
          {is401 ? 'HTTP 401 · UNAUTHORIZED' : 'HTTP 403 · FORBIDDEN'}
        </span>
      </div>

      {is401 && (
        <div className="text-left rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <strong className="text-slate-900 dark:text-white">Cơ chế phòng thủ tầng ứng dụng (JWT ES256):</strong>{' '}
          SME_IAP bắt buộc kiểm tra chữ ký mật mã <code className="font-mono">x-goog-iap-jwt-assertion</code> bằng khóa công khai Google và <code className="font-mono">IAP_AUDIENCE</code> — không tin cậy header thô.
        </div>
      )}

      {!is401 && canGoHome && onGoHome && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay về Tổng quan
          </button>
        </div>
      )}
    </div>
  );
}
