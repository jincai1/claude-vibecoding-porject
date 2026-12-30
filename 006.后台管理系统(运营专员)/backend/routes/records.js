/* ============================================================
   全平台记账明细（PRD 3.2.4）+ CSV 导出（3.2.9）—— records 只读
   - GET /api/admin/records?year=&month=&userId=（均可选）
   - GET /api/admin/export?year=&month=&userId=（同上）
   ============================================================ */
const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

function rangeOf(year, month) {
  const start = year + '-' + String(month).padStart(2, '0') + '-01';
  const end = new Date(year, month, 1).toISOString().slice(0, 10);
  return [start, end];
}

/* 明细列表 */
router.get('/records', async (req, res) => {
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = Number(req.query.month) || now.getMonth() + 1;
  const userId = req.query.userId ? Number(req.query.userId) : null;
  const [start, end] = rangeOf(year, month);

  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.user_id, r.type, r.amount, r.record_date, r.note,
              u.username AS username,
              c.name AS category_name, c.icon AS category_icon,
              a.name AS account_name
       FROM records r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN categories c ON c.id = r.category_id
       LEFT JOIN accounts a ON a.id = r.account_id
       ${userId ? 'WHERE r.user_id = ? AND ' : 'WHERE '}
         r.record_date BETWEEN ? AND ?
       ORDER BY r.record_date DESC, r.id DESC`,
      userId ? [userId, start, end] : [start, end]
    );

    res.json({
      records: rows.map(function (r) {
        return {
          id: String(r.id),
          userId: String(r.user_id),
          username: r.username,
          type: r.type,
          amount: Number(r.amount),
          date: r.record_date,
          note: r.note || '',
          categoryName: r.category_name || '',
          categoryIcon: r.category_icon || 'category',
          accountName: r.account_name || '',
        };
      }),
      year, month,
    });
  } catch (err) {
    console.error('[admin records]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* CSV 导出（UTF-8 BOM，Excel 可直接打开；随筛选条件） */
router.get('/export', async (req, res) => {
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = Number(req.query.month) || now.getMonth() + 1;
  const userId = req.query.userId ? Number(req.query.userId) : null;
  const [start, end] = rangeOf(year, month);

  try {
    const [rows] = await pool.query(
      `SELECT r.record_date, u.username AS username, r.type,
              c.name AS category_name, a.name AS account_name,
              r.amount, r.note
       FROM records r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN categories c ON c.id = r.category_id
       LEFT JOIN accounts a ON a.id = r.account_id
       ${userId ? 'WHERE r.user_id = ? AND ' : 'WHERE '}
         r.record_date BETWEEN ? AND ?
       ORDER BY r.record_date DESC`,
      userId ? [userId, start, end] : [start, end]
    );

    const header = '日期,用户名,类型,分类,账户,金额,备注';
    const body = rows.map(function (r) {
      return [
        r.record_date,
        (r.username || '').replace(/[\r\n,]/g, ' '),
        r.type === 'income' ? '收入' : '支出',
        (r.category_name || '').replace(/[\r\n,]/g, ' '),
        (r.account_name || '').replace(/[\r\n,]/g, ' '),
        r.amount,
        (r.note || '').replace(/[\r\n,]/g, ' '),
      ].join(',');
    });
    const csv = '\ufeff' + header + '\n' + body.join('\n');
    res.setHeader('Content-Type', 'text/csv;charset=utf-8');
    res.setHeader('Content-Disposition',
      'attachment; filename="平台记账明细_' + year + '-' + String(month).padStart(2, '0') + '.csv"');
    res.send(csv);
  } catch (err) {
    console.error('[admin export]', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
