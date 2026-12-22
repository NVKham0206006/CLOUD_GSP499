import store from '../data/store.js';
import { getAuthMode, getCloudMeta } from '../middleware/iapAuth.js';

export function getMe(req, res) {
  return res.json({
    user: req.user,
    auth: req.auth,
    authMode: getAuthMode(),
    cloudMeta: getCloudMeta(),
  });
}

export function listDevAccounts(_req, res) {
  if (getAuthMode() !== 'local') {
    return res.status(404).json({
      error: 'NOT_FOUND',
      code: 404,
      message: 'Not found',
    });
  }

  return res.json({
    accounts: store.users.map(({ name, email }) => ({ name, email })),
  });
}
