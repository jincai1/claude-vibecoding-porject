/* ============================================================
   后台管理系统 · API 层（与 003 同构：统一 fetch，自动携带管理员 token）
   - 端口 3001（与用户端 3000/8080 隔离）
   - 会话：管理员 token（与用户端完全隔离）
   ============================================================ */
(function () {
  'use strict';

  var API_PORT = '3001';
  var API_BASE = 'http://localhost:' + API_PORT;
  var ADMIN_SESSION_KEY = 'financekeeper.admin.session';

  function getToken() {
    try {
      var s = JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY) || 'null');
      return s ? s.token : null;
    } catch (e) { return null; }
  }

  function request(method, path, body) {
    var headers = {};
    var token = getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    var opts = { method: method, headers: headers };
    if (body !== undefined) opts.body = JSON.stringify(body);

    return fetch(API_BASE + '/api/admin' + path, opts).then(function (res) {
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

  var AdminApi = {
    base: API_BASE,

    isLoggedIn: function () { return !!getToken(); },

    login: function (username, password) {
      return fetch(API_BASE + '/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username, password: password }),
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) {
            var e = new Error(data.error || '登录失败');
            e.status = res.status;
            throw e;
          }
          localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ token: data.token }));
          return data;
        });
      });
    },

    logout: function () {
      try { localStorage.removeItem(ADMIN_SESSION_KEY); } catch (e) {}
    },

    me: function () { return request('GET', '/auth/me'); },

    /* 用户 */
    users: {
      list: function () { return request('GET', '/users'); },
      detail: function (id) { return request('GET', '/users/' + id); },
    },

    /* 明细 */
    records: {
      list: function (year, month, userId) {
        var q = '?year=' + year + '&month=' + month + (userId ? '&userId=' + userId : '');
        return request('GET', '/records' + q);
      },
    },

    /* 统计 */
    stats: {
      overview: function (year, month) {
        return request('GET', '/stats/overview?year=' + year + '&month=' + month);
      },
      trend: function (year, month) {
        return request('GET', '/stats/trend?year=' + year + '&month=' + month);
      },
      categories: function () { return request('GET', '/stats/categories'); },
      users: function () { return request('GET', '/stats/users'); },
    },

    /* 导出（浏览器直接下载） */
    exportUrl: function (year, month, userId) {
      var q = '?year=' + year + '&month=' + month + (userId ? '&userId=' + userId : '');
      return API_BASE + '/api/admin/export' + q + '&token=' + encodeURIComponent(getToken() || '');
    },
  };

  window.AdminApi = AdminApi;
})();
