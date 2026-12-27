/* ============================================================
   财务管家 · 后端入口（Express）
   - 端口：3000（.env 可改）
   - CORS：允许前端开发服务器（如 http://localhost:4173）跨域调用
   - JSON body 限制 100kb：足够覆盖请求体，又不至于被超大 body 拖垮
   ============================================================ */
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const authRouter = require('./routes/auth');
const accountsRouter = require('./routes/accounts');
const categoriesRouter = require('./routes/categories');
const statsRouter = require('./routes/stats');
const recordsRouter = require('./routes/records');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors()); /* 前端与后端不同源，开发阶段需放开跨域 */
app.use(express.json({ limit: '100kb' }));

/* 健康检查 */
app.get('/api/health', (req, res) => res.json({ ok: true }));

/* 账号路由：/api/auth/register | /api/auth/login | /api/auth/me */
app.use('/api/auth', authRouter);

/* 账户路由（PRD 3.2.3）：/api/accounts */
app.use('/api/accounts', accountsRouter);

/* 分类路由（PRD 3.2.2）：/api/categories */
app.use('/api/categories', categoriesRouter);

/* 统计路由（PRD 3.2.4）：/api/stats?year=&month= */
app.use('/api/stats', statsRouter);

/* 记账路由（PRD 3.2.1）：/api/records */
app.use('/api/records', recordsRouter);

/* 404 与错误兜底 */
app.use((req, res) => res.status(404).json({ error: '接口不存在' }));
app.use((err, req, res, next) => {
  console.error('[unhandled]', err);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`财务管家后端已启动: http://localhost:${PORT}`);
  console.log(`  POST /api/auth/register`);
  console.log(`  POST /api/auth/login`);
  console.log(`  GET  /api/auth/me`);
});
