import { Router } from 'express';
import { requireRoles } from '../middleware/rbacAuth.js';
import { getMe } from '../controllers/authController.js';
import { getDashboard, getDocumentById } from '../controllers/dashboardController.js';
import { createRequest, decideRequest } from '../controllers/requestController.js';
import {
  createUser,
  listUsers,
  resetDemo,
  toggleUserStatus,
  updateUserRole,
} from '../controllers/adminController.js';
import { inspectSecurity, testSpoof } from '../controllers/securityController.js';
import { listAuditLogs } from '../controllers/auditController.js';

const router = Router();

// Session & Dashboard
router.get('/me', getMe);
router.get('/dashboard', getDashboard);
router.get('/documents/:id', getDocumentById);

// Expense Requests
router.post('/requests', createRequest);
router.patch('/requests/:id/decision', requireRoles('ADMIN', 'MANAGER'), decideRequest);

// User Administration (RBAC)
router.get('/admin/users', requireRoles('ADMIN'), listUsers);
router.post('/admin/users', requireRoles('ADMIN'), createUser);
router.patch('/admin/users/:id/status', requireRoles('ADMIN'), toggleUserStatus);
router.patch('/admin/users/:id/role', requireRoles('ADMIN'), updateUserRole);
router.post('/admin/reset-demo', requireRoles('ADMIN'), resetDemo);

// Security Inspection & Audit Logs (ADMIN only for security endpoints)
router.get('/security/inspect', requireRoles('ADMIN'), inspectSecurity);
router.post('/security/test-spoof', requireRoles('ADMIN'), testSpoof);
router.get('/audit-logs', requireRoles('ADMIN', 'MANAGER'), listAuditLogs);

// JSON 404 fallback for unmatched /api/* endpoints
router.use((_req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    code: 404,
    message: 'Không tìm thấy endpoint API yêu cầu.',
  });
});

export default router;
