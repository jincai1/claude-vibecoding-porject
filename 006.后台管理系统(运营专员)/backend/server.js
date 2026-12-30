/* ============================================================
   后台管理系统后端入口（Express，端口 3001）
   - 认证：/api/admin/auth/**（admins 表，独立会话）
   - 数据：/api/admin/**（用户四表只读，全平台聚合）
   - 健康检查：GET /api/health（免登录）
   ============================================================ */
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const adminAuth = require('./middleware/adminAuth');
const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');
const recordsRouter = require('./routes/records');
const statsRouter = require('./routes/stats');

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

/* 健康检查（免登录） */
app.get('/api/health', (req, res) => res.json({ ok: true }));

/* 管理员路由：认证 + 数据（数据路由统一过 adminAuth） */
app.use('/api/admin', adminAuth);
app.use('/api/admin', authRouter);
app.use('/api/admin', usersRouter);
app.use('/api/admin', recordsRouter);
app.use('/api/admin', statsRouter);

/* 404 与错误兜底 */
app.use((req, res) => res.status(404).json({ error: '接口不存在' }));
app.use((err, req, res, next) => {
  console.error('[unhandled]', err);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`后台管理系统后端已启动: http://localhost:${PORT}`);
  console.log(`  POST /api/admin/auth/login    管理员登录（admins 表）`);
  console.log(`  GET  /api/admin/users          用户列表/详情`);
  console.log(`  GET  /api/admin/records        全平台明细 + /export 导出`);
  console.log(`  GET  /api/admin/stats/**       总览/趋势/排行`);
});
