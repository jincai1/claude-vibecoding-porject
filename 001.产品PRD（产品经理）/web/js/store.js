/* 财务管家 — 数据层：存储、分类、账户、聚合统计 */

(function () {
  'use strict';

  var STORAGE_KEY = 'financekeeper.v1'; // replaced per-user on login
  var currentUser = null;

  var EXPENSE_CATEGORIES = [
    { id: 'food',      icon: '🍚', name: '餐饮' },
    { id: 'transport', icon: '🚗', name: '交通' },
    { id: 'shopping',  icon: '🛒', name: '购物' },
    { id: 'fun',       icon: '🎬', name: '娱乐' },
    { id: 'house',     icon: '🏠', name: '住房' },
    { id: 'health',    icon: '💊', name: '医疗' },
    { id: 'phone',     icon: '📱', name: '通讯' },
    { id: 'clothes',   icon: '👔', name: '服饰' },
    { id: 'social',    icon: '🎁', name: '人情' },
    { id: 'other_e',   icon: '📦', name: '其他' }
  ];

  var INCOME_CATEGORIES = [
    { id: 'salary',   icon: '💰', name: '工资' },
    { id: 'parttime', icon: '💵', name: '兼职' },
    { id: 'bonus',    icon: '🎯', name: '奖金' },
    { id: 'gift',     icon: '🎁', name: '礼金' },
    { id: 'other_i',  icon: '📥', name: '其他' }
  ];

  var DEFAULT_ACCOUNTS = [
    { id: 'cash',     name: '现金',       type: 'cash',     balance: 800 },
    { id: 'wechat',   name: '微信支付',   type: 'wechat',   balance: 3200 },
    { id: 'alipay',   name: '支付宝',     type: 'alipay',   balance: 5600 },
    { id: 'bankcard', name: '银行卡',     type: 'bankcard', balance: 15000 }
  ];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  // Sample data: current + previous month
  function seedRecords() {
    var now = new Date();
    var y = now.getFullYear(), m = now.getMonth();
    var records = [];
    var id = 1;
    function rec(day, type, cat, amount, note) {
      records.push({
        id: id++,
        date: y + '-' + pad(m + 1) + '-' + pad(day),
        type: type,
        category: cat,
        account: pickAccount(),
        amount: amount,
        note: note || ''
      });
    }
    function pickAccount() {
      var pool = ['cash', 'wechat', 'alipay', 'bankcard'];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    // previous month
    var pm = m === 0 ? { y: y - 1, m: 11 } : { y: y, m: m - 1 };
    var seedPatterns = [
      ['food', 28], ['food', 22], ['food', 26], ['transport', 6], ['transport', 6],
      ['shopping', 129], ['fun', 45], ['house', 1800], ['phone', 58], ['health', 67],
      ['clothes', 299], ['social', 200], ['other_e', 35], ['salary', 12000]
    ];
    for (var i = 0; i < seedPatterns.length; i++) {
      var [cat, amt] = seedPatterns[i];
      var day = (i % 27) + 1;
      records.push({
        id: id++,
        date: pm.y + '-' + pad(pm.m + 1) + '-' + pad(day),
        type: cat === 'salary' ? 'income' : 'expense',
        category: cat === 'salary' ? 'salary' : (cat === 'other_e' ? 'other_e' : cat),
        account: pickAccount(), amount: amt, note: ''
      });
    }
    // current month
    var today = now.getDate();
    var curPatterns = [
      ['food', 35], ['food', 28], ['food', 42], ['transport', 6], ['transport', 8],
      ['shopping', 199], ['fun', 30], ['phone', 58], ['health', 120], ['social', 88]
    ];
    for (var j = 0; j < curPatterns.length; j++) {
      var [cat2, amt2] = curPatterns[j];
      if (j + 1 > today) break;
      records.push({
        id: id++,
        date: y + '-' + pad(m + 1) + '-' + pad(j + 1),
        type: 'expense',
        category: cat2,
        account: pickAccount(),
        amount: amt2,
        note: ''
      });
    }
    records.push({ id: id++, date: y + '-' + pad(m + 1) + '-' + pad(Math.max(1, today - 2)), type: 'income', category: 'salary', account: 'bankcard', amount: 12000, note: '本月工资' });
    return records;
  }

  var state = {
    records: [],
    accounts: [],
    collapsed: false
  };

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        state.records = saved.records || [];
        state.accounts = saved.accounts && saved.accounts.length ? saved.accounts : DEFAULT_ACCOUNTS.slice();
        state.collapsed = !!saved.collapsed;
        return;
      }
    } catch (e) { /* corrupted -> reseed */ }
    state.records = seedRecords();
    state.accounts = DEFAULT_ACCOUNTS.slice();
    save();
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        records: state.records,
        accounts: state.accounts,
        collapsed: state.collapsed
      }));
    } catch (e) { /* quota or private mode */ }
  }

  function addRecord(rec) {
    state.records.push(rec);
    // adjust account balance
    var acc = state.accounts.find(function (a) { return a.id === rec.account; });
    if (acc) acc.balance += rec.type === 'income' ? rec.amount : -rec.amount;
    save();
  }

  function removeRecord(id) {
    var rec = state.records.find(function (r) { return r.id === id; });
    if (!rec) return;
    var acc = state.accounts.find(function (a) { return a.id === rec.account; });
    if (acc) acc.balance += rec.type === 'income' ? -rec.amount : rec.amount;
    state.records = state.records.filter(function (r) { return r.id !== id; });
    save();
  }

  function monthKey(dateStr) { return dateStr.slice(0, 7); }

  function recordsOfMonth(y, m) {
    var key = y + '-' + pad(m + 1);
    return state.records
      .filter(function (r) { return monthKey(r.date) === key; })
      .sort(function (a, b) { return b.date.localeCompare(a.date) || b.id - a.id; });
  }

  function totalsOfMonth(y, m) {
    var rs = recordsOfMonth(y, m);
    var income = 0, expense = 0;
    rs.forEach(function (r) {
      if (r.type === 'income') income += r.amount; else expense += r.amount;
    });
    return { income: income, expense: expense, balance: income - expense, count: rs.length };
  }

  function categoryBreakdown(y, m) {
    var rs = recordsOfMonth(y, m).filter(function (r) { return r.type === 'expense'; });
    var map = {};
    rs.forEach(function (r) {
      if (!map[r.category]) map[r.category] = { category: r.category, total: 0 };
      map[r.category].total += r.amount;
    });
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.total - a.total; });
  }

  function trendMonths(count) {
    var now = new Date();
    var out = [];
    for (var i = count - 1; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      out.push({ y: d.getFullYear(), m: d.getMonth(), key: d.getFullYear() + '-' + pad(d.getMonth() + 1) });
    }
    return out;
  }

  window.FKStore = {
    EXPENSE_CATEGORIES: EXPENSE_CATEGORIES,
    INCOME_CATEGORIES: INCOME_CATEGORIES,
    DEFAULT_ACCOUNTS: DEFAULT_ACCOUNTS,
    pad: pad,
    load: load,
    save: save,
    get currentUser() { return currentUser; },
    setUser: function (username) {
      currentUser = username || null;
      STORAGE_KEY = currentUser ? 'financekeeper.v1.' + currentUser : 'financekeeper.v1';
      load();
    },
    get records() { return state.records; },
    get accounts() { return state.accounts; },
    get collapsed() { return state.collapsed; },
    set collapsed(v) { state.collapsed = v; save(); },
    addRecord: addRecord,
    removeRecord: removeRecord,
    recordsOfMonth: recordsOfMonth,
    totalsOfMonth: totalsOfMonth,
    categoryBreakdown: categoryBreakdown,
    trendMonths: trendMonths,
    resetSample: function () {
      state.records = seedRecords();
      state.accounts = DEFAULT_ACCOUNTS.slice();
      save();
    },
    clearAll: function () {
      state.records = [];
      state.accounts = DEFAULT_ACCOUNTS.slice();
      save();
    }
  };

  load();
})();
