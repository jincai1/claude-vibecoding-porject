/* ============================================================
   财务管家 · 数据层（store.js）
   - localStorage 持久化，键名按账号隔离（PRD 3.2.0 数据隔离）
   - 默认分类 / 默认账户（PRD 3.2.2 / 3.2.3）
   - 月度聚合统计（原 001 PRD web 版 store 的等价实现）
   ============================================================ */
(function () {
  'use strict';

  var PREFIX = 'financekeeper.v1.';
  var now = new Date();

  /* ---------- PRD 3.2.2 默认分类 ---------- */
  var DEFAULT_CATEGORIES = {
    expense: [
      { id: 'cat-food', name: '餐饮', icon: 'restaurant' },
      { id: 'cat-transport', name: '交通', icon: 'directions_bus' },
      { id: 'cat-shopping', name: '购物', icon: 'shopping_bag' },
      { id: 'cat-fun', name: '娱乐', icon: 'movie' },
      { id: 'cat-house', name: '住房', icon: 'house' },
      { id: 'cat-medical', name: '医疗', icon: 'medical_services' },
      { id: 'cat-phone', name: '通讯', icon: 'phone' },
      { id: 'cat-clothes', name: '服饰', icon: 'checkroom' },
      { id: 'cat-gift', name: '人情', icon: 'card_giftcard' },
      { id: 'cat-other-e', name: '其他', icon: 'category' },
    ],
    income: [
      { id: 'cat-salary', name: '工资', icon: 'payments' },
      { id: 'cat-parttime', name: '兼职', icon: 'work' },
      { id: 'cat-bonus', name: '奖金', icon: 'emoji_events' },
      { id: 'cat-gift-i', name: '礼金', icon: 'redeem' },
      { id: 'cat-other-i', name: '其他', icon: 'category' },
    ],
  };

  /* ---------- PRD 3.2.3 默认账户 ---------- */
  var DEFAULT_ACCOUNTS = [
    { id: 'acc-cash', name: '现金', type: 'cash', initialBalance: 0 },
    { id: 'acc-wechat', name: '微信支付', type: 'wechat', initialBalance: 0 },
    { id: 'acc-alipay', name: '支付宝', type: 'alipay', initialBalance: 0 },
    { id: 'acc-bank', name: '银行卡', type: 'bank', initialBalance: 0 },
  ];

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function todayKey(offsetDays) {
    var d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function seedDemo() {
    return {
      accounts: DEFAULT_ACCOUNTS,
      categories: DEFAULT_CATEGORIES,
      records: [
        { id: uid(), type: 'expense', categoryId: 'cat-food', amount: 58, accountId: 'acc-wechat', date: todayKey(0), note: '午餐' },
        { id: uid(), type: 'expense', categoryId: 'cat-transport', amount: 26, accountId: 'acc-cash', date: todayKey(1), note: '地铁' },
        { id: uid(), type: 'expense', categoryId: 'cat-shopping', amount: 199, accountId: 'acc-alipay', date: todayKey(2), note: '日用品' },
        { id: uid(), type: 'expense', categoryId: 'cat-food', amount: 142.5, accountId: 'acc-alipay', date: todayKey(3), note: '超市采购' },
        { id: uid(), type: 'expense', categoryId: 'cat-fun', amount: 90, accountId: 'acc-wechat', date: todayKey(5), note: '电影' },
        { id: uid(), type: 'income', categoryId: 'cat-salary', amount: 12000, accountId: 'acc-bank', date: todayKey(7), note: '工资' },
      ],
    };
  }

  /* ---------- 读写（按账号隔离） ---------- */
  function dataKey(username) {
    return PREFIX + 'data.' + username;
  }

  function load(username) {
    var raw = null;
    try {
      raw = localStorage.getItem(dataKey(username));
    } catch (e) {
      /* localStorage 不可用：内存态，刷新丢失（预期降级） */
    }
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) { /* 损坏数据回退到种子 */ }
    }
    var seed = seedDemo();
    save(username, seed);
    return seed;
  }

  function save(username, state) {
    try {
      localStorage.setItem(dataKey(username), JSON.stringify(state));
    } catch (e) { /* 静默降级 */ }
  }

  function categoryMap(state) {
    var map = {};
    ['expense', 'income'].forEach(function (t) {
      (state.categories[t] || []).forEach(function (c) {
        map[c.id] = c;
      });
    });
    return map;
  }

  /* ---------- 聚合统计 ---------- */
  function totalsOfMonth(state, year, month) {
    var prefix = year + '-' + String(month).padStart(2, '0');
    var income = 0;
    var expense = 0;
    state.records.forEach(function (r) {
      if (r.date.slice(0, 7) === prefix) {
        if (r.type === 'income') income += r.amount;
        else expense += r.amount;
      }
    });
    return { income: income, expense: expense, balance: income - expense };
  }

  function categoryBreakdown(state, year, month, type) {
    var prefix = year + '-' + String(month).padStart(2, '0');
    var totals = {};
    state.records.forEach(function (r) {
      if (r.date.slice(0, 7) === prefix && r.type === type) {
        totals[r.categoryId] = (totals[r.categoryId] || 0) + r.amount;
      }
    });
    var cats = categoryMap(state)[type === 'expense' ? 'expense' : 'income'];
    var cmap = {};
    (state.categories[type] || []).forEach(function (c) { cmap[c.id] = c; });
    var rows = Object.keys(totals)
      .map(function (id) {
        return { id: id, name: (cmap[id] || {}).name || id, icon: (cmap[id] || {}).icon || 'category', amount: totals[id] };
      })
      .sort(function (a, b) { return b.amount - a.amount; });
    var sum = rows.reduce(function (s, r) { return s + r.amount; }, 0);
    rows.forEach(function (r) { r.percent = sum ? Math.round((r.amount / sum) * 100) : 0; });
    return rows;
  }

  function recordsInMonth(state, year, month) {
    var prefix = year + '-' + String(month).padStart(2, '0');
    return state.records
      .filter(function (r) { return r.date.slice(0, 7) === prefix; })
      .sort(function (a, b) { return (a.date < b.date ? 1 : a.date > b.date ? -1 : 0); });
  }

  /* ---------- 导出（Excel 可直接打开的 CSV，带 BOM） ---------- */
  function exportExcel(state, year, month) {
    var rows = recordsInMonth(state, year, month);
    var cmap = categoryMap(state);
    var lines = ['日期,类型,分类,账户,金额,备注'];
    rows.forEach(function (r) {
      var acc = (state.accounts.find(function (a) { return a.id === r.accountId; }) || {}).name || '';
      lines.push(
        [
          r.date,
          r.type === 'income' ? '收入' : '支出',
          (cmap[r.categoryId] || {}).name || r.categoryId,
          acc,
          r.amount,
          (r.note || '').replace(/[\r\n,]/g, ' '),
        ].join(',')
      );
    });
    var blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '财务管家_' + year + '-' + String(month).padStart(2, '0') + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  window.FKStore = {
    defaultCategories: DEFAULT_CATEGORIES,
    defaultAccounts: DEFAULT_ACCOUNTS,
    init: load,
    persist: save,
    totalsOfMonth: totalsOfMonth,
    categoryBreakdown: categoryBreakdown,
    recordsInMonth: recordsInMonth,
    exportExcel: exportExcel,
    categoryMap: categoryMap,
  };
})();
