#!/usr/bin/env bash
set -e

REGION="${REGION:-us-central1}"
SERVICE_NAME="${SERVICE_NAME:-user-auth-lab}"
PROJECT_ID="$(gcloud config get-value project 2>/dev/null)"
ACCOUNT_EMAIL="$(gcloud config get-value account 2>/dev/null)"

if [ -z "$PROJECT_ID" ]; then
  echo "[ERROR] Chưa cấu hình gcloud project. Chạy: gcloud config set project <PROJECT_ID>"
  exit 1
fi

if [ -z "$ACCOUNT_EMAIL" ]; then
  echo "[ERROR] Chưa đăng nhập tài khoản gcloud. Chạy: gcloud auth login"
  exit 1
fi

PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
IAP_AUDIENCE="/projects/${PROJECT_NUMBER}/locations/${REGION}/services/${SERVICE_NAME}"

echo "============================================================"
echo " SME_IAP — Triển khai Cloud Run + IAP (GSP499)"
echo "============================================================"
echo " PROJECT_ID            : $PROJECT_ID"
echo " PROJECT_NUMBER        : $PROJECT_NUMBER"
echo " REGION                : $REGION"
echo " SERVICE_NAME          : $SERVICE_NAME"
echo " IAP_AUDIENCE          : $IAP_AUDIENCE"
echo " BOOTSTRAP_ADMIN_EMAIL : $ACCOUNT_EMAIL"
echo "============================================================"

gcloud run deploy "$SERVICE_NAME" \
  --source . \
  --region="$REGION" \
  --no-allow-unauthenticated \
  --max-instances=1 \
  --quiet \
  --set-env-vars="AUTH_MODE=iap,SERVICE_NAME=${SERVICE_NAME},REGION=${REGION},IAP_AUDIENCE=${IAP_AUDIENCE},BOOTSTRAP_ADMIN_EMAIL=${ACCOUNT_EMAIL}"

gcloud beta services identity create --service=iap.googleapis.com --project="$PROJECT_ID" >/dev/null 2>&1 || true

gcloud run services add-iam-policy-binding "$SERVICE_NAME" \
  --member="serviceAccount:service-${PROJECT_NUMBER}@gcp-sa-iap.iam.gserviceaccount.com" \
  --role="roles/run.invoker" \
  --region="$REGION" \
  --quiet || echo "[WARN] Hãy bật công tắc IAP trên Console trước rồi chạy lại lệnh gán roles/run.invoker."

APP_URL="$(gcloud run services describe "$SERVICE_NAME" --region="$REGION" --format='value(status.url)')"

echo ""
echo "============================================================"
echo " [OK] Đã triển khai SME_IAP thành công!"
echo "============================================================"
echo " APP_URL : $APP_URL"
echo ""
echo " 1. Bật IAP trên Cloud Run Console cho service '$SERVICE_NAME', sau đó cấp quyền truy cập:"
echo "    gcloud iap web add-iam-policy-binding \\"
echo "      --resource-type=cloud-run \\"
echo "      --service=${SERVICE_NAME} \\"
echo "      --region=${REGION} \\"
echo "      --member=\"user:${ACCOUNT_EMAIL}\" \\"
echo "      --role=\"roles/iap.httpsResourceAccessor\""
echo ""
echo " 2. Kiểm thử chống giả mạo Header (kỳ vọng HTTP 401):"
echo "    curl -i \"${APP_URL}/api/me\" \\"
echo "      -H \"X-Goog-Authenticated-User-Email: accounts.google.com:fake-ceo@evil.com\""
echo "============================================================"
