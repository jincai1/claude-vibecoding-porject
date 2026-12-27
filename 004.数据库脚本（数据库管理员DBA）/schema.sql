-- ============================================================
-- 财务管家 · 数据库表结构（schema.sql）
-- 目标：MySQL 8.0+ / InnoDB / utf8mb4
-- 依据：财务管家PRD-V1.0.1（账号系统 V1.0.1）
-- 说明：所有业务表带 user_id，实现 PRD 3.2.0 数据按账号隔离
-- ============================================================

CREATE DATABASE IF NOT EXISTS financekeeper
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE financekeeper;

-- ------------------------------------------------------------
-- 1. users：注册用户（PRD 3.2.0 / 4.3 密码只存盐+哈希）
-- ------------------------------------------------------------
CREATE TABLE users (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(20)  NOT NULL COMMENT '2-20位中文/字母/数字/下划线',
  salt          CHAR(32)     NOT NULL COMMENT '注册时生成的随机盐（十六进制）',
  password_hash CHAR(64)    NOT NULL COMMENT 'SHA-256(密码+盐)，永不存明文',
  avatar_url   MEDIUMTEXT    NULL     COMMENT '头像（base64 data URL，MEDIUMTEXT 可存约 16MB）',
  created_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP
                            ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='注册用户（数据所有者）';

-- ------------------------------------------------------------
-- 2. accounts：账户（PRD 3.2.3，可设初始余额）
--    余额不冗余存储：initial_balance + 收入合计 − 支出合计
-- ------------------------------------------------------------
CREATE TABLE accounts (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        BIGINT UNSIGNED NOT NULL,
  name           VARCHAR(50)   NOT NULL COMMENT '账户名称（可自定义）',
  type           ENUM('cash','bank','wechat','alipay') NOT NULL
                 COMMENT '现金/银行卡/微信支付/支付宝',
  initial_balance DECIMAL(12,2) NOT NULL DEFAULT 0.00
                 COMMENT '初始余额（元）',
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
                              ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_user (user_id),
  CONSTRAINT fk_accounts_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='支付账户';

-- ------------------------------------------------------------
-- 3. categories_template：默认分类模板（PRD 3.2.2）
--    新用户注册时复制为该账号的 categories（账号隔离）
-- ------------------------------------------------------------
CREATE TABLE categories_template (
  id    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  type  ENUM('expense','income') NOT NULL,
  name  VARCHAR(20) NOT NULL COMMENT '分类名称',
  icon  VARCHAR(50) NOT NULL COMMENT 'Material 图标名'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='默认分类模板（10支出+5收入）';

-- ------------------------------------------------------------
-- 4. categories：分类（PRD 3.2.2 默认 + 自定义增删改查）
--    is_other=1 的「其他」分类不可删；删分类时记录归入「其他」
-- ------------------------------------------------------------
CREATE TABLE categories (
  id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT UNSIGNED NOT NULL,
  type       ENUM('expense','income') NOT NULL COMMENT '支出/收入',
  name       VARCHAR(20)  NOT NULL COMMENT '分类名称',
  icon       VARCHAR(50)  NOT NULL COMMENT 'Material 图标名',
  is_other   TINYINT(1)   NOT NULL DEFAULT 0
             COMMENT '1=「其他」分类，删除时记录归入此类，不可删',
  deleted_at DATETIME     NULL COMMENT '软删除时间（NULL=有效）',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
                           ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_user_type (user_id, type),
  CONSTRAINT fk_categories_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT uk_user_cat_name
    UNIQUE (user_id, type, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收支分类（按账号隔离）';

-- ------------------------------------------------------------
-- 5. records：记账（PRD 3.2.1 快速记账 / 3.2.4 明细）
--    amount DECIMAL(12,2)，单位元；record_date 支持补记账
-- ------------------------------------------------------------
CREATE TABLE records (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      BIGINT UNSIGNED NOT NULL,
  type         ENUM('expense','income') NOT NULL,
  amount       DECIMAL(12,2) NOT NULL COMMENT '金额（元）',
  category_id  BIGINT UNSIGNED NULL
               COMMENT '分类ID（删除分类时归入「其他」）',
  account_id   BIGINT UNSIGNED NULL COMMENT '支付账户ID',
  record_date  DATE          NOT NULL COMMENT '记账日期（支持补录）',
  note         VARCHAR(200)  NULL COMMENT '备注',
  created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                              ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_user_date (user_id, record_date),
  KEY idx_user_type_date (user_id, type, record_date),
  KEY idx_user_category (user_id, category_id),
  CONSTRAINT fk_records_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_records_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_records_account
    FOREIGN KEY (account_id) REFERENCES accounts(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收支记录（月度汇总主走 idx_user_date）';
