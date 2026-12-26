/* ============================================================
   财务管家 · 账号层（auth.js）— PRD V1.0.1 账号系统
   - 注册：用户名 2-20 位中文/字母/数字/下划线，密码至少 4 位
   - 密码只存「SHA-256(密码+盐)」哈希，永不存明文（PRD 4.3）
   - 会话存本机 key；未登录访问功能页时跳回登录页
   ============================================================ */
(function () {
  'use strict';

  var PREFIX = 'financekeeper.v1.';
  var USERS_KEY = PREFIX + 'users';
  var SESSION_KEY = PREFIX + 'session';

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

  function randomSalt() {
    var arr = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) {
      crypto.getRandomValues(arr);
    } else {
      for (var i = 0; i < 16; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.prototype.map.call(arr, function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }

  function sha256Hex(text) {
    if (window.crypto && crypto.subtle && location.protocol !== 'file:') {
      var buf = new TextEncoder().encode(text);
      return crypto.subtle.digest('SHA-256', buf).then(function (digest) {
        return Array.prototype.map.call(new Uint8Array(digest), function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('');
      });
    }
    /* file:// 等非安全上下文下的降级哈希（仅原型用，确定性保证注册/登录同值） */
    var h1 = 0x811c9dc5;
    var h2 = 0x1000193;
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      h1 = ((h1 ^ c) * 0x01000193) >>> 0;
      h2 = ((h2 * 33) ^ c) >>> 0;
    }
    return Promise.resolve((h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).repeat(4));
  }

  function hashPassword(password, salt) {
    return sha256Hex(password + salt).then(function (hash) {
      return { salt: salt, hash: hash };
    });
  }

  function validateUsername(name) {
    if (!name) return '请输入用户名';
    if (!USERNAME_RE.test(name)) return '用户名需为 2-20 位中文、字母、数字或下划线';
    return '';
  }

  function validatePassword(pw) {
    if (!pw) return '请输入密码';
    if (pw.length < 4) return '密码至少 4 位';
    return '';
  }

  /* ---------- 对外 API ---------- */
  var Auth = {
    /* 应用启动时调用：未登录则跳登录页（PRD 3.2.0 入口）
       所有应用页位于 pages/ 下，故使用页面内相对路径 */
    requireLogin: function () {
      if (!Auth.currentUser()) {
        location.replace('login.html');
        return false;
      }
      return true;
    },

    currentUser: function () {
      return readJSON(SESSION_KEY, null);
    },

    register: function (username, password) {
      var err = validateUsername(username);
      if (err) return Promise.resolve(err);
      if (validatePassword(password)) return Promise.resolve('密码至少 4 位');
      var users = readJSON(USERS_KEY, {});
      if (users[username]) return Promise.resolve('用户名已被注册');
      return hashPassword(password, randomSalt()).then(function (cred) {
        users[username] = cred;
        writeJSON(USERS_KEY, users);
        writeJSON(SESSION_KEY, username); /* 注册成功自动登录（PRD 3.2.0） */
        return '';
      });
    },

    login: function (username, password) {
      var err = validateUsername(username) || validatePassword(password);
      if (err) return Promise.resolve(err);
      var users = readJSON(USERS_KEY, {});
      var account = users[username];
      if (!account) return Promise.resolve('用户名不存在');
      return sha256Hex(password + account.salt).then(function (hash) {
        if (hash !== account.hash) return Promise.resolve('密码错误');
        writeJSON(SESSION_KEY, username);
        return '';
      });
    },

    logout: function () {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch (e) { /* 忽略 */ }
      location.replace('pages/login.html');
    },
  };

  window.FKAuth = Auth;
})();
