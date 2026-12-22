# SME_IAP — Zero-Trust Enterprise Workspace (Google Cloud IAP)

Cổng quản trị nội bộ doanh nghiệp theo kiến trúc **Zero-Trust** (không cần VPN), tích hợp xác thực chữ ký mật mã **JWT ES256** từ **Google Cloud Identity-Aware Proxy (IAP)** kết hợp phân quyền **RBAC** nội bộ (`ADMIN`, `MANAGER`, `STAFF`), kiểm định chống giả mạo danh tính và nhật ký kiểm toán đồng bộ **Google Cloud Logging**.

---

## 0. Ranh giới giữa Offline Preview (`local`) & Google Cloud (`iap` — GSP499)

| Thành phần | Offline Preview (`AUTH_MODE=local`) | Google Cloud Run + IAP (`AUTH_MODE=iap`) |
| :--- | :--- | :--- |
| **Xác thực danh tính** | Mô phỏng cổng nhập email (`LocalIapGate`, header `x-dev-email`, Fail-Closed `401` nếu thiếu) | Google Cloud IAP xác thực mật khẩu + MFA và ký JWT `ES256` (`x-goog-iap-jwt-assertion`) |
| **Xác minh tầng ứng dụng** | Bỏ qua khóa công khai Google, đẩy thẳng sang `rbacAuth.js` | Bắt buộc xác minh chữ ký `ES256`, `IAP_AUDIENCE` và `issuer` (khóa tuyệt đối nhánh `local`) |
| **Endpoint `/api/dev/accounts`** | Mở để nạp danh sách mẫu `{ name, email }` (ẩn role/status) | Trả **`404 NOT_FOUND`** (không lộ danh bạ) |
| **Đăng xuất / Đổi tài khoản** | Tách 2 nút `Đổi tài khoản` (Modal) & `Đăng xuất` (về `LocalIapGate`) | 1 nút trỏ trực tiếp `/_gcp_iap/clear_login_cookie` |
| **Định dạng Audit Log (`stdout`)** | Text dễ đọc `[AUDIT] <ISO> \| ...` | Structured JSON chuẩn Cloud Logging (`severity`, `event: "AUDIT"`) |
| **Ràng buộc mạng** | Chỉ bind cục bộ `127.0.0.1:8081` (không public ra Internet) | Cloud Run `--no-allow-unauthenticated` sau cổng Google Cloud IAP |

> **Lưu ý lưu trữ (`storageMode: "ephemeral-json-poc"`):** Phiên bản PoC/Lab dùng file JSON nguyên tử (`data/db.json`, mount volume `./data:/app/data` khi chạy Docker local và `--max-instances=1` trên Cloud Run). Khi đưa vào vận hành Production đa instance, thay thế tầng `server/data/store.js` bằng **Cloud SQL (PostgreSQL)** hoặc **Cloud Firestore**.

---

## 1. Cấu hình biến môi trường (`.env`)

Sao chép `.env.example` thành `.env` khi chạy Docker local (trên Cloud Run, `deploy.sh` sẽ tự động gán các biến này):

| Biến môi trường | Mặc định | Mô tả |
| :--- | :--- | :--- |
| `PORT` | `8080` | Cổng lắng nghe của Express server |
| `AUTH_MODE` | `local` | `local` (mô phỏng vai trò qua thanh Dev Mode) hoặc `iap` (bắt buộc xác minh JWT ES256 từ Google IAP, khóa tuyệt đối chế độ local) |
| `SERVICE_NAME` | `user-auth-lab` | Tên dịch vụ Cloud Run dùng để sinh lệnh `gcloud` động trên trang Quản trị nhân sự |
| `REGION` | `us-central1` | Region triển khai Cloud Run |
| `IAP_AUDIENCE` | *(trống)* | Chuỗi Audience `/projects/<PROJECT_NUMBER>/locations/<REGION>/services/<SERVICE_NAME>` (bắt buộc khi `AUTH_MODE=iap`) |
| `BOOTSTRAP_ADMIN_EMAIL` | *(trống)* | Email tự động được cấp quyền `ADMIN` (`ACTIVE`) khi khởi động server |

---

## 2. Chạy nhanh ở máy Local bằng Docker (1 lệnh)

> **Lưu ý Windows (nếu máy có proxy tạm trong terminal):** Xóa biến môi trường proxy trước khi build để tránh lỗi TLS `x509: certificate signed by unknown authority`:
> ```powershell
> Remove-Item Env:http_proxy, Env:https_proxy, Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:ALL_PROXY, Env:SSL_CERT_FILE, Env:NODE_EXTRA_CA_CERTS -ErrorAction SilentlyContinue
> ```

```bash
# Khởi chạy bản Docker local (đọc từ .env, AUTH_MODE=local)
docker compose up -d --build
```

- Mở trình duyệt tại: **`http://localhost:8081`**
- Dùng thanh **Dev Mode** ở đáy màn hình để chuyển nhanh giữa `Admin`, `Manager`, `Staff`, `Đã khóa (403)` và `Người lạ (401)`.
- Dừng và dọn container:
  ```bash
  docker compose down
  ```

### Kiểm thử chế độ Production thật (`AUTH_MODE=iap`) trên Docker Local
```bash
docker run -d --name novasme-iap-test -p 8082:8080 -e AUTH_MODE=iap novasme-portal-novasme-portal
curl -i http://localhost:8082/health
curl -i http://localhost:8082/api/me -H "X-Goog-Authenticated-User-Email: accounts.google.com:fake-ceo@evil.com"
# Kỳ vọng: HTTP 401 Unauthorized + Cache-Control: no-cache, no-store, must-revalidate
docker rm -f novasme-iap-test
```

---

## 3. Triển khai 1 chạm lên Google Cloud Run (Lab GSP499)

Trên **Google Cloud Shell** tại thư mục gốc dự án:

```bash
chmod +x deploy.sh
./deploy.sh
```

Script tự động:
1. Đọc `PROJECT_ID`, `PROJECT_NUMBER`, `ACCOUNT_EMAIL` từ `gcloud`.
2. Sinh chuẩn `IAP_AUDIENCE` và deploy Cloud Run (`--no-allow-unauthenticated`, `--max-instances=1`, `--quiet`, `AUTH_MODE=iap`, `BOOTSTRAP_ADMIN_EMAIL=$ACCOUNT_EMAIL`).
3. Khởi tạo IAP Service Agent và gán `roles/run.invoker`.
4. In sẵn lệnh cấp quyền `roles/iap.httpsResourceAccessor` và lệnh `curl` kiểm thử Spoofing.

### Cấp / Thu hồi quyền vào cổng IAP (IAM)
```bash
# Cấp quyền truy cập qua Google Cloud IAP
gcloud iap web add-iam-policy-binding \
  --resource-type=cloud-run \
  --service=user-auth-lab \
  --region=us-central1 \
  --member="user:<EMAIL>" \
  --role="roles/iap.httpsResourceAccessor"

# Thu hồi quyền khi nhân sự nghỉ việc (Offboarding)
gcloud iap web remove-iam-policy-binding \
  --resource-type=cloud-run \
  --service=user-auth-lab \
  --region=us-central1 \
  --member="user:<EMAIL>" \
  --role="roles/iap.httpsResourceAccessor"
```

---

## 4. Kiểm định Zero-Trust sau khi deploy
1. Mở URL Cloud Run đã bật IAP bằng tài khoản Lab → Topbar hiển thị **`IAP • ES256 Verified`** và thanh **Dev Mode** ẩn hoàn toàn.
2. Vào **Trung tâm Bảo mật** → bấm **Gửi request giả mạo ngay (Test 401)** → xác nhận chặn thành công cả 2 kịch bản (thiếu JWT & JWT giả chữ ký `INVALID_SIG`), trả `401 Unauthorized` và ghi `[AUDIT] ... | result=Blocked 401` vào **Nhật ký kiểm toán** + Google Cloud Logging.
3. Vào **Quản trị nhân sự** → thử khóa (Offboard) một tài khoản khác (hệ thống tự bảo vệ không cho Admin tự khóa chính mình) → copy lệnh `gcloud` sinh động theo đúng `serviceName`/`region`.
4. Vào **Nhật ký kiểm toán** → lọc `Blocked 401` / `Denied 403` và bấm **Xuất CSV**.

Xem chi tiết đặc tả API tại [API_CONTRACT.md](API_CONTRACT.md).
