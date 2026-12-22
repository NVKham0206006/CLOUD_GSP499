import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bootstrapAdmin, DATA_FILE } from './data/store.js';
import { getAuthMode, getCloudMeta, iapAuth, noCacheMiddleware } from './middleware/iapAuth.js';
import { rbacAuth } from './middleware/rbacAuth.js';
import { listDevAccounts } from './controllers/authController.js';
import apiRouter from './routes/api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

const PORT = Number(process.env.PORT) || 8080;
const HOST = '0.0.0.0';

if (process.env.BOOTSTRAP_ADMIN_EMAIL) {
  const bootstrapped = bootstrapAdmin(process.env.BOOTSTRAP_ADMIN_EMAIL);
  console.log(`[BOOTSTRAP] Granted ADMIN (ACTIVE) to ${bootstrapped.email}`);
}

app.use(cors());
app.use(express.json());
app.use(noCacheMiddleware);

// Public health check (no IAP/RBAC)
app.get('/health', (_req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.json({
    status: 'ok',
    service: 'SME_IAP',
    authMode: getAuthMode(),
    storageMode: 'ephemeral-json-poc',
    cloudMeta: getCloudMeta(),
  });
});

// Local-only account list for Offline Preview Account Switcher (returns 404 in IAP mode)
app.get('/api/dev/accounts', (_req, res, next) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
}, listDevAccounts);

// Protected Zero-Trust API routes (GSP499 IAP JWT + Internal RBAC)
app.use(
  '/api',
  (_req, res, next) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    next();
  },
  iapAuth,
  rbacAuth,
  apiRouter
);

// Single-service Cloud Run static serving when client/dist is built
const clientDistPath = path.resolve(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(
    express.static(clientDistPath, {
      cacheControl: false,
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health') return next();
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    return res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Fallback JSON error handler (never leak stack traces)
app.use((err, _req, res, _next) => {
  console.error('[SERVER_ERROR]', err);
  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    code: 500,
    message: 'Đã xảy ra lỗi hệ thống nội bộ.',
  });
});

app.listen(PORT, HOST, () => {
  const authMode = getAuthMode();
  const { serviceName, region } = getCloudMeta();
  const iapAudience = (process.env.IAP_AUDIENCE || '').trim();
  const bootstrapEmail = (process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim();

  console.log('============================================================');
  console.log(' SME_IAP — Zero-Trust Enterprise Workspace');
  console.log('============================================================');
  console.log(` Listening             : http://${HOST}:${PORT}`);
  console.log(` PORT                  : ${PORT}`);
  console.log(` AUTH_MODE             : ${authMode}`);
  console.log(` SERVICE_NAME          : ${serviceName}`);
  console.log(` REGION                : ${region}`);
  console.log(` IAP_AUDIENCE          : ${iapAudience || '(chưa cấu hình)'}`);
  console.log(` BOOTSTRAP_ADMIN_EMAIL : ${bootstrapEmail || '(không đặt)'}`);
  console.log(` DATA_FILE             : ${DATA_FILE}`);
  console.log(' STORAGE_MODE          : ephemeral-json-poc');
  console.log('============================================================');

  if (authMode === 'local') {
    console.log(
      '[NOTICE] Offline Preview mode active (127.0.0.1 only — do not expose publicly).'
    );
  }

  if (authMode === 'iap' && !iapAudience) {
    console.warn(
      '[WARN] AUTH_MODE=iap nhưng chưa cấu hình IAP_AUDIENCE! Mọi request /api/* sẽ bị từ chối HTTP 401.'
    );
  }
});
