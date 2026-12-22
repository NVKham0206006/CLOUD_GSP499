const store = {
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
    },
    {
      id: 'u2',
      name: 'Trần Bình',
      email: 'binh.tran@novasme.vn',
      department: 'Tài chính - Kế toán',
      role: 'MANAGER',
      status: 'ACTIVE',
    },
    {
      id: 'u3',
      name: 'Lê Chi',
      email: 'chi.le@novasme.vn',
      department: 'Vận hành',
      role: 'STAFF',
      status: 'ACTIVE',
    },
    {
      id: 'u4',
      name: 'Hoàng Minh',
      email: 'minh.hoang@novasme.vn',
      department: 'Kinh doanh',
      role: 'STAFF',
      status: 'ACTIVE',
    },
    {
      id: 'u5',
      name: 'Phạm Dũng',
      email: 'dung.pham@novasme.vn',
      department: 'Kinh doanh',
      role: 'STAFF',
      status: 'REVOKED',
    },
  ],

  documents: [
    {
      id: 'doc-1',
      title: 'Báo cáo Doanh thu Q4/2026',
      category: 'Tài chính',
      accessLevel: 'CONFIDENTIAL',
      updatedAt: '2026-12-15T09:00:00.000Z',
      summary: 'Tổng hợp doanh thu, biên lợi nhuận gộp và công nợ khách hàng B2B quý 4/2026 của NovaSME Logistics.',
      content:
        'Tổng doanh thu Q4/2026 đạt 14,8 tỷ VNĐ (tăng 12,4% so với Q3/2026). Biên lợi nhuận gộp đạt 26,8%, đóng góp chính từ tuyến vận tải lạnh Bắc - Nam và dịch vụ kho bãi Fulfillment tại Bình Dương. Công nợ quá hạn trên 30 ngày giảm còn 2,1% tổng doanh thu.',
    },
    {
      id: 'doc-2',
      title: 'Bảng quỹ lương khối Vận hành',
      category: 'Nhân sự & Tài chính',
      accessLevel: 'CONFIDENTIAL',
      updatedAt: '2026-12-12T14:30:00.000Z',
      summary: 'Chi tiết quỹ lương, phụ cấp ca đêm và thưởng KPI quý 4 cho 42 nhân sự khối Vận hành & Kho bãi.',
      content:
        'Tổng quỹ lương khối Vận hành tháng 12/2026 là 756.000.000 VNĐ cho 42 nhân sự (bao gồm lương cơ bản, phụ cấp nhiên liệu/ca đêm và quỹ thưởng KPI đúng hẹn SLA 98,5%). Ngân sách thưởng Tết nguyên đán dự kiến trích lập 1,5 tháng lương cơ bản.',
    },
    {
      id: 'doc-3',
      title: 'Hợp đồng đối tác chiến lược Bắc-Nam',
      category: 'Pháp chế & Đối tác',
      accessLevel: 'CONFIDENTIAL',
      updatedAt: '2026-12-10T11:15:00.000Z',
      summary: 'Điều khoản chiết khấu sản lượng và cam kết SLA tuyến trục Hà Nội - Đà Nẵng - TP.HCM năm 2027.',
      content:
        'Hợp đồng khung số NSME-2027/BN với đối tác vận tải trục Bắc - Nam cam kết sản lượng tối thiểu 180 chuyến/tháng, mức giá cước ưu đãi giảm 8,5% so với giá niêm yết. Điều khoản bảo mật nghiêm cấm chia sẻ biểu giá ra ngoài Ban Giám đốc và phòng Tài chính.',
    },
    {
      id: 'doc-4',
      title: 'Quy trình làm việc Hybrid không cần VPN',
      category: 'Vận hành IT',
      accessLevel: 'PUBLIC',
      updatedAt: '2026-12-08T08:45:00.000Z',
      summary: 'Hướng dẫn nhân viên truy cập cổng nội bộ SME_IAP an toàn qua Google Identity-Aware Proxy.',
      content:
        'Nhân viên NovaSME Logistics truy cập trực tiếp cổng nội bộ bằng tài khoản Google Workspace công ty mà không cần cài đặt VPN truyền thống. Mọi phiên làm việc được xác thực Zero-Trust qua Google Cloud IAP (chữ ký mật mã ES256) kết hợp phân quyền RBAC nội bộ.',
    },
    {
      id: 'doc-5',
      title: 'Quy định tạm ứng & hoàn ứng',
      category: 'Hành chính - Kế toán',
      accessLevel: 'PUBLIC',
      updatedAt: '2026-12-05T10:20:00.000Z',
      summary: 'Hạn mức tạm ứng công tác phí, chi phí tiếp khách và thời hạn nộp chứng từ hoàn ứng trong 5 ngày làm việc.',
      content:
        'Nhân viên tạo đề xuất chi phí trực tiếp trên cổng SME_IAP trước tối thiểu 24 giờ. Khoản chi dưới 10.000.000 VNĐ do Quản lý tài chính phê duyệt; từ 10.000.000 VNĐ trở lên cần Ban Giám đốc phê duyệt. Chứng từ hóa đơn GTGT phải hoàn ứng trong vòng 5 ngày làm việc.',
    },
    {
      id: 'doc-6',
      title: 'Sổ tay bảo mật tài khoản Google Workspace',
      category: 'An toàn thông tin',
      accessLevel: 'PUBLIC',
      updatedAt: '2026-12-01T16:00:00.000Z',
      summary: 'Chính sách bắt buộc bật xác thực 2 bước (2FA), nhận diện phishing và quy trình báo cáo mất thiết bị.',
      content:
        '100% tài khoản @novasme.vn bắt buộc kích hoạt xác thực 2 lớp (Google Authenticator hoặc Security Key). Không đăng nhập tài khoản công ty trên máy tính công cộng. Khi nhân sự nghỉ việc (Offboarding), Admin khóa trạng thái REVOKED trên SME_IAP để cắt quyền truy cập tức thì.',
    },
  ],

  requests: [
    {
      id: 'req-105',
      title: 'Bảo dưỡng định kỳ 03 xe tải lạnh tuyến Miền Tây',
      amount: 18500000,
      requesterEmail: 'chi.le@novasme.vn',
      requesterName: 'Lê Chi',
      status: 'Chờ duyệt',
      createdAt: '2026-12-19T08:30:00.000Z',
    },
    {
      id: 'req-104',
      title: 'Tạm ứng công tác phí gặp khách hàng KCN VSIP',
      amount: 4200000,
      requesterEmail: 'minh.hoang@novasme.vn',
      requesterName: 'Hoàng Minh',
      status: 'Chờ duyệt',
      createdAt: '2026-12-18T14:15:00.000Z',
    },
    {
      id: 'req-103',
      title: 'Gia hạn bản quyền phần mềm quản lý mã vạch kho Q1/2027',
      amount: 12000000,
      requesterEmail: 'chi.le@novasme.vn',
      requesterName: 'Lê Chi',
      status: 'Đã duyệt',
      createdAt: '2026-12-16T09:45:00.000Z',
    },
    {
      id: 'req-102',
      title: 'In ấn bộ hồ sơ năng lực và brochure hội chợ Logistics',
      amount: 6500000,
      requesterEmail: 'minh.hoang@novasme.vn',
      requesterName: 'Hoàng Minh',
      status: 'Đã duyệt',
      createdAt: '2026-12-14T11:00:00.000Z',
    },
    {
      id: 'req-101',
      title: 'Nâng cấp thiết bị phát Wi-Fi phòng họp (chưa có báo giá cạnh tranh)',
      amount: 9800000,
      requesterEmail: 'minh.hoang@novasme.vn',
      requesterName: 'Hoàng Minh',
      status: 'Từ chối',
      createdAt: '2026-12-11T15:20:00.000Z',
    },
  ],

  financialReport: [
    {
      period: 'Q3/2026',
      revenue: 13170000000,
      expense: 9840000000,
      grossProfit: 3330000000,
      marginPercent: 25.3,
    },
    {
      period: 'Q4/2026 (Ước tính)',
      revenue: 14800000000,
      expense: 10830000000,
      grossProfit: 3970000000,
      marginPercent: 26.8,
    },
  ],

  auditLogs: [
    {
      id: 'log-6',
      timestamp: '2026-12-19T10:12:00.000Z',
      email: 'an.nguyen@novasme.vn',
      role: 'ADMIN',
      action: 'PATCH /api/admin/users/u5/status',
      result: 'Success',
      detail: 'Khóa tài khoản Phạm Dũng (Offboarded -> REVOKED).',
    },
    {
      id: 'log-5',
      timestamp: '2026-12-19T10:05:00.000Z',
      email: 'dung.pham@novasme.vn',
      role: 'STAFF',
      action: 'GET /api/dashboard',
      result: 'Denied 403',
      detail: 'Tài khoản đã bị thu hồi quyền (REVOKED / Offboarded).',
    },
    {
      id: 'log-4',
      timestamp: '2026-12-19T09:40:00.000Z',
      email: 'chi.le@novasme.vn',
      role: 'STAFF',
      action: 'GET /api/documents/doc-1',
      result: 'Denied 403',
      detail: 'STAFF cố gắng truy cập tài liệu CONFIDENTIAL (Báo cáo Doanh thu Q4/2026).',
    },
    {
      id: 'log-3',
      timestamp: '2026-12-19T09:15:00.000Z',
      email: 'accounts.google.com:fake-ceo@evil.com',
      role: 'UNKNOWN',
      action: 'POST /api/security/test-spoof',
      result: 'Blocked 401',
      detail: 'Chặn header giả mạo X-Goog-Authenticated-User-Email không có chữ ký JWT ES256.',
    },
    {
      id: 'log-2',
      timestamp: '2026-12-19T08:50:00.000Z',
      email: 'binh.tran@novasme.vn',
      role: 'MANAGER',
      action: 'PATCH /api/requests/req-103/decision',
      result: 'Success',
      detail: 'Phê duyệt đề xuất chi phí req-103 (12.000.000 VNĐ).',
    },
    {
      id: 'log-1',
      timestamp: '2026-12-19T08:30:00.000Z',
      email: 'chi.le@novasme.vn',
      role: 'STAFF',
      action: 'POST /api/requests',
      result: 'Success',
      detail: 'Tạo đề xuất chi phí mới req-105 (18.500.000 VNĐ).',
    },
  ],
};

let logCounter = store.auditLogs.length;
let requestCounter = 105;
let userCounter = store.users.length;

export function nextRequestId() {
  requestCounter += 1;
  return `req-${requestCounter}`;
}

export function nextUserId() {
  userCounter += 1;
  return `u${userCounter}`;
}

export function addAuditLog({ email, role, action, result, detail }) {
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
  console.log(
    `[AUDIT] ${timestamp} | user=${entry.email} | role=${entry.role} | action=${entry.action} | result=${entry.result}`
  );
  return entry;
}

export function bootstrapAdmin(email) {
  const normalized = email?.trim().toLowerCase();
  if (!normalized) return null;

  const existing = store.users.find((u) => u.email.toLowerCase() === normalized);
  if (existing) {
    existing.role = 'ADMIN';
    existing.status = 'ACTIVE';
    return existing;
  }

  const created = {
    id: nextUserId(),
    name: 'Quản trị viên Hệ thống',
    email: normalized,
    department: 'Ban Giám đốc',
    role: 'ADMIN',
    status: 'ACTIVE',
  };
  store.users.unshift(created);
  return created;
}

export default store;
