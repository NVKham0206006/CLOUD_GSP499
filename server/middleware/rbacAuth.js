import store, { addAuditLog, bindUserGoogleSub } from '../data/store.js';
import { getAuthMode } from './iapAuth.js';

export function rbacAuth(req, res, next) {
  const email = req.auth?.email?.toLowerCase();
  const user = email
    ? store.users.find((u) => u.email.toLowerCase() === email)
    : null;

  if (!user || user.status !== 'ACTIVE') {
    addAuditLog({
      email: req.auth?.email || 'unknown',
      role: user?.role || 'UNREGISTERED',
      action: `${req.method} ${req.originalUrl}`,
      result: 'Denied 403',
      detail: user
        ? `Tài khoản ${user.email} đang ở trạng thái ${user.status} (Offboarded).`
        : 'Email chưa được Admin cấp quyền trong danh bạ nội bộ.',
    });
    return res.status(403).json({
      error: 'FORBIDDEN',
      code: 403,
      message:
        'Email đã qua cổng Google nhưng chưa được Admin cấp quyền nội bộ hoặc đã bị khóa (Offboarded).',
    });
  }

  // Gắn kết định danh bền vững Google sub (TOFU) — chỉ áp dụng khi AUTH_MODE=iap
  if (getAuthMode() === 'iap' && req.auth?.sub) {
    if (!user.googleSub) {
      bindUserGoogleSub(user.id, req.auth.sub);
      req.identityBinding = 'BOUND_NOW';
    } else if (user.googleSub === req.auth.sub) {
      req.identityBinding = 'VERIFIED';
    } else {
      addAuditLog({
        email: req.auth.email,
        role: user.role,
        action: `${req.method} ${req.originalUrl}`,
        result: 'Denied 403 (Sub Mismatch)',
        detail: `Google sub (${req.auth.sub}) không khớp hồ sơ đã gắn kết (${user.googleSub}).`,
      });
      return res.status(403).json({
        error: 'IDENTITY_MISMATCH',
        code: 403,
        message: 'Định danh Google (sub) không khớp với hồ sơ đã gắn kết.',
      });
    }
  } else {
    req.identityBinding = 'LOCAL_SIM';
  }

  req.user = user;
  return next();
}

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      addAuditLog({
        email: req.user?.email || req.auth?.email || 'unknown',
        role: req.user?.role || 'UNKNOWN',
        action: `${req.method} ${req.originalUrl}`,
        result: 'Denied 403',
        detail: `Yêu cầu vai trò [${allowedRoles.join(', ')}], nhưng user có vai trò ${req.user?.role || 'NONE'}.`,
      });
      return res.status(403).json({
        error: 'FORBIDDEN',
        code: 403,
        message: 'Vai trò hiện tại không có quyền thực hiện thao tác này.',
      });
    }
    return next();
  };
}
