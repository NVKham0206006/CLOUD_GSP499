import { addAuditLog } from '../data/store.js';
import { getAuthMode, getCloudMeta, verifyIapJwt } from '../middleware/iapAuth.js';

export function inspectSecurity(req, res) {
  return res.json({
    authMode: getAuthMode(),
    cloudMeta: getCloudMeta(),
    unverifiedHeaders: req.unverifiedHeaders,
    verifiedJwt: {
      ...req.auth,
      googleSub: req.user?.googleSub ?? null,
      identityBinding: req.identityBinding || 'LOCAL_SIM',
    },
    googleSub: req.user?.googleSub ?? null,
    identityBinding: req.identityBinding || 'LOCAL_SIM',
    iapAudienceConfigured: Boolean(process.env.IAP_AUDIENCE),
  });
}

export async function testSpoof(_req, res) {
  const spoofedHeaderEmail = 'accounts.google.com:fake-ceo@evil.com';
  const forgedJwt =
    'eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImZha2UtY2VvQGV2aWwuY29tIn0.INVALID_SIG';
  const { serviceName, region } = getCloudMeta();
  const effectiveAudience =
    (process.env.IAP_AUDIENCE || '').trim() ||
    `/projects/000000000000/locations/${region}/services/${serviceName}`;

  const cases = [
    {
      name: 'Kịch bản 1: Giả mạo header thô (thiếu JWT ES256)',
      jwt: null,
    },
    {
      name: 'Kịch bản 2: Gửi chuỗi JWT ES256 giả mạo chữ ký (INVALID_SIG)',
      jwt: forgedJwt,
    },
  ];

  const testedCases = [];
  for (const item of cases) {
    try {
      await verifyIapJwt(item.jwt, effectiveAudience);
      return res.status(500).json({
        error: 'UNEXPECTED_PASS',
        code: 500,
        message: `Lỗi bất thường: ${item.name} không bị chặn.`,
      });
    } catch (err) {
      testedCases.push({
        case: item.name,
        blocked: true,
        reason: err.message,
      });
    }
  }

  const combinedReason = testedCases.map((c) => c.reason).join(' | ');
  addAuditLog({
    email: spoofedHeaderEmail,
    role: 'UNKNOWN',
    action: 'POST /api/security/test-spoof',
    result: 'Blocked 401',
    detail: `Chặn thành công 2/2 kịch bản giả mạo (${spoofedHeaderEmail}): ${combinedReason}`,
  });

  return res.status(401).json({
    error: 'UNAUTHORIZED',
    code: 401,
    blocked: true,
    spoofedHeaders: {
      'X-Goog-Authenticated-User-Email': spoofedHeaderEmail,
      'X-Goog-IAP-JWT-Assertion (Case 1)': null,
      'X-Goog-IAP-JWT-Assertion (Case 2)': forgedJwt,
    },
    reason: combinedReason,
    testedCases,
    comparison: {
      layer2HeaderOnly: {
        status: 'BYPASSED',
        identity: 'fake-ceo@evil.com',
        note: 'Header thô bị giả mạo nếu tắt IAP',
      },
      layer3JwtVerified: {
        status: 'BLOCKED_401',
        blockedScenarios: testedCases.length,
        totalScenarios: cases.length,
        note: 'Chặn cứng thiếu JWT và chữ ký sai ES256',
      },
    },
    message:
      'Đã chặn thành công tấn công giả mạo Header và chữ ký JWT! Hệ thống bảo mật Zero-Trust IAP không tin cậy header thô X-Goog-Authenticated-User-Email mà bắt buộc xác minh chữ ký mật mã JWT ES256 từ Google Cloud IAP.',
  });
}
