import { Router } from 'express';
import store, { addAuditLog, nextRequestId, nextUserId } from '../data/store.js';
import { getAuthMode, getCloudMeta, verifyIapJwt } from '../middleware/iapAuth.js';
import { requireRoles } from '../middleware/rbacAuth.js';

const router = Router();
const VALID_ROLES = ['ADMIN', 'MANAGER', 'STAFF'];
const VALID_DECISIONS = ['Đã duyệt', 'Từ chối'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get('/me', (req, res) => {
  res.json({
    user: req.user,
    auth: req.auth,
    authMode: getAuthMode(),
    cloudMeta: getCloudMeta(),
  });
});

router.get('/dashboard', (req, res) => {
  const isPrivileged = req.user.role === 'ADMIN' || req.user.role === 'MANAGER';

  if (isPrivileged) {
    const pendingCount = store.requests.filter((r) => r.status === 'Chờ duyệt').length;
    const latestReport = store.financialReport[store.financialReport.length - 1];
    const monthlyRevenue = Math.round(latestReport.revenue / 3);
    const monthlyExpense = Math.round(latestReport.expense / 3);

    return res.json({
      company: store.company,
      kpis: {
        monthlyRevenue,
        monthlyExpense,
        pendingRequests: pendingCount,
        grossProfit: monthlyRevenue - monthlyExpense,
      },
      documents: store.documents,
      financialReport: store.financialReport,
      requests: store.requests,
    });
  }

  return res.json({
    company: store.company,
    kpis: null,
    documents: store.documents.filter((d) => d.accessLevel === 'PUBLIC'),
    financialReport: null,
    requests: store.requests,
  });
});

router.get('/documents/:id', (req, res) => {
  const doc = store.documents.find((d) => d.id === req.params.id);
  if (!doc) {
    return res.status(404).json({
      error: 'NOT_FOUND',
      code: 404,
      message: 'Không tìm thấy tài liệu yêu cầu.',
    });
  }

  if (doc.accessLevel === 'CONFIDENTIAL' && req.user.role === 'STAFF') {
    addAuditLog({
      email: req.user.email,
      role: req.user.role,
      action: `GET /api/documents/${doc.id}`,
      result: 'Denied 403',
      detail: `STAFF cố gắng xem tài liệu CONFIDENTIAL (${doc.title}).`,
    });
    return res.status(403).json({
      error: 'FORBIDDEN',
      code: 403,
      message: 'Tài liệu mật (CONFIDENTIAL) chỉ dành cho Ban Giám đốc và Quản lý.',
    });
  }

  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: `GET /api/documents/${doc.id}`,
    result: 'Success',
    detail: `Đọc tài liệu "${doc.title}" (${doc.accessLevel}).`,
  });
  return res.json({ document: doc });
});

router.post('/requests', (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const amount = Number(req.body?.amount);

  if (title.length < 5) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: 'Tiêu đề đề xuất không được để trống và phải có ít nhất 5 ký tự.',
    });
  }

  if (!Number.isInteger(amount) || amount <= 0) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: 'Số tiền đề xuất phải là số nguyên dương lớn hơn 0 (VNĐ).',
    });
  }

  const created = {
    id: nextRequestId(),
    title,
    amount,
    requesterEmail: req.user.email,
    requesterName: req.user.name,
    status: 'Chờ duyệt',
    createdAt: new Date().toISOString(),
  };

  store.requests.unshift(created);
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: 'POST /api/requests',
    result: 'Success',
    detail: `Tạo đề xuất ${created.id}: "${created.title}" (${created.amount.toLocaleString('vi-VN')} VNĐ).`,
  });

  return res.status(201).json({ request: created });
});

router.patch('/requests/:id/decision', requireRoles('ADMIN', 'MANAGER'), (req, res) => {
  const { status } = req.body || {};
  if (!VALID_DECISIONS.includes(status)) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: "Trạng thái duyệt phải là 'Đã duyệt' hoặc 'Từ chối'.",
    });
  }

  const target = store.requests.find((r) => r.id === req.params.id);
  if (!target) {
    return res.status(404).json({
      error: 'NOT_FOUND',
      code: 404,
      message: 'Không tìm thấy đề xuất chi phí.',
    });
  }

  target.status = status;
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: `PATCH /api/requests/${target.id}/decision`,
    result: 'Success',
    detail: `Cập nhật đề xuất ${target.id} -> ${status}.`,
  });

  return res.json({ request: target });
});

router.get('/admin/users', requireRoles('ADMIN'), (_req, res) => {
  res.json({ users: store.users });
});

router.post('/admin/users', requireRoles('ADMIN'), (req, res) => {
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
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: 'POST /api/admin/users',
    result: 'Success',
    detail: `Thêm nhân sự mới ${created.email} (role=${created.role}).`,
  });

  return res.status(201).json({ user: created });
});

router.patch('/admin/users/:id/status', requireRoles('ADMIN'), (req, res) => {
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
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: `PATCH /api/admin/users/${target.id}/status`,
    result: 'Success',
    detail: `Đổi trạng thái ${target.email} -> ${target.status}.`,
  });

  return res.json({ user: target });
});

router.patch('/admin/users/:id/role', requireRoles('ADMIN'), (req, res) => {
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
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: `PATCH /api/admin/users/${target.id}/role`,
    result: 'Success',
    detail: `Đổi vai trò ${target.email}: ${previousRole} -> ${role}.`,
  });

  return res.json({ user: target });
});

router.get('/security/inspect', (req, res) => {
  res.json({
    authMode: getAuthMode(),
    cloudMeta: getCloudMeta(),
    unverifiedHeaders: req.unverifiedHeaders,
    verifiedJwt: req.auth,
    iapAudienceConfigured: Boolean(process.env.IAP_AUDIENCE),
  });
});

router.post('/security/test-spoof', async (_req, res) => {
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
    message:
      'Đã chặn thành công tấn công giả mạo Header và chữ ký JWT! Hệ thống bảo mật Zero-Trust IAP không tin cậy header thô X-Goog-Authenticated-User-Email mà bắt buộc xác minh chữ ký mật mã JWT ES256 từ Google Cloud IAP.',
  });
});

router.get('/audit-logs', requireRoles('ADMIN', 'MANAGER'), (req, res) => {
  const filter = typeof req.query?.filter === 'string' ? req.query.filter.trim().toLowerCase() : '';
  const logs = filter
    ? store.auditLogs.filter((entry) => entry.result.toLowerCase().includes(filter))
    : store.auditLogs;

  res.json({ auditLogs: logs });
});

router.use((_req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    code: 404,
    message: 'Không tìm thấy endpoint API yêu cầu.',
  });
});

export default router;
