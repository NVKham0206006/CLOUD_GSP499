import store from '../data/store.js';

export function listAuditLogs(req, res) {
  const filter = typeof req.query?.filter === 'string' ? req.query.filter.trim().toLowerCase() : '';
  const logs = filter
    ? store.auditLogs.filter((entry) => entry.result.toLowerCase().includes(filter))
    : store.auditLogs;

  return res.json({ auditLogs: logs });
}
