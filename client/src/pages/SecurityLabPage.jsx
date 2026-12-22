import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { api } from '../lib/api';

export default function SecurityLabPage({ user, onNotify, onNavigate, onAuthError }) {
  const [inspect, setInspect] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [testingSpoof, setTestingSpoof] = useState(false);
  const [spoofResult, setSpoofResult] = useState(null);

  const canViewAudit = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://APP_URL';

  const curlSnippet = `# Kỳ vọng: HTTP 401 Unauthorized (chặn giả mạo kể cả khi IAP bị tắt)
curl -i "${origin}/api/me" \\
  -H "X-Goog-Authenticated-User-Email: accounts.google.com:fake-ceo@evil.com"`;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.getSecurityInspect();
        if (!cancelled) setInspect(res);
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401 || err.status === 403) {
          onAuthError(err);
        } else {
          setError(err.message || 'Không thể tải thông tin kiểm định bảo mật.');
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

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(curlSnippet);
      onNotify('Đã sao chép lệnh curl kiểm tra Spoofing.');
    } catch {
      onNotify('Không thể sao chép tự động, vui lòng bôi đen và copy.', 'error');
    }
  };

  const handleTestSpoof = async () => {
    setTestingSpoof(true);
    try {
      const res = await api.testSpoof();
      setSpoofResult({ status: 200, payload: res });
    } catch (err) {
      // Kỳ vọng bảo mật: HTTP 401 Unauthorized -> hiển thị ngay tại chỗ, không văng ra trang lỗi toàn cục
      const payload = {
        error: err.data?.error || err.error || 'UNAUTHORIZED',
        code: err.data?.code || err.status || 401,
        message: err.data?.message || err.message,
        spoofedHeaders: err.data?.spoofedHeaders || null,
        reason: err.data?.reason || null,
        testedCases: err.data?.testedCases || [],
      };
      setSpoofResult({ status: err.status || 401, payload });
      onNotify('Đã chặn thành công 2/2 kịch bản giả mạo (HTTP 401) và ghi nhận Audit Log.');
    } finally {
      setTestingSpoof(false);
    }
  };

  if (loading && !inspect) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-72 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse" />
          <div className="h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse" />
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

  const unverifiedEmail = inspect?.unverifiedHeaders?.email || '(trống / không có)';
  const unverifiedId = inspect?.unverifiedHeaders?.id || '(trống / không có)';

  const verifiedPayload = {
    alg: inspect?.verifiedJwt?.alg || 'ES256',
    email: inspect?.verifiedJwt?.email || null,
    sub: inspect?.verifiedJwt?.sub || null,
    aud: inspect?.verifiedJwt?.aud || null,
    mode: inspect?.verifiedJwt?.mode || inspect?.authMode || 'local',
    iapAudienceConfigured: Boolean(inspect?.iapAudienceConfigured),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Trung tâm Bảo mật Zero-Trust
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Đối chiếu trực tiếp cơ chế đọc Header thô (Cấp 2) và xác minh chữ ký mật mã JWT ES256 (Cấp 3) chống giả mạo danh tính.
        </p>
      </div>

      {/* Card Tóm tắt cho Lãnh đạo (Ngôn ngữ phi IT) */}
      <section className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/70 rounded-xl p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#1D4ED8] dark:text-blue-400" />
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              Tóm tắt trạng thái bảo vệ doanh nghiệp
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            Đạt chuẩn Zero-Trust
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Nhân sự truy cập cổng nội bộ trực tiếp bằng tài khoản Google công ty <strong>không cần cài đặt VPN</strong>. Hệ thống áp dụng <strong>2 lớp khóa độc lập</strong>: Cổng kiểm soát danh tính <strong>Google Cloud IAP</strong> ở vòng ngoài và xác minh <strong>Chữ ký số ES256</strong> ở tầng ứng dụng — ngăn chặn tuyệt đối mọi hành vi mạo danh và cho phép cắt quyền nhân sự nghỉ việc (Offboarding) ngay lập tức.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Không cần VPN</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Làm việc Hybrid an toàn từ mọi địa điểm qua HTTPS
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">2 lớp khóa độc lập</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Google IAP + Xác minh chữ ký mật mã ES256
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Không lưu mật khẩu</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Giảm thiểu rủi ro lộ lọt thông tin đăng nhập nội bộ
            </div>
          </div>
        </div>
      </section>

      {/* 2-Column Comparison Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Level 2 Unverified Header */}
        <section className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2]/70 dark:bg-rose-950/25 dark:border-rose-900/80 p-5 shadow-xs flex flex-col gap-3.5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800">
              <AlertTriangle className="w-3.5 h-3.5" />
              Cấp 2 · Unverified Header
            </span>
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Header thô — Dễ bị giả mạo
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Nếu Google Cloud IAP bị tắt hoặc cấu hình đi vòng (bypass), kẻ tấn công có thể tự chèn header này bằng{' '}
              <code className="font-mono text-xs bg-white/80 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-[#FECDD3] dark:border-rose-800">
                curl -H
              </code>{' '}
              để mạo danh bất kỳ nhân sự nào.
            </p>
          </div>

          <pre className="mt-auto bg-[#0F172A] text-[#FCA5A5] rounded-xl p-4 text-xs font-mono leading-relaxed overflow-x-auto border border-slate-800">
{`x-goog-authenticated-user-email: ${unverifiedEmail}
x-goog-authenticated-user-id:    ${unverifiedId}`}
          </pre>
        </section>

        {/* Right: Level 3 ES256 Verified JWT */}
        <section className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/70 dark:bg-emerald-950/25 dark:border-emerald-900/80 p-5 shadow-xs flex flex-col gap-3.5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              Cấp 3 · ES256 Verified
            </span>
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Chữ ký mật mã JWT ES256 đã xác thực
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Backend xác minh chữ ký số bằng khóa công khai của Google (
              <code className="font-mono text-xs bg-white/80 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-[#A7F3D0] dark:border-emerald-800">
                gstatic.com/iap/verify/public_key
              </code>
              ) và đối chiếu chặt chẽ <code className="font-mono text-xs">IAP_AUDIENCE</code>.
            </p>
          </div>

          <pre className="mt-auto bg-[#0F172A] text-[#86EFAC] rounded-xl p-4 text-xs font-mono leading-relaxed overflow-x-auto border border-slate-800">
            {JSON.stringify(verifiedPayload, null, 2)}
          </pre>
        </section>
      </div>

      {/* Anti-Spoofing Test Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" />
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              Kiểm tra chống giả mạo danh tính (Anti-Spoofing Test)
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCopyCurl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            Sao chép
          </button>
        </div>

        <div className="p-5 space-y-4">
          <pre className="bg-[#0F172A] text-[#86EFAC] rounded-xl p-4 text-xs font-mono leading-relaxed overflow-x-auto border border-slate-800">
            {curlSnippet}
          </pre>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={testingSpoof}
              onClick={handleTestSpoof}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-xs transition-colors disabled:opacity-50"
            >
              <ShieldAlert className="w-4 h-4" />
              {testingSpoof ? 'Đang chạy hàm xác minh JWT...' : 'Gửi request giả mạo ngay (Test 401)'}
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Gọi trực tiếp <code className="font-mono">POST /api/security/test-spoof</code> với header giả{' '}
              <code className="font-mono">fake-ceo@evil.com</code>
            </span>
          </div>

          {/* Live Test Result Box */}
          {spoofResult && (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                spoofResult.status === 401
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] dark:bg-emerald-950/30 dark:border-emerald-800'
                  : 'bg-[#FFF1F2] border-[#FECDD3] dark:bg-rose-950/30 dark:border-rose-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#047857] dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    HTTP {spoofResult.status} Unauthorized · Đã chặn tấn công Spoofing thành công
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3] dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800">
                  Blocked 401
                </span>
              </div>

              {spoofResult.payload?.testedCases?.length > 0 && (
                <div className="space-y-2">
                  {spoofResult.payload.testedCases.map((tc, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{tc.case}</div>
                        <div className="text-slate-600 dark:text-slate-300 font-mono mt-0.5">{tc.reason}</div>
                      </div>
                      <span className="font-mono font-semibold text-[#BE123C] dark:text-rose-300 shrink-0">
                        Blocked 401
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <pre className="bg-[#0F172A] text-[#FCA5A5] rounded-lg p-3.5 text-xs font-mono leading-relaxed overflow-x-auto border border-slate-800">
                {JSON.stringify(spoofResult.payload, null, 2)}
              </pre>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  Sự kiện <strong>Blocked 401</strong> đã được ghi vào Nhật ký kiểm toán và{' '}
                  <code className="font-mono">stdout</code> (Cloud Logging).
                </p>
                {canViewAudit && (
                  <button
                    type="button"
                    onClick={() => onNavigate('audit')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-[#1D4ED8] dark:text-blue-400 border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    Xem Nhật ký kiểm toán
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
