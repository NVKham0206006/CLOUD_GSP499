import store, { addAuditLog } from '../data/store.js';

export function getDashboard(req, res) {
  const isPrivileged = req.user.role === 'ADMIN' || req.user.role === 'MANAGER';
  const visibleDocuments = isPrivileged
    ? store.documents
    : store.documents.filter((d) => d.accessLevel === 'PUBLIC');
  const pendingRequests = store.requests.filter((r) => r.status === 'Chờ duyệt').length;
  const approvedRequests = store.requests.filter((r) => r.status === 'Đã duyệt').length;
  const activeUsers = isPrivileged
    ? store.users.filter((u) => u.status === 'ACTIVE').length
    : null;

  return res.json({
    company: store.company,
    stats: {
      pendingRequests,
      approvedRequests,
      allowedDocuments: visibleDocuments.length,
      activeUsers,
    },
    documents: visibleDocuments,
    requests: store.requests,
  });
}

export function getDocumentById(req, res) {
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
}
