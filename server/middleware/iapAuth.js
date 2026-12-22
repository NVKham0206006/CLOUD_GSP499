import { OAuth2Client } from 'google-auth-library';
import { addAuditLog } from '../data/store.js';

const oauthClient = new OAuth2Client();
const IAP_ISSUERS = ['https://cloud.google.com/iap'];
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

export async function verifyIapJwt(jwtAssertion, audience = process.env.IAP_AUDIENCE) {
  if (!jwtAssertion || typeof jwtAssertion !== 'string') {
    throw new Error('Thiếu header x-goog-iap-jwt-assertion.');
  }
  if (!audience) {
    throw new Error('Chưa cấu hình biến môi trường IAP_AUDIENCE.');
  }

  const { pubkeys } = await oauthClient.getIapPublicKeys();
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
  return payload;
}

export async function iapAuth(req, res, next) {
  req.unverifiedHeaders = {
    email: req.get('x-goog-authenticated-user-email') || null,
    id: req.get('x-goog-authenticated-user-id') || null,
  };

  const authMode = getAuthMode();

  if (authMode === 'iap') {
    const jwtAssertion = req.get('x-goog-iap-jwt-assertion');
    try {
      const payload = await verifyIapJwt(jwtAssertion, process.env.IAP_AUDIENCE);
      req.auth = {
        email: payload.email,
        sub: payload.sub,
        verified: true,
        alg: 'ES256',
        aud: payload.aud,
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
    verified: true,
    alg: 'ES256 (Local Sim)',
    aud: 'LOCAL_DEV_MODE',
    mode: 'local',
  };
  return next();
}
