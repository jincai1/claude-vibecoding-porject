/* ============================================================
   会话存储（独立模块，避免 routes ↔ middleware 循环依赖）
   token → userId 的内存表；服务重启后会话失效，需重新登录。
   多实例部署时替换为 Redis 或 users_sessions 表。
   ============================================================ */
const sessions = new Map();

module.exports = sessions;
