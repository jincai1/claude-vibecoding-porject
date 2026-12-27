/* ============================================================
   财务管家 · 账号层（auth.js）— 对接后端 API
   - POST /api/auth/register  注册（后端建用户+默认分类+默认账户）
   - POST /api/auth/login     登录
   - 会话：token 存本机 localStorage（登出清除，PRD 3.2.0）
   - 数据隔离键仍为 username（store.js / 头像沿用）
   ============================================================ */
(function () {
  'use strict';

  var PREFIX = 'financekeeper.v1.';
  var SESSION_KEY = PREFIX + 'session';

  /* 后端地址：默认本机 3000 端口；可用 localStorage FK_API_BASE 覆盖 */
  var API_BASE = (function () {
    try {
      return localStorage.getItem('FK_API_BASE') || 'http://localhost:3000';
    } catch (e) {
      return 'http://localhost:3000';
    }
  })();

  var USERNAME_RE = /^[\u4e00-\u9fa5A-Za-z0-9_]{2,20}$/;

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* 静默降级 */ }
  }

  /* 请求后端接口；非 2xx 时抛出 {status, error} */
  function api(path, body) {
    return fetch(API_BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(function (res) {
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

  function validateUsername(name) {
    if (!name) return '请输入用户名';
    if (!USERNAME_RE.test(name)) return '用户名需为 2-20 位中文、字母、数字或下划线';
    return '';
  }

  /* ---------- 会话 ---------- */
  var Auth = {
    apiBase: API_BASE,

    currentUser: function () {
      var session = readJSON(SESSION_KEY, null);
      return session ? session.username : null;
    },

    token: function () {
      var session = readJSON(SESSION_KEY, null);
      return session ? session.token : null;
    },

    requireLogin: function () {
      if (!Auth.currentUser()) {
        location.replace('login.html');
        return false;
      }
      return true;
    },

    register: function (username, password) {
      var err = validateUsername(username);
      if (err) return Promise.resolve(err);
      if (!password || password.length < 4) return Promise.resolve('密码至少 4 位');
      return api('/api/auth/register', { username: username, password: password })
        .then(function (data) {
          writeJSON(SESSION_KEY, { token: data.token, username: data.user.username });
          return '';
        })
        .catch(function (e) {
          return e.message;
        });
    },

    login: function (username, password) {
      var err = validateUsername(username);
      if (err) return Promise.resolve(err);
      if (!password) return Promise.resolve('请输入密码');
      return api('/api/auth/login', { username: username, password: password })
        .then(function (data) {
          writeJSON(SESSION_KEY, { token: data.token, username: data.user.username });
          return '';
        })
        .catch(function (e) {
          return e.message; /* 用户名不存在 / 密码错误 原文透传 */
        });
    },

    logout: function () {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch (e) { /* 忽略 */ }
      location.replace('login.html');
    },
  };

  window.FKAuth = Auth;
})();
