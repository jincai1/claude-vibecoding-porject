/* 财务管家 — 应用逻辑：导航、月度渲染、编辑器、导出 */

(function () {
  'use strict';

  var cur = new Date();
  var viewY = cur.getFullYear(), viewM = cur.getMonth();
  var editorState = { type: 'expense', category: 'food', editingId: null };
  var showTable = { cat: false, trend: false };

  function $(id) { return document.getElementById(id); }

  function fmt(n) { return '¥' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function monthLabel(y, m) { return y + '年' + (m + 1) + '月'; }

  function catIcon(id) {
    var all = FKStore.EXPENSE_CATEGORIES.concat(FKStore.INCOME_CATEGORIES);
    var c = all.find(function (x) { return x.id === id; });
    return c ? c : { icon: '📦', name: id };
  }

  /* ---------- Home ---------- */
  function renderHome() {
    var t = FKStore.totalsOfMonth(viewY, viewM);
    $('home-month-label').textContent = monthLabel(viewY, viewM);
    $('home-balance').textContent = fmt(t.balance);
    $('home-income').textContent = '↑收入 ' + fmt(t.income);
    $('home-expense').textContent = '↓支出 ' + fmt(t.expense);

    // category summary
    var box = $('home-category-list');
    box.innerHTML = '';
    var bd = FKStore.categoryBreakdown(viewY, viewM);
    if (!bd.length) {
      box.innerHTML = '<div class="empty">本月暂无支出</div>';
    } else {
      bd.forEach(function (b) {
        var c = catIcon(b.category);
        var row = document.createElement('div');
        row.className = 'cat-row';
        row.innerHTML = '<span class="cat-icon">' + c.icon + '</span>' +
          '<span class="cat-name">' + c.name + '</span>' +
          '<span class="cat-amount negative">-¥' + b.total.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '</span>';
        box.appendChild(row);
      });
    }

    // records
    var recs = FKStore.recordsOfMonth(viewY, viewM);
    $('home-record-count').textContent = recs.length ? '共 ' + recs.length + ' 笔' : '';
    $('home-empty').hidden = recs.length > 0;
    var list = $('home-records');
    list.innerHTML = '';
    recs.slice(0, 30).forEach(function (r) {
      var c = catIcon(r.category);
      var acc = FKStore.accounts.find(function (a) { return a.id === r.account; });
      var div = document.createElement('div');
      div.className = 'record-row';
      div.innerHTML =
        '<div class="record-icon">' + c.icon + '</div>' +
        '<div class="record-main"><div class="name">' + (r.note ? r.note + ' · ' : '') + c.name + '</div>' +
        '<div class="meta">' + r.date.slice(5) + ' · ' + (acc ? acc.name : '—') + '</div></div>' +
        '<div class="record-amount ' + (r.type === 'expense' ? 'negative' : 'positive') + '">' +
        (r.type === 'expense' ? '-' : '+') + '¥' + r.amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '</div>';
      div.addEventListener('click', function () { openEditor(r); });
      list.appendChild(div);
    });
  }

  /* ---------- Stats ---------- */
  function renderStats() {
    var t = FKStore.totalsOfMonth(viewY, viewM);
    $('stats-month-label').textContent = monthLabel(viewY, viewM);
    $('stats-income').textContent = fmt(t.income);
    $('stats-expense').textContent = fmt(t.expense);
    $('stats-balance').textContent = fmt(t.balance);

    // category chart (ranked horizontal bars)
    var bd = FKStore.categoryBreakdown(viewY, viewM);
    var totalExp = bd.reduce(function (s, b) { return s + b.total; }, 0);
    $('cat-empty').hidden = bd.length > 0;
    FKCharts.renderCategory($('chart-category'), bd, totalExp || 1);
    renderCatTable(bd, totalExp);

    // trend (last 6 months)
    var months = FKStore.trendMonths(6).map(function (mo) {
      var tt = FKStore.totalsOfMonth(mo.y, mo.m);
      return { y: mo.y, m: mo.m, income: tt.income, expense: tt.expense };
    });
    var hasData = months.some(function (mo) { return mo.income || mo.expense; });
    $('trend-empty').hidden = hasData;
    if (hasData) FKCharts.renderTrend($('chart-trend'), months);
  }

  function renderCatTable(bd, total) {
    var old = $('cat-table');
    if (old) old.remove();
    if (showTable.cat && bd.length) {
      var tbl = document.createElement('table');
      tbl.className = 'view';
      tbl.id = 'cat-table';
      var h = '<tr><th>分类</th><th>金额</th><th>占比</th></tr>';
      bd.forEach(function (b) {
        h += '<tr><td>' + catIcon(b.category).name + '</td><td>¥' + b.total.toFixed(2) + '</td><td>' + (b.total / total * 100).toFixed(1) + '%</td></tr>';
      });
      tbl.innerHTML = h;
      $('chart-category').after(tbl);
    }
    $('stats-table-toggle').textContent = showTable.cat ? '图表视图' : '表格视图';
  }

  function renderTrendTable(months) {
    var old = $('trend-table');
    if (old) old.remove();
    if (showTable.trend) {
      var tbl = document.createElement('table');
      tbl.className = 'view';
      tbl.id = 'trend-table';
      var h = '<tr><th>月份</th><th>收入</th><th>支出</th></tr>';
      months.forEach(function (mo) {
        h += '<tr><td>' + (mo.m + 1) + '月</td><td>¥' + mo.income.toFixed(2) + '</td><td>¥' + mo.expense.toFixed(2) + '</td></tr>';
      });
      tbl.innerHTML = h;
      $('chart-trend').after(tbl);
    }
    $('stats-table-toggle2').textContent = showTable.trend ? '图表视图' : '表格视图';
  }

  /* ---------- Accounts ---------- */
  function renderAccounts() {
    var box = $('account-list');
    box.innerHTML = '';
    FKStore.accounts.forEach(function (a) {
      var div = document.createElement('div');
      div.className = 'record-row';
      div.innerHTML =
        '<div class="record-icon">💳</div>' +
        '<div class="record-main"><div class="name">' + a.name + '</div><div class="meta">' + a.type + '</div></div>' +
        '<div class="record-amount">¥' + a.balance.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '</div>';
      box.appendChild(div);
    });

    var flow = $('account-flow');
    flow.innerHTML = '';
    var rs = FKStore.records.slice().sort(function (a, b) { return b.date.localeCompare(a.date) || b.id - a.id; }).slice(0, 40);
    $('flow-empty').hidden = rs.length > 0;
    rs.forEach(function (r) {
      var c = catIcon(r.category);
      var acc = FKStore.accounts.find(function (a) { return a.id === r.account; });
      var div = document.createElement('div');
      div.className = 'record-row';
      div.innerHTML =
        '<div class="record-icon">' + c.icon + '</div>' +
        '<div class="record-main"><div class="name">' + c.name + (r.note ? ' · ' + r.note : '') + '</div>' +
        '<div class="meta">' + r.date + (acc ? ' · ' + acc.name : '') + '</div></div>' +
        '<div class="record-amount ' + (r.type === 'expense' ? 'negative' : 'positive') + '">' +
        (r.type === 'expense' ? '-' : '+') + '¥' + r.amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '</div>';
      flow.appendChild(div);
    });
  }

  /* ---------- Editor ---------- */
  function openEditor(record) {
    editorState.editingId = record ? record.id : null;
    editorState.type = record ? record.type : 'expense';
    editorState.category = record ? record.category : 'food';
    $('editor-title').textContent = record ? '编辑记录' : '记一笔';
    $('editor-amount').value = record ? String(record.amount) : '';
    $('editor-date').value = record ? record.date : (cur.getFullYear() + '-' + FKStore.pad(cur.getMonth() + 1) + '-' + FKStore.pad(cur.getDate()));
    $('editor-note').value = record ? (record.note || '') : '';
    $('editor-error').hidden = true;
    $('editor-delete').hidden = !record;

    // account select
    var sel = $('editor-account');
    sel.innerHTML = '';
    FKStore.accounts.forEach(function (a) {
      var opt = document.createElement('option');
      opt.value = a.id;
      opt.textContent = a.name;
      sel.appendChild(opt);
    });
    if (record) sel.value = record.account;

    renderCategoryChips();
    syncTypeUI();
    $('modal-editor').hidden = false;
    $('editor-amount').focus();
  }

  function renderCategoryChips() {
    var list = editorState.type === 'expense' ? FKStore.EXPENSE_CATEGORIES : FKStore.INCOME_CATEGORIES;
    var box = $('editor-categories');
    box.innerHTML = '';
    list.forEach(function (c) {
      var btn = document.createElement('button');
      btn.className = 'cat-chip' + (c.id === editorState.category ? ' active' : '');
      btn.innerHTML = '<span class="chip-icon">' + c.icon + '</span><span>' + c.name + '</span>';
      btn.addEventListener('click', function () {
        editorState.category = c.id;
        renderCategoryChips();
      });
      box.appendChild(btn);
    });
    // ensure current category valid for type
    if (!list.some(function (c) { return c.id === editorState.category; })) {
      editorState.category = list[0].id;
      renderCategoryChips();
    }
  }

  function syncTypeUI() {
    document.querySelectorAll('.type-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.type === editorState.type);
    });
  }

  function closeEditor() { $('modal-editor').hidden = true; }

  function saveEditor() {
    var amount = parseFloat($('editor-amount').value);
    var err = $('editor-error');
    if (!amount || amount <= 0 || isNaN(amount)) {
      err.textContent = '请输入有效的金额';
      err.hidden = false;
      return;
    }
    var date = $('editor-date').value;
    if (!date) {
      err.textContent = '请选择日期';
      err.hidden = false;
      return;
    }
    if (editorState.editingId) {
      var r = FKStore.records.find(function (x) { return x.id === editorState.editingId; });
      if (r) {
        var acc = FKStore.accounts.find(function (a) { return a.id === r.account; });
        if (acc) acc.balance += r.type === 'income' ? -r.amount : r.amount; // revert old
        r.type = editorState.type;
        r.category = editorState.category;
        r.amount = amount;
        r.date = date;
        r.account = $('editor-account').value;
        r.note = $('editor-note').value;
        var acc2 = FKStore.accounts.find(function (a) { return a.id === r.account; });
        if (acc2) acc2.balance += r.type === 'income' ? amount : -amount;
      }
    } else {
      FKStore.addRecord({
        id: Date.now(),
        date: date,
        type: editorState.type,
        category: editorState.category,
        account: $('editor-account').value,
        amount: amount,
        note: $('editor-note').value
      });
    }
    FKStore.save();
    closeEditor();
    renderCurrent();
  }

  /* ---------- Export ---------- */
  function exportData(kind) {
    var recs = FKStore.recordsOfMonth(viewY, viewM);
    if (!recs.length) { alert('当前月份暂无数据'); return; }
    var head = ['日期', '类型', '分类', '账户', '金额', '备注'];
    var rows = recs.map(function (r) {
      return [r.date, r.type === 'expense' ? '支出' : '收入', catIcon(r.category).name,
        (FKStore.accounts.find(function (a) { return a.id === r.account; }) || {}).name || '',
        r.amount.toFixed(2), r.note];
    });

    var filename = 'finance_' + viewY + FKStore.pad(viewM + 1) + '.' + kind;
    if (kind === 'csv') {
      var csv = '\ufeff' + head.join(',') + '\n' + rows.map(function (r) {
        return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      download(filename, csv, 'text/csv');
    } else {
      // Excel 可直接打开的 HTML 表（.xls），保证零依赖可用
      var html = '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>' +
        '<table border="1">' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' +
        rows.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + v + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</table></body></html>';
      download(filename, html, 'application/vnd.ms-excel');
    }
  }

  function download(name, content, mime) {
    var blob = new Blob([content], { type: mime + ';charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- Navigation ---------- */
  var titles = { home: '财务管家', stats: '统计', accounts: '账户', settings: '我的' };

  function switchPage(page) {
    ['home', 'stats', 'accounts', 'settings'].forEach(function (p) {
      $('page-' + p).hidden = p !== page;
    });
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.page === page);
    });
    $('page-title').textContent = titles[page] || '财务管家';
    $('fab').classList.toggle('hidden-tab', page === 'stats' || page === 'accounts');
    if (page === 'stats') renderStats();
    if (page === 'accounts') renderAccounts();
    if (page === 'settings') renderSettings();
    window.scrollTo(0, 0);
  }

  function renderCurrent() {
    if (!$('page-home').hidden) renderHome();
    if (!$('page-stats').hidden) renderStats();
    if (!$('page-accounts').hidden) renderAccounts();
    renderSettings();
  }

  function renderSettings() {
    $('setting-count').textContent = FKStore.records.length + ' 条';
    var u = $('setting-user');
    if (u) u.textContent = FKStore.currentUser || '—';
  }

  /* ---------- Auth ---------- */
  var authMode = 'login';

  function showAuthScreen() {
    $('auth-screen').hidden = false;
    $('app').hidden = true;
  }

  function enterApp(username) {
    $('auth-screen').hidden = true;
    $('app').hidden = false;
    FKStore.setUser(username);
    renderHome();
  }

  function submitAuth(e) {
    e.preventDefault();
    var username = $('auth-username').value.trim();
    var password = $('auth-password').value;
    var err = $('auth-error');
    if (!username || !password) {
      err.textContent = '请输入用户名和密码';
      err.hidden = false;
      return;
    }
    var res = authMode === 'register'
      ? FKAuth.register(username, password)
      : FKAuth.login(username, password);
    if (!res.ok) {
      err.textContent = res.error;
      err.hidden = false;
      return;
    }
    $('auth-form').reset();
    enterApp(username);
  }

  function bindAuth() {
    document.querySelectorAll('.auth-tab').forEach(function (t) {
      t.addEventListener('click', function () {
        authMode = t.dataset.auth;
        document.querySelectorAll('.auth-tab').forEach(function (x) {
          x.classList.toggle('active', x === t);
        });
        $('auth-submit').textContent = authMode === 'register' ? '注册' : '登录';
        $('auth-error').hidden = true;
      });
    });
    $('auth-form').addEventListener('submit', submitAuth);
    $('btn-logout').addEventListener('click', function () {
      if (confirm('退出登录？数据保留在本机，下次登录账号可继续使用。')) {
        FKAuth.logout();
        showAuthScreen();
      }
    });
  }

  function shiftMonth(delta) {
    var d = new Date(viewY, viewM + delta, 1);
    viewY = d.getFullYear(); viewM = d.getMonth();
    renderCurrent();
  }

  /* ---------- Theme ---------- */
  function applyTheme(mode) {
    // auto = follow system
    document.documentElement.removeAttribute('data-theme');
    if (mode === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    if (mode === 'light') document.documentElement.setAttribute('data-theme', 'light');
    try { localStorage.setItem('financekeeper.theme', mode); } catch (e) {}
    if (!$('page-stats').hidden) renderStats(); // re-render charts for surface change
  }

  function initTheme() {
    var saved = 'auto';
    try { saved = localStorage.getItem('financekeeper.theme') || 'auto'; } catch (e) {}
    applyTheme(saved);
    $('setting-dark').checked = saved === 'dark';
  }

  /* ---------- Bind ---------- */
  function bind() {
    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () { switchPage(t.dataset.page); });
    });
    document.querySelectorAll('[data-month]').forEach(function (b) {
      b.addEventListener('click', function () { shiftMonth(parseInt(b.dataset.month, 10)); });
    });

    $('home-collapse-toggle').addEventListener('click', function () {
      FKStore.collapsed = !FKStore.collapsed;
      $('home-category-list').style.display = FKStore.collapsed ? 'none' : '';
      $('home-collapse-toggle').textContent = FKStore.collapsed ? '展开' : '收起';
    });

    $('fab').addEventListener('click', function () { openEditor(null); });
    $('editor-close').addEventListener('click', closeEditor);
    $('modal-editor').addEventListener('click', function (e) { if (e.target === this) closeEditor(); });
    document.querySelectorAll('.type-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        editorState.type = b.dataset.type;
        editorState.category = (editorState.type === 'expense' ? FKStore.EXPENSE_CATEGORIES : FKStore.INCOME_CATEGORIES)[0].id;
        syncTypeUI();
        renderCategoryChips();
      });
    });
    $('editor-save').addEventListener('click', saveEditor);
    $('editor-delete').addEventListener('click', function () {
      if (editorState.editingId && confirm('删除这条记录？')) {
        FKStore.removeRecord(editorState.editingId);
        closeEditor();
        renderCurrent();
      }
    });

    $('stats-table-toggle').addEventListener('click', function () {
      showTable.cat = !showTable.cat;
      renderCatTable(FKStore.categoryBreakdown(viewY, viewM), FKStore.categoryBreakdown(viewY, viewM).reduce(function (s, b) { return s + b.total; }, 0) || 1);
    });
    $('stats-table-toggle2').addEventListener('click', function () {
      showTable.trend = !showTable.trend;
      var months = FKStore.trendMonths(6).map(function (mo) {
        var tt = FKStore.totalsOfMonth(mo.y, mo.m);
        return { y: mo.y, m: mo.m, income: tt.income, expense: tt.expense };
      });
      renderTrendTable(months);
    });

    $('export-xls').addEventListener('click', function () { exportData('xls'); });
    $('export-csv').addEventListener('click', function () { exportData('csv'); });

    $('btn-settings').addEventListener('click', function () { switchPage('settings'); });
    $('btn-theme').addEventListener('click', function () {
      var now = document.documentElement.getAttribute('data-theme');
      applyTheme(now === 'dark' ? 'light' : 'dark');
      $('setting-dark').checked = document.documentElement.getAttribute('data-theme') === 'dark';
    });
    $('setting-dark').addEventListener('change', function () {
      applyTheme(this.checked ? 'dark' : 'light');
    });
    $('setting-seed').addEventListener('click', function () {
      if (confirm('将清空当前数据并重新生成示例数据，继续？')) {
        FKStore.resetSample();
        renderCurrent();
      }
    });
    $('setting-clear').addEventListener('click', function () {
      if (confirm('将清空全部记账数据，此操作不可恢复，继续？')) {
        FKStore.clearAll();
        renderCurrent();
      }
    });

    window.addEventListener('resize', function () {
      if (!$('page-stats').hidden) renderStats();
    });
  }

  initTheme();
  bind();
  bindAuth();
  if (FKAuth.isLoggedIn()) {
    enterApp(FKAuth.currentUsername());
  } else {
    showAuthScreen();
  }
})();
