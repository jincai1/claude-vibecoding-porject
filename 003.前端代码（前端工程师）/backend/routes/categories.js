/* ============================================================
   分类路由（PRD 3.2.2 分类体系）
   - GET    /api/categories?type=expense|income  列表（排除软删）
   - POST   /api/categories                     新增
   - PUT    /api/categories/:id                 修改
   - DELETE /api/categories/:id                 删除（被引用记录归入「其他」）
   ============================================================ */
const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

/* ---------- 列表 ---------- */
router.get('/', requireAuth, async (req, res) => {
  const type = req.query.type;
  if (type && !['expense', 'income'].includes(type)) {
    return res.status(400).json({ error: '分类类型无效' });
  }
  try {
    const [rows] = await pool.query(
      `SELECT id, type, name, icon, is_other
       FROM categories
       WHERE user_id = ? AND deleted_at IS NULL
       ${type ? 'AND type = ?' : ''}
       ORDER BY is_other ASC, id`,
      type ? [req.user.id, type] : [req.user.id]
    );
    const grouped = { expense: [], income: [] };
    rows.forEach(function (c) {
      const item = { id: String(c.id), name: c.name, icon: c.icon, isOther: !!c.is_other };
      grouped[c.type].push(item);
    });
    res.json(grouped);
  } catch (err) {
    console.error('[categories list]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ---------- 新增 ---------- */
router.post('/', requireAuth, async (req, res) => {
  const { type, name, icon } = req.body || {};
  if (!['expense', 'income'].includes(type)) {
    return res.status(400).json({ error: '分类类型无效' });
  }
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: '请输入分类名称' });
  }
  if (!icon || typeof icon !== 'string') {
    return res.status(400).json({ error: '请选择图标' });
  }
  try {
    const [dups] = await pool.query(
      'SELECT id FROM categories WHERE user_id = ? AND type = ? AND name = ? LIMIT 1',
      [req.user.id, type, name.trim()]
    );
    if (dups.length) return res.status(409).json({ error: '同名分类已存在' });

    const [result] = await pool.query(
      'INSERT INTO categories (user_id, type, name, icon, is_other) VALUES (?, ?, ?, ?, 0)',
      [req.user.id, type, name.trim(), icon]
    );
    res.status(201).json({
      category: { id: String(result.insertId), type, name: name.trim(), icon, isOther: false },
    });
  } catch (err) {
    console.error('[categories add]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ---------- 修改 ---------- */
router.put('/:id', requireAuth, async (req, res) => {
  const { name, icon } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: '请输入分类名称' });
  }
  if (!icon || typeof icon !== 'string') {
    return res.status(400).json({ error: '请选择图标' });
  }
  try {
    const [rows] = await pool.query(
      'SELECT id, type FROM categories WHERE id = ? AND user_id = ? AND deleted_at IS NULL LIMIT 1',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: '分类不存在' });

    const [dups] = await pool.query(
      'SELECT id FROM categories WHERE user_id = ? AND type = ? AND name = ? AND id <> ? LIMIT 1',
      [req.user.id, rows[0].type, name.trim(), req.params.id]
    );
    if (dups.length) return res.status(409).json({ error: '同名分类已存在' });

    await pool.query(
      'UPDATE categories SET name = ?, icon = ? WHERE id = ? AND user_id = ?',
      [name.trim(), icon, req.params.id, req.user.id]
    );
    res.json({ category: { id: String(req.params.id), name: name.trim(), icon } });
  } catch (err) {
    console.error('[categories update]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ---------- 删除（被引用记录归入「其他」） ---------- */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, type, is_other FROM categories WHERE id = ? AND user_id = ? AND deleted_at IS NULL LIMIT 1',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: '分类不存在' });
    const cat = rows[0];

    if (cat.is_other) {
      return res.status(403).json({ error: '「其他」分类不可删除' });
    }

    const [otherRows] = await pool.query(
      'SELECT id FROM categories WHERE user_id = ? AND type = ? AND is_other = 1 LIMIT 1',
      [req.user.id, cat.type]
    );
    const otherId = otherRows.length ? otherRows[0].id : null;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      if (otherId) {
        await conn.query(
          'UPDATE records SET category_id = ? WHERE user_id = ? AND category_id = ?',
          [otherId, req.user.id, cat.id]
        );
      }
      await conn.query(
        'UPDATE categories SET deleted_at = NOW() WHERE id = ? AND user_id = ?',
        [cat.id, req.user.id]
      );
      await conn.commit();
      res.json({ ok: true });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('[categories delete]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
