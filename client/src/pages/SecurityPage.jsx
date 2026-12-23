import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { api } from '../lib/api';

const AUDIT_FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'Success', label: 'Success' },
  { value: 'Denied', label: 'Denied 403' },
  { value: 'Blocked', label: 'Blocked 401' },
];

const ROLE_BADGE_STYLES = {
  ADMIN: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  MANAGER: 'bg-sky-50 text-sky-700 border-sky-200',
  STAFF: 'bg-slate-100 text-slate-700 border-slate-200',
};

function ResultBadge({ result }) {
  if (result?.startsWith('Success')) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 whitespace-nowrap">
        {result}
      </span>
    );
  }
  if (result?.startsWith('Denied')) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200 whitespace-nowrap">
        {result}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border bg-rose-50 text-rose-700 border-rose-200 whitespace-nowrap">
      {result || 'Blocked 401'}
    </span>
  );
}

function formatTimestamp(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function formatUnixTime(unixSec) {
  if (typeof unixSec !== 'number' || !Number.isFinite(unixSec)) return '—';
  const d = new Date(unixSec * 1000);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export default function SecurityPage({ user, cloudMeta, onNotify, onAuthError }) {
  const [activeTab, setActiveTab] = useState('audit'); // 'audit' | 'iap'

  // Tab 1: Audit logs state
  const [filter, setFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logsError, setLogsError] = useState('');

  // Tab 2: Zero-Trust & IAP state
  const [inspect, setInspect] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState('');
  const [showRawJson, setShowRawJson] = useState(false);
  const [testingSpoof, setTestingSpoof] = useState(false);
  const [spoofResult, setSpoofResult] = useState(null);

  // Cloud IAM command accordion (closed by default)
  const [iamOpen, setIamOpen] = useState(false);
  const [iamTab, setIamTab] = useState('grant');
  const [iamEmail, setIamEmail] = useState(user?.email || 'an.nguyen@novasme.vn');

  const fetchLogs = useCallback(
    async (activeFilter, showToast = false) => {
      if (showToast) setRefreshing(true);
      else setLogsLoading(true);
      setLogsError('');
      try {
        const res = await api.getAuditLogs(activeFilter);
        setLogs(res.auditLogs || []);
        if (showToast) onNotify('Đã làm mới nhật ký.');
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          onAuthError(err);
        } else {
          setLogsError(err.message || 'Không thể tải nhật ký kiểm toán.');
        }
      } finally {
        setLogsLoading(false);
        setRefreshing(false);
      }
    },
    [onAuthError, onNotify]
  );

  useEffect(() => {
    if (activeTab === 'audit') {
      fetchLogs(filter, false);
    }
  }, [activeTab, filter, fetchLogs]);

  useEffect(() => {
    if (activeTab !== 'iap') return undefined;
    let cancelled = false;
    const loadInspect = async () => {
      setInspectLoading(true);
      setInspectError('');
      try {
        const res = await api.getSecurityInspect();
        if (!cancelled) setInspect(res);
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401 || err.status === 403) {
          onAuthError(err);
        } else {
          setInspectError(err.message || 'Không thể tải thông tin xác thực IAP.');
        }
      } finally {
        if (!cancelled) setInspectLoading(false);
      }
    };
    loadInspect();
    return () => {
      cancelled = true;
    };
  }, [activeTab, user?.email, onAuthError]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleLogs = normalizedSearch
    ? logs.filter(
        (entry) =>
          (entry.email || '').toLowerCase().includes(normalizedSearch) ||
          (entry.role || '').toLowerCase().includes(normalizedSearch) ||
          (entry.action || '').toLowerCase().includes(normalizedSearch) ||
          (entry.detail || '').toLowerCase().includes(normalizedSearch)
      )
    : logs;

  const handleExportCsv = () => {
    if (visibleLogs.length === 0) {
      onNotify('Không có dữ liệu để xuất CSV.', 'error');
      return;
    }
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = ['ID', 'Thời gian', 'Email', 'Vai trò', 'Hành động', 'Kết quả', 'Chi tiết'];
    const rows = visibleLogs.map((e) =>
      [e.id, e.timestamp, e.email, e.role, e.action, e.result, e.detail].map(escapeCell).join(',')
    );
    const csvContent = `\uFEFF${[header.map(escapeCell).join(','), ...rows].join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sme-iap-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Đã xuất ${visibleLogs.length} bản ghi CSV.`);
  };

  const handleTestSpoof = async () => {
    setTestingSpoof(true);
    try {
      const res = await api.testSpoof();
      setSpoofResult({ HTTP: 200, reason: 'UNEXPECTED_PASS', testedCases: [JSON.stringify(res)] });
    } catch (err) {
      const cases = (err.data?.testedCases || []).map(
        (tc, idx) => `#${idx + 1} [Blocked 401] ${tc.reason}`
      );
      setSpoofResult({
        HTTP: err.status || 401,
        reason: err.data?.reason || err.message,
        testedCases: cases,
        comparison: err.data?.comparison || null,
      });
      onNotify('Đã chặn giả mạo (HTTP 401) và ghi nhận Nhật ký.');
    } finally {
      setTestingSpoof(false);
    }
  };

  const serviceName = inspect?.cloudMeta?.serviceName || cloudMeta?.serviceName || 'user-auth-lab';
  const region = inspect?.cloudMeta?.region || cloudMeta?.region || 'us-central1';
  const cleanIamEmail = iamEmail.trim() || user?.email || 'an.nguyen@novasme.vn';
  const gcloudCommand =
    iamTab === 'grant'
      ? `gcloud iap web add-iam-policy-binding \\\n  --resource-type=cloud-run \\\n  --service=${serviceName} \\\n  --region=${region} \\\n  --member="user:${cleanIamEmail}" \\\n  --role="roles/iap.httpsResourceAccessor"`
      : `gcloud iap web remove-iam-policy-binding \\\n  --resource-type=cloud-run \\\n  --service=${serviceName} \\\n  --region=${region} \\\n  --member="user:${cleanIamEmail}" \\\n  --role="roles/iap.httpsResourceAccessor"`;

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(gcloudCommand);
      onNotify('Đã sao chép lệnh Cloud IAM.');
    } catch {
      onNotify('Không thể sao chép tự động.', 'error');
    }
  };

  const verifiedPayload = {
    alg: inspect?.verifiedJwt?.alg || 'ES256',
    email: inspect?.verifiedJwt?.email || null,
    sub: inspect?.verifiedJwt?.sub || null,
    googleSub: inspect?.googleSub ?? inspect?.verifiedJwt?.googleSub ?? null,
    identityBinding: inspect?.identityBinding || inspect?.verifiedJwt?.identityBinding || 'LOCAL_SIM',
    kid: inspect?.verifiedJwt?.kid || null,
    iss: inspect?.verifiedJwt?.iss || null,
    iat: inspect?.verifiedJwt?.iat ?? null,
    exp: inspect?.verifiedJwt?.exp ?? null,
    aud: inspect?.verifiedJwt?.aud || null,
    mode: inspect?.verifiedJwt?.mode || inspect?.authMode || 'local',
    iapAudienceConfigured: Boolean(inspect?.iapAudienceConfigured),
  };

  const isBound =
    verifiedPayload.identityBinding === 'VERIFIED' ||
    verifiedPayload.identityBinding === 'BOUND_NOW';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">Bảo mật</h2>

        <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200/80">
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTab === 'audit'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Nhật ký kiểm toán
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('iap')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeTab === 'iap'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Zero-Trust &amp; IAP
          </button>
        </div>
      </div>

      {/* TAB 1: Nhật ký kiểm toán */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          {logsError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm">
              {logsError}
            </div>
          )}

          <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {AUDIT_FILTERS.map((chip) => {
                  const pressed = filter === chip.value;
                  return (
                    <button
                      key={chip.value || 'all'}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => setFilter(chip.value)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        pressed
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative w-52">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm email, hành động..."
                    aria-label="Tìm kiếm nhật ký"
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  Xuất CSV
                </button>

                <button
                  type="button"
                  disabled={refreshing}
                  onClick={() => fetchLogs(filter, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Làm mới
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              {logsLoading ? (
                <div className="p-8 text-center text-xs text-slate-500">Đang tải...</div>
              ) : visibleLogs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">Không có bản ghi.</div>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80">
                      <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Thời gian</th>
                      <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Email</th>
                      <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Vai trò</th>
                      <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Hành động</th>
                      <th className="text-left font-semibold px-4 py-2.5 whitespace-nowrap">Kết quả</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {visibleLogs.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {formatTimestamp(entry.timestamp)}
                        </td>
                        <td
                          className="px-4 py-2.5 font-mono text-slate-900 max-w-[200px] truncate"
                          title={entry.email}
                        >
                          {entry.email}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              ROLE_BADGE_STYLES[entry.role] ||
                              'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {entry.role}
                          </span>
                        </td>
                        <td
                          className="px-4 py-2.5 font-mono text-slate-800 max-w-[280px] truncate"
                          title={entry.detail ? `${entry.action} — ${entry.detail}` : entry.action}
                        >
                          {entry.action}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <ResultBadge result={entry.result} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Zero-Trust & IAP */}
      {activeTab === 'iap' && (
        <div className="space-y-5">
          {inspectError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm">
              {inspectError}
            </div>
          )}

          {inspectLoading && !inspect ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="h-52 bg-white border border-slate-200/80 rounded-xl animate-pulse" />
              <div className="h-52 bg-white border border-slate-200/80 rounded-xl animate-pulse" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 items-stretch gap-5">
              {/* Thẻ trái: Tầng biên Cloud · Cấp 2 */}
              <section className="rounded-xl border border-rose-200 bg-white p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Tầng biên Cloud · Cấp 2 (Header thô)</span>
                  </div>
                  <p className="text-xs text-slate-500">Không tin cậy độc lập khi tắt IAP.</p>
                </div>

                <dl className="divide-y divide-slate-100 border border-slate-200/80 rounded-lg text-xs">
                  <div className="px-3.5 py-2.5 flex flex-col gap-0.5">
                    <dt className="font-mono text-slate-500">X-Goog-Authenticated-User-Email</dt>
                    <dd className="font-mono text-slate-900 break-all">
                      {inspect?.unverifiedHeaders?.email || '(trống)'}
                    </dd>
                  </div>
                  <div className="px-3.5 py-2.5 flex flex-col gap-0.5">
                    <dt className="font-mono text-slate-500">X-Goog-Authenticated-User-ID</dt>
                    <dd className="font-mono text-slate-900 break-all">
                      {inspect?.unverifiedHeaders?.id || '(trống)'}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Thẻ phải: Tầng ứng dụng · Cấp 3 */}
              <section className="rounded-xl border border-emerald-200 bg-white p-5 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Tầng ứng dụng · Cấp 3 (JWT ES256)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRawJson((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    {showRawJson ? 'Ẩn JSON gốc' : 'Xem JSON gốc'}
                  </button>
                </div>

                <dl className="divide-y divide-slate-100 border border-slate-200/80 rounded-lg text-xs">
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Thuật toán</dt>
                    <dd className="font-mono font-semibold text-slate-900">{verifiedPayload.alg}</dd>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Email xác thực</dt>
                    <dd className="font-mono text-slate-900 truncate">{verifiedPayload.email || '—'}</dd>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                    <dt className="text-slate-500 shrink-0">Google Sub</dt>
                    <dd className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-slate-900 truncate" title={verifiedPayload.sub || ''}>
                        {verifiedPayload.sub || '—'}
                      </span>
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                          isBound
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {isBound ? 'Đã gắn kết' : 'Local Sim'}
                      </span>
                    </dd>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Key ID (kid)</dt>
                    <dd className="font-mono text-slate-900 truncate">{verifiedPayload.kid || '—'}</dd>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Issuer (iss)</dt>
                    <dd className="font-mono text-slate-900 truncate">{verifiedPayload.iss || '—'}</dd>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Hết hạn (exp)</dt>
                    <dd className="font-mono text-slate-900">{formatUnixTime(verifiedPayload.exp)}</dd>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Audience</dt>
                    <dd className="font-mono text-slate-900 truncate" title={verifiedPayload.aud || ''}>
                      {verifiedPayload.aud || '—'}
                    </dd>
                  </div>
                  <div className="px-3.5 py-2 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Trạng thái xác minh</dt>
                    <dd className="font-semibold text-emerald-700">
                      {verifiedPayload.mode === 'iap' ? 'Đã xác minh ES256' : 'Local Preview'}
                    </dd>
                  </div>
                </dl>

                {showRawJson && (
                  <pre className="bg-[#0F172A] text-[#86EFAC] rounded-lg p-3 text-xs font-mono leading-relaxed overflow-x-auto">
                    {JSON.stringify(verifiedPayload, null, 2)}
                  </pre>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={testingSpoof}
                    onClick={handleTestSpoof}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors disabled:opacity-50"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {testingSpoof ? 'Đang kiểm thử...' : 'Kiểm thử chống giả mạo (401)'}
                  </button>
                </div>
              </section>
            </div>
          )}

          {spoofResult && (
            <section className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  Kết quả đối chiếu chống giả mạo (HTTP {spoofResult.HTTP})
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                  Blocked 401
                </span>
              </div>

              {spoofResult.comparison && (
                <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-slate-200/80">
                      <tr>
                        <td className="px-3.5 py-2.5 font-semibold text-slate-700 whitespace-nowrap">
                          Cấp 2 · Header thô
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-rose-50 text-rose-700 border-rose-200">
                            Bị vượt qua
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600">
                          {spoofResult.comparison.layer2HeaderOnly?.note} (
                          <code className="font-mono text-rose-700">
                            {spoofResult.comparison.layer2HeaderOnly?.identity}
                          </code>
                          )
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-semibold text-slate-700 whitespace-nowrap">
                          Cấp 3 · JWT ES256
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                            Chặn cứng 401
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600">
                          {spoofResult.comparison.layer3JwtVerified?.note} (
                          {spoofResult.comparison.layer3JwtVerified?.blockedScenarios}/
                          {spoofResult.comparison.layer3JwtVerified?.totalScenarios} kịch bản)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              <pre className="bg-[#0F172A] text-[#FCA5A5] rounded-lg p-3.5 text-xs font-mono leading-relaxed overflow-x-auto">
                {JSON.stringify(
                  {
                    HTTP: spoofResult.HTTP,
                    testedCases: spoofResult.testedCases,
                  },
                  null,
                  2
                )}
              </pre>
            </section>
          )}

          {/* Accordion đóng mặc định: Lệnh cấu hình Cloud IAM */}
          <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setIamOpen((prev) => !prev)}
              aria-expanded={iamOpen}
              className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
            >
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Terminal className="w-3.5 h-3.5 text-slate-900" />
                Lệnh cấu hình Cloud IAM
              </span>
              {iamOpen ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {iamOpen && (
              <div className="px-5 pb-4 pt-3 border-t border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setIamTab('grant')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                          iamTab === 'grant' ? 'bg-slate-900 text-white' : 'text-slate-600'
                        }`}
                      >
                        Cấp quyền
                      </button>
                      <button
                        type="button"
                        onClick={() => setIamTab('revoke')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                          iamTab === 'revoke' ? 'bg-rose-600 text-white' : 'text-slate-600'
                        }`}
                      >
                        Thu hồi
                      </button>
                    </div>

                    <input
                      type="email"
                      value={iamEmail}
                      onChange={(e) => setIamEmail(e.target.value)}
                      placeholder="ten.nhanvien@novasme.vn"
                      aria-label="Email áp dụng lệnh IAM"
                      className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-50 border border-slate-200 text-slate-900 w-56 focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyCommand}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Sao chép
                  </button>
                </div>

                <pre className="bg-[#0F172A] text-[#86EFAC] rounded-lg p-3.5 text-xs font-mono leading-relaxed overflow-x-auto">
                  {gcloudCommand}
                </pre>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
