/* ============================================================
   统计路由（PRD 3.2.4 统计报表）
   - GET /api/stats?year=&month= 月度统计
     返回：本月收支 + 上月（算环比）、支出分类占比、近 6 月收支趋势
   ============================================================ */
const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const now = new Date();
  const y = Number(req.query.year) || now.getFullYear();
  const m = Number(req.query.month) || now.getMonth() + 1;

  try {
    /* 1. 本月 + 上月收支总计（环比用） */
    const monthRange = function (year, month) {
      const start = year + '-' + String(month).padStart(2, '0') + '-01';
      const d = new Date(year, month, 1); /* 下月 1 号 */
      const end = new Date(d.getTime() - 86400000);
      return [start, end.toISOString().slice(0, 10)];
    };
    const [cur, prev] = [monthRange(y, m), monthRange(y, m - 1)];

    const totals = {};
    for (const [range, key] of [[cur, 'current'], [prev, 'prev']]) {
      const [rows] = await pool.query(
        `SELECT type, SUM(amount) AS total FROM records
         WHERE user_id = ? AND record_date BETWEEN ? AND ? GROUP BY type`,
        [req.user.id, range[0], range[1]]
      );
      totals[key] = { income: 0, expense: 0 };
      rows.forEach(function (r) { totals[key][r.type] = Number(r.total); });
    }

    /* 2. 本月支出分类占比 */
    const [catRows] = await pool.query(
      `SELECT c.id, c.name, c.icon, SUM(r.amount) AS amount
       FROM records r JOIN categories c ON c.id = r.category_id
       WHERE r.user_id = ? AND r.type = 'expense'
         AND r.record_date BETWEEN ? AND ?
       GROUP BY c.id ORDER BY amount DESC`,
      [req.user.id, cur[0], cur[1]]
    );
    const sumExpense = catRows.reduce(function (s, r) { return s + Number(r.amount); }, 0);
    const breakdown = catRows.map(function (r) {
      return {
        id: String(r.id), name: r.name, icon: r.icon,
        amount: Number(r.amount),
        percent: sumExpense ? Math.round((Number(r.amount) / sumExpense) * 100) : 0,
      };
    });

    /* 3. 近 6 个月收支趋势（含当月） */
    const trend = [];
    for (var i = 5; i >= 0; i--) {
      const d = new Date(y, m - 1 - i, 1);
      const ty = d.getFullYear();
      const tm = d.getMonth() + 1;
      const range = monthRange(ty, tm);
      const [rows] = await pool.query(
        `SELECT type, SUM(amount) AS total FROM records
         WHERE user_id = ? AND record_date BETWEEN ? AND ? GROUP BY type`,
        [req.user.id, range[0], range[1]]
      );
      const t = { income: 0, expense: 0 };
      rows.forEach(function (r) { t[r.type] = Number(r.total); });
      trend.push({ label: (tm) + '月', income: t.income, expense: t.expense });
    }

    res.json({
      year: y, month: m,
      totals: totals.current, prevTotals: totals.prev,
      breakdown: breakdown, trend: trend,
    });
  } catch (err) {
    console.error('[stats]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
