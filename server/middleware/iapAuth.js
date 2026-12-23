import { OAuth2Client } from 'google-auth-library';
import { addAuditLog } from '../data/store.js';

const oauthClient = new OAuth2Client();
const IAP_ISSUERS = ['https://cloud.google.com/iap'];
const KEY_CACHE_TTL_MS = 60 * 60 * 1000;

let cachedIapPubkeys = null;
let cachedAt = 0;

const UNAUTHORIZED_RESPONSE = {
  error: 'UNAUTHORIZED',
  code: 401,
  message: 'Thiếu hoặc sai chữ ký mật mã JWT ES256 từ Google IAP.',
};

export function getAuthMode() {
  return (process.env.AUTH_MODE || 'local').trim().toLowerCase() === 'iap' ? 'iap' : 'local';
}

export function getCloudMeta() {
  const audience = (process.env.IAP_AUDIENCE || '').trim();
  const match = audience.match(/\/locations\/([^/]+)\/services\/([^/]+)/);
  const region =
    match?.[1] ||
    (process.env.REGION || '').trim() ||
    'us-central1';
  const serviceName =
    match?.[2] ||
    (process.env.K_SERVICE || '').trim() ||
    (process.env.SERVICE_NAME || '').trim() ||
    'user-auth-lab';

  return { serviceName, region };
}

export function noCacheMiddleware(_req, res, next) {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
}

function decodeJwtHeader(jwtAssertion) {
  try {
    const parts = jwtAssertion.split('.');
    if (parts.length < 2) return {};
    const json = Buffer.from(parts[0], 'base64url').toString('utf8');
    return JSON.parse(json) || {};
  } catch {
    return {};
  }
}

export async function fetchIapPublicKeys(forceRefresh = false) {
  const isFresh = cachedIapPubkeys && Date.now() - cachedAt < KEY_CACHE_TTL_MS;
  if (!forceRefresh && isFresh) {
    return cachedIapPubkeys;
  }
  const { pubkeys } = await oauthClient.getIapPublicKeys();
  cachedIapPubkeys = pubkeys;
  cachedAt = Date.now();
  return cachedIapPubkeys;
}

export async function verifyIapJwt(jwtAssertion, audience = process.env.IAP_AUDIENCE) {
  if (!jwtAssertion || typeof jwtAssertion !== 'string') {
    throw new Error('Thiếu header x-goog-iap-jwt-assertion.');
  }
  if (!audience) {
    throw new Error('Chưa cấu hình biến môi trường IAP_AUDIENCE.');
  }

  const header = decodeJwtHeader(jwtAssertion);
  const kid = typeof header.kid === 'string' ? header.kid : null;

  let pubkeys = await fetchIapPublicKeys(false);
  if (kid && !pubkeys[kid]) {
    // Tự động làm mới bộ khóa công khai khi Google xoay vòng khóa (kid key rotation)
    pubkeys = await fetchIapPublicKeys(true);
  }

  const ticket = await oauthClient.verifySignedJwtWithCertsAsync(
    jwtAssertion,
    pubkeys,
    audience,
    IAP_ISSUERS
  );
  const payload = ticket.getPayload();
  if (!payload?.email) {
    throw new Error('Payload JWT hợp lệ nhưng thiếu trường email.');
  }
  return { payload, kid };
}

function stripGooglePrefix(rawEmail) {
  if (!rawEmail || typeof rawEmail !== 'string') return '';
  return rawEmail.replace(/^accounts\.google\.com:/i, '').trim().toLowerCase();
}

export async function iapAuth(req, res, next) {
  req.unverifiedHeaders = {
    email: req.get('x-goog-authenticated-user-email') || null,
    id: req.get('x-goog-authenticated-user-id') || null,
  };

  const authMode = getAuthMode();

  if (authMode === 'iap') {
    const jwtAssertion = req.get('x-goog-iap-jwt-assertion');

    // Dấu hiệu Spoofing 1: gửi header thô Cấp 2 nhưng thiếu chữ ký JWT ES256 Cấp 3
    if (req.unverifiedHeaders.email && !jwtAssertion) {
      addAuditLog({
        event: 'SPOOFING_DETECTED',
        email: req.unverifiedHeaders.email,
        role: 'UNKNOWN',
        action: `${req.method} ${req.originalUrl}`,
        result: 'Blocked 401 (Spoofing)',
        detail:
          'Phát hiện giả mạo header X-Goog-Authenticated-User-Email nhưng thiếu x-goog-iap-jwt-assertion.',
      });
      return res.status(401).json({
        error: 'SPOOFING_DETECTED',
        code: 401,
        message: 'Phát hiện giả mạo header danh tính: thiếu chữ ký JWT ES256 từ Google IAP.',
      });
    }

    try {
      const { payload, kid } = await verifyIapJwt(jwtAssertion, process.env.IAP_AUDIENCE);

      // Dấu hiệu Spoofing 2: header thô Cấp 2 không khớp với email trong JWT ES256 Cấp 3
      const rawHeaderEmail = stripGooglePrefix(req.unverifiedHeaders.email);
      if (rawHeaderEmail && rawHeaderEmail !== payload.email.trim().toLowerCase()) {
        addAuditLog({
          event: 'SPOOFING_DETECTED',
          email: payload.email,
          role: 'UNKNOWN',
          action: `${req.method} ${req.originalUrl}`,
          result: 'Blocked 401 (Spoofing)',
          detail: `Header thô (${rawHeaderEmail}) không khớp email trong JWT ES256 (${payload.email}).`,
        });
        return res.status(401).json({
          error: 'SPOOFING_DETECTED',
          code: 401,
          message: 'Phát hiện giả mạo danh tính: header thô không khớp email trong chữ ký JWT ES256.',
        });
      }

      req.auth = {
        email: payload.email,
        sub: payload.sub,
        kid,
        iss: payload.iss || IAP_ISSUERS[0],
        iat: payload.iat ?? null,
        exp: payload.exp ?? null,
        aud: payload.aud,
        verified: true,
        alg: 'ES256',
        mode: 'iap',
      };
      return next();
    } catch (err) {
      addAuditLog({
        email: req.unverifiedHeaders.email || 'anonymous',
        role: 'UNKNOWN',
        action: `${req.method} ${req.originalUrl}`,
        result: 'Blocked 401',
        detail: `Xác minh JWT ES256 từ Google IAP thất bại: ${err.message}`,
      });
      return res.status(401).json(UNAUTHORIZED_RESPONSE);
    }
  }

  // Local dev simulation mode: fail-closed when x-dev-email is missing, then delegate RBAC to rbacAuth
  const email = (req.get('x-dev-email') || '').trim().toLowerCase();
  if (!email) {
    addAuditLog({
      email: 'anonymous',
      role: 'UNKNOWN',
      action: `${req.method} ${req.originalUrl}`,
      result: 'Blocked 401',
      detail: 'Chưa xác thực phiên đăng nhập (thiếu header x-dev-email).',
    });
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      code: 401,
      message: 'Chưa xác thực phiên đăng nhập.',
    });
  }

  req.auth = {
    email,
    sub: `local-sim-${email}`,
    kid: 'local-sim',
    iss: 'LOCAL_DEV_MODE',
    iat: Math.floor(Date.now() / 1000),
    exp: null,
    aud: 'LOCAL_DEV_MODE',
    verified: true,
    alg: 'ES256 (Local Sim)',
    mode: 'local',
  };
  return next();
}
