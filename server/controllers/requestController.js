import store, { addAuditLog, nextRequestId, persistStore } from '../data/store.js';

const VALID_DECISIONS = ['Đã duyệt', 'Từ chối'];

export function createRequest(req, res) {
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
  persistStore();
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: 'POST /api/requests',
    result: 'Success',
    detail: `Tạo đề xuất ${created.id}: "${created.title}" (${created.amount.toLocaleString('vi-VN')} VNĐ).`,
  });

  return res.status(201).json({ request: created });
}

export function decideRequest(req, res) {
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
  persistStore();
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: `PATCH /api/requests/${target.id}/decision`,
    result: 'Success',
    detail: `Cập nhật đề xuất ${target.id} -> ${status}.`,
  });

  return res.json({ request: target });
}
