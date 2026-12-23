import store, { addAuditLog, nextRequestId, persistStore } from '../data/store.js';

const DECISION_MAP = {
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  'Đã duyệt': 'Đã duyệt',
  'Từ chối': 'Từ chối',
};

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
  const rawDecision = req.body?.decision ?? req.body?.status;
  const normalizedStatus = typeof rawDecision === 'string' ? DECISION_MAP[rawDecision.trim()] : null;

  if (!normalizedStatus) {
    return res.status(400).json({
      error: 'BAD_REQUEST',
      code: 400,
      message: "Quyết định phải là 'APPROVED'/'Đã duyệt' hoặc 'REJECTED'/'Từ chối'.",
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

  target.status = normalizedStatus;

  if (normalizedStatus === 'Từ chối') {
    const rawReason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 200) : '';
    if (rawReason) {
      target.rejectionReason = rawReason;
    } else {
      delete target.rejectionReason;
    }
  } else {
    delete target.rejectionReason;
  }

  persistStore();
  addAuditLog({
    email: req.user.email,
    role: req.user.role,
    action: `PATCH /api/requests/${target.id}/decision`,
    result: 'Success',
    detail: target.rejectionReason
      ? `Cập nhật đề xuất ${target.id} -> ${normalizedStatus} (Lý do: ${target.rejectionReason}).`
      : `Cập nhật đề xuất ${target.id} -> ${normalizedStatus}.`,
  });

  return res.json({ request: target });
}
