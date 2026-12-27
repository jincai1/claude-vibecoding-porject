# 财务管家 · 后端（Express + MySQL）

对应 PRD V1.0.1「账号系统」：注册 / 登录 / 会话校验。
数据库：`004.数据库脚本（数据库管理员DBA）/schema.sql`（MySQL 8.4，库 `financekeeper`）。

## 启动

```bash
cd "003.前端代码（前端工程师）/backend"
copy .env.example .env   # 填入 DB_PASSWORD
npm install
npm start                # http://localhost:3000（开发热重载：npm run dev）
```

## 接口

| 方法 | 路径 | 说明 | 成功 | 失败 |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | 注册：建用户 + 复制默认分类 + 建默认账户 | 201 `{token,user}` | 400 参数 / 409 重名 |
| POST | `/api/auth/login` | 登录 | 200 `{token,user}` | 401 用户名不存在 / 密码错误 |
| GET | `/api/auth/me` | 会话校验（`Authorization: Bearer <token>`） | 200 `{user}` | 401 未登录/失效 |
| GET | `/api/health` | 健康检查 | 200 | — |

请求/响应体均为 JSON：`{"username":"...","password":"..."}`。

## 目录结构

```
backend/
├── server.js            # 入口：端口/CORS/JSON 解析/路由挂载
├── routes/auth.js       # 注册、登录（含密码哈希与事务）
├── middleware/auth.js    # Bearer token → req.user 会话中间件
├── db/pool.js           # mysql2 连接池（utf8mb4）
├── db/sessions.js       # 会话表 token→userId（独立模块避免循环依赖）
├── .env.example         # 配置模板（.env 已 gitignore，不入库）
└── package.json
```

## 关键实现

- **密码（PRD 4.3）**：`salt = randomBytes(16)`，`password_hash = SHA-256(密码+盐)`，与 `users` 表列宽（CHAR(32)/CHAR(64)）对齐，永不存明文
- **注册事务**：用户 → 复制 `categories_template` 为该账号分类（账号隔离）→ 4 个默认账户（现金/微信/支付宝/银行卡），任一步失败整体回滚
- **校验规则与前端同源**：用户名 2-20 位中文/字母/数字/下划线，密码 ≥ 4 位，重名返回明确错误
- **会话**：token 为 48 位随机十六进制，内存表保存；服务重启后需重新登录（原型足够，多实例部署换 Redis）
- **中文**：连接池 charset=utf8mb4，用户名/分类均可中文

## 与前端对接说明

- 前端目前仍走 localStorage 版 `FKAuth`（`frontend/assets/js/auth.js`）；接入本后端时，登录/注册改为 fetch 调上述接口，token 存 localStorage，其余页面逻辑不变
- 跨域已放开（`cors()`）；前端开发服务器（如 `python -m http.server 4173`）可直接调 `http://localhost:3000`
- 前端密码哈希在浏览器做 SHA-256 的降级逻辑（auth.js 的 file:// 兜底）可整体移除，统一由服务端哈希
