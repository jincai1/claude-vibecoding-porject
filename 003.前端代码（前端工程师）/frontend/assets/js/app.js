/* ============================================================
   财务管家 · 应用壳与页面逻辑（app.js）
   - 共享受众导航（侧栏 + 移动底栏），避免各页重复 markup
   - 月份切换（首页/统计/交易共享 state）
   - 月度概览渲染、深色模式、退出登录
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 导航定义（全站唯一） ---------- */
  var NAV = [
    { key: 'dashboard', label: '首页', icon: 'dashboard' },
    { key: 'transactions', label: '交易', icon: 'receipt_long' },
    { key: 'statistics', label: '统计', icon: 'bar_chart' },
    { key: 'accounts', label: '账户', icon: 'account_balance_wallet' },
    { key: 'settings', label: '设置', icon: 'settings' },
  ];

  var state = {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  };

  function pageKey() {
    var m = location.pathname.match(/([a-z-]+)\.html$/);
    return m ? m[1] : '';
  }

  /* ---------- 公共应用壳 ---------- */
  function mountShell(activeKey) {
    var navHtml = NAV.map(function (item) {
      var active = item.key === activeKey
        ? 'bg-pale-pink text-primary font-semibold border-r-4 border-primary'
        : 'text-text-sub hover:text-primary hover:bg-primary-container/10';
      var filled = item.key === activeKey ? " style='font-variation-settings: \"FILL\" 1;'" : '';
      return (
        '<a href="' + item.key + '.html" class="flex items-center gap-3 px-4 py-3 rounded-xl transition-colors duration-200 ' + active + '">' +
        '<span class="material-symbols-outlined" data-icon="' + item.icon + '"' + filled + '>' + item.icon + '</span>' +
        '<span class="text-sm font-medium">' + item.label + '</span></a>'
      );
    }).join('');

    var aside =
      '<aside class="hidden md:flex h-screen w-64 fixed left-0 top-0 border-r bg-white/80 backdrop-blur-md border-outline-variant/40 flex-col py-6 px-4 z-50">' +
      '<div class="mb-10 px-2 flex items-center gap-3">' +
      '<div class="w-10 h-10 rounded-xl sakura-gradient flex items-center justify-center text-white">' +
      '<span class="material-symbols-outlined" style="font-variation-settings: \'FILL\' 1;">account_balance_wallet</span></div>' +
      '<div><h1 class="text-xl font-bold text-primary tracking-tight">财务管家</h1>' +
      '<p class="text-xs text-text-sub">个人财务助手</p></div></div>' +
      '<nav class="flex-1 space-y-2">' + navHtml + '</nav>' +
      '<a href="add-record.html"' +
      ' class="mt-auto sakura-gradient text-white py-3 rounded-full font-semibold shadow-lg active:scale-95 transition-transform flex items-center justify-center gap-2">' +
      '<span class="material-symbols-outlined">add</span>快速记账</a></aside>';

    var bottomNav =
      '<nav class="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-lg flex items-center justify-around border-t border-outline-variant/40 z-50">' +
      NAV.map(function (item) {
        var active = item.key === activeKey ? 'text-primary' : 'text-text-sub';
        var filled = item.key === activeKey ? " style='font-variation-settings: \"FILL\" 1;'" : '';
        return (
          '<a href="' + item.key + '.html" class="flex flex-col items-center gap-0.5 ' + active + '">' +
          '<span class="material-symbols-outlined"' + filled + '>' + item.icon + '</span>' +
          '<span class="text-[10px] font-medium">' + item.label + '</span></a>'
        );
      }).join('') + '</nav>';

    document.body.insertAdjacentHTML('afterbegin', aside + bottomNav);
    document.body.classList.add('md:ml-64');
  }

  function monthLabel() {
    return state.year + '年' + state.month + '月';
  }

  function monthShift(delta) {
    var d = new Date(state.year, state.month - 1 + delta, 1);
    state.year = d.getFullYear();
    state.month = d.getMonth() + 1;
  }

  /* ---------- 月度概览（PRD 3.2.4） ---------- */
  function renderSummary(user, state2) {
    var store = FKStore.init(user);
    var totals = FKStore.totalsOfMonth(store, state.year, state.month);
    var prev = FKStore.totalsOfMonth(store, state.year, state.month - 1);
    document.title = monthLabel() + ' - 财务管家';

    document.getElementById('month-label').textContent = monthLabel();
    document.getElementById('total-income').textContent = '¥' + totals.income.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
    document.getElementById('total-expense').textContent = '¥' + totals.expense.toLocaleString('zh-CN', { minimumFractionDigits: 2 });
    document.getElementById('total-balance').textContent = '¥' + totals.balance.toLocaleString('zh-CN', { minimumFractionDigits: 2 });

    var incomeDelta = prev.income ? ((totals.income - prev.income) / prev.income) * 100 : null;
    var expenseDelta = prev.expense ? ((totals.expense - prev.expense) / prev.expense) * 100 : null;
    document.getElementById('income-delta').textContent =
      incomeDelta === null ? '上月无收入' : (incomeDelta >= 0 ? '↑ ' : '↓ ') + Math.abs(incomeDelta).toFixed(1) + '%';

    /* 顶栏头像（与设置页同键，按账号隔离） */
    var headerAvatar = document.getElementById('header-avatar');
    if (headerAvatar) {
      try {
        var dataUrl = localStorage.getItem('financekeeper.v1.avatar.' + user);
        if (dataUrl) {
          headerAvatar.src = dataUrl;
          headerAvatar.classList.remove('hidden');
          var icon = document.getElementById('header-avatar-icon');
          if (icon) icon.classList.add('hidden');
        }
      } catch (e) { /* 忽略：保持默认图标 */ }
    }
    document.getElementById('expense-delta').textContent =
      expenseDelta === null ? '上月无支出' : (expenseDelta >= 0 ? '↑ ' : '↓ ') + Math.abs(expenseDelta).toFixed(1) + '%';
  }

  /* ---------- 首页：最近记录 ---------- */
  function renderRecent(user) {
    var store = FKStore.init(user);
    var records = FKStore.recordsInMonth(store, state.year, state.month).slice(0, 6);
    var cmap = FKStore.categoryMap(store);
    var list = document.getElementById('recent-list');
    if (!records.length) {
      list.innerHTML = '<p class="text-body-sm text-text-sub p-lg text-center">本月还没有记录，点击「记一笔」开始</p>';
      return;
    }
    list.innerHTML = records.map(function (r) {
      var cat = cmap[r.categoryId] || { name: '其他', icon: 'category' };
      var sign = r.type === 'income' ? '+' : '-';
      var color = r.type === 'income' ? 'text-income' : 'text-expense';
      return (
        '<div class="flex items-center justify-between p-md hover:bg-white/60 transition-colors border-b border-outline-variant/20">' +
        '<div class="flex items-center gap-md">' +
        '<div class="w-10 h-10 rounded-full bg-pale-pink flex items-center justify-center">' +
        '<span class="material-symbols-outlined text-primary">' + cat.icon + '</span></div>' +
        '<div><p class="font-semibold text-text">' + (r.note || cat.name) + '</p>' +
        '<p class="text-body-sm text-text-sub">' + cat.name + ' · ' + r.date.slice(5) + '</p></div></div>' +
        '<span class="font-bold ' + color + '">' + sign + '¥' + r.amount.toFixed(2) + '</span></div>'
      );
    }).join('');
  }

  /* ---------- 表单提交（记账/注册等页面共用） ---------- */
  function toast(msg) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 300);
    }, 1800);
  }

  window.FKApp = {
    NAV: NAV,
    state: state,
    monthLabel: monthLabel,
    monthShift: monthShift,
    mountShell: mountShell,
    renderSummary: renderSummary,
    renderRecent: renderRecent,
    toast: toast,
    pageKey: pageKey,
    syncMonth: function () {
      var y = sessionStorage.getItem('fk-year');
      var m = sessionStorage.getItem('fk-month');
      if (y && m) { state.year = +y; state.month = +m; }
    },
    saveMonth: function () {
      sessionStorage.setItem('fk-year', state.year);
      sessionStorage.setItem('fk-month', state.month);
    },
  };

  /* ---------- 深色模式（跟随系统 + 手动开关） ---------- */
  function applyTheme(theme) {
    var dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  }
  window.FKTheme = {
    get: function () { return localStorage.getItem('financekeeper.v1.theme') || 'system'; },
    set: function (theme) {
      localStorage.setItem('financekeeper.v1.theme', theme);
      applyTheme(theme);
    },
    apply: applyTheme,
  };

  /* ---------- 初始化 ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    if (window.FKAuth) FKAuth.requireLogin(); /* 未登录跳登录页 */
    FKApp.syncMonth();

    var key = FKApp.pageKey();
    if (['dashboard', 'transactions', 'statistics', 'accounts', 'settings', 'add-record'].indexOf(key) >= 0) {
      FKApp.mountShell(key);
      if (key === 'dashboard') {
        renderSummary(FKAuth.currentUser(), state);
        renderRecent(FKAuth.currentUser());
      }
    }

    /* 月份切换（首页；各页渲染函数按 FKApp.state 重新执行） */
    document.querySelectorAll('[data-month-prev]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        FKApp.monthShift(-1);
        FKApp.saveMonth();
        var user = FKAuth.currentUser();
        FKApp.renderSummary(user, state);
        FKApp.renderRecent(user);
        document.dispatchEvent(new CustomEvent('fk:monthchange'));
      });
    });
    document.querySelectorAll('[data-month-next]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        FKApp.monthShift(1);
        FKApp.saveMonth();
        var user = FKAuth.currentUser();
        FKApp.renderSummary(user, state);
        FKApp.renderRecent(user);
        document.dispatchEvent(new CustomEvent('fk:monthchange'));
      });
    });

    FKTheme.apply(FKTheme.get());
  });
})();
