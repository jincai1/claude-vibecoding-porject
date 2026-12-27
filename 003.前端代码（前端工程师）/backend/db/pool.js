/* ============================================================
   MySQL 连接池（mysql2）
   - charset=utf8mb4：保证中文（用户名/分类名）正确读写
   - 连接池复用连接，register/login 高频调用不反复建连
   ============================================================ */
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'financekeeper',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = pool;
