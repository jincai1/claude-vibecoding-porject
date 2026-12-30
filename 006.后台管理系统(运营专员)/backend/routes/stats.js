/* ============================================================
   统计报表（PRD 3.2.5-3.2.8）—— 用户四表只读、全平台聚合（无 user_id 恒等过滤）
   - GET /api/admin/stats/overview   平台收支总览（注册数/笔数/累计收支/本月+环比）
   - GET /api/admin/stats/trend      近 12 月收支趋势
   - GET /api/admin/stats/categories 分类排行（Top10 跨用户）
   - GET /api/admin/stats/users      用户排行（累计支出/收入）
   ============================================================ */
const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

function rangeOf(year, month) {
  const start = year + '-' + String(month).padStart(2, '0') + '-01';
  const end = new Date(year, month, 1).toISOString().slice(0, 10);
  return [start, end];
}

/* 平台收支总览 */
router.get('/stats/overview', async (req, res) => {
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = Number(req.query.month) || now.getMonth() + 1;
  const [cur, prev] = [rangeOf(year, month), rangeOf(year, month - 1)];

  try {
    const [[u]] = await pool.query('SELECT COUNT(*) AS n FROM users', []);
    const [[r]] = await pool.query('SELECT COUNT(*) AS n FROM records', []);
    const [total] = await pool.query(
      `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS i,
              COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS e
       FROM records`, []);
    const [curRow] = await pool.query(
      `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS i,
              COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS e
       FROM records WHERE record_date BETWEEN ? AND ?`, cur);
    const [prevRow] = await pool.query(
      `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS i,
              COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS e
       FROM records WHERE record_date BETWEEN ? AND ?`, prev);

    res.json({
      userCount: u.n,
      recordCount: r.n,
      totalIncome: Number(total[0].i),
      totalExpense: Number(total[0].e),
      current: { income: Number(curRow[0].i), expense: Number(curRow[0].e) },
      prev: { income: Number(prevRow[0].i), expense: Number(prevRow[0].e) },
    });
  } catch (err) {
    console.error('[admin overview]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* 近 12 月趋势 */
router.get('/stats/trend', async (req, res) => {
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = Number(req.query.month) || now.getMonth() + 1;

  try {
    const trend = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(year, month - 1 - i, 1);
      const ty = d.getFullYear();
      const tm = d.getMonth() + 1;
      const [start, end] = rangeOf(ty, tm);
      const [rows] = await pool.query(
        `SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS i,
                COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS e
         FROM records WHERE record_date BETWEEN ? AND ?`,
        [start, end]);
      trend.push({
        label: tm + '月',
        income: Number(rows[0].i),
        expense: Number(rows[0].e),
      });
    }
    res.json({ trend });
  } catch (err) {
    console.error('[admin trend]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* 分类排行（Top10 跨用户支出聚合） */
router.get('/stats/categories', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.name, c.icon, COUNT(*) AS cnt, SUM(r.amount) AS amount
       FROM records r JOIN categories c ON c.id = r.category_id
       WHERE r.type = 'expense'
       GROUP BY c.id, c.name, c.icon
       ORDER BY amount DESC LIMIT 10`);
    const sum = rows.reduce(function (s, r) { return s + Number(r.amount); }, 0);
    res.json({
      totalExpense: sum,
      categories: rows.map(function (r) {
        return {
          id: String(r.id),
          name: r.name,
          icon: r.icon,
          count: r.cnt,
          amount: Number(r.amount),
          percent: sum ? Math.round((Number(r.amount) / sum) * 100) : 0,
        };
      }),
    });
  } catch (err) {
    console.error('[admin categories]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* 用户排行（累计支出/收入） */
router.get('/stats/users', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.username,
              COALESCE(SUM(CASE WHEN r.type='expense' THEN r.amount END),0) AS expense,
              COALESCE(SUM(CASE WHEN r.type='income' THEN r.amount END),0) AS income,
              COUNT(r.id) AS cnt
       FROM users u
       LEFT JOIN records r ON r.user_id = u.id
       GROUP BY u.id, u.username
       ORDER BY expense DESC`);
    res.json({
      users: rows.map(function (r) {
        return {
          id: String(r.id),
          username: r.username,
          expense: Number(r.expense),
          income: Number(r.income),
          count: r.cnt,
        };
      }),
    });
  } catch (err) {
    console.error('[admin users ranking]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
