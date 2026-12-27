# 财务管家 · 前端（financekeeper）

个人/家庭记账 Web App，对应 PRD V1.0.1（`001.产品PRD（产品经理）/财务管家PRD-V1.0.1.md`）。
零构建、零依赖（仅 Tailwind Play CDN 与 Google Fonts），遵循 `DESIGN.md` 的 Sakura & Lavender 设计规范。

## 快速开始

```bash
cd "003.前端代码（前端工程师）/frontend"
python -m http.server 4173
# 浏览器打开 http://localhost:4173
```

## 目录结构

```
frontend/
├── index.html                  # 根入口：按登录态分流（PRD 3.2.0）
├── pages/                      # 所有页面（应用页共用导航壳，见 app.js）
│   ├── login.html              # 登录（账号系统 V1.0.1）
│   ├── register.html           # 注册 → 自动登录
│   ├── dashboard.html          # 首页：月度概览 + 最近记账 + 分类 Top
│   ├── add-record.html         # 记一笔：类型/分类/金额/账户/日期/备注
│   ├── transactions.html       # 交易明细：筛选 + 按日分组 + 删除 + 导出
│   ├── statistics.html         # 统计：汇总卡 + 趋势折线 + 分类环形图
│   ├── accounts.html           # 账户管理：多账户 + 余额联动
│   └── settings.html           # 我的：账号信息 + 深色模式 + 退出登录
├── assets/
│   ├── css/style.css           # 全局样式：令牌类 + [hidden] 兜底 + toast
│   └── js/
│       ├── tailwind.config.js  # Tailwind 主题（全站唯一一份）
│       ├── store.js            # 数据层：localStorage、按账号隔离、聚合统计
│       ├── auth.js             # 账号层：注册/登录/登出、会话、密码哈希
│       └── app.js              # 应用壳：导航壳注入、月份切换、渲染调度
├── docs/
│   └── DESIGN.md               # Stitch 设计系统规范（Sakura & Lavender）
├── legacy/                      # Stitch 原始原型页面（历史存档）
└── README.md
```

## 设计要点

- **导航**：`app.js` 的 `NAV` 数组是全站唯一导航定义，侧栏（≥md）与移动底栏（<md）由 `mountShell()` 注入，避免各页重复 markup；当前页自动高亮。
- **账号隔离（PRD 3.2.0）**：数据键 `financekeeper.v1.data.<用户名>`，A 账号看不到 B 账号数据。
- **账号对接后端**：`auth.js` 调用 backend Express 服务（`/api/auth/register`、`/api/auth/login`），token 存本机会话，后端负责密码哈希（PRD 4.3 安全边界已上移到服务端）。后端地址默认 `http://localhost:3000`，可用 localStorage 键 `FK_API_BASE` 覆盖。
- **localStorage 不可用**时静默降级为内存态（刷新丢失），不加报错。
- **图表**：手绘 SVG（趋势折线 / 分类环形），配表格化图例；角色色走 Tailwind 令牌（`primary`/`income`/`expense`），不用品牌浅色直接画数据标记。
- **[hidden] 兜底**：`style.css` 显式声明 `[hidden]{display:none!important}`，防止 flex/grid 容器压过 hidden 属性。

## 与 PRD 的对应

| PRD 模块 | 页面 | 优先级 |
| --- | --- | --- |
| 账号系统 V1.0.1 | login / register / settings（登出） | P0 |
| 快速记账 / 编辑 / 删除 | add-record / transactions | P0 |
| 月度收支报表 / 分类占比 / 趋势 | dashboard / statistics | P0 / P0 / P1 |
| 多账户管理 | accounts | P1 |
| 选择日期 / 备注 / 自定义分类 | add-record（日期+备注；分类扩展点） | P1 |
| 导出 Excel | transactions（CSV，带 BOM，Excel 可直接打开） | P1 |
| 深色模式 | settings | — |
