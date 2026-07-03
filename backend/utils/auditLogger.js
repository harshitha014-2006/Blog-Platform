import AuditLog from '../models/AuditLog.js';

/**
 * Helper to log audit events asynchronously.
 * @param {Object} params
 * @param {string} [params.userId] - ID of the user performing action
 * @param {string} params.action - Action name (e.g. USER_LOGIN, POST_DELETED)
 * @param {Object} [params.req] - Express request object to capture headers and IP
 * @param {Object} [params.details] - Any extra information or metadata to save
 */
export const logAudit = async ({ userId, action, req, details }) => {
  try {
    let ipAddress = '';
    let userAgent = '';

    if (req) {
      ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip || '';
      userAgent = req.headers['user-agent'] || '';
    }

    await AuditLog.create({
      user: userId || null,
      action,
      ipAddress,
      userAgent,
      details,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
};
