# 财务管家 · 数据库设计说明

> 依据：`001.产品PRD（产品经理）/财务管家PRD-V1.0.1.md`（V1.0.1，含账号系统）
> 参照现有前端数据模型：`003.前端代码（前端工程师）/frontend/assets/js/store.js`、`auth.js`
> 目标库：MySQL 8.0+（InnoDB，utf8mb4）

## 1. 设计总览

4 张业务表 + 1 张模板表，围绕「**账号隔离**」（PRD 3.2.0 / 4.3）组织——所有业务表带 `user_id`，账号间数据互不串账，与前端 localStorage 按用户名隔离的语义一致。

```
┌────────────┐         ┌──────────────┐         ┌──────────────┐
│   users    │1───────*│  accounts    │         │  categories  │
│ id         │         │ id           │         │ id           │
│ username @│         │ user_id ─────┼──┐      │ user_id ─────┼──┐
│ salt      │         │ name/type    │  │      │ name/icon    │  │
│ pwd_hash  │         │ init_balance │  │      │ type         │  │
└────────────┘         └──────┬───────┘  │      │ is_other     │  │
                              │        │      └──────┬───────┘  │
                              │        │             │          │
                              │        └─────────────┴──────────┤
                              ▼                                ▼
                       ┌────────────────────────────────────────────┐
                       │                 records                   │
                       │ id / user_id / type / amount              │
                       │ category_id ──┘ / account_id ──┘          │
                       │ record_date / note / created_at           │
                       └────────────────────────────────────────────┘
```

## 2. 表清单与 PRD 对应

| 表 | 用途 | PRD 对应 |
| --- | --- | --- |
| `users` | 注册用户（用户名+密码，只存盐+哈希） | 3.2.0 账号系统、4.3 安全要求 |
| `accounts` | 现金/微信/支付宝/银行卡等账户 | 3.2.3 账户管理（P1） |
| `categories` | 支出/收入分类，含自定义增删改查 | 3.2.2 分类体系（P0 默认 / P1 自定义） |
| `categories_template` | 默认分类模板（10支出+5收入，注册时复制） | 3.2.2 分类体系 |
| `records` | 每笔记账（金额、类型、分类、账户、日期、备注） | 3.2.1 快速记账（P0） |

## 3. 关键设计决策

1. **密码永不存明文**（PRD 4.3）：`users.salt` 随机 32 位十六进制，`password_hash = SHA-256(密码 + 盐)`。账户体系启用后，前端 auth.js 的实现应同步改为调服务端接口。
2. **分类删除语义 = 归入「其他」**（前端已实现的行为）：`categories.is_other` 标记「其他」分类不可删；删除被引用分类时，`records.category_id` 重定向到该账号的「其他」分类（应用层 SQL 可用 `UPDATE records SET category_id = (SELECT id FROM categories WHERE user_id=? AND is_other=1 AND type=?) WHERE category_id=?`）。
3. **账户余额不冗余存储**（与前端 `balanceOf` 一致）：余额 = `initial_balance` + 该账户收入合计 − 支出合计。理由是避免双写不一致；如后续性能有压力，可增加 `account_balance` 列 + 触发器/定时对账。
4. **金额精度**：`DECIMAL(12,2)`（最大 99,999,999.99.99），单位元，两位小数。
5. **记录日期类型**：`record_date DATE`（PRD 3.2.1 支持补记账，粒度到天）；`created_at` 记录真实入库时间，便于审计与排序。
6. **索引策略**（PRD 4.1：10000 条数据不卡顿）：
   - `records(user_id, record_date)`：月度汇总（`totalsOfMonth`）主走此索引
   - `records(user_id, type, record_date)`：收支分别聚合
   - `records(user_id, category_id)`：分类占比（`categoryBreakdown`）
   - `categories(user_id, type)`：记账页候选分类
7. **默认分类为模板数据**：`categories_template` 表保存 PRD 3.2.2 的 10 支出 + 5 收入模板；新用户注册时复制为该账号的自定义分类（账号隔离，PRD 3.2.0）。
8. **软删除分类**（可选但推荐）：`deleted_at` 字段，列表页过滤。默认分类模板不软删。

## 4. 文件清单

| 文件 | 内容 |
| --- | --- |
| `schema.sql` | 库 + 5 张表 DDL + 索引 |
| `seed.sql` | 分类模板（PRD 3.2.2 默认分类）+ 演示用户/账户 |

## 5. 常用查询（对应前端已实现的聚合逻辑）

```sql
-- 月度收支（PRD 3.2.4 本月收入/支出/结余）
SELECT type, SUM(amount) FROM records
WHERE user_id = ? AND record_date BETWEEN ? AND ? GROUP BY type;

-- 分类占比（PRD 3.2.4 分类统计）
SELECT c.name, SUM(r.amount) AS amount
FROM records r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = ? AND r.type = 'expense'
  AND r.record_date BETWEEN ? AND ?
GROUP BY c.id ORDER BY amount DESC;

-- 账户余额（PRD 3.2.3）
SELECT a.id, a.name,
       a.initial_balance
     + COALESCE(SUM(CASE WHEN r.type='income'  THEN r.amount END),0)
     - COALESCE(SUM(CASE WHEN r.type='expense' THEN r.amount END),0) AS balance
FROM accounts a
LEFT JOIN records r ON r.account_id = a.id AND r.user_id = a.user_id
WHERE a.user_id = ? GROUP BY a.id;
```

## 6. 边界说明（当前前端 → DB 的迁移映射）

| 前端（localStorage 键） | DB 表 |
| --- | --- |
| `financekeeper.v1.users`（盐+哈希） | `users` |
| `financekeeper.v1.data.<用户名>.accounts` | `accounts`（带 `user_id`） |
| `financekeeper.v1.data.<用户名>.categories` | `categories`（带 `user_id`） |
| `financekeeper.v1.data.<用户名>.records` | `records`（带 `user_id`） |
| `financekeeper.v1.avatar.<用户名>` | `users.avatar_url`（建议，后续版本） |
