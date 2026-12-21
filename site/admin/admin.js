/* ==========================================================================
   瑞呈官网管理后台（纯静态 + GitHub Contents API，无需服务器）
   登录：GitHub 令牌（Fine-grained 仅本仓库 Contents 读写 / 经典 repo）
   数据：site/assets/data/site.json（并同步生成 site.js 供前台同步加载）
   ========================================================================== */
(function () {
  'use strict';

  var CFG = {
    owner: 'RRR123RRRR', repo: 'ruicheng-gift-website', branch: 'main',
    api: 'https://api.github.com',
    pathJson: 'site/assets/data/site.json',
    pathJs: 'site/assets/data/site.js',
    pathUsers: 'site/assets/data/users.json',
    uploadDir: 'site/assets/uploads/'
  };
  var SITE = '../'; // 相对 /admin/
  var BUILTIN = [
    { id: 'hero', name: '首屏 Hero（标题 / 引言 / 按钮）' },
    { id: 'partners', name: '合作品牌 Logo 墙' },
    { id: 'products', name: '产品中心（8 个品类卡）' },
    { id: 'solutions', name: '行业解决方案' },
    { id: 'process', name: '定制流程' },
    { id: 'advantages', name: '瑞呈优势' },
    { id: 'cases', name: '客户案例（4 张卡）' },
    { id: 'about', name: '关于瑞呈' },
    { id: 'news', name: '新闻动态' },
    { id: 'contact', name: '联系我们（表单）' }
  ];
  var BUILTIN_NAME = {}; BUILTIN.forEach(function (b) { BUILTIN_NAME[b.id] = b.name.split('（')[0]; });
  var THEME_FIELDS = [
    ['red', '主色（按钮 / 强调）'], ['red-deep', '深主色（悬停）'], ['red-dark', '暗红（深色底 / 页头）'],
    ['gold', '金色（装饰 / 徽标）'], ['gold-light', '浅金（高亮文字）'], ['gold-deep', '深金（小标题）'],
    ['ink', '墨色（标题）'], ['text', '正文文字'], ['muted', '次要文字'],
    ['bg', '页面底色'], ['bg-warm', '暖色区块底'], ['line', '分隔线 / 描边']
  ];
  var PRESETS = [
    { name: '瑞呈红金（默认）', v: { red: '#A3141D', 'red-deep': '#7C0D14', 'red-dark': '#5E090F', gold: '#C8A15A', 'gold-light': '#EBD3A0', 'gold-deep': '#9C7838', ink: '#1B1613', text: '#3D3833', muted: '#8A8378', bg: '#FBF8F3', 'bg-warm': '#F4EEE4', line: '#E9E1D4' } },
    { name: '黛蓝金', v: { red: '#1B3A5C', 'red-deep': '#132B45', 'red-dark': '#0C1D30', gold: '#C9A25E', 'gold-light': '#EAD6AE', 'gold-deep': '#97753C', ink: '#132130', text: '#36434F', muted: '#7D8894', bg: '#F7F7F4', 'bg-warm': '#ECEEF0', line: '#DDE1E6' } },
    { name: '墨绿金', v: { red: '#1A5741', 'red-deep': '#113D2D', 'red-dark': '#0A2A1F', gold: '#C9A868', 'gold-light': '#EAD9B2', 'gold-deep': '#97793F', ink: '#12211B', text: '#36443D', muted: '#7E8A83', bg: '#F6F6F1', 'bg-warm': '#EBEEE8', line: '#DCE1D9' } },
    { name: '香槟金棕', v: { red: '#8A5326', 'red-deep': '#5F3818', 'red-dark': '#41240E', gold: '#CBA265', 'gold-light': '#EDD9B4', 'gold-deep': '#9B7742', ink: '#231A13', text: '#4A4038', muted: '#8D8378', bg: '#FBF7F0', 'bg-warm': '#F3EBDD', line: '#E7DCC9' } }
  ];
  var PROD_SETS = [
    { key: 'benyi', name: '2027 礼盒系列', url: SITE + 'assets/data/benyi.json' },
    { key: 'handbook', name: '瑞呈礼 · 礼赠方案手册', url: SITE + 'assets/data/handbook.json' },
    { key: 'products', name: '全站货盘（富安娜 / 新欧科等）', url: SITE + 'assets/data/products.json' }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var state = { token: '', user: '', site: null, shaJson: '', shaJs: '', fields: [], prodData: {}, prodKey: 'benyi', prodLoaded: {}, bound: false, users: null, shaUsers: '', usersLoading: false };
  var pendingSave = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function toast(msg, type) {
    var t = $('toast'); t.textContent = msg; t.className = 'toast' + (type ? ' is-' + type : ''); t.hidden = false;
    clearTimeout(toast._h); toast._h = setTimeout(function () { t.hidden = true; }, type === 'err' ? 5200 : 3200);
  }
  function status(s) { $('statusText').textContent = s; }
  function today() { var d = new Date(); function p(n) { return (n < 10 ? '0' : '') + n; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function b64enc(str) {
    var bytes = new TextEncoder().encode(str), bin = '', i;
    for (i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64dec(b64) {
    var bin = atob(String(b64).replace(/\s/g, '')), bytes = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  /* ---------------- GitHub API ---------------- */
  function api(path, opts) {
    opts = opts || {};
    var headers = { 'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + state.token, 'X-GitHub-Api-Version': '2022-11-28' };
    if (opts.body) headers['Content-Type'] = 'application/json';
    opts.headers = headers;
    return fetch(CFG.api + path, opts).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
        return { ok: r.ok, status: r.status, body: j };
      });
    }).catch(function () { return { ok: false, status: 0, body: null }; });
  }
  function contentsPath(p) { return '/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + p; }
  function getFile(path) {
    return api(contentsPath(path) + '?ref=' + CFG.branch).then(function (res) {
      if (!res.ok || !res.body || !res.body.content) throw new Error('读取 ' + path + ' 失败（' + res.status + '）');
      return { sha: res.body.sha, text: b64dec(res.body.content) };
    });
  }
  function putFile(path, text, message, sha) {
    var payload = { message: message, content: b64enc(text), branch: CFG.branch };
    if (sha) payload.sha = sha;
    return api(contentsPath(path), { method: 'PUT', body: JSON.stringify(payload) });
  }
  function putWithRetry(path, text, message, sha) {
    return putFile(path, text, message, sha).then(function (res) {
      if (res.ok) return res;
      if (res.status === 409 || res.status === 422) {
        return getFile(path).then(function (f) { return putFile(path, text, message, f.sha); });
      }
      return res;
    });
  }

  /* ---------------- 账号密码登录 + 令牌加密 ----------------
     账户：RR；密码只存 PBKDF2-SHA256 哈希（不可逆）。
     发布用的 GitHub 令牌：首次在本机绑定一次，用密码派生的 AES-GCM 密钥加密后存本机浏览器（不上传仓库）。 */
  var AUTH = {
    user: 'RR', salt: 'ruicheng-admin-v1', iters: 120000,
    hash: '8dea35b17fe5e21d6f3a44232425b8d07bd6ceb4cf23fe6a5fef56c56a96b9ef',
    tsalt: 'ruicheng-token-v1'
  };
  var TOK_KEY = 'rc_admin_tok';
  var authCtx = { pass: '', remember: true };

  // 授权配置（站点仓库内 admin-auth.json：密码哈希 + 用密码加密的发布令牌）——存在时只需账号密码即可登录
  var authReady = null;
  function loadAuth() {
    if (authReady) return authReady;
    authReady = fetch('../assets/data/admin-auth.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (j) {
      if (j && j.hash) {
        AUTH.user = j.user || AUTH.user;
        AUTH.salt = j.salt || AUTH.salt;
        AUTH.iters = j.iters || AUTH.iters;
        AUTH.hash = j.hash;
        AUTH.tsalt = j.tsalt || AUTH.tsalt;
        AUTH.token = j.token || '';
      }
    }).catch(function () { });
    return authReady;
  }

  function subtleOk() { return !!(window.crypto && window.crypto.subtle && window.TextEncoder); }
  function toHex(buf) { var b = new Uint8Array(buf), out = '', i; for (i = 0; i < b.length; i++) out += ('0' + b[i].toString(16)).slice(-2); return out; }
  function b64u(buf) { var b = new Uint8Array(buf), out = '', i; for (i = 0; i < b.length; i++) out += String.fromCharCode(b[i]); return btoa(out); }
  function unb64u(str) { var bin = atob(str), b = new Uint8Array(bin.length), i; for (i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; }
  function pbkdf2(pass, salt, iters, usage) {
    var enc = new TextEncoder();
    return window.crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits', 'deriveKey']).then(function (base) {
      if (usage === 'bits') return window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: iters, hash: 'SHA-256' }, base, 256);
      return window.crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode(salt), iterations: iters, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, [usage]);
    });
  }
  function checkPass(pass) {
    if (!subtleOk()) return Promise.reject(new Error('当前浏览器不支持加密校验，请用 Chrome / Edge 打开'));
    return pbkdf2(pass, AUTH.salt, AUTH.iters, 'bits').then(function (bits) { return toHex(bits) === AUTH.hash; });
  }
  function encryptToken(token, pass) {
    return pbkdf2(pass, AUTH.tsalt, AUTH.iters, 'encrypt').then(function (key) {
      var iv = window.crypto.getRandomValues(new Uint8Array(12));
      return window.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(token)).then(function (ct) {
        return b64u(iv) + '.' + b64u(ct);
      });
    });
  }
  function decryptToken(packed, pass) {
    var parts = String(packed || '').split('.');
    if (parts.length !== 2) return Promise.resolve('');
    return pbkdf2(pass, AUTH.tsalt, AUTH.iters, 'decrypt').then(function (key) {
      return window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(parts[0]) }, key, unb64u(parts[1])).then(function (pt) {
        return new TextDecoder().decode(pt);
      }).catch(function () { return ''; });
    }).catch(function () { return ''; });
  }
  function storeGet() { return localStorage.getItem(TOK_KEY) || sessionStorage.getItem(TOK_KEY) || ''; }
  function storeSet(packed, remember) { localStorage.removeItem(TOK_KEY); sessionStorage.removeItem(TOK_KEY); (remember ? localStorage : sessionStorage).setItem(TOK_KEY, packed); }
  function storeClear() { localStorage.removeItem(TOK_KEY); sessionStorage.removeItem(TOK_KEY); }

  function showStep(which) { $('stepLogin').hidden = which !== 'login'; $('stepBind').hidden = which !== 'bind'; }
  function syncEditToken() { try { if (state.token) sessionStorage.setItem('rc_edit_tok', state.token); } catch (e) { } }
  function enterApp() {
    syncEditToken();
    $('login').hidden = true; $('app').hidden = false;
    $('who').textContent = '已登录：' + AUTH.user;
    var el = $('editLaunch'); if (el) { el.hidden = false; var lh = $('launchHint'); if (lh) lh.textContent = state.token ? '已绑定发布令牌：编辑后可直接「保存并发布」。' : '未绑定发布令牌：可进入编辑模式预览，保存前会提示回后台绑定一次。'; }
    var ts = $('tokState');
    if (ts) {
      ts.textContent = state.bound ? '发布令牌已绑定' : '未绑定发布令牌（可先编辑，保存时绑定一次）';
      ts.className = 'tok-state' + (state.bound ? ' is-on' : ' is-off');
    }
    boot();
  }
  function doBind(token) {
    token = String(token || '').trim();
    if (!token) { $('bindMsg').textContent = '请粘贴 GitHub 令牌'; return; }
    $('bindBtn').disabled = true; $('bindMsg').textContent = '正在验证令牌…';
    state.token = token;
    api('/user').then(function (res) {
      if (!res.ok) throw new Error(res.status === 401 ? '令牌无效或已过期（401）' : '验证失败（' + res.status + '）');
      state.user = res.body.login;
      return encryptToken(token, authCtx.pass).then(function (packed) { storeSet(packed, authCtx.remember); });
    }).then(function () { return loadSite(); }).then(function () {
      state.bound = true; syncEditToken();
      $('login').hidden = true; $('app').hidden = false; $('who').textContent = '已登录：' + AUTH.user;
      var ts = $('tokState'); if (ts) { ts.textContent = '发布令牌已绑定'; ts.className = 'tok-state is-on'; }
      if (boot._done) refreshAll(); else boot();
      $('bindMsg').textContent = ''; $('tokenInput').value = '';
      toast('令牌已绑定（加密保存在本机浏览器）', 'ok');
      if (pendingSave) { pendingSave = false; doSave(); }
    }).catch(function (e) {
      $('bindMsg').textContent = e.message || '绑定失败';
    }).then(function () { $('bindBtn').disabled = false; });
  }
  function doLogin() {
    var user = ($('userInput').value || '').trim(), pass = $('passInput').value || '';
    if (!user || !pass) { $('loginMsg').textContent = '请输入账户名和密码'; return; }
    if (user.toUpperCase() !== AUTH.user.toUpperCase()) { $('loginMsg').textContent = '账户名或密码不正确'; return; }
    $('loginBtn').disabled = true; $('loginMsg').textContent = '正在验证…';
    authCtx.pass = pass; authCtx.remember = $('rememberToken').checked;
    loadAuth().then(function () {
      return checkPass(pass);
    }).then(function (ok) {
      if (!ok) throw new Error('账户名或密码不正确');
      $('loginMsg').textContent = '';
      // ① 优先用仓库内 admin-auth.json 里（密码加密的）发布令牌 —— 任何设备只输账号密码即可
      var packedRepo = AUTH.token || '';
      var packedLocal = storeGet();
      return decryptToken(packedRepo || packedLocal, pass).then(function (token) {
        if (!token) {
          // 没有可用令牌：先让用户进后台（可编辑 / 预览），点「保存并发布」时再绑定一次令牌
          state.token = ''; state.bound = false; state.user = 'RR';
          return loadLocalSite().then(function () { $('loginBtn').disabled = false; enterApp(); });
        }
        state.token = token;
        state.bound = true;
        return api('/user').then(function (res) {
          if (!res.ok) {
            storeClear();
            state.bound = false;
            if (packedRepo) {
              // 仓库令牌失效：尝试本机缓存的
              return decryptToken(packedLocal, pass).then(function (t2) {
                if (t2) { state.token = t2; return api('/user').then(function (r2) { if (!r2.ok) { showStep('bind'); $('loginBtn').disabled = false; $('bindMsg').textContent = '发布令牌已失效，请重新绑定'; return; } state.user = r2.body.login; return loadSite().then(function () { $('loginBtn').disabled = false; enterApp(); }); }); }
                showStep('bind'); $('loginBtn').disabled = false; $('bindMsg').textContent = '发布令牌已失效，请重新绑定';
              });
            }
            showStep('bind'); $('loginBtn').disabled = false; $('bindMsg').textContent = '本机保存的令牌已失效，请重新绑定';
            return;
          }
          state.user = res.body.login; state.bound = true; syncEditToken();
          return loadSite().then(function () { $('loginBtn').disabled = false; enterApp(); });
        });
      });
    }).catch(function (e) { $('loginMsg').textContent = e.message || '登录失败'; $('loginBtn').disabled = false; });
  }
  function logout() { storeClear(); location.reload(); }

  /* ---------------- 读取 / 规范化 ---------------- */
  function normalize(site) {
    site = site || {};
    site.theme = site.theme || {};
    site.texts = site.texts || {};
    site.hiddenProducts = site.hiddenProducts || [];
    site.customSections = site.customSections || [];
    site.sections = site.sections || [];
    site.hiddenItems = site.hiddenItems || {}; site.productOverrides = site.productOverrides || {}; site.imageOverrides = site.imageOverrides || {};
    BUILTIN.forEach(function (b, i) {
      var found = null;
      site.sections.forEach(function (s) { if (s.id === b.id) found = s; });
      if (!found) { found = { id: b.id, visible: true, order: (i + 1) * 10, bg: '' }; site.sections.push(found); }
      if (found.visible == null) found.visible = true;
      if (found.order == null) found.order = (i + 1) * 10;
    });
    return site;
  }
  function loadSite() {
    return getFile(CFG.pathJson).then(function (f) {
      state.shaJson = f.sha;
      state.site = normalize(JSON.parse(f.text));
      return getFile(CFG.pathJs).then(function (j) { state.shaJs = j.sha; });
    });
  }

  // 未绑定令牌时：从站点读取只读配置（可先编辑 / 预览，保存时再绑定令牌）
  function loadLocalSite() {
    return fetch('../assets/data/site.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      state.shaJson = ''; state.shaJs = '';
      state.site = normalize(j);
    }).catch(function () { state.site = normalize({}); });
  }

  /* ---------------- 板块 ---------------- */
  function allRows() {
    var site = state.site, map = {};
    site.sections.forEach(function (s) { map[s.id] = s; });
    var rows = [];
    BUILTIN.forEach(function (b) { rows.push({ kind: 'builtin', id: b.id, name: b.name, cfg: map[b.id] }); });
    site.customSections.forEach(function (c) { rows.push({ kind: 'custom', id: c.id, name: '自定义区域：' + (c.title || '（无标题）'), cfg: c }); });
    rows.sort(function (a, b) { return (a.cfg.order || 0) - (b.cfg.order || 0); });
    return rows;
  }
  function layoutName(c) {
    return ({ text: '纯文字', media: '图文', gallery: '图片墙', cta: '行动号召横幅' })[c.layout || 'text'] || '纯文字';
  }
  function renderSections() {
    var rows = allRows(), html = '';
    rows.forEach(function (r, i) {
      var vis = r.cfg.visible !== false;
      var bg = r.cfg.bg || '';
      html += '<div class="item' + (vis ? '' : ' is-hidden') + '">' +
        '<span class="item__order">' + (i + 1) + '</span>' +
        '<div class="item__name"><b>' + esc(r.name) + '</b><small>' + (r.kind === 'builtin' ? ('默认排序 ' + (r.cfg.order || 0)) : (layoutName(r.cfg) + ' · 排序 ' + (r.cfg.order || 0))) + '</small></div>' +
        '<div class="item__ops">' +
        (r.kind === 'custom' ? '<button class="icon-btn" data-act="edit" data-id="' + esc(r.id) + '" title="编辑">✎</button>' : '') +
        '<input class="bg-pick" type="color" data-bg="' + esc(r.id) + '" data-kind="' + r.kind + '" value="' + esc(bg || '#ffffff') + '" title="板块背景色">' +
        (bg ? '<button class="icon-btn" data-act="clearbg" data-id="' + esc(r.id) + '" data-kind="' + r.kind + '" title="清除背景色">✕</button>' : '') +
        '<label class="switch"><input type="checkbox" data-vis="' + esc(r.id) + '" data-kind="' + r.kind + '"' + (vis ? ' checked' : '') + '> 显示</label>' +
        '<button class="icon-btn" data-act="up" data-id="' + esc(r.id) + '" data-kind="' + r.kind + '" title="上移"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button class="icon-btn" data-act="down" data-id="' + esc(r.id) + '" data-kind="' + r.kind + '" title="下移"' + (i === rows.length - 1 ? ' disabled' : '') + '>↓</button>' +
        (r.kind === 'custom' ? '<button class="icon-btn" data-act="del" data-id="' + esc(r.id) + '" title="删除">🗑</button>' : '') +
        '</div></div>';
    });
    $('sectionsList').innerHTML = html;
  }
  function findCfg(kind, id) {
    if (kind === 'custom') { for (var i = 0; i < state.site.customSections.length; i++) if (state.site.customSections[i].id === id) return state.site.customSections[i]; return null; }
    for (var j = 0; j < state.site.sections.length; j++) if (state.site.sections[j].id === id) return state.site.sections[j];
    return null;
  }
  function moveRow(id, dir, kind) {
    var rows = allRows(), idx = -1, i;
    for (i = 0; i < rows.length; i++) if (rows[i].id === id && rows[i].kind === kind) { idx = i; break; }
    var j = idx + dir;
    if (idx < 0 || j < 0 || j >= rows.length) return;
    var tmp = rows[idx]; rows[idx] = rows[j]; rows[j] = tmp;
    rows.forEach(function (r, n) { r.cfg.order = (n + 1) * 10; });
    renderSections(); renderCustomList(); status('已调整板块顺序（记得保存并发布）');
  }
  function bindSections() {
    $('sectionsList').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), kind = b.getAttribute('data-kind');
      if (act === 'up') moveRow(id, -1, kind);
      else if (act === 'down') moveRow(id, 1, kind);
      else if (act === 'clearbg') { var c = findCfg(kind, id); if (c) { c.bg = ''; renderSections(); } }
      else if (act === 'edit') startEditCustom(id);
      else if (act === 'del') {
        if (!confirm('删除这个自定义区域？')) return;
        state.site.customSections = state.site.customSections.filter(function (c) { return c.id !== id; });
        renderSections(); renderCustomList(); status('已删除自定义区域（记得保存并发布）');
      }
    });
    $('sectionsList').addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-vis')) {
        var c = findCfg(t.getAttribute('data-kind'), t.getAttribute('data-vis'));
        if (c) { c.visible = t.checked; renderSections(); status('已修改显示状态（记得保存并发布）'); }
      } else if (t.hasAttribute('data-bg')) {
        var c2 = findCfg(t.getAttribute('data-kind'), t.getAttribute('data-bg'));
        if (c2) { c2.bg = t.value; renderSections(); status('已修改背景色（记得保存并发布）'); }
      }
    });
  }

  /* ---------------- 文字 ---------------- */
  function labelOf(key) {
    var map = { en: '英文小标', title: '标题', desc: '描述', eyebrow: '眉标', lead: '引言文字', p1: '段落 1', p2: '段落 2' };
    var parts = key.split('.');
    if (parts[0] === 'sec') return (BUILTIN_NAME[parts[1]] || parts[1]) + ' · ' + (map[parts[2]] || parts[2]);
    if (parts[0] === 'about') return '关于瑞呈 · ' + (map[parts[1]] || parts[1]);
    if (parts[0] === 'hero') return '首屏 Hero · ' + (map[parts[1]] || parts[1]);
    return key;
  }
  function loadTextFields() {
    return fetch(SITE + 'index.html?t=' + Date.now()).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var els = doc.querySelectorAll('[data-k]'), out = [];
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        out.push({ key: el.getAttribute('data-k'), def: (el.innerHTML || '').trim() });
      }
      state.fields = out;
      renderTexts();
    });
  }
  function renderTexts() {
    var T = state.site.texts, html = '';
    state.fields.forEach(function (f, i) {
      var val = (T[f.key] != null) ? T[f.key] : f.def;
      html += '<div class="field' + (val !== f.def ? ' is-changed' : '') + '" data-f="' + i + '">' +
        '<div class="field__k"><span>' + esc(labelOf(f.key)) + ' <code>' + esc(f.key) + '</code></span>' +
        '<button type="button" data-reset="' + i + '">恢复默认</button></div>' +
        '<textarea data-key="' + esc(f.key) + '" data-def="' + i + '" rows="2">' + esc(val) + '</textarea></div>';
    });
    $('textsList').innerHTML = html;
    $('textCount').textContent = state.fields.length;
  }
  function bindTexts() {
    $('textsList').addEventListener('input', function (e) {
      if (e.target.tagName !== 'TEXTAREA') return;
      var key = e.target.getAttribute('data-key'), wrap = e.target.closest('.field');
      var def = state.fields[+e.target.getAttribute('data-def')].def;
      if (e.target.value === def) { delete state.site.texts[key]; wrap.classList.remove('is-changed'); }
      else { state.site.texts[key] = e.target.value; wrap.classList.add('is-changed'); }
    });
    $('textsList').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-reset]') : null;
      if (!b) return;
      var i = +b.getAttribute('data-reset'), f = state.fields[i], wrap = b.closest('.field');
      var ta = wrap.querySelector('textarea');
      ta.value = f.def; delete state.site.texts[f.key]; wrap.classList.remove('is-changed');
    });
  }
  function collectTexts() {
    // 以 DOM 当前值为准，写入 site.texts（仅保留与默认不同的）
    var areas = $('textsList').querySelectorAll('textarea');
    for (var i = 0; i < areas.length; i++) {
      var ta = areas[i], key = ta.getAttribute('data-key'), def = state.fields[+ta.getAttribute('data-def')].def;
      if (ta.value === def) delete state.site.texts[key]; else state.site.texts[key] = ta.value;
    }
  }

  /* ---------------- 配色 ---------------- */
  function currentTheme() {
    var th = state.site.theme, out = {};
    THEME_FIELDS.forEach(function (f) { out[f[0]] = th[f[0]] || PRESETS[0].v[f[0]]; });
    return out;
  }
  function renderTheme() {
    var th = currentTheme(), html = '';
    PRESETS.forEach(function (p, i) {
      var same = Object.keys(p.v).every(function (k) { return (state.site.theme[k] || PRESETS[0].v[k]).toLowerCase() === p.v[k].toLowerCase(); });
      html += '<button class="preset' + (same ? ' is-active' : '') + '" type="button" data-preset="' + i + '"><i><span style="background:' + p.v.red + '"></span><span style="background:' + p.v.gold + '"></span><span style="background:' + p.v.ink + '"></span></i>' + esc(p.name) + '</button>';
    });
    $('presets').innerHTML = html;
    var h2 = '';
    THEME_FIELDS.forEach(function (f) {
      h2 += '<label class="theme-field"><input type="color" data-var="' + f[0] + '" value="' + esc(th[f[0]]) + '"><span>' + esc(f[1]) + '<br><code>--' + f[0] + '</code></span></label>';
    });
    $('themeFields').innerHTML = h2;
    var pv = $('themePreview').children, m = { '.pv--red': 'red', '.pv--gold': 'gold', '.pv--ink': 'ink', '.pv--bg': 'bg', '.pv--warm': 'bg-warm' };
    Object.keys(m).forEach(function (sel) { var el = $('themePreview').querySelector(sel); if (el) el.style.background = th[m[sel]]; });
    Object.keys(m).forEach(function (sel) { if (sel === '.pv--bg' || sel === '.pv--warm') return; var el = $('themePreview').querySelector(sel); if (el) el.style.color = (m[sel] === 'gold') ? '#2A1E0E' : '#fff'; });
  }
  function bindTheme() {
    $('presets').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-preset]') : null;
      if (!b) return;
      var p = PRESETS[+b.getAttribute('data-preset')];
      state.site.theme = Object.assign({}, p.v);
      renderTheme(); status('已应用预设「' + p.name + '」（记得保存并发布）');
    });
    $('themeFields').addEventListener('input', function (e) {
      var v = e.target.getAttribute('data-var'); if (!v) return;
      state.site.theme[v] = e.target.value; renderTheme(); status('已修改配色（记得保存并发布）');
    });
    $('themeReset').addEventListener('click', function () { state.site.theme = {}; renderTheme(); status('已恢复默认配色（记得保存并发布）'); });
  }

  /* ---------------- 商品显示 ---------------- */
  function loadProducts(key) {
    if (state.prodLoaded[key]) return Promise.resolve(state.prodData[key]);
    var set = PROD_SETS.filter(function (s) { return s.key === key; })[0];
    return fetch(set.url).then(function (r) { return r.json(); }).then(function (j) {
      state.prodData[key] = j.products || []; state.prodLoaded[key] = true; return state.prodData[key];
    });
  }
  function isHidden(id) { return state.site.hiddenProducts.indexOf(id) >= 0; }
  function renderProducts() {
    var key = state.prodKey, list = state.prodData[key] || [], q = ($('prodSearch').value || '').trim().toLowerCase();
    var hid = {}; state.site.hiddenProducts.forEach(function (x) { hid[x] = 1; });
    var filtered = list.filter(function (p) {
      if (!q) return true;
      return ((p.name || '') + ' ' + (p.id || '') + ' ' + (p.brand || '') + ' ' + (p.model || '')).toLowerCase().indexOf(q) >= 0;
    });
    var hiddenCount = 0; list.forEach(function (p) { if (hid[p.id]) hiddenCount++; });
    $('prodStat').textContent = '共 ' + list.length + ' 条 · 已隐藏 ' + hiddenCount + ' 条 · 已隐藏合计 ' + state.site.hiddenProducts.length + ' 条' + (filtered.length > 300 ? ' · 仅显示前 300 条' : '');
    var html = '';
    filtered.slice(0, 300).forEach(function (p) {
      var off = !!hid[p.id];
      var price = p.dealPrice != null ? ('¥' + p.dealPrice + (p.price ? ' / ¥' + p.price : '')) : (p.price != null ? '¥' + p.price : '详询');
      html += '<div class="prod-row' + (off ? ' is-off' : '') + '">' +
        '<label class="switch"><input type="checkbox" data-prod="' + esc(p.id) + '"' + (off ? '' : ' checked') + '> 显示</label>' +
        (p.img ? '<img src="' + esc(SITE + p.img) + '" alt="" loading="lazy">' : '') +
        '<div class="prod-row__name"><b>' + esc(p.name) + '</b><small>' + esc(p.id) + ' · ' + esc(p.brand || '') + (p.series ? ' · ' + esc(p.series) : '') + '</small></div>' +
        '<span class="prod-row__price">' + esc(price) + '</span></div>';
    });
    if (!filtered.length) html = '<div class="prod-row"><span class="muted">没有匹配的商品</span></div>';
    $('prodList').innerHTML = html;
  }
  function bindProducts() {
    $('prodSet').innerHTML = PROD_SETS.map(function (s) { return '<option value="' + s.key + '">' + esc(s.name) + '</option>'; }).join('');
    $('prodSet').addEventListener('change', function () {
      state.prodKey = this.value; $('prodList').innerHTML = '<div class="prod-row"><span class="muted">加载中…</span></div>';
      loadProducts(state.prodKey).then(renderProducts).catch(function () { $('prodList').innerHTML = '<div class="prod-row"><span class="muted">加载失败</span></div>'; });
    });
    $('prodSearch').addEventListener('input', function () { if (state.prodLoaded[state.prodKey]) renderProducts(); });
    $('prodList').addEventListener('change', function (e) {
      var id = e.target.getAttribute('data-prod'); if (!id) return;
      var arr = state.site.hiddenProducts;
      if (e.target.checked) { var i = arr.indexOf(id); if (i >= 0) arr.splice(i, 1); }
      else if (arr.indexOf(id) < 0) arr.push(id);
      renderProducts(); status('已修改商品显示（记得保存并发布）');
    });
    $('prodShowAll').addEventListener('click', function () {
      var list = state.prodData[state.prodKey] || [], ids = {}; list.forEach(function (p) { ids[p.id] = 1; });
      state.site.hiddenProducts = state.site.hiddenProducts.filter(function (x) { return !ids[x]; });
      renderProducts(); status('已恢复本货盘全部商品（记得保存并发布）');
    });
  }

  /* ---------------- 自定义区域 ---------------- */
  function renderCustomList() {
    var arr = state.site.customSections || [], html = '';
    arr.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).forEach(function (c) {
      html += '<div class="item' + (c.visible === false ? ' is-hidden' : '') + '">' +
        '<span class="item__order">' + (c.order || 0) + '</span>' +
        '<div class="item__name"><b>' + esc(c.title || '（无标题）') + '</b><small>' + layoutName(c) + (c.desc ? ' · ' + esc(String(c.desc).slice(0, 36)) : '') + '</small></div>' +
        '<div class="item__ops"><button class="icon-btn" data-cedit="' + esc(c.id) + '" title="编辑">✎</button>' +
        '<button class="icon-btn" data-cdel="' + esc(c.id) + '" title="删除">🗑</button></div></div>';
    });
    $('customList').innerHTML = html || '<div class="muted">还没有自定义区域</div>';
  }
  function startEditCustom(id) {
    var c = (state.site.customSections || []).filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    $('cId').value = c.id; $('cTitle').value = c.title || ''; $('cEn').value = c.en || ''; $('cDesc').value = c.desc || '';
    $('cLayout').value = c.layout || 'text'; $('cBg').value = c.bg || '#ffffff'; $('cBody').value = c.body || '';
    $('cImage').value = c.image || ''; $('cImages').value = Array.isArray(c.images) ? c.images.join('\n') : (c.images || '');
    $('cBtnText').value = c.btnText || ''; $('cBtnUrl').value = c.btnUrl || ''; $('cOrder').value = c.order || 500;
    switchTab('add'); window.scrollTo(0, 0);
  }
  function resetCustomForm() {
    ['cId', 'cTitle', 'cEn', 'cDesc', 'cBody', 'cImage', 'cImages', 'cBtnText', 'cBtnUrl'].forEach(function (id) { $(id).value = ''; });
    $('cLayout').value = 'text'; $('cBg').value = '#ffffff'; $('cOrder').value = 500;
  }
  function collectCustom() {
    var id = $('cId').value || ('c' + Date.now().toString(36));
    var obj = {
      id: id, title: $('cTitle').value.trim(), en: $('cEn').value.trim(), desc: $('cDesc').value.trim(),
      layout: $('cLayout').value, bg: $('cBg').value === '#ffffff' ? '' : $('cBg').value, body: $('cBody').value,
      image: $('cImage').value.trim(),
      images: $('cImages').value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean),
      btnText: $('cBtnText').value.trim(), btnUrl: $('cBtnUrl').value.trim(),
      order: +$('cOrder').value || 500, visible: true
    };
    var old = (state.site.customSections || []).filter(function (x) { return x.id === id; })[0];
    if (old) obj.visible = old.visible;
    if (!obj.title && !obj.body && !obj.image && !obj.images.length) { toast('请至少填写标题 / 正文 / 图片', 'err'); return null; }
    return obj;
  }
  function saveCustom() {
    var obj = collectCustom(); if (!obj) return;
    var arr = state.site.customSections, idx = -1;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === obj.id) { idx = i; break; }
    if (idx >= 0) arr[idx] = obj; else arr.push(obj);
    resetCustomForm(); renderCustomList(); renderSections();
    status('已' + (idx >= 0 ? '更新' : '添加') + '自定义区域（记得保存并发布）');
    toast('已' + (idx >= 0 ? '更新' : '添加') + '，点右上角「保存并发布」生效', 'ok');
  }
  function bindCustom() {
    $('cSave').addEventListener('click', saveCustom);
    $('cReset').addEventListener('click', resetCustomForm);
    $('customList').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-cedit],[data-cdel]') : null; if (!b) return;
      if (b.hasAttribute('data-cedit')) startEditCustom(b.getAttribute('data-cedit'));
      else { if (!confirm('删除这个自定义区域？')) return; state.site.customSections = state.site.customSections.filter(function (x) { return x.id !== b.getAttribute('data-cdel'); }); renderCustomList(); renderSections(); status('已删除（记得保存并发布）'); }
    });
    $('cImageFile').addEventListener('change', function () { uploadImages(this.files, $('cImage')); this.value = ''; });
    $('cImagesFile').addEventListener('change', function () { uploadImages(this.files, $('cImages'), true); this.value = ''; });
  }
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var max = 1600, w = img.naturalWidth, h = img.naturalHeight;
        if (Math.max(w, h) > max) { var s = max / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        cv.toBlob(function (blob) {
          if (!blob) return reject(new Error('压缩失败'));
          resolve({ blob: blob, ext: blob.type === 'image/webp' ? 'webp' : 'jpg' });
        }, 'image/webp', 0.82);
      };
      img.onerror = function () { reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }
  function blobToB64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result).split(',')[1]); };
      fr.onerror = reject; fr.readAsDataURL(blob);
    });
  }
  function uploadImages(files, input, append) {
    if (!files || !files.length) return;
    var list = Array.prototype.slice.call(files), paths = [], ok = 0;
    status('正在上传图片…');
    list.reduce(function (p, f) {
      return p.then(function () {
        return compressImage(f).then(function (r) {
          return blobToB64(r.blob).then(function (b64) {
            var name = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.' + r.ext;
            var path = CFG.uploadDir + name;
            return api(contentsPath(path), { method: 'PUT', body: JSON.stringify({ message: 'admin: 上传图片 ' + name, content: b64, branch: CFG.branch }) }).then(function (res) {
              if (res.ok) { paths.push('assets/uploads/' + name); ok++; }
              else { toast('上传失败 ' + f.name + '（' + res.status + '）', 'err'); }
            });
          });
        });
      });
    }, Promise.resolve()).then(function () {
      if (paths.length) {
        if (append) { var cur = input.value.trim(); input.value = (cur ? cur + '\n' : '') + paths.join('\n'); }
        else input.value = paths[0];
        toast('已上传 ' + ok + ' 张图片（保存并发布后生效）', 'ok');
      }
      status('图片上传完成');
    }).catch(function (e) { toast(e.message || '上传失败', 'err'); status('上传失败'); });
  }

  /* ---------------- 保存并发布 ---------------- */
  function doSave() {
    if (!state.token) {
      pendingSave = true;
      $('app').hidden = true; $('login').hidden = false; showStep('bind');
      $('bindMsg').textContent = '保存并发布需要绑定一次发布令牌（绑定后自动继续保存）';
      return;
    }
    collectTexts();
    state.site.updated = today();
    BUILTIN.forEach(function (b) { var f = state.site.sections.filter(function (s) { return s.id === b.id; })[0]; if (f) delete f._dummy; });
    var jsonText = JSON.stringify(state.site, null, 1) + '\n';
    var jsText = '/* 管理后台 /admin/ 维护：window.RC_SITE（主题色 / 板块顺序与显示 / 文案 / 商品隐藏 / 自定义区域） */\nwindow.RC_SITE = ' + JSON.stringify(state.site) + ';\n';
    var msg = 'admin: 更新站点配置（' + new Date().toLocaleString('zh-CN') + '）';
    $('saveBtn').disabled = true; status('正在提交到 GitHub…');
    putWithRetry(CFG.pathJson, jsonText, msg, state.shaJson).then(function (res) {
      if (!res.ok) throw new Error('写入 site.json 失败（' + res.status + (res.status === 404 || res.status === 403 ? '，请检查令牌是否有本仓库 Contents 读写权限' : '') + '）');
      state.shaJson = res.body.content.sha;
      return putWithRetry(CFG.pathJs, jsText, msg, state.shaJs);
    }).then(function (res) {
      if (!res.ok) throw new Error('写入 site.js 失败（' + res.status + '）');
      state.shaJs = res.body.content.sha;
      $('lastSaved').innerHTML = '上次保存：' + new Date().toLocaleTimeString('zh-CN') + ' · <a target="_blank" rel="noopener" href="https://github.com/' + CFG.owner + '/' + CFG.repo + '/actions">查看发布进度</a> · <a target="_blank" rel="noopener" href="' + SITE + 'index.html">查看前台</a>';
      toast('已提交 GitHub，约 1 分钟后网站更新（可在 Actions 查看）', 'ok');
      status('已保存');
    }).catch(function (e) {
      toast(e.message || '保存失败', 'err'); status('保存失败');
    }).then(function () { $('saveBtn').disabled = false; });
  }

  /* ---------------- 账户管理（会员账号 users.json） ---------------- */
  function accHex(b) { var s = ''; for (var i = 0; i < b.length; i++) s += ('0' + b[i].toString(16)).slice(-2); return s; }
  function accRandomHex(n) { var a = new Uint8Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return accHex(a); }
  function accHash(pass, saltHex, iters) {
    var salt = new Uint8Array(saltHex.length / 2);
    for (var i = 0; i < salt.length; i++) salt[i] = parseInt(saltHex.substr(i * 2, 2), 16);
    return window.crypto.subtle.importKey('raw', new TextEncoder().encode(pass), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (k) { return window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iters, hash: 'SHA-256' }, k, 256); })
      .then(function (buf) { return accHex(new Uint8Array(buf)); });
  }
  function loadUsers(force) {
    if (state.users && !force) return Promise.resolve(state.users);
    if (state.usersLoading) return Promise.resolve(null);
    state.usersLoading = true;
    return getFile(CFG.pathUsers).then(function (f) {
      state.shaUsers = f.sha;
      var j = JSON.parse(f.text);
      state.users = (j && j.users) || [];
      state.usersLoading = false;
      return state.users;
    }).catch(function () {
      state.users = state.users || []; state.shaUsers = state.shaUsers || ''; state.usersLoading = false;
      toast('读取账户库失败（' + (state.token ? CFG.pathUsers : '需要发布令牌') + '）', 'err');
      return state.users;
    });
  }
  function accFind(id) { var us = state.users || []; for (var i = 0; i < us.length; i++) if (us[i].id === id) return us[i]; return null; }
  function renderAccounts() {
    var box = $('accList'); if (!box) return;
    var us = state.users || [];
    if (!us.length) { box.innerHTML = '<p class="muted">还没有账号，用上面的表单添加一个吧。</p>'; return; }
    var html = '';
    us.forEach(function (u) {
      var p = u.perms || {};
      var pt = [];
      if (p.groupPrice) pt.push('团购价'); if (p.edit) pt.push('编辑模式'); if (!pt.length) pt.push('普通会员');
      html += '<div class="acc-row' + (u.disabled ? ' is-off' : '') + '" data-id="' + esc(u.id || '') + '">' +
        '<div class="acc-row__main"><b>' + esc(u.username) + '</b>' + (u.name && u.name !== u.username ? ' · ' + esc(u.name) : '') +
        '<small>' + (u.note ? esc(u.note) + ' · ' : '') + '创建 ' + esc(u.created || '-') + ' · 当前：' + esc(pt.join(' / ')) + (u.disabled ? ' · 已停用' : '') + '</small></div>' +
        '<label><input type="checkbox" data-perm="groupPrice"' + (p.groupPrice ? ' checked' : '') + '> 团购价</label>' +
        '<label><input type="checkbox" data-perm="edit"' + (p.edit ? ' checked' : '') + '> 编辑模式</label>' +
        '<label><input type="checkbox" data-perm="disabled"' + (u.disabled ? ' checked' : '') + '> 停用</label>' +
        '<div class="acc-row__btns"><button type="button" data-act="pwd">重置密码</button><button type="button" data-act="del">删除</button></div>' +
        '</div>';
    });
    box.innerHTML = html;
  }
  function addAccount() {
    var un = ($('accUser').value || '').trim(), nm = ($('accName').value || '').trim(), pw = $('accPass').value || '';
    var msg = $('accMsg');
    function say(t, ok) { msg.textContent = t; msg.style.color = ok ? '#1A7F37' : '#B3261E'; }
    if (!/^[A-Za-z0-9_.-]{2,20}$/.test(un)) { say('用户名需 2–20 位，仅字母/数字/下划线'); return; }
    if ((state.users || []).some(function (u) { return String(u.username).toLowerCase() === un.toLowerCase(); })) { say('用户名已存在'); return; }
    if (pw.length < 6) { say('密码至少 6 位'); return; }
    say('正在生成密码哈希…', true);
    var salt = accRandomHex(16), iters = 120000;
    accHash(pw, salt, iters).then(function (hash) {
      state.users = state.users || [];
      state.users.push({
        id: 'u' + Date.now().toString(36), username: un, name: nm || un, note: '',
        perms: { groupPrice: $('accPGroup').checked, edit: $('accPEdit').checked },
        salt: salt, iters: iters, hash: hash, created: today(), disabled: false
      });
      $('accUser').value = ''; $('accName').value = ''; $('accPass').value = '';
      renderAccounts(); say('已加入列表，记得点下方「保存并发布账户库」', true);
    }).catch(function (e) { say(e.message || '生成失败'); });
  }
  function saveAccounts() {
    if (!state.token) { toast('请先绑定发布令牌（刷新页面重新登录后台）', 'err'); return; }
    if (!state.users) { toast('账户库还没载入', 'err'); return; }
    var data = { updated: today(), users: state.users };
    var text = JSON.stringify(data, null, 1) + '\n';
    var msg = 'admin: 更新会员账户库（' + new Date().toLocaleString('zh-CN') + '）';
    $('accSave').disabled = true; status('正在提交账户库到 GitHub…');
    putWithRetry(CFG.pathUsers, text, msg, state.shaUsers).then(function (res) {
      if (!res.ok) throw new Error('写入 users.json 失败（' + res.status + '）');
      state.shaUsers = res.body.content.sha;
      toast('账户库已提交 GitHub，约 1 分钟后生效', 'ok'); status('账户库已保存');
    }).catch(function (e) { toast(e.message || '保存失败', 'err'); status('账户库保存失败'); })
      .then(function () { $('accSave').disabled = false; });
  }
  function bindAccounts() {
    var box = $('accList');
    if (!box) return;
    $('accAdd').addEventListener('click', addAccount);
    $('accSave').addEventListener('click', saveAccounts);
    box.addEventListener('change', function (e) {
      var row = e.target.closest ? e.target.closest('[data-id]') : null; if (!row) return;
      var u = accFind(row.getAttribute('data-id')); if (!u) return;
      var perm = e.target.getAttribute('data-perm');
      if (perm === 'disabled') u.disabled = e.target.checked;
      else { u.perms = u.perms || {}; u.perms[perm] = e.target.checked; }
      renderAccounts();
      toast('已修改「' + u.username + '」权限，记得保存并发布账户库', 'ok');
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return;
      var row = b.closest('[data-id]'), u = row && accFind(row.getAttribute('data-id')); if (!u) return;
      var act = b.getAttribute('data-act');
      if (act === 'del') {
        if (!confirm('确定删除账号「' + u.username + '」？删除后该账号无法再登录（需保存并发布后生效）。')) return;
        state.users = state.users.filter(function (x) { return x !== u; });
        renderAccounts(); toast('已删除「' + u.username + '」，记得保存并发布', 'ok');
      } else if (act === 'pwd') {
        var np = prompt('给「' + u.username + '」设置新密码（至少 6 位）：', '');
        if (np == null) return;
        if (np.length < 6) { toast('密码至少 6 位', 'err'); return; }
        var salt = accRandomHex(16);
        accHash(np, salt, 120000).then(function (hash) {
          u.salt = salt; u.iters = 120000; u.hash = hash;
          toast('已重置「' + u.username + '」密码，记得保存并发布', 'ok');
        });
      }
    });
  }

  /* ---------------- 启动 ---------------- */
  function switchTab(name) {
    var tabs = document.querySelectorAll('.tab'), panes = document.querySelectorAll('.pane'), i;
    for (i = 0; i < tabs.length; i++) tabs[i].classList.toggle('is-active', tabs[i].getAttribute('data-tab') === name);
    for (i = 0; i < panes.length; i++) panes[i].classList.toggle('is-active', panes[i].id === 'pane-' + name);
    if (name === 'texts' && !state.fields.length) loadTextFields();
    if (name === 'accounts') { if (!state.users) { $('accList').innerHTML = '<p class="muted">加载中…</p>'; loadUsers(true).then(function () { renderAccounts(); }); } else renderAccounts(); }
    if (name === 'products' && !state.prodLoaded[state.prodKey]) {
      $('prodList').innerHTML = '<div class="prod-row"><span class="muted">加载中…</span></div>';
      loadProducts(state.prodKey).then(renderProducts).catch(function () { $('prodList').innerHTML = '<div class="prod-row"><span class="muted">加载失败</span></div>'; });
    }
  }
  function refreshAll() {
    renderSections(); renderTheme(); renderCustomList();
    if (state.fields.length) renderTexts();
    if (state.prodLoaded[state.prodKey]) renderProducts();
  }
  function boot() {
    refreshAll();
    if (boot._done) return;
    boot._done = true;
    $('tabs').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-tab]') : null; if (b) switchTab(b.getAttribute('data-tab'));
    });
    bindSections(); bindTexts(); bindTheme(); bindProducts(); bindCustom(); bindAccounts();
    $('saveBtn').addEventListener('click', doSave);
    $('logoutBtn').addEventListener('click', logout);
    $('reloadBtn').addEventListener('click', function () { status('重新载入中…'); loadSite().then(function () { renderSections(); renderTheme(); renderCustomList(); if (state.fields.length) renderTexts(); if (state.prodLoaded[state.prodKey]) renderProducts(); status('已重新载入'); toast('已从 GitHub 重新载入最新配置', 'ok'); }).catch(function (e) { toast(e.message || '载入失败', 'err'); }); });
    status('已载入：' + (state.site.sections.length) + ' 个板块、' + (state.site.customSections.length) + ' 个自定义区域、' + state.site.hiddenProducts.length + ' 个隐藏商品');
  }

  loadAuth();
  $('loginBtn').addEventListener('click', doLogin);
  $('passInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(); });
  $('userInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('passInput').focus(); });
  $('bindBtn').addEventListener('click', function () { doBind($('tokenInput').value); });
  $('tokenInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') doBind(this.value); });
  $('rebindBtn').addEventListener('click', function () {
    $('app').hidden = true; $('login').hidden = false; showStep('bind');
    $('bindMsg').textContent = ''; $('tokenInput').value = ''; $('tokenInput').focus();
  });
  // 兼容旧版本（之前存过 rc_admin_token）：清掉即可
  try { localStorage.removeItem('rc_admin_token'); sessionStorage.removeItem('rc_admin_token'); } catch (e) { }
})();
