/* ==========================================================================
   瑞呈官网 · 会员登录与权限（auth.js）
   --------------------------------------------------------------------------
   账号库：assets/data/users.json（只存 PBKDF2-SHA256 哈希，明文密码不落库）
   权限：perms.groupPrice（看团购价）/ perms.edit（可进可视化编辑）
   登录后 7 天内免登录（localStorage rc_user，exp = 登录时间 + 7 天）
   导航栏「获取定制方案」左侧自动插入「会员登录」
   对外接口：window.RC_AUTH = { user, canGroupPrice, canEdit, logout, open }
   ========================================================================== */
(function () {
  'use strict';
  var KEY = 'rc_user', SKEY = 'rc_user_s', TTL = 7 * 24 * 3600 * 1000;
  var USERS_URL = 'assets/data/users.json';
  var state = { users: null, user: null, modal: null, pop: null };

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function readStore(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function readSess(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }

  function valid(s) { return !!(s && s.u && s.exp && s.exp > Date.now()); }

  function loadSession() {
    var s = readStore(KEY);
    if (valid(s)) { state.user = s; return; }
    s = readSess(SKEY);
    if (valid(s)) { state.user = s; return; }
    state.user = null;
  }

  function saveSession(user, passwordless, remember) {
    var obj = { u: user.username, n: user.name || user.username, p: user.perms || {}, exp: Date.now() + TTL };
    state.user = obj;
    try {
      if (remember) { localStorage.setItem(KEY, JSON.stringify(obj)); sessionStorage.removeItem(SKEY); }
      else { sessionStorage.setItem(SKEY, JSON.stringify(obj)); localStorage.removeItem(KEY); }
    } catch (e) { }
  }

  function clearSession() {
    state.user = null;
    try { localStorage.removeItem(KEY); sessionStorage.removeItem(SKEY); } catch (e) { }
  }

  /* ---------- PBKDF2-SHA256 ---------- */
  function hexToBytes(hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }
  function bytesToHex(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += ('0' + b[i].toString(16)).slice(-2);
    return s;
  }
  function pbkdf2(password, saltHex, iters) {
    if (!window.crypto || !window.crypto.subtle) return Promise.reject(new Error('当前浏览器不支持登录（需要 HTTPS 环境）'));
    return window.crypto.subtle.importKey('raw', new TextEncoder().encode(password), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (key) {
        return window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: iters || 120000, hash: 'SHA-256' }, key, 256);
      }).then(bytesToHex);
  }
  window.RC_PBKDF2 = pbkdf2;

  /* ---------- 用户数据 ---------- */
  function fetchUsers() {
    return fetch(USERS_URL + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('读取账号库失败'); return r.json(); })
      .then(function (j) { state.users = (j && j.users) || []; return state.users; });
  }
  function findUser(uname) {
    var us = state.users || [], u = String(uname || '').trim().toLowerCase();
    for (var i = 0; i < us.length; i++) if (String(us[i].username || '').toLowerCase() === u) return us[i];
    return null;
  }
  function refreshFromServer() {
    return fetchUsers().then(function () {
      if (!state.user) return;
      var u = findUser(state.user.u);
      if (!u || u.disabled) { clearSession(); renderNav(); refreshPrice(); return; }
      var cur = state.user.p || {}, np = u.perms || {};
      if (!!cur.groupPrice !== !!np.groupPrice || !!cur.edit !== !!np.edit || state.user.n !== (u.name || u.username)) {
        var exp = state.user.exp;
        state.user = { u: u.username, n: u.name || u.username, p: np, exp: exp };
        try {
          if (localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(state.user));
          else if (sessionStorage.getItem(SKEY)) sessionStorage.setItem(SKEY, JSON.stringify(state.user));
        } catch (e) { }
        renderNav(); refreshPrice();
      }
    }).catch(function () { });
  }
  function refreshPrice() {
    if (typeof window.RC_CATALOG_REFRESH === 'function') { try { window.RC_CATALOG_REFRESH(); } catch (e) { } }
  }

  /* ---------- 样式 ---------- */
  function injectCss() {
    if ($('#rcAuthCss')) return;
    var css = document.createElement('style'); css.id = 'rcAuthCss';
    css.textContent = [
      '.nav__login{display:inline-flex;align-items:center;gap:6px;padding:10px 18px;border-radius:999px;border:1px solid var(--red);color:var(--red);font:600 14px/1 inherit;cursor:pointer;background:#fff;white-space:nowrap;margin-right:8px;transition:background .25s,color .25s}',
      '.nav__login:hover{background:var(--red);color:#fff}',
      '.nav__login.is-in{border-color:var(--gold);color:#7C0D14;background:#FFF7E6}',
      '.nav__login.is-in b{font-weight:700}',
      '@media(max-width:991px){.nav__login{width:100%;justify-content:center;margin:6px 0 0}}',
      '.rc-pop{position:absolute;z-index:9000;background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 40px rgba(31,20,12,.18);padding:14px;min-width:210px;font-size:13.5px;color:var(--ink)}',
      '.rc-pop p{margin:0 0 10px;color:var(--muted);font-size:12.5px}',
      '.rc-pop a,.rc-pop button{display:block;width:100%;text-align:left;padding:9px 10px;border-radius:9px;border:0;background:transparent;color:var(--ink);font:inherit;cursor:pointer;text-decoration:none}',
      '.rc-pop a:hover,.rc-pop button:hover{background:#FBF3E6}',
      '.rc-overlay{position:fixed;inset:0;z-index:9500;background:rgba(20,10,8,.55);display:flex;align-items:center;justify-content:center;padding:18px}',
      '.rc-card{background:#fff;border-radius:18px;max-width:380px;width:100%;padding:26px 24px 22px;box-shadow:0 30px 70px rgba(20,4,4,.4);position:relative}',
      '.rc-card h3{margin:0 0 4px;font-family:var(--font-serif,"Songti SC",serif);font-size:1.35rem;color:var(--ink)}',
      '.rc-card .rc-sub{margin:0 0 16px;color:var(--muted);font-size:12.5px}',
      '.rc-card label{display:block;font-size:12.5px;color:var(--muted);margin-bottom:10px}',
      '.rc-card input[type=text],.rc-card input[type=password]{display:block;width:100%;margin-top:5px;padding:11px 12px;border:1px solid var(--line);border-radius:10px;font:15px/1.3 inherit;color:var(--ink);background:#FCFAF6;box-sizing:border-box}',
      '.rc-card input:focus{outline:none;border-color:var(--gold);box-shadow:0 0 0 3px rgba(200,161,90,.18)}',
      '.rc-remember{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink);margin:4px 0 14px}',
      '.rc-remember input{width:16px;height:16px;accent-color:#A3141D}',
      '.rc-msg{min-height:18px;font-size:12.5px;color:#B3261E;margin:0 0 10px}',
      '.rc-actions{display:flex;gap:10px}',
      '.rc-actions button{flex:1;padding:11px 0;border-radius:10px;border:0;font:600 14.5px/1 inherit;cursor:pointer}',
      '.rc-actions .rc-ok{background:#A3141D;color:#fff}.rc-actions .rc-ok:hover{background:#7C0D14}',
      '.rc-actions .rc-cancel{background:#F4EEE4;color:var(--ink)}',
      '.rc-x{position:absolute;right:12px;top:10px;border:0;background:transparent;font-size:22px;line-height:1;color:var(--muted);cursor:pointer}'
    ].join('\n');
    document.head.appendChild(css);
  }

  /* ---------- 登录弹窗 ---------- */
  function openModal() {
    injectCss();
    if (state.modal) { $('#rcUserInput', state.modal).focus(); return; }
    var ov = document.createElement('div'); ov.className = 'rc-overlay'; ov.setAttribute('role', 'dialog');
    ov.innerHTML = '<div class="rc-card"><button type="button" class="rc-x" aria-label="关闭">×</button>' +
      '<h3>会员登录</h3><p class="rc-sub">登录后可查看会员团购价（有效期 7 天，无需重复输入密码）</p>' +
      '<label>账号<input type="text" id="rcUserInput" autocomplete="username" placeholder="请输入账号"></label>' +
      '<label>密码<input type="password" id="rcPassInput" autocomplete="current-password" placeholder="请输入密码"></label>' +
      '<label class="rc-remember"><input type="checkbox" id="rcRemember" checked> 7 天内免登录（在本机浏览器记住）</label>' +
      '<p class="rc-msg" id="rcMsg"></p>' +
      '<div class="rc-actions"><button type="button" class="rc-cancel">取消</button><button type="button" class="rc-ok">登录</button></div>' +
      '<p class="rc-sub" style="margin:14px 0 0">还没有账号？请联系瑞呈顾问开通会员（小呈 19042498668）</p></div>';
    document.body.appendChild(ov);
    state.modal = ov;
    var ui = $('#rcUserInput', ov), pi = $('#rcPassInput', ov), msg = $('#rcMsg', ov);
    function close() { if (state.modal) { state.modal.parentNode.removeChild(state.modal); state.modal = null; } }
    function submit() {
      var u = ui.value.trim(), p = pi.value;
      if (!u) { msg.textContent = '请输入账号'; ui.focus(); return; }
      if (!p) { msg.textContent = '请输入密码'; pi.focus(); return; }
      msg.textContent = '正在验证…';
      var pList = state.users ? Promise.resolve(state.users) : fetchUsers();
      pList.then(function () {
        var user = findUser(u);
        if (!user) throw new Error('账号不存在，请联系瑞呈顾问开通');
        if (user.disabled) throw new Error('该账号已停用，请联系瑞呈顾问');
        return pbkdf2(p, user.salt, user.iters).then(function (hex) {
          if (hex !== String(user.hash || '').toLowerCase()) throw new Error('密码不正确');
          saveSession(user, false, $('#rcRemember', ov).checked);
          close(); renderNav(); refreshPrice();
          toast('登录成功：' + (user.name || user.username) + (state.user.p.groupPrice ? '（可查看团购价）' : ''));
        });
      }).catch(function (e) { msg.textContent = e.message || '登录失败'; });
    }
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.rc-x') || e.target.closest('.rc-cancel')) close();
    });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } else if (e.key === 'Escape') close(); });
    $('.rc-ok', ov).addEventListener('click', submit);
    setTimeout(function () { ui.focus(); }, 30);
  }

  /* ---------- 轻提示 ---------- */
  function toast(msg) {
    var t = $('#rcToast');
    if (!t) { t = document.createElement('div'); t.id = 'rcToast'; t.style.cssText = 'position:fixed;left:50%;bottom:34px;transform:translateX(-50%);background:rgba(27,22,19,.92);color:#fff;padding:11px 20px;border-radius:999px;font-size:13.5px;z-index:9600;box-shadow:0 12px 30px rgba(0,0,0,.25);transition:opacity .3s;max-width:86vw;text-align:center'; document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = '1';
    clearTimeout(t._h); t._h = setTimeout(function () { t.style.opacity = '0'; }, 2600);
  }

  /* ---------- 导航入口 ---------- */
  function closePop() { if (state.pop && state.pop.parentNode) state.pop.parentNode.removeChild(state.pop); state.pop = null; }
  function openUserPop(btn) {
    injectCss(); closePop();
    var u = state.user, r = btn.getBoundingClientRect();
    var pop = document.createElement('div'); pop.className = 'rc-pop';
    var perms = [];
    if (u.p && u.p.groupPrice) perms.push('团购价可见');
    if (u.p && u.p.edit) perms.push('编辑模式');
    if (!perms.length) perms.push('普通会员（仅销售价）');
    var html = '<p>已登录：<b>' + esc(u.n || u.u) + '</b>　' + esc(perms.join(' · ')) + '<br>登录有效至 ' + new Date(u.exp).toLocaleString('zh-CN', { hour12: false }).slice(0, 16) + '</p>';
    if (u.p && u.p.edit) html += '<a href="' + esc(location.pathname.split('/').pop() || 'index.html') + '?edit=1">进入可视化编辑</a>';
    html += '<button type="button" data-rc-logout="1">退出登录</button>';
    pop.innerHTML = html;
    document.body.appendChild(pop);
    var left = Math.min(window.innerWidth - 230, Math.max(8, r.left - 40));
    var top = r.bottom + window.scrollY + 8;
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
    state.pop = pop;
    pop.addEventListener('click', function (e) {
      if (e.target.closest('[data-rc-logout]')) { logout(); closePop(); }
    });
    setTimeout(function () {
      document.addEventListener('mousedown', function onDoc(ev) {
        if (state.pop && !ev.target.closest('.rc-pop') && !ev.target.closest('#rcLoginEntry')) { closePop(); document.removeEventListener('mousedown', onDoc); }
      });
    }, 10);
  }
  function renderNav() {
    injectCss();
    var cta = $('.nav__cta'); if (!cta) return;
    var btn = $('#rcLoginEntry');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'rcLoginEntry'; btn.className = 'nav__login';
      cta.parentNode.insertBefore(btn, cta);
    }
    btn.onclick = function (e) { e.preventDefault(); if (state.user) openUserPop(btn); else openModal(); };
    if (state.user) {
      btn.className = 'nav__login is-in';
      btn.innerHTML = '<b>' + esc(state.user.n || state.user.u) + '</b>' + (state.user.p && state.user.p.groupPrice ? ' · 团购价' : '');
      btn.title = '已登录，点击查看账号与退出';
    } else {
      btn.className = 'nav__login'; btn.textContent = '会员登录'; btn.title = '会员登录';
    }
  }

  function logout() {
    clearSession(); renderNav(); refreshPrice(); toast('已退出登录');
  }

  window.RC_AUTH = {
    get user() { return state.user; },
    canGroupPrice: function () { return !!(state.user && state.user.p && state.user.p.groupPrice); },
    canEdit: function () { return !!(state.user && state.user.p && state.user.p.edit); },
    open: function () { if (state.user) return; openModal(); },
    logout: logout
  };

  /* ---------- 启动 ---------- */
  loadSession(); /* 同步恢复登录态：main.js 渲染价格时即可读到权限 */
  function init() {
    renderNav();
    refreshPrice();
    refreshFromServer();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
