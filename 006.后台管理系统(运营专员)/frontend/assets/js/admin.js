/* ============================================================
   后台管理系统 · 应用壳（与 003/app.js 同构）
   - 侧栏导航（admin-nav）
   - 月份状态（总览/趋势/明细页共用，‹ 月份 › 切换器）
   - 未登录拦截
   ============================================================ */
(function () {
  'use strict';

  var NAV = [
    { key: 'dashboard',  label: '平台总览', icon: 'dashboard' },
    { key: 'users',     label: '用户管理', icon: 'people' },
    { key: 'records',   label: '记账明细', icon: 'receipt_long' },
    { key: 'rankings',  label: '数据排行', icon: 'bar_chart' },
  ];

  var state = { year: new Date().getFullYear(), month: new Date().getMonth() + 1 };

  function pageKey() {
    /* 页面名带 admin- 前缀（admin-dashboard.html → dashboard） */
    var m = location.pathname.match(/admin-([a-z-]+)\.html$/) || location.pathname.match(/([a-z-]+)\.html$/);
    return m ? m[1] : '';
  }

  function mountShell(activeKey) {
    var navHtml = NAV.map(function (item) {
      var active = item.key === activeKey
        ? 'bg-primary text-white font-semibold'
        : 'text-white/80 hover:bg-white/10';
      /* 页面文件统一 admin- 前缀（admin-users.html 等） */
      var href = item.key === 'dashboard' ? 'admin-dashboard.html' : 'admin-' + item.key + '.html';
      return (
        '<a href="' + href + '" class="flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ' + active + '">' +
        '<span class="material-symbols-outlined">' + item.icon + '</span>' +
        '<span class="text-sm font-medium">' + item.label + '</span></a>'
      );
    }).join('');

    document.body.insertAdjacentHTML('afterbegin',
      '<aside class="hidden md:flex h-screen w-60 fixed left-0 top-0 bg-slate-900 flex-col z-50">' +
      '<div class="px-6 py-8 border-b border-white/10">' +
      '<div class="flex items-center gap-3">' +
      '<div class="w-10 h-10 rounded-xl sakura-gradient flex items-center justify-center text-white">' +
      '<span class="material-symbols-outlined">admin_panel_settings</span></div>' +
      '<div><h1 class="text-lg font-bold text-white">财务管家</h1>' +
      '<p class="text-xs text-white/50">后台管理系统</p></div></div></div>' +
      '<nav class="flex-1 p-4 space-y-1">' + navHtml + '</nav>' +
      '<div class="p-4 border-t border-white/10">' +
      '<a href="../index.html" class="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors text-white/90">' +
      '<span class="material-symbols-outlined">logout</span><span class="text-sm">退出登录</span></a></div></aside>');

    /* 内容区留白 */
    document.body.classList.add('md:pl-60');
  }

  function monthLabel() { return state.year + '年' + state.month + '月'; }
  function monthShift(d) {
    var d2 = new Date(state.year, state.month - 1 + d, 1);
    state.year = d2.getFullYear();
    state.month = d2.getMonth() + 1;
  }

  function requireAdmin() {
    if (!AdminApi.isLoggedIn()) {
      location.replace('admin-login.html');
      return false;
    }
    return true;
  }

  window.AdminApp = {
    NAV: NAV,
    state: state,
    monthLabel: monthLabel,
    monthShift: monthShift,
    mountShell: mountShell,
    requireAdmin: requireAdmin,
    pageKey: pageKey,
  };

  document.addEventListener('DOMContentLoaded', function () {
    if (!AdminApp.requireAdmin()) return;
    var key = AdminApp.pageKey();
    if (['dashboard', 'users', 'user-detail', 'records', 'rankings'].indexOf(key) >= 0) {
      AdminApp.mountShell(key === 'users' ? 'users' : key);
      /* 月份切换（总览/明细页按钮） */
      document.querySelectorAll('[data-month-prev]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          AdminApp.monthShift(-1);
          document.dispatchEvent(new CustomEvent('admin:monthchange'));
        });
      });
      document.querySelectorAll('[data-month-next]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          AdminApp.monthShift(1);
          document.dispatchEvent(new CustomEvent('admin:monthchange'));
        });
      });
    }
    /* 用户详情页：从列表带 ?userId= 进来 */
    var params = new URLSearchParams(location.search);
    if (params.get('userId')) {
      window.AdminCurrentUserId = params.get('userId');
    }
  });
})();
