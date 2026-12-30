/* ============================================================
   用户管理（PRD 3.2.2 / 3.2.3）—— 用户四表只读
   - GET /api/admin/users            用户列表（聚合）
   - GET /api/admin/users/:id        用户详情（账户 + 收支汇总）
   ============================================================ */
const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

/* 用户列表：用户名 | 注册时间 | 账户数 | 分类数 | 记账笔数 | 累计支出 | 累计收入 */
router.get('/users', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.username, u.created_at,
              (SELECT COUNT(*) FROM accounts a WHERE a.user_id = u.id) AS account_count,
              (SELECT COUNT(*) FROM categories c WHERE c.user_id = u.id AND c.deleted_at IS NULL) AS category_count,
              (SELECT COUNT(*) FROM records r WHERE r.user_id = u.id) AS record_count,
              COALESCE((SELECT SUM(r.amount) FROM records r WHERE r.user_id = u.id AND r.type = 'expense'), 0) AS total_expense,
              COALESCE((SELECT SUM(r.amount) FROM records r WHERE r.user_id = u.id AND r.type = 'income'), 0)  AS total_income
       FROM users u
       ORDER BY u.created_at DESC`
    );
    res.json({ users: rows.map(function (u) {
      return {
        id: String(u.id),
        username: u.username,
        createdAt: u.created_at,
        accountCount: u.account_count,
        categoryCount: u.category_count,
        recordCount: u.record_count,
        totalExpense: Number(u.total_expense),
        totalIncome: Number(u.total_income),
      };
    }) });
  } catch (err) {
    console.error('[admin users]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* 用户详情：账户列表 + 累计收支（记账明细走 /records?userId=） */
router.get('/users/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [[u]] = await pool.query(
      'SELECT id, username, created_at FROM users WHERE id = ? LIMIT 1', [id]);
    if (!u) return res.status(404).json({ error: '用户不存在' });

    /* 账户列表（含余额聚合，与用户端口径一致） */
    const [accRows] = await pool.query(
      `SELECT a.id, a.name, a.type, a.initial_balance,
              COALESCE(SUM(CASE WHEN r.type = 'income'  THEN r.amount END), 0) AS income_sum,
              COALESCE(SUM(CASE WHEN r.type = 'expense' THEN r.amount END), 0) AS expense_sum
       FROM accounts a
       LEFT JOIN records r ON r.account_id = a.id AND r.user_id = a.user_id
       WHERE a.user_id = ?
       GROUP BY a.id, a.name, a.type, a.initial_balance
       ORDER BY a.id`, [id]);
    const [expenseRows] = await pool.query(
      "SELECT COALESCE(SUM(amount), 0) AS s FROM records WHERE user_id = ? AND type = 'expense'", [id]);
    const [incomeRows] = await pool.query(
      "SELECT COALESCE(SUM(amount), 0) AS s FROM records WHERE user_id = ? AND type = 'income'", [id]);

    res.json({
      user: {
        id: String(u.id),
        username: u.username,
        createdAt: u.created_at,
        totalExpense: Number(expenseRows[0].s),
        totalIncome: Number(incomeRows[0].s),
      },
      accounts: accRows.map(function (a) {
        return {
          id: String(a.id),
          name: a.name,
          type: a.type,
          initialBalance: Number(a.initial_balance),
          balance: Number(a.initial_balance) + Number(a.income_sum) - Number(a.expense_sum),
        };
      }),
    });
  } catch (err) {
    console.error('[admin user detail]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
