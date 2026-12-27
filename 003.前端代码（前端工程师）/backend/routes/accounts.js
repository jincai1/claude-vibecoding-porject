/* ============================================================
   账户路由（PRD 3.2.3 账户管理 P1）
   - GET    /api/accounts          列表（含余额计算）
   - POST   /api/accounts          新增
   - PUT    /api/accounts/:id      修改
   - DELETE /api/accounts/:id      删除
   ============================================================ */
const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

async function getAccountWithBalance(userId, accountId) {
  const [rows] = await pool.query(
    `SELECT a.id, a.name, a.type, a.initial_balance,
            COALESCE(SUM(CASE WHEN r.type='income'  THEN r.amount END), 0) AS income_sum,
            COALESCE(SUM(CASE WHEN r.type='expense' THEN r.amount END), 0) AS expense_sum
     FROM accounts a
     LEFT JOIN records r ON r.account_id = a.id AND r.user_id = a.user_id
     WHERE a.id = ? AND a.user_id = ?
     GROUP BY a.id`,
    [accountId, userId]
  );
  if (!rows.length) return null;
  const a = rows[0];
  return {
    id: String(a.id),
    name: a.name,
    type: a.type,
    initialBalance: Number(a.initial_balance),
    balance: Number(a.initial_balance) + Number(a.income_sum) - Number(a.expense_sum),
  };
}

router.get('/', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, type, initial_balance FROM accounts WHERE user_id = ? ORDER BY id',
      [req.user.id]
    );
    const accounts = [];
    for (const a of rows) {
      accounts.push(await getAccountWithBalance(req.user.id, a.id));
    }
    res.json({ accounts });
  } catch (err) {
    console.error('[accounts list]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  const { name, type, initialBalance } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: '请输入账户名称' });
  }
  const validTypes = ['cash', 'bank', 'wechat', 'alipay'];
  if (type && !validTypes.includes(type)) {
    return res.status(400).json({ error: '账户类型无效' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO accounts (user_id, name, type, initial_balance) VALUES (?, ?, ?, ?)',
      [req.user.id, name.trim(), type || 'cash', Number(initialBalance) || 0]
    );
    const acc = await getAccountWithBalance(req.user.id, result.insertId);
    res.status(201).json({ account: acc });
  } catch (err) {
    console.error('[accounts add]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.put('/:id', requireAuth, async (req, res) => {
  const { name, type, initialBalance } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: '请输入账户名称' });
  }
  const validTypes = ['cash', 'bank', 'wechat', 'alipay'];
  if (type && !validTypes.includes(type)) {
    return res.status(400).json({ error: '账户类型无效' });
  }
  try {
    const [rows] = await pool.query(
      'SELECT id FROM accounts WHERE id = ? AND user_id = ? LIMIT 1',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: '账户不存在' });
    await pool.query(
      'UPDATE accounts SET name = ?, type = ?, initial_balance = ? WHERE id = ? AND user_id = ?',
      [name.trim(), type || 'cash', Number(initialBalance) || 0, req.params.id, req.user.id]
    );
    const acc = await getAccountWithBalance(req.user.id, req.params.id);
    res.json({ account: acc });
  } catch (err) {
    console.error('[accounts update]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id FROM accounts WHERE id = ? AND user_id = ? LIMIT 1',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: '账户不存在' });
    const [hasRecords] = await pool.query(
      'SELECT id FROM records WHERE account_id = ? AND user_id = ? LIMIT 1',
      [req.params.id, req.user.id]
    );
    if (hasRecords.length) {
      return res.status(409).json({ error: '该账户下有记账记录，无法删除' });
    }
    await pool.query('DELETE FROM accounts WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[accounts delete]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
