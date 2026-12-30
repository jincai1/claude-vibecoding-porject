/* ============================================================
   管理员会话中间件（PRD 4.3：与用户端会话隔离）
   - 放行：POST /api/admin/auth/login、GET /api/health
   - 管理员 token 有效 → req.adminId
   - 用户端 token（发往 /api/admin/*）→ 403（token 不在本会话表）
   - 无 token → 401
   ============================================================ */
const sessions = require('../db/adminSessions');

module.exports = function adminAuth(req, res, next) {
  const path = req.path;

  /* 放行：登录 + 健康检查 */
  if ((req.method === 'POST' && path === '/auth/login') || (req.method === 'GET' && path === '/health')) {
    return next();
  }

  /* token 支持 header 或 query（CSV 导出是浏览器直链下载，无法带 header） */
  const header = req.headers.authorization || '';
  const queryToken = req.query && req.query.token ? req.query.token : null;
  const token = header.startsWith('Bearer ') ? header.slice(7) : queryToken;
  const adminId = token ? sessions.get(token) : undefined;

  if (!adminId) {
    /* 用户端 token 或无 token：一律拒绝 */
    return res.status(401).json({ error: '未登录或会话已失效' });
  }
  req.adminId = adminId;
  req.adminToken = token;
  next();
};
