# 财务管家 · Java 后端（Spring Boot 3 + MyBatis）

为「财务管家」提供 REST API。**接口路径与 JSON 契约与 Express 版（`003.前端代码（前端工程师）/backend`）完全一致**——前端 `FKApi` 只需把 `FK_API_BASE` 从 `http://localhost:3000` 改成 `http://localhost:8080` 即可切换到本后端。

- 数据库：同一库 `financekeeper`（MySQL 8.0，表结构见 `004.数据库脚本（数据库管理员DBA）/schema.sql`）
- 端口：8080（Express 版占 3000，两版可同机并行）

## 启动

```bash
# 要求：JDK 17+、Maven
cd "005.后端代码（Java工程师）"

# 1. 配置数据库密码（任选）
export DB_PASSWORD=你的MySQL密码        # Linux/macOS
# set DB_PASSWORD=你的MySQL密码          # Windows CMD
# $env:DB_PASSWORD="你的MySQL密码"       # PowerShell

# 2. 运行
mvn spring-boot:run
# 或打包：mvn package && java -jar target/financekeeper-backend-1.0.0.jar
```

## 接口（全部与 Express 版对齐，均返回 JSON；错误统一 {error:"..."} + 4xx）

| 方法 | 路径 | 说明 | 成功结构 |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | 注册（事务：建用户+复制默认分类+4默认账户） | `{token, user:{id,username,avatarUrl}}` |
| POST | `/api/auth/login` | 登录（明确错误：用户名不存在/密码错误） | 同上 |
| GET | `/api/auth/me` | 会话校验（Bearer token） | `{id,username,avatarUrl}` |
| PUT | `/api/auth/avatar` | 头像上传（base64 data URL） | `{ok:true, avatarUrl}` |
| GET | `/api/accounts` | 账户列表（含余额） | `{accounts:[...]}` |
| POST | `/api/accounts` | 新增 | `{account:{...}}` |
| PUT | `/api/accounts/{id}` | 修改 | `{account:{...}}` |
| DELETE | `/api/accounts/{id}` | 删除（有记录则 409） | `{ok:true}` |
| GET | `/api/categories` | 分类（?type= 过滤） | `{expense:[...], income:[...]}` |
| POST | `/api/categories?type=` | 新增（type 在 query） | `{category:{...}}` |
| PUT | `/api/categories/{id}` | 修改 | `{category:{...}}` |
| DELETE | `/api/categories/{id}` | 删除（记录归入「其他」；「其他」禁删） | `{ok:true}` |
| GET | `/api/records?year=&month=` | 当月记录（含分类/账户名） | `{records:[...]}` |
| POST | `/api/records` | 记账（校验分类/账户归属） | `{id}` |
| DELETE | `/api/records/{id}` | 删除 | `{ok:true}` |
| GET | `/api/stats?year=&month=` | 月度统计（当月+环比、支出占比、近6月趋势） | `{totals, prevTotals, breakdown, trend}` |
| GET | `/api/health` | 健康检查（免登录） | `{ok:true}` |

## 项目结构

```
005.后端代码（Java工程师）/
├── pom.xml                          # Spring Boot 3.2.5 + MyBatis 3.0.3 + MySQL
├── README.md
└── src/main/
    ├── java/com/financekeeper/
    │   ├── FinanceKeeperApplication.java     # 启动类（@MapperScan）
    │   ├── config/WebConfig.java             # CORS + 拦截器注册
    │   ├── common/
    │   │   ├── SessionManager.java          # token→userId（内存，等价 Express sessions）
    │   │   ├── AuthInterceptor.java         # Bearer token 校验（放行注册/登录/health）
    │   │   ├── GlobalExceptionHandler.java  # 异常→{error}+4xx
    │   │   └── Result.java                  # 统一响应（预留）
    │   ├── entity/   User / Account / Category / FinanceRecord
    │   ├── dto/      Register / Login / Account / Category / Record 请求体（@Valid）
    │   ├── mapper/   4 个 MyBatis 接口（XML SQL）
    │   ├── service/  Auth / Account / Category / FinanceRecord / Stats
    │   └── controller/ Auth / Account / Category / FinanceRecord / Stats / Health
    └── resources/
        ├── application.yml                  # 端口 8080 / 数据源 / MyBatis
        └── mapper/*.xml                     # 4 个 XML SQL（与表结构严格对齐）
```

## 关键实现

- **密码（PRD 4.3）**：`SHA-256(密码+盐)`（`MessageDigest`），与 Express 版及 `users` 表列对齐，永不存明文
- **注册事务**：建用户 → 复制默认分类模板 → 4 个默认账户（现金/微信/支付宝/银行卡），`@Transactional` 整体回滚
- **会话**：`SessionManager` 内存表 token→userId，`AuthInterceptor` 拦 `/api/**`（放行注册/登录/health），与 Express 的 requireAuth 等价；重启后需重新登录
- **余额**：不冗余存，`initial_balance + 收入合计 − 支出合计` 由 SQL 聚合（PRD 3.2.3）
- **分类删除**：记录归入同类型「其他」+ 软删除（事务），`ORDER BY is_other ASC` 保证「其他」永远最后
- **统计**：`/api/stats` 一次返回当月+上月合计（环比）、支出占比、近 6 月收支趋势（与 Express 字段一致）
- **金额**：`DECIMAL(12,2)`，`BigDecimal` 全链路，统计用 `divide` 保留整数百分比

## 前端切换

前端（`003.frontend`）`assets/js/api.js` 顶部：
```js
// Express 版：localStorage FK_API_BASE || 'http://localhost:3000'
// Java 版：
localStorage.setItem('FK_API_BASE', 'http://localhost:8080');
```
或浏览器控制台执行一次即可，接口契约无需任何改动。
