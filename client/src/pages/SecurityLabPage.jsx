import { useEffect, useState } from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';

export default function SecurityLabPage({ user, onNotify, onAuthError }) {
  const [inspect, setInspect] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [testingSpoof, setTestingSpoof] = useState(false);
  const [spoofResult, setSpoofResult] = useState(null);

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
          setError(err.message || 'Không thể tải thông tin xác thực IAP.');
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

  const handleTestSpoof = async () => {
    setTestingSpoof(true);
    try {
      const res = await api.testSpoof();
      setSpoofResult({ status: 200, reason: 'UNEXPECTED_PASS', testedCases: [JSON.stringify(res)] });
    } catch (err) {
      const cases = (err.data?.testedCases || []).map(
        (tc, idx) => `#${idx + 1} [Blocked 401] ${tc.reason}`
      );
      setSpoofResult({
        HTTP: err.status || 401,
        reason: err.data?.reason || err.message,
        testedCases: cases,
      });
      onNotify('Đã chặn giả mạo (HTTP 401) và ghi nhận Nhật ký.');
    } finally {
      setTestingSpoof(false);
    }
  };

  if (loading && !inspect) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="h-48 bg-white border border-slate-200/80 rounded-xl animate-pulse" />
        <div className="h-48 bg-white border border-slate-200/80 rounded-xl animate-pulse" />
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

  const unverifiedEmail = inspect?.unverifiedHeaders?.email || '(trống)';
  const unverifiedId = inspect?.unverifiedHeaders?.id || '(trống)';

  const verifiedPayload = {
    alg: inspect?.verifiedJwt?.alg || 'ES256',
    email: inspect?.verifiedJwt?.email || null,
    sub: inspect?.verifiedJwt?.sub || null,
    aud: inspect?.verifiedJwt?.aud || null,
    mode: inspect?.verifiedJwt?.mode || inspect?.authMode || 'local',
    iapAudienceConfigured: Boolean(inspect?.iapAudienceConfigured),
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl border border-rose-200 bg-white p-5 space-y-3 flex flex-col">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Tầng biên Cloud · Cấp 2 (Header thô)</span>
            </div>
            <p className="text-xs text-slate-500">
              Không tin cậy độc lập — có thể bị giả mạo nếu tắt IAP.
            </p>
          </div>
          <pre className="mt-auto bg-[#0F172A] text-[#FCA5A5] rounded-lg p-3.5 text-xs font-mono leading-relaxed overflow-x-auto">
{`x-goog-authenticated-user-email: ${unverifiedEmail}
x-goog-authenticated-user-id:    ${unverifiedId}`}
          </pre>
        </section>

        <section className="rounded-xl border border-emerald-200 bg-white p-5 space-y-3 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Tầng ứng dụng · Cấp 3 (JWT ES256)</span>
            </div>
            <button
              type="button"
              disabled={testingSpoof}
              onClick={handleTestSpoof}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors disabled:opacity-50 shrink-0"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {testingSpoof ? 'Đang kiểm tra...' : 'Test giả mạo (401)'}
            </button>
          </div>

          <pre className="mt-auto bg-[#0F172A] text-[#86EFAC] rounded-lg p-3.5 text-xs font-mono leading-relaxed overflow-x-auto">
            {JSON.stringify(verifiedPayload, null, 2)}
          </pre>
        </section>
      </div>

      {spoofResult && (
        <section className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-2">
          <div className="text-xs font-semibold text-rose-700">
            Kết quả kiểm tra chống giả mạo (HTTP {spoofResult.HTTP})
          </div>
          <pre className="bg-[#0F172A] text-[#FCA5A5] rounded-lg p-3.5 text-xs font-mono leading-relaxed overflow-x-auto">
            {JSON.stringify(spoofResult, null, 2)}
          </pre>
        </section>
      )}
    </div>
  );
}
