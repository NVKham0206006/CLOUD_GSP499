import store, { addAuditLog } from '../data/store.js';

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
