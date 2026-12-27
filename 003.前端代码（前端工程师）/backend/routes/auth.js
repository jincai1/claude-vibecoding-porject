/* ============================================================
   账号路由（PRD 3.2.0 账号系统）
   - POST /api/auth/register  注册 → 自动登录，返回 token
   - POST /api/auth/login     登录 → 返回 token
   - GET  /api/auth/me        会话校验：token → 当前用户
   密码协议（PRD 4.3）：salt 随机 32 位十六进制，
   password_hash = SHA-256(密码 + 盐)，永不存明文。
   ============================================================ */
const express = require('express');
const crypto = require('crypto');
const pool = require('../db/pool');
const sessions = require('../db/sessions');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const USERNAME_RE = /^[\u4e00-\u9fa5A-Za-z0-9_]{2,20}$/;

/* 密码哈希：SHA-256(密码 + 盐) → 64 位十六进制（与 schema.sql 对齐） */
function hashPassword(password, salt) {
  return crypto.createHash('sha256').update(password + salt, 'utf8').digest('hex');
}

function issueToken(userId) {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, userId);
  return token;
}

/* ---------- 注册 ---------- */
router.post('/register', async (req, res) => {
  const { username, password } = req.body || {};

  /* 参数校验（与前端 auth.js 同规则） */
  if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
    return res.status(400).json({ error: '用户名需为 2-20 位中文、字母、数字或下划线' });
  }
  if (typeof password !== 'string' || password.length < 4) {
    return res.status(400).json({ error: '密码至少 4 位' });
  }

  try {
    /* 重名检查（users.username 有唯一索引，双保险） */
    const [dups] = await pool.query('SELECT id FROM users WHERE username = ? LIMIT 1', [username]);
    if (dups.length) {
      return res.status(409).json({ error: '用户名已被注册' });
    }

    const salt = crypto.randomBytes(16).toString('hex'); /* 32 位十六进制，用户名不可预测盐 */
    const passwordHash = hashPassword(password, salt);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      /* 1) 建用户 */
      const [userResult] = await conn.query(
        'INSERT INTO users (username, salt, password_hash) VALUES (?, ?, ?)',
        [username, salt, passwordHash]
      );
      const userId = userResult.insertId;

      /* 2) 复制默认分类模板为该账号的分类（PRD 3.2.0 账号隔离） */
      await conn.query(
        `INSERT INTO categories (user_id, type, name, icon, is_other)
         SELECT ?, type, name, icon, (name = '其他') FROM categories_template`,
        [userId]
      );

      /* 3) 默认账户（PRD 3.2.3：现金 / 微信支付 / 支付宝 / 银行卡） */
      await conn.query(
        `INSERT INTO accounts (user_id, name, type, initial_balance) VALUES (?, '现金', 'cash', 0),
                                                                     (?, '微信支付', 'wechat', 0),
                                                                     (?, '支付宝', 'alipay', 0),
                                                                     (?, '银行卡', 'bank', 0)`,
        [userId, userId, userId, userId]
      );

      await conn.commit();
      const token = issueToken(userId);
      res.status(201).json({ token, user: { id: userId, username } });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('[register]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ---------- 登录 ---------- */
router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};

  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: '请输入用户名和密码' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, username, salt, password_hash FROM users WHERE username = ? LIMIT 1',
      [username]
    );
    const user = rows[0];

    /* 明确错误区分（PRD 3.2.0）：用户名不存在 / 密码错误 */
    if (!user) {
      return res.status(401).json({ error: '用户名不存在' });
    }
    if (hashPassword(password, user.salt) !== user.password_hash) {
      return res.status(401).json({ error: '密码错误' });
    }

    const token = issueToken(user.id);
    res.json({ token, user: { id: user.id, username: user.username } });
  } catch (err) {
    console.error('[login]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ---------- 会话校验（前端带 Bearer token 调本接口验证登录态） ---------- */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, avatar_url FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    if (!rows.length) return res.status(401).json({ error: '用户不存在' });
    res.json({ user: { id: rows[0].id, username: rows[0].username, avatarUrl: rows[0].avatar_url || '' } });
  } catch (err) {
    console.error('[me]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ---------- 头像上传（PRD：设置页修改头像，存到数据库） ---------- */
router.put('/avatar', requireAuth, async (req, res) => {
  const { avatar } = req.body || {};
  if (!avatar || typeof avatar !== 'string' || !avatar.startsWith('data:image/')) {
    return res.status(400).json({ error: '头像数据无效' });
  }
  try {
    await pool.query('UPDATE users SET avatar_url = ? WHERE id = ?', [avatar, req.user.id]);
    res.json({ ok: true, avatarUrl: avatar });
  } catch (err) {
    console.error('[avatar]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
