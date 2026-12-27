-- ============================================================
-- 财务管家 · 种子数据（seed.sql）
-- 1) 默认分类模板（PRD 3.2.2：支出10 + 收入5）
-- 2) 新用户注册时复制模板的示例（账号隔离，PRD 3.2.0）
-- 3) 演示用户 + 默认账户（便于联调，生产可删）
-- ============================================================

USE financekeeper;

-- ------------------------------------------------------------
-- 1. 默认分类模板（PRD 3.2.2，与前端 store.js DEFAULT_CATEGORIES 一致）
-- ------------------------------------------------------------
INSERT INTO categories_template (type, name, icon) VALUES
-- 支出默认分类（10个）
('expense', '餐饮', 'restaurant'),
('expense', '交通', 'directions_bus'),
('expense', '购物', 'shopping_bag'),
('expense', '娱乐', 'movie'),
('expense', '住房', 'house'),
('expense', '医疗', 'medical_services'),
('expense', '通讯', 'phone'),
('expense', '服饰', 'checkroom'),
('expense', '人情', 'card_giftcard'),
('expense', '其他', 'category'),
-- 收入默认分类（5个）
('income',  '工资', 'payments'),
('income',  '兼职', 'work'),
('income',  '奖金', 'emoji_events'),
('income',  '礼金', 'redeem'),
('income',  '其他', 'category');

-- ------------------------------------------------------------
-- 2. 新用户注册：复制默认分类为该账号的分类（账号隔离）
--    用法：将 :new_user_id 替换为注册流程生成的用户ID
-- ------------------------------------------------------------
-- INSERT INTO categories (user_id, type, name, icon, is_other)
-- SELECT :new_user_id, type, name, icon, (name = '其他')
-- FROM categories_template;

-- ------------------------------------------------------------
-- 3. 演示数据（联调用；「其他」分类 is_other=1 不可删）
-- ------------------------------------------------------------
INSERT INTO users (username, salt, password_hash) VALUES
('demo', '0123456789abcdef0123456789abcdef',
 '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8');

INSERT INTO accounts (user_id, name, type, initial_balance) VALUES
((SELECT id FROM users WHERE username='demo'), '现金',     'cash',    300.00),
((SELECT id FROM users WHERE username='demo'), '微信支付', 'wechat',  0.00),
((SELECT id FROM users WHERE username='demo'), '支付宝',   'alipay',  0.00),
((SELECT id FROM users WHERE username='demo'), '银行卡',   'bank', 10000.00);

INSERT INTO categories (user_id, type, name, icon, is_other) VALUES
((SELECT id FROM users WHERE username='demo'), 'expense', '餐饮', 'restaurant', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '交通', 'directions_bus', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '购物', 'shopping_bag', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '娱乐', 'movie', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '住房', 'house', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '医疗', 'medical_services', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '通讯', 'phone', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '服饰', 'checkroom', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '人情', 'card_giftcard', 0),
((SELECT id FROM users WHERE username='demo'), 'expense', '其他', 'category', 1),
((SELECT id FROM users WHERE username='demo'), 'income',  '工资', 'payments', 0),
((SELECT id FROM users WHERE username='demo'), 'income',  '兼职', 'work', 0),
((SELECT id FROM users WHERE username='demo'), 'income',  '奖金', 'emoji_events', 0),
((SELECT id FROM users WHERE username='demo'), 'income',  '礼金', 'redeem', 0),
((SELECT id FROM users WHERE username='demo'), 'income',  '其他', 'category', 1);

INSERT INTO records (user_id, type, amount, category_id, account_id, record_date, note) VALUES
((SELECT id FROM users WHERE username='demo'), 'expense', 58.00,
 (SELECT id FROM categories WHERE user_id=(SELECT id FROM users WHERE username='demo') AND name='餐饮'),
 (SELECT id FROM accounts WHERE user_id=(SELECT id FROM users WHERE username='demo') AND name='微信支付'),
 '2026-12-25', '午餐'),
((SELECT id FROM users WHERE username='demo'), 'expense', 26.00,
 (SELECT id FROM categories WHERE user_id=(SELECT id FROM users WHERE username='demo') AND name='交通'),
 (SELECT id FROM accounts WHERE user_id=(SELECT id FROM users WHERE username='demo') AND name='现金'),
 '2026-12-25', '地铁'),
((SELECT id FROM users WHERE username='demo'), 'income', 12000.00,
 (SELECT id FROM categories WHERE user_id=(SELECT id FROM users WHERE username='demo') AND name='工资'),
 (SELECT id FROM accounts WHERE user_id=(SELECT id FROM users WHERE username='demo') AND name='银行卡'),
 '2026-12-20', '工资');
