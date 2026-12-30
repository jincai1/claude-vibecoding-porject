/* ============================================================
   财务管家 · 后端 API 封装（api.js）
   - 统一 fetch 调用，自动携带 Bearer token
   - 账户 / 分类的增删改查走这里
   - 记账数据（records）暂仍由 store.js 管 localStorage
   ============================================================ */
(function () {
  'use strict';

  var PREFIX = 'financekeeper.v1.';
  var SESSION_KEY = PREFIX + 'session';

  /* ============================================================
     后端端口配置（一处修改即可切换后端，无需控制台操作）
       Express 版（003/backend）：3000
       Java 版  （005/Java）   ：8080
     改这一行，重启页面即生效
     ============================================================ */
  var FK_API_PORT = '8080'; /* 当前指向 Java 后端 */
  var API_BASE = 'http://localhost:' + FK_API_PORT;

  function getToken() {
    try {
      var s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return s ? s.token : null;
    } catch (e) {
      return null;
    }
  }

  function request(method, path, body) {
    var headers = {};
    var token = getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    var opts = { method: method, headers: headers };
    if (body !== undefined) opts.body = JSON.stringify(body);

    return fetch(API_BASE + path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var err = new Error(data.error || ('请求失败（' + res.status + '）'));
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  var FKApi = {
    base: API_BASE,

    /* ---------- 用户信息 / 头像 ---------- */
    me: function () { return request('GET', '/api/auth/me'); },
    uploadAvatar: function (dataUrl) { return request('PUT', '/api/auth/avatar', { avatar: dataUrl }); },

    /* ---------- 账户（PRD 3.2.3） ---------- */
    accounts: {
      list: function () { return request('GET', '/api/accounts'); },
      add: function (name, type, initialBalance) {
        return request('POST', '/api/accounts', { name: name, type: type, initialBalance: initialBalance });
      },
      update: function (id, name, type, initialBalance) {
        return request('PUT', '/api/accounts/' + id, { name: name, type: type, initialBalance: initialBalance });
      },
      remove: function (id) { return request('DELETE', '/api/accounts/' + id); },
    },

    /* ---------- 记账（PRD 3.2.1） ---------- */
    records: {
      list: function (year, month) {
        return request('GET', '/api/records?year=' + year + '&month=' + month);
      },
      create: function (data) {
        return request('POST', '/api/records', data);
      },
      remove: function (id) { return request('DELETE', '/api/records/' + id); },
    },

    /* ---------- 统计（PRD 3.2.4） ---------- */
    stats: {
      get: function (year, month) {
        var q = '?year=' + year + '&month=' + month;
        return request('GET', '/api/stats' + q);
      },
    },

    /* ---------- 分类（PRD 3.2.2） ---------- */
    categories: {
      list: function () { return request('GET', '/api/categories'); },
      add: function (type, name, icon) {
        return request('POST', '/api/categories', { type: type, name: name, icon: icon });
      },
      update: function (id, name, icon) {
        return request('PUT', '/api/categories/' + id, { name: name, icon: icon });
      },
      remove: function (id) { return request('DELETE', '/api/categories/' + id); },
    },
  };

  window.FKApi = FKApi;
})();
