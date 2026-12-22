# SME_IAP — API Contract

- **Base URL (Docker Local):** `http://localhost:8081` (Container lắng nghe cổng `8080`)
- **Headers chung (Mọi response):** `Cache-Control: no-cache, no-store, must-revalidate`, `Pragma: no-cache`, `Expires: 0`
- **404 API chuẩn:** Mọi đường dẫn `/api/*` không tồn tại đều trả JSON `404` `{ "error": "NOT_FOUND", "code": 404, "message": "Không tìm thấy endpoint API yêu cầu." }`.
- **Auth Headers (`AUTH_MODE=local`):**
  - `x-dev-email`: email định danh người dùng (mặc định `an.nguyen@novasme.vn`); quyền `role` và trạng thái `status` được đối chiếu trực tiếp từ `data/db.json` qua `rbacAuth`.
- **Auth Headers (`AUTH_MODE=iap`):**
  - `x-goog-iap-jwt-assertion`: JWT ES256 do Google Cloud IAP ký (bắt buộc)
  - `x-goog-authenticated-user-email`, `x-goog-authenticated-user-id`: header thô Cấp 2 (chỉ để hiển thị kiểm định, không dùng để tin cậy xác thực)

---

## Định dạng lỗi chuẩn

| HTTP | `error` | Ví dụ JSON |
| :--- | :--- | :--- |
| `400` | `BAD_REQUEST` | `{ "error": "BAD_REQUEST", "code": 400, "message": "..." }` |
| `401` | `UNAUTHORIZED` | `{ "error": "UNAUTHORIZED", "code": 401, "message": "Thiếu hoặc sai chữ ký mật mã JWT ES256 từ Google IAP." }` |
| `403` | `FORBIDDEN` | `{ "error": "FORBIDDEN", "code": 403, "message": "Email đã qua cổng Google nhưng chưa được Admin cấp quyền nội bộ hoặc đã bị khóa (Offboarded)." }` |
| `404` | `NOT_FOUND` | `{ "error": "NOT_FOUND", "code": 404, "message": "..." }` |
| `409` | `CONFLICT` | `{ "error": "CONFLICT", "code": 409, "message": "..." }` |

---

## Danh sách Endpoints

### 1. Public Health Check & Local Dev Accounts
- **`GET /health`** *(không qua `iapAuth` / `rbacAuth`)*
  ```json
  {
    "status": "ok",
    "service": "SME_IAP",
    "authMode": "local",
    "cloudMeta": { "serviceName": "user-auth-lab", "region": "us-central1" }
  }
  ```
- **`GET /api/dev/accounts`** *(Chỉ hoạt động khi `AUTH_MODE=local`, đăng ký trước `iapAuth`/`rbacAuth`; trả `404 NOT_FOUND` khi `AUTH_MODE=iap`)*
  ```json
  {
    "accounts": [
      { "name": "Nguyễn An", "email": "an.nguyen@novasme.vn" }
    ]
  }
  ```

### 2. Phiên đăng nhập & Hồ sơ hiện tại
- **`GET /api/me`** *(Mọi user `ACTIVE`)*
  ```json
  {
    "user": { "id": "u1", "name": "Nguyễn An", "email": "an.nguyen@novasme.vn", "department": "Ban Giám đốc", "role": "ADMIN", "status": "ACTIVE" },
    "auth": { "email": "an.nguyen@novasme.vn", "sub": "local-sim-u1", "verified": true, "alg": "ES256 (Local Sim)", "aud": "LOCAL_DEV_MODE", "mode": "local" },
    "authMode": "local",
    "cloudMeta": { "serviceName": "user-auth-lab", "region": "us-central1" }
  }
  ```

### 3. Dashboard tổng quan
- **`GET /api/dashboard`** *(Mọi user `ACTIVE`)*
  - `ADMIN` / `MANAGER`: trả đủ `kpis`, toàn bộ `documents` (`CONFIDENTIAL` + `PUBLIC`), `financialReport`, và `requests`.
  - `STAFF`: `kpis: null`, `financialReport: null`, chỉ `documents` có `accessLevel: "PUBLIC"`, và `requests`.
  ```json
  {
    "company": { "name": "NovaSME Logistics", "headcount": 80 },
    "kpis": { "monthlyRevenue": 4933333333, "monthlyExpense": 3610000000, "pendingRequests": 2, "grossProfit": 1323333333 },
    "documents": [{ "id": "doc-1", "title": "...", "category": "...", "accessLevel": "CONFIDENTIAL", "updatedAt": "...", "summary": "...", "content": "..." }],
    "financialReport": [{ "period": "Q3/2026", "revenue": 13170000000, "expense": 9840000000, "grossProfit": 3330000000, "marginPercent": 25.3 }],
    "requests": [{ "id": "req-105", "title": "...", "amount": 18500000, "requesterEmail": "chi.le@novasme.vn", "requesterName": "Lê Chi", "status": "Chờ duyệt", "createdAt": "..." }]
  }
  ```

### 4. Tài liệu nội bộ
- **`GET /api/documents/:id`** *(Mọi user `ACTIVE`; `STAFF` đọc `CONFIDENTIAL` -> `403` + ghi `[AUDIT] Denied 403`)*
  ```json
  { "document": { "id": "doc-4", "title": "...", "category": "...", "accessLevel": "PUBLIC", "updatedAt": "...", "summary": "...", "content": "..." } }
  ```

### 5. Đề xuất chi phí
- **`POST /api/requests`** *(Mọi user `ACTIVE`)*
  - Body: `{ "title": "string (>= 5 ký tự)", "amount": 1500000 }` *(số nguyên dương > 0)*
  - `201 Created`: `{ "request": { "id": "req-106", "title": "...", "amount": 1500000, "requesterEmail": "...", "requesterName": "...", "status": "Chờ duyệt", "createdAt": "..." } }`
- **`PATCH /api/requests/:id/decision`** *(Chỉ `ADMIN` | `MANAGER`)*
  - Body: `{ "status": "Đã duyệt" | "Từ chối" }`
  - `200 OK`: `{ "request": { "...": "..." } }`

### 6. Quản trị nhân sự (RBAC)
- **`GET /api/admin/users`** *(Chỉ `ADMIN`)*
  - `200 OK`: `{ "users": [{ "id": "u1", "name": "...", "email": "...", "department": "...", "role": "ADMIN", "status": "ACTIVE" }] }`
- **`POST /api/admin/users`** *(Chỉ `ADMIN`)*
  - Body: `{ "name": "string", "email": "valid@any-domain.tld", "department": "string", "role": "ADMIN" | "MANAGER" | "STAFF" }`
  - `201 Created`: `{ "user": { "id": "u6", "name": "...", "email": "...", "department": "...", "role": "...", "status": "ACTIVE" } }`
- **`PATCH /api/admin/users/:id/status`** *(Chỉ `ADMIN` — đảo `ACTIVE` <-> `REVOKED`; trả `400 BAD_REQUEST` nếu Admin tự khóa chính mình)*
  - `200 OK`: `{ "user": { "...": "...", "status": "REVOKED" } }`
- **`PATCH /api/admin/users/:id/role`** *(Chỉ `ADMIN`; trả `400 BAD_REQUEST` nếu Admin tự đổi vai trò chính mình)*
  - Body: `{ "role": "ADMIN" | "MANAGER" | "STAFF" }`
  - `200 OK`: `{ "user": { "...": "...", "role": "MANAGER" } }`

### 7. Trung tâm Bảo mật Zero-Trust & Nhật ký Audit
- **`GET /api/security/inspect`** *(Mọi user `ACTIVE`)*
  ```json
  {
    "authMode": "local",
    "cloudMeta": { "serviceName": "user-auth-lab", "region": "us-central1" },
    "unverifiedHeaders": { "email": null, "id": null },
    "verifiedJwt": { "email": "an.nguyen@novasme.vn", "sub": "local-sim-u1", "verified": true, "alg": "ES256 (Local Sim)", "aud": "LOCAL_DEV_MODE", "mode": "local" },
    "iapAudienceConfigured": false
  }
  ```
- **`POST /api/security/test-spoof`** *(Mọi user `ACTIVE` — chạy `verifyIapJwt` thật trên 2 kịch bản: thiếu JWT & JWT ES256 giả chữ ký `INVALID_SIG`)*
  - Luôn trả **`401 Unauthorized`** và ghi `[AUDIT] Blocked 401`:
  ```json
  {
    "error": "UNAUTHORIZED",
    "code": 401,
    "blocked": true,
    "spoofedHeaders": {
      "X-Goog-Authenticated-User-Email": "accounts.google.com:fake-ceo@evil.com",
      "X-Goog-IAP-JWT-Assertion (Case 1)": null,
      "X-Goog-IAP-JWT-Assertion (Case 2)": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImZha2UtY2VvQGV2aWwuY29tIn0.INVALID_SIG"
    },
    "reason": "...",
    "testedCases": [
      { "case": "Kịch bản 1: Giả mạo header thô (thiếu JWT ES256)", "blocked": true, "reason": "..." },
      { "case": "Kịch bản 2: Gửi chuỗi JWT ES256 giả mạo chữ ký (INVALID_SIG)", "blocked": true, "reason": "..." }
    ],
    "message": "Đã chặn thành công tấn công giả mạo Header và chữ ký JWT! ..."
  }
  ```
- **`GET /api/audit-logs?filter=Success|Denied|Blocked`** *(Chỉ `ADMIN` | `MANAGER`)*
  ```json
  { "auditLogs": [{ "id": "log-6", "timestamp": "...", "email": "...", "role": "...", "action": "...", "result": "Success", "detail": "..." }] }
  ```
