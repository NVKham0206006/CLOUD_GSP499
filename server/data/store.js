import fs from 'node:fs';
import path from 'node:path';

export const DATA_FILE =
  (process.env.DATA_FILE || '').trim() ||
  (process.env.NODE_ENV === 'production'
    ? '/app/data/db.json'
    : path.resolve(process.cwd(), 'data', 'db.json'));

function createSeedData() {
  return {
    company: {
      name: 'NovaSME Logistics',
      headcount: 80,
    },

    users: [
      {
        id: 'u1',
        name: 'Nguyễn An',
        email: 'an.nguyen@novasme.vn',
        department: 'Ban Giám đốc',
        role: 'ADMIN',
        status: 'ACTIVE',
        googleSub: null,
      },
      {
        id: 'u2',
        name: 'Trần Bình',
        email: 'binh.tran@novasme.vn',
        department: 'Tài chính - Kế toán',
        role: 'MANAGER',
        status: 'ACTIVE',
        googleSub: null,
      },
      {
        id: 'u3',
        name: 'Lê Chi',
        email: 'chi.le@novasme.vn',
        department: 'Vận hành',
        role: 'STAFF',
        status: 'ACTIVE',
        googleSub: null,
      },
      {
        id: 'u4',
        name: 'Hoàng Minh',
        email: 'minh.hoang@novasme.vn',
        department: 'Kinh doanh',
        role: 'STAFF',
        status: 'ACTIVE',
        googleSub: null,
      },
      {
        id: 'u5',
        name: 'Phạm Dũng',
        email: 'dung.pham@novasme.vn',
        department: 'Kinh doanh',
        role: 'STAFF',
        status: 'REVOKED',
        googleSub: null,
      },
    ],

    documents: [
      {
        id: 'doc-1',
        title: 'Báo cáo Tài chính Q4/2026',
        category: 'Tài chính',
        accessLevel: 'CONFIDENTIAL',
        updatedAt: '2026-12-15T09:00:00.000Z',
        summary: 'Tổng hợp doanh thu, chi phí vận hành và công nợ B2B quý 4/2026.',
        content:
          'Doanh thu Q4/2026 đạt 14,8 tỷ VNĐ, biên lợi nhuận gộp 26,8%. Công nợ quá hạn trên 30 ngày giảm còn 2,1% tổng doanh thu.',
      },
      {
        id: 'doc-2',
        title: 'Bảng quỹ lương khối Vận hành',
        category: 'Nhân sự',
        accessLevel: 'CONFIDENTIAL',
        updatedAt: '2026-12-12T14:30:00.000Z',
        summary: 'Quỹ lương, phụ cấp ca đêm và thưởng KPI quý 4 cho 42 nhân sự kho vận.',
        content:
          'Tổng quỹ lương tháng 12/2026 là 756.000.000 VNĐ cho 42 nhân sự, bao gồm lương cơ bản, phụ cấp ca đêm và thưởng KPI.',
      },
      {
        id: 'doc-3',
        title: 'Quy định tạm ứng & hoàn ứng',
        category: 'Kế toán',
        accessLevel: 'PUBLIC',
        updatedAt: '2026-12-08T08:45:00.000Z',
        summary: 'Hạn mức tạm ứng công tác phí và thời hạn nộp chứng từ hoàn ứng.',
        content:
          'Đề xuất dưới 10.000.000 VNĐ do Quản lý duyệt; từ 10.000.000 VNĐ trở lên cần Ban Giám đốc duyệt. Hoàn ứng trong 5 ngày làm việc.',
      },
      {
        id: 'doc-4',
        title: 'Hướng dẫn truy cập Zero-Trust qua IAP',
        category: 'IT & Bảo mật',
        accessLevel: 'PUBLIC',
        updatedAt: '2026-12-05T10:20:00.000Z',
        summary: 'Truy cập SME_IAP bằng tài khoản Google công ty, không cần VPN.',
        content:
          'Mọi phiên truy cập SME_IAP được xác thực qua Google Cloud IAP (JWT ES256) và phân quyền RBAC nội bộ. Bắt buộc bật 2FA trên tài khoản Google.',
      },
    ],

    requests: [
      {
        id: 'req-103',
        title: 'Bảo dưỡng định kỳ 03 xe tải lạnh tuyến Miền Tây',
        amount: 18500000,
        requesterEmail: 'chi.le@novasme.vn',
        requesterName: 'Lê Chi',
        status: 'Chờ duyệt',
        createdAt: '2026-12-19T08:30:00.000Z',
      },
      {
        id: 'req-102',
        title: 'Tạm ứng công tác phí gặp khách hàng KCN VSIP',
        amount: 4200000,
        requesterEmail: 'minh.hoang@novasme.vn',
        requesterName: 'Hoàng Minh',
        status: 'Chờ duyệt',
        createdAt: '2026-12-18T14:15:00.000Z',
      },
      {
        id: 'req-101',
        title: 'Gia hạn bản quyền phần mềm quản lý mã vạch kho Q1/2027',
        amount: 12000000,
        requesterEmail: 'chi.le@novasme.vn',
        requesterName: 'Lê Chi',
        status: 'Đã duyệt',
        createdAt: '2026-12-16T09:45:00.000Z',
      },
    ],

    auditLogs: [
      {
        id: 'log-3',
        timestamp: '2026-12-19T10:12:00.000Z',
        email: 'an.nguyen@novasme.vn',
        role: 'ADMIN',
        action: 'PATCH /api/admin/users/u5/status',
        result: 'Success',
        detail: 'Khóa tài khoản Phạm Dũng (REVOKED).',
      },
      {
        id: 'log-2',
        timestamp: '2026-12-19T09:40:00.000Z',
        email: 'chi.le@novasme.vn',
        role: 'STAFF',
        action: 'GET /api/documents/doc-1',
        result: 'Denied 403',
        detail: 'STAFF truy cập tài liệu CONFIDENTIAL.',
      },
      {
        id: 'log-1',
        timestamp: '2026-12-19T09:15:00.000Z',
        email: 'accounts.google.com:fake-ceo@evil.com',
        role: 'UNKNOWN',
        action: 'POST /api/security/test-spoof',
        result: 'Blocked 401',
        detail: 'Chặn giả mạo header không có chữ ký JWT ES256.',
      },
    ],
  };
}

function maxNumericSuffix(items, prefix, fallback) {
  let max = fallback;
  for (const item of items || []) {
    if (typeof item?.id === 'string' && item.id.startsWith(prefix)) {
      const n = Number(item.id.slice(prefix.length));
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return max;
}

const store = {};
let logCounter = 0;
let requestCounter = 100;
let userCounter = 0;

function syncCounters() {
  logCounter = maxNumericSuffix(store.auditLogs, 'log-', 0);
  requestCounter = maxNumericSuffix(store.requests, 'req-', 100);
  userCounter = maxNumericSuffix(store.users, 'u', 0);
}

export function persistStore() {
  const dir = path.dirname(DATA_FILE);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, DATA_FILE);
}

function loadOrInitStore() {
  if (fs.existsSync(DATA_FILE)) {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    Object.assign(store, {
      company: parsed.company || { name: 'NovaSME Logistics', headcount: 80 },
      users: Array.isArray(parsed.users) ? parsed.users : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    });
    syncCounters();
    console.log(`[STORE] Loaded persisted data from ${DATA_FILE}`);
    return;
  }

  Object.assign(store, createSeedData());
  syncCounters();
  persistStore();
  console.log(`[STORE] Seeded initial data at ${DATA_FILE}`);
}

loadOrInitStore();

export function nextRequestId() {
  requestCounter += 1;
  return `req-${requestCounter}`;
}

export function nextUserId() {
  userCounter += 1;
  return `u${userCounter}`;
}

export function addAuditLog({ email, role, action, result, detail, event = 'AUDIT' }) {
  logCounter += 1;
  const timestamp = new Date().toISOString();
  const entry = {
    id: `log-${logCounter}`,
    timestamp,
    email: email || 'anonymous',
    role: role || 'UNKNOWN',
    action: action || 'UNKNOWN',
    result: result || 'Success',
    detail: detail || '',
  };

  store.auditLogs.unshift(entry);
  persistStore();
  if ((process.env.AUTH_MODE || '').trim().toLowerCase() === 'iap') {
    const severity =
      event === 'SPOOFING_DETECTED' ||
      entry.result.includes('401') ||
      entry.result.includes('403')
        ? 'WARNING'
        : 'INFO';
    console.log(
      JSON.stringify({
        severity,
        event,
        user: entry.email,
        role: entry.role,
        action: entry.action,
        result: entry.result,
        timestamp,
      })
    );
  } else {
    console.log(
      `[${event}] ${timestamp} | user=${entry.email} | role=${entry.role} | action=${entry.action} | result=${entry.result}`
    );
  }
  return entry;
}

export function bindUserGoogleSub(userId, sub) {
  if (!userId || !sub) return null;
  const target = store.users.find((u) => u.id === userId);
  if (!target) return null;
  target.googleSub = sub;
  persistStore();
  return target;
}

export function bootstrapAdmin(email) {
  const normalized = email?.trim().toLowerCase();
  if (!normalized) return null;

  const existing = store.users.find((u) => u.email.toLowerCase() === normalized);
  if (existing) {
    existing.role = 'ADMIN';
    existing.status = 'ACTIVE';
    persistStore();
    return existing;
  }

  const created = {
    id: nextUserId(),
    name: 'Quản trị viên Hệ thống',
    email: normalized,
    department: 'Ban Giám đốc',
    role: 'ADMIN',
    status: 'ACTIVE',
    googleSub: null,
  };
  store.users.unshift(created);
  persistStore();
  return created;
}

export function resetDemoData(bootstrapEmail) {
  const seed = createSeedData();
  store.company = seed.company;
  store.users = seed.users;
  store.documents = seed.documents;
  store.requests = seed.requests;
  store.auditLogs = seed.auditLogs;
  syncCounters();
  if (bootstrapEmail) {
    bootstrapAdmin(bootstrapEmail);
  } else {
    persistStore();
  }
}

export default store;
