/* ============================================================
   会话中间件：从 Authorization: Bearer <token> 解析当前用户
   校验失败返回 401；成功则挂 req.user = { id, username }
   ============================================================ */
const pool = require('../db/pool');
const sessions = require('../db/sessions');
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const userId = token ? sessions.get(token) : undefined;

    if (!userId) {
      return res.status(401).json({ error: '未登录或会话已失效' });
    }
    const [rows] = await pool.query('SELECT id, username FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!rows.length) {
      return res.status(401).json({ error: '未登录或会话已失效' });
    }
    req.user = rows[0];
    next();
  } catch (err) {
    console.error('[requireAuth]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
}

module.exports = { requireAuth };
