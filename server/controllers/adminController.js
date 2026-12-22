import store, {
  addAuditLog,
  nextUserId,
  persistStore,
  resetDemoData,
} from '../data/store.js';

const VALID_ROLES = ['ADMIN', 'MANAGER', 'STAFF'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function listUsers(_req, res) {
  return res.json({ users: store.users });
}

export function createUser(req, res) {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const department = typeof req.body?.department === 'string' ? req.body.department.trim() : '';
  const role = typeof req.body?.role === 'string' ? req.body.role.trim().toUpperCase() : '';

  if (!name || !department) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: 'Họ tên và phòng ban không được để trống.',
    });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: 'Định dạng email không hợp lệ.',
    });
  }

  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: 'Vai trò phải là ADMIN, MANAGER hoặc STAFF.',
    });
  }

  if (store.users.some((u) => u.email.toLowerCase() === email)) {
    return res.status(409).json({
      error: 'CONFLICT',
      code: 409,
      message: `Email ${email} đã tồn tại trong hệ thống.`,
    });
  }

  const created = {
    id: nextUserId(),
    name,
    email,
    department,
    role,
    status: 'ACTIVE',
  };

  store.users.push(created);
  persistStore();
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: 'POST /api/admin/users',
    result: 'Success',
    detail: `Thêm nhân sự mới ${created.email} (role=${created.role}).`,
  });

  return res.status(201).json({ user: created });
}

export function toggleUserStatus(req, res) {
  const target = store.users.find((u) => u.id === req.params.id);
  if (!target) {
    return res.status(404).json({
      error: 'NOT_FOUND',
      code: 404,
      message: 'Không tìm thấy nhân sự.',
    });
  }

  if (target.email.toLowerCase() === req.user.email.toLowerCase()) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: 'Không thể tự khóa hoặc tự thay đổi vai trò của tài khoản quản trị đang đăng nhập.',
    });
  }

  target.status = target.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
  persistStore();
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: `PATCH /api/admin/users/${target.id}/status`,
    result: 'Success',
    detail: `Đổi trạng thái ${target.email} -> ${target.status}.`,
  });

  return res.json({ user: target });
}

export function updateUserRole(req, res) {
  const role = typeof req.body?.role === 'string' ? req.body.role.trim().toUpperCase() : '';
  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: 'Vai trò phải là ADMIN, MANAGER hoặc STAFF.',
    });
  }

  const target = store.users.find((u) => u.id === req.params.id);
  if (!target) {
    return res.status(404).json({
      error: 'NOT_FOUND',
      code: 404,
      message: 'Không tìm thấy nhân sự.',
    });
  }

  if (target.email.toLowerCase() === req.user.email.toLowerCase()) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: 'Không thể tự khóa hoặc tự thay đổi vai trò của tài khoản quản trị đang đăng nhập.',
    });
  }

  const previousRole = target.role;
  target.role = role;
  persistStore();
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: `PATCH /api/admin/users/${target.id}/role`,
    result: 'Success',
    detail: `Đổi vai trò ${target.email}: ${previousRole} -> ${role}.`,
  });

  return res.json({ user: target });
}

export function resetDemo(req, res) {
  resetDemoData(process.env.BOOTSTRAP_ADMIN_EMAIL);
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: 'POST /api/admin/reset-demo',
    result: 'Success',
    detail: 'Khôi phục dữ liệu mẫu mặc định.',
  });
  return res.json({
    reset: true,
    usersCount: store.users.length,
    documentsCount: store.documents.length,
    requestsCount: store.requests.length,
  });
}
