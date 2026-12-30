/* ============================================================
   管理员认证（PRD 3.2.1）—— 唯一允许写 admins 的路由（登录读凭据）
   - POST /api/admin/auth/login  登录（admins 表校验）
   - GET  /api/admin/auth/me    会话校验
   登录失败：用户名不存在 / 密码错误 → 401
   ============================================================ */
const express = require('express');
const crypto = require('crypto');
const pool = require('../db/pool');
const sessions = require('../db/adminSessions');

const router = express.Router();

function hashPassword(password, salt) {
  return crypto.createHash('sha256').update(password + salt, 'utf8').digest('hex');
}

function issueToken(adminId) {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, adminId);
  return token;
}

/* 登录（仅此接口读 admins） */
router.post('/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: '请输入用户名和密码' });
  }
  try {
    const [rows] = await pool.query(
      'SELECT id, username, salt, password_hash, role FROM admins WHERE username = ? LIMIT 1',
      [username]
    );
    const admin = rows[0];
    if (!admin) return res.status(401).json({ error: '用户名不存在' });
    if (hashPassword(password, admin.salt) !== admin.password_hash) {
      return res.status(401).json({ error: '密码错误' });
    }
    const token = issueToken(admin.id);
    res.json({ token, admin: { id: admin.id, username: admin.username, role: admin.role } });
  } catch (err) {
    console.error('[admin login]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* 会话校验（管理员身份，与用户端隔离） */
router.get('/auth/me', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, role FROM admins WHERE id = ? LIMIT 1',
      [req.adminId]
    );
    if (!rows.length) return res.status(401).json({ error: '未登录或会话已失效' });
    res.json({ admin: rows[0] });
  } catch (err) {
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
