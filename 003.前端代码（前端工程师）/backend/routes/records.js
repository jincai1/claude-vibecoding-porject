/* ============================================================
   记账路由（PRD 3.2.1 快速记账 / P0 编辑删除）
   - GET    /api/records?year=&month=   列表（含分类名/图标、账户名）
   - POST   /api/records               新增（校验金额/分类/账户有效）
   - DELETE /api/records/:id           删除
   ============================================================ */
const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

/* 查询列表：按月（含分类/账户名称，排序倒序） */
router.get('/', requireAuth, async (req, res) => {
  const now = new Date();
  const y = Number(req.query.year) || now.getFullYear();
  const m = Number(req.query.month) || now.getMonth() + 1;
  const start = y + '-' + String(m).padStart(2, '0') + '-01';
  const end = new Date(y, m, 1).toISOString().slice(0, 10);

  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.category_id, r.account_id, r.type, r.amount, r.record_date, r.note, r.created_at,
              c.name AS category_name, c.icon AS category_icon,
              a.name AS account_name
       FROM records r
       LEFT JOIN categories c ON c.id = r.category_id
       LEFT JOIN accounts a ON a.id = r.account_id
       WHERE r.user_id = ? AND r.record_date BETWEEN ? AND ?
       ORDER BY r.record_date DESC, r.id DESC`,
      [req.user.id, start, end]
    );
    const records = rows.map(function (r) {
      return {
        id: String(r.id),
        type: r.type,
        amount: Number(r.amount),
        date: r.record_date,
        note: r.note || '',
        categoryId: r.category_id ? String(r.category_id) : null,
        categoryName: r.category_name || '',
        categoryIcon: r.category_icon || 'category',
        accountName: r.account_name || '',
      };
    });
    res.json({ records: records, year: y, month: m });
  } catch (err) {
    console.error('[records list]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* 新增 */
router.post('/', requireAuth, async (req, res) => {
  const { type, amount, categoryId, accountId, date, note } = req.body || {};

  if (!['expense', 'income'].includes(type)) {
    return res.status(400).json({ error: '收支类型无效' });
  }
  const amt = Number(amount);
  if (!amt || amt <= 0) {
    return res.status(400).json({ error: '请输入有效金额' });
  }
  if (!date) {
    return res.status(400).json({ error: '请选择日期' });
  }

  try {
    /* 分类、账户归属校验（防串账/防脏数据） */
    if (categoryId) {
      const [cat] = await pool.query(
        'SELECT id FROM categories WHERE id = ? AND user_id = ? LIMIT 1',
        [categoryId, req.user.id]);
      if (!cat.length) return res.status(400).json({ error: '分类不存在' });
    }
    if (accountId) {
      const [acc] = await pool.query(
        'SELECT id FROM accounts WHERE id = ? AND user_id = ? LIMIT 1',
        [accountId, req.user.id]);
      if (!acc.length) return res.status(400).json({ error: '账户不存在' });
    }

    const [result] = await pool.query(
      `INSERT INTO records (user_id, type, amount, category_id, account_id, record_date, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, type, amt, categoryId || null, accountId || null,
       typeof date === 'string' ? date.slice(0, 10) : date, (note || '').slice(0, 200)]
    );
    res.status(201).json({ id: String(result.insertId) });
  } catch (err) {
    console.error('[records add]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* 删除 */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id FROM records WHERE id = ? AND user_id = ? LIMIT 1',
      [req.params.id, req.user.id]);
    if (!rows.length) return res.status(404).json({ error: '记录不存在' });
    await pool.query('DELETE FROM records WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[records delete]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
