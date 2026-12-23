/* ==========================================================================
   瑞呈官网 · 可视化编辑模式（在真实首页 / 产品页上直接点着改）
   进入方式：/admin/ 登录 → 点「可视化编辑」→ 打开 index.html?edit=1（令牌在 sessionStorage: rc_edit_tok）
      · 点文字直接改（[data-k]）
      · 鼠标移到卡片上点右上角 × 删除该卡片 / 商品（可撤销）
      · 每个板块左上角悬浮工具条：↑ ↓ 背景色 文字色 隐藏 / 编辑 / 删除
      · 顶栏：撤销、配色、板块、＋添加区域、退出编辑、保存并发布
   配置写回 site/assets/data/site.json + site.js（与 /admin/ 后台同一份数据）
   ========================================================================== */
(function () {
  'use strict';
  if (!/[?&]edit=1/.test(location.search)) return;

  var CFG = {
    owner: 'RRR123RRRR', repo: 'ruicheng-gift-website', branch: 'main', api: 'https://api.github.com',
    pathJson: 'site/assets/data/site.json', pathJs: 'site/assets/data/site.js', uploadDir: 'site/assets/uploads/'
  };
  var TOK = sessionStorage.getItem('rc_edit_tok') || '';
  var BUILTIN = [
    { id: 'hero', name: '首屏 Hero' }, { id: 'partners', name: '合作品牌' }, { id: 'products', name: '产品中心' },
    { id: 'solutions', name: '行业解决方案' }, { id: 'process', name: '定制流程' }, { id: 'advantages', name: '瑞呈优势' },
    { id: 'cases', name: '客户案例' }, { id: 'about', name: '关于瑞呈' }, { id: 'news', name: '新闻动态' }, { id: 'contact', name: '联系我们' }
  ];
  var BNAME = {}; BUILTIN.forEach(function (b) { BNAME[b.id] = b.name; });
  var ITEM_SEL = { partners: '.brandwall__item', products: '.p-card', process: '.step', advantages: '.adv-card', cases: '.case-card', news: '.news-card' };
  var THEME_KEYS = [['red', '主色'], ['red-deep', '深主色'], ['gold', '金色'], ['gold-deep', '深金'], ['ink', '墨色'], ['text', '正文'], ['bg', '页面底色'], ['bg-warm', '暖色底'], ['line', '分隔线']];
  var PRESETS = [
    { name: '瑞呈红金', v: { red: '#A3141D', 'red-deep': '#7C0D14', 'red-dark': '#5E090F', gold: '#C8A15A', 'gold-light': '#EBD3A0', 'gold-deep': '#9C7838', ink: '#1B1613', text: '#3D3833', muted: '#8A8378', bg: '#FBF8F3', 'bg-warm': '#F4EEE4', line: '#E9E1D4' } },
    { name: '黛蓝金', v: { red: '#1B3A5C', 'red-deep': '#132B45', 'red-dark': '#0C1D30', gold: '#C9A25E', 'gold-light': '#EAD6AE', 'gold-deep': '#97753C', ink: '#132130', text: '#36434F', muted: '#7D8894', bg: '#F7F7F4', 'bg-warm': '#ECEEF0', line: '#DDE1E6' } },
    { name: '墨绿金', v: { red: '#1A5741', 'red-deep': '#113D2D', 'red-dark': '#0A2A1F', gold: '#C9A868', 'gold-light': '#EAD9B2', 'gold-deep': '#97793F', ink: '#12211B', text: '#36443D', muted: '#7E8A83', bg: '#F6F6F1', 'bg-warm': '#EBEEE8', line: '#DCE1D9' } },
    { name: '香槟金棕', v: { red: '#8A5326', 'red-deep': '#5F3818', 'red-dark': '#41240E', gold: '#CBA265', 'gold-light': '#EDD9B4', 'gold-deep': '#9B7742', ink: '#231A13', text: '#4A4038', muted: '#8D8378', bg: '#FBF7F0', 'bg-warm': '#F3EBDD', line: '#E7DCC9' } }
  ];
  var PAL = [['', '默认'], ['#FFFFFF', '白'], ['#FBF8F3', '米白'], ['#F4EEE4', '暖米'], ['#FDF3E3', '浅金'], ['#8E1018', '瑞呈红'], ['#5E090F', '深红'], ['#1B1613', '墨色'], ['#C8A15A', '金色']];
  var PAL_TXT = [['', '默认'], ['#1B1613', '墨色'], ['#3D3833', '深灰'], ['#FFFFFF', '白色'], ['#F7E7C4', '浅金'], ['#E7CE9C', '金色'], ['#8E1018', '深红']];
  var state = { draft: null, orig: '', shaJson: '', shaJs: '', undo: [], dirty: false, hist: [] };
  var HIST_KEY = 'rc_site_hist_v1', HIST_MAX = 12;
  function histLoad() { try { var a = JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); state.hist = Array.isArray(a) ? a : []; } catch (err) { state.hist = []; } }
  function histPush(d) { try { state.hist.push({ t: Date.now(), d: JSON.stringify(d) }); if (state.hist.length > HIST_MAX) state.hist = state.hist.slice(-HIST_MAX); localStorage.setItem(HIST_KEY, JSON.stringify(state.hist)); } catch (err) { } }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function b64enc(str) { var b = new TextEncoder().encode(str), s = '', i; for (i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
  function b64dec(b64) { var bin = atob(String(b64).replace(/\s/g, '')), b = new Uint8Array(bin.length), i; for (i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return new TextDecoder().decode(b); }

  /* ---------- 提示 ---------- */
  var toastEl;
  function toast(msg, kind) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'rce-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.className = 'rce-toast is-on' + (kind ? ' is-' + kind : '');
    clearTimeout(toast._h); toast._h = setTimeout(function () { toastEl.className = 'rce-toast'; }, kind === 'err' ? 4600 : 2800);
  }
  function setState(s) { var el = $('#rceState'); if (el) el.textContent = s; }

  /* ---------- GitHub API ---------- */
  function api(path, opts) {
    opts = opts || {};
    opts.headers = { 'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + TOK, 'X-GitHub-Api-Version': '2022-11-28' };
    if (opts.body) opts.headers['Content-Type'] = 'application/json';
    return fetch(CFG.api + path, opts).then(function (r) {
      return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { } return { ok: r.ok, status: r.status, body: j }; });
    }).catch(function () { return { ok: false, status: 0, body: null }; });
  }
  function contentsPath(p) { return '/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + p; }
  function getFile(p) { return api(contentsPath(p) + '?ref=' + CFG.branch).then(function (r) { if (!r.ok || !r.body || !r.body.content) throw new Error('读取失败 ' + r.status); return { sha: r.body.sha, text: b64dec(r.body.content) }; }); }
  function putWithRetry(p, text, msg, sha) {
    function put(s) {
      var payload = { message: msg, content: b64enc(text), branch: CFG.branch };
      if (s) payload.sha = s;
      return api(contentsPath(p), { method: 'PUT', body: JSON.stringify(payload) });
    }
    return put(sha).then(function (r) {
      if (r.ok || (r.status !== 409 && r.status !== 422)) return r;
      return getFile(p).then(function (f) { return put(f.sha); });
    });
  }

  /* ---------- 草稿 ---------- */
  function normalize(site) {
    site = site || {};
    site.theme = site.theme || {}; site.texts = site.texts || {}; site.hiddenProducts = site.hiddenProducts || [];
    site.customSections = site.customSections || []; site.sections = site.sections || []; site.hiddenItems = site.hiddenItems || {}; site.productOverrides = site.productOverrides || {}; site.imageOverrides = site.imageOverrides || {}; site.elOverrides = site.elOverrides || {};
    BUILTIN.forEach(function (b, i) {
      var f = null; site.sections.forEach(function (s) { if (s.id === b.id) f = s; });
      if (!f) { f = { id: b.id, visible: true, order: (i + 1) * 10, bg: '' }; site.sections.push(f); }
      if (f.visible == null) f.visible = true; if (f.order == null) f.order = (i + 1) * 10;
    });
    return site;
  }
  function snapshot() { state.undo.push(JSON.stringify(state.draft)); if (state.undo.length > 30) state.undo.shift(); }
  function markDirty() {
    state.dirty = true;
    setState(TOK ? '有未保存修改' : '预览模式（未绑定令牌，无法保存）');
    var b = $('[data-rce=save]'); if (b) b.disabled = false;
  }

  /* ---------- 应用草稿到页面 ---------- */
  function applyAll() {
    var d = state.draft, main = document.querySelector('main');
    // 主题色
    ['red', 'red-deep', 'red-dark', 'gold', 'gold-light', 'gold-deep', 'ink', 'text', 'muted', 'bg', 'bg-warm', 'line'].forEach(function (k) {
      document.documentElement.style.setProperty('--' + k, (d.theme && d.theme[k]) || '');
    });
    if (d.font) document.documentElement.setAttribute('data-rce-font', d.font); else document.documentElement.removeAttribute('data-rce-font');
    if (!main) return;
    main.style.display = 'flex'; main.style.flexDirection = 'column';
    var byId = {}; $$('main > section[data-section]', main).forEach(function (s) { byId[s.getAttribute('data-section')] = s; });
    (d.sections || []).forEach(function (c) {
      var el = byId[c.id]; if (!el) return;
      el.style.display = c.visible === false ? 'none' : '';
      if (c.order != null) el.style.order = String(c.order);
      el.style.background = c.bg || '';
      el.style.color = c.textColor || '';
      el.style.zoom = c.fontSize ? String(c.fontSize) : '';
      if (c.fontFamily) el.setAttribute('data-rce-font', c.fontFamily); else el.removeAttribute('data-rce-font');
    });
    // 图片替换（sectionId:imgIndex）
    var IMG = d.imageOverrides || {};
    var secEls = $$('main > section[data-section]', main);
    secEls.forEach(function (sec) {
      var sid2 = sec.getAttribute('data-section');
      $$('img', sec).forEach(function (im, i) {
        if (im.__rceOrig == null) im.__rceOrig = im.getAttribute('src') || '';
        var k = sid2 + ':' + i, v = IMG[k];
        im.src = v || im.__rceOrig;
      });
    });
    // 让 main.js 的覆盖生效（价格 / 名称 / 商品图片）
    if (window.RC_SITE) window.RC_SITE.productOverrides = d.productOverrides || {};
    /* 先同步「已删但未保存」的商品列表，再让 main.js 重绘（撤销后也能立刻恢复显示） */
    if (window.RC_SET_EXTRA_HIDDEN) window.RC_SET_EXTRA_HIDDEN(d.hiddenProducts || []);
    if (window.RC_CATALOG_REFRESH) window.RC_CATALOG_REFRESH();
    // 隐藏的子项（卡片 / logo / 步骤…）
    Object.keys(ITEM_SEL).forEach(function (sid) {
      var sec = byId[sid]; if (!sec) return;
      var hid = (d.hiddenItems && d.hiddenItems[sid]) || [];
      $$(ITEM_SEL[sid], sec).forEach(function (it, i) { it.style.display = hid.indexOf(i) >= 0 ? 'none' : ''; });
    });
    // 文案
    $$('[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k');
      if (el.__rceOrig == null) el.__rceOrig = el.innerHTML;
      var v = d.texts && d.texts[k];
      el.innerHTML = (v != null) ? v : el.__rceOrig;
    });
    // 自定义区域（重新渲染）
    $$('main > section[data-custom]', main).forEach(function (el) { el.remove(); });
    (d.customSections || []).forEach(function (cs) { if (cs && cs.visible !== false) main.appendChild(renderCustom(cs)); });
    applyCatalog();
    decorate();
    applyElOverrides();
  }

  function renderCustom(cs) {
    var layout = cs.layout || 'text';
    var sec = document.createElement('section');
    sec.className = 'section csec csec--' + layout.replace(/[^a-z]/g, '');
    sec.setAttribute('data-custom', cs.id);
    sec.setAttribute('style', 'order:' + (cs.order != null ? Number(cs.order) : 500) + ';' + (cs.bg ? 'background:' + String(cs.bg).replace(/[;{}<>]/g, '') + ';' : ''));
    var head = (cs.title || cs.en || cs.desc) ? '<div class="section-head">' + (cs.en ? '<span class="section-head__en">' + esc(cs.en) + '</span>' : '') + (cs.title ? '<h2>' + esc(cs.title) + '</h2>' : '') + '<div class="section-head__line"></div>' + (cs.desc ? '<p class="section-head__desc">' + esc(cs.desc) + '</p>' : '') + '</div>' : '';
    var img = cs.image ? String(cs.image) : '';
    var inner = '';
    if (layout === 'cta') {
      inner = '<div class="cta-band"><div><h3>' + esc(cs.title || '') + '</h3>' + (cs.desc ? '<p>' + esc(cs.desc) + '</p>' : '') + '</div>' + (cs.btnText ? '<a class="btn btn--gold" href="' + esc(cs.btnUrl || '#') + '">' + esc(cs.btnText) + '</a>' : '') + '</div>';
    } else {
      inner = head;
      if (layout === 'media' && img) inner += '<figure class="csec__media"><img src="' + esc(img) + '" alt="" loading="lazy"></figure>';
      if (layout === 'gallery') {
        var ims = cs.images || []; if (typeof ims === 'string') ims = ims.split(/[\n,]+/);
        inner += '<div class="csec__gallery">' + ims.filter(Boolean).map(function (u) { return '<img src="' + esc(String(u).trim()) + '" alt="" loading="lazy">'; }).join('') + '</div>';
      }
      if (cs.body) inner += '<div class="csec__body">' + cs.body + '</div>';
      if (cs.btnText) inner += '<div class="csec__foot"><a class="btn btn--primary" href="' + esc(cs.btnUrl || '#') + '">' + esc(cs.btnText) + '</a></div>';
    }
    sec.innerHTML = '<div class="container">' + inner + '</div>' +
      '<div class="rce-stool"><span class="rce-stool__name">自定义区域</span>' +
      '<button type="button" data-rce-act="cedit" data-cid="' + esc(cs.id) + '">编辑</button>' +
      '<button type="button" data-rce-act="cup" data-cid="' + esc(cs.id) + '">↑</button>' +
      '<button type="button" data-rce-act="cdown" data-cid="' + esc(cs.id) + '">↓</button>' +
      '<button type="button" data-rce-act="cdel" data-cid="' + esc(cs.id) + '">删除</button></div>';
    return sec;
  }

  // 产品目录页：按 hiddenProducts 隐藏 / 恢复商品卡
  function applyCatalog() {
    var hid = state.draft.hiddenProducts || [];
    /* 同步给 main.js：重新渲染（加载更多 / 筛选 / 登录切换）后，未保存的删除依然保持隐藏 */
    if (window.RC_SET_EXTRA_HIDDEN) window.RC_SET_EXTRA_HIDDEN(hid);
    var grid = document.getElementById('catalogGrid'); if (!grid) return;
    $$('.cat-card', grid).forEach(function (card) {
      var o = card.querySelector('[data-open]'); if (!o) return;
      card.style.display = hid.indexOf(o.getAttribute('data-open')) >= 0 ? 'none' : '';
    });
  }
  /* main.js 每次重绘商品网格后回调：重新挂上编辑按钮（× / 改价格）并隐藏已删卡片 */
  window.RCE_AFTER_RENDER = function () { decorateCatalog(); applyCatalog(); };

  /* ---------- 通用元素覆盖：导航栏 / 页脚 / 任意元素的文字·字体·字号·颜色·链接·图片 ---------- */
  var FONT_CSS = {
    sans: '"PingFang SC","HarmonyOS Sans SC","MiSans","Microsoft YaHei","Noto Sans SC",Arial,sans-serif',
    serif: '"Songti SC","STSong","Noto Serif SC","Source Han Serif SC","SimSun",Georgia,serif',
    kai: '"Kaiti SC","STKaiti","KaiTi","FangSong",serif',
    round: '"Yuanti SC","YouYuan","Quicksand","PingFang SC",sans-serif'
  };
  function pageKey() {
    var pth = location.pathname.split('/').pop() || '';
    return (pth === 'index.html' || pth === '') ? '' : pth;
  }
  function cssPath(el) {
    if (!el || el.nodeType !== 1) return '';
    var parts = [], cur = el;
    while (cur && cur.nodeType === 1 && cur.tagName !== 'BODY' && cur.tagName !== 'HTML') {
      if (cur.id) { parts.unshift('#' + cur.id); return parts.join(' > '); }
      var tag = cur.tagName.toLowerCase(), n = 1, sib = cur;
      while ((sib = sib.previousElementSibling)) { if (sib.tagName === cur.tagName) n++; }
      parts.unshift(tag + ':nth-of-type(' + n + ')');
      cur = cur.parentElement;
    }
    if (!parts.length) return '';
    return parts.join(' > '); // 从 body 的直接子元素开始，保证全局唯一
  }
  function storeKey(el) { return (el.closest && el.closest('header, footer')) ? '_global' : pageKey(); }
  function isLeaf(el) {
    for (var i = 0; i < el.children.length; i++) { if (el.children[i].tagName !== 'BR') return false; }
    return true;
  }
  function isEditableTarget(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest('.rce-bar, .rce-pop, .rce-stool, .rce-modal, .rce-toast, .rce-hovchip')) return false;
    if (/^(HTML|BODY|SCRIPT|STYLE|LINK|META|BR|HR|PATH|DEFS|SVG|TITLE)$/.test(el.tagName)) return false;
    return !!(el.closest && el.closest('header, main, footer'));
  }
  var ovTouched = [];
  function applyElOverrides() {
    var i, t;
    for (i = 0; i < ovTouched.length; i++) {
      t = ovTouched[i]; var o = t.__rceOv; if (!o) continue;
      t.style.removeProperty('font-family'); if (o.fam) t.style.fontFamily = o.fam;
      t.style.removeProperty('font-size'); if (o.size) t.style.fontSize = o.size;
      t.style.removeProperty('color'); if (o.col) t.style.color = o.col;
      t.style.removeProperty('background'); if (o.bg) t.style.background = o.bg;
      if (o.href != null && t.tagName === 'A') t.setAttribute('href', o.href);
      if (o.src != null && t.tagName === 'IMG') t.setAttribute('src', o.src);
      if (o.html != null) t.innerHTML = o.html;
      t.classList.remove('rce-ovd');
    }
    ovTouched = [];
    var d = state.draft, all = d.elOverrides || {}, merged = {};
    ['_global', pageKey()].forEach(function (k) { var o = all[k] || {}; Object.keys(o).forEach(function (s) { merged[s] = o[s]; }); });
    Object.keys(merged).forEach(function (sel) {
      var v = merged[sel]; if (!v) return;
      var el; try { el = document.querySelector(sel); } catch (err) { return; }
      if (!el) return;
      if (!el.__rceOv) el.__rceOv = { fam: el.style.fontFamily, size: el.style.fontSize, col: el.style.color, bg: el.style.background, href: el.tagName === 'A' ? el.getAttribute('href') : null, src: el.tagName === 'IMG' ? el.getAttribute('src') : null, html: el.hasAttribute('data-k') ? null : el.innerHTML };
      if (v.fontFamily && FONT_CSS[v.fontFamily]) el.style.setProperty('font-family', FONT_CSS[v.fontFamily], 'important');
      if (v.fontSize) el.style.setProperty('font-size', v.fontSize + 'px', 'important');
      if (v.color) el.style.setProperty('color', v.color, 'important');
      if (v.bg) el.style.setProperty('background', v.bg, 'important');
      if (v.href != null && el.tagName === 'A') el.setAttribute('href', v.href);
      if (v.src != null && el.tagName === 'IMG') el.setAttribute('src', v.src);
      if (typeof v.text === 'string' && !el.hasAttribute('data-k') && !el.querySelector('*')) el.textContent = v.text;
      el.classList.add('rce-ovd'); ovTouched.push(el);
    });
  }

  /* ---------- 装饰：文字可点、卡片 ×、板块工具条 ---------- */
  function decorate() {
    $$('[data-k]').forEach(function (el) { el.classList.add('rce-text'); el.setAttribute('title', '点击直接改文字'); });
    // 板块工具条
    BUILTIN.forEach(function (b) {
      var sec = $('main > section[data-section="' + b.id + '"]'); if (!sec) return;
      if (sec.querySelector(':scope > .rce-stool')) return;
      var bar = document.createElement('div'); bar.className = 'rce-stool';
      bar.innerHTML = '<span class="rce-stool__name">' + esc(b.name) + '</span>' +
        '<button type="button" data-rce-act="up" data-sid="' + b.id + '" title="上移">↑</button>' +
        '<button type="button" data-rce-act="down" data-sid="' + b.id + '" title="下移">↓</button>' +
        '<button type="button" data-rce-act="bg" data-sid="' + b.id + '" title="背景色">背景</button>' +
        '<button type="button" data-rce-act="fg" data-sid="' + b.id + '" title="文字颜色">文字色</button>' +
        '<button type="button" data-rce-act="fs" data-sid="' + b.id + '" title="本区字号">字号</button>' +
        '<button type="button" data-rce-act="ff" data-sid="' + b.id + '" title="本区字体">字体</button>' +
        '<button type="button" data-rce-act="hide" data-sid="' + b.id + '" title="隐藏该板块（可在顶栏「板块」恢复）">隐藏</button>';
      sec.appendChild(bar);
    });
    // 卡片 ×
    Object.keys(ITEM_SEL).forEach(function (sid) {
      var sec = $('main > section[data-section="' + sid + '"]'); if (!sec) return;
      $$(ITEM_SEL[sid], sec).forEach(function (it, i) {
        it.classList.add('rce-item');
        if (!it.querySelector(':scope > .rce-x')) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'rce-x'; b.textContent = '×'; b.title = '删除这一项（可撤销）';
          b.setAttribute('data-x-sec', sid); b.setAttribute('data-x-idx', String(i)); it.appendChild(b);
        }
      });
    });
    // 产品目录页：卡片 ×
    decorateCatalog();
  }

  function decorateCatalog() {
    var grid = document.getElementById('catalogGrid'); if (!grid) return;
    $$('.cat-card', grid).forEach(function (card) {
      if (card.querySelector(':scope > .rce-x')) return;
      var id = card.querySelector('[data-open]'); if (!id) return;
      var pid = id.getAttribute('data-open');
      card.classList.add('rce-item');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'rce-x'; b.textContent = '×'; b.title = '删除该商品（可撤销）';
      b.setAttribute('data-x-prod', pid); card.appendChild(b);
      var y = document.createElement('button'); y.type = 'button'; y.className = 'rce-yen'; y.innerHTML = '✎ 改价格·文案';
      y.title = '点这里改：价格 / 商品名 / 规格 / 图片';
      y.setAttribute('data-pedit', pid); card.appendChild(y);
      card.querySelectorAll('img').forEach(function (im) { im.title = '点击换图'; });
      // 编辑模式下：点价格或标题也能直接弹出编辑窗口
      ['h3', '.cat-card__price', '.cat-card__spec'].forEach(function (sel) {
        var t = card.querySelector(sel); if (!t) return;
        t.classList.add('rce-ptitle');
        t.title = '点击编辑价格 / 文案 / 图片';
      });
    });
  }

  /* ---------- 弹出层 ---------- */
  var popped = null; // { el, anchor }
  function closePop() { if (popped) { popped.el.classList.remove('is-open'); popped = null; } }
  function popAt(el, x, y) {
    closePop(); popped = { el: el }; el.classList.add('is-open');
    var r = el.getBoundingClientRect(); var w = el.offsetWidth, h = el.offsetHeight;
    var left = Math.min(Math.max(8, x - w / 2), window.innerWidth - w - 8);
    var top = Math.min(Math.max(60, y + 10), window.innerHeight - h - 8);
    el.style.left = left + 'px'; el.style.top = Math.max(60, top) + 'px';
  }

  function openPalette(x, y, title, colors, current, cb) {
    var el = $('#rcePal');
    el.innerHTML = '<h4>' + esc(title) + '<button type="button" data-close="1">×</button></h4><div class="rce-swatches">' +
      colors.map(function (c) { return '<button type="button" class="rce-sw" data-c="' + esc(c[0]) + '" title="' + esc(c[1]) + '" style="background:' + (c[0] || 'repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 50%/10px 10px') + '"></button>'; }).join('') +
      '</div><div class="rce-row"><label>自定义颜色</label><input type="color" value="' + (/^#[0-9a-f]{6}$/i.test(current) ? current : '#c8a15a') + '"></div>' +
      '<button type="button" class="rce-btn" data-clear="1">恢复默认</button>';
    el.onclick = function (e) {
      var sw = e.target.closest('[data-c]'); if (sw) { cb(sw.getAttribute('data-c')); closePop(); return; }
      if (e.target.closest('[data-clear]')) { cb(''); closePop(); }
      if (e.target.closest('[data-close]')) closePop();
    };
    el.querySelector('input[type=color]').onchange = function () { cb(this.value); closePop(); };
    popAt(el, x, y);
  }

  function openTheme(x, y) {
    var el = $('#rceTheme'), th = state.draft.theme || {};
    var presetHtml = PRESETS.map(function (p, i) { return '<button type="button" class="rce-preset" data-preset="' + i + '"><i style="background:' + p.v.red + '"></i><i style="background:' + p.v.gold + '"></i>' + esc(p.name) + '</button>'; }).join('');
    el.innerHTML = '<h4>全站配色<button type="button" data-close="1">×</button></h4><div class="rce-presets">' + presetHtml + '</div>' +
      '<label class="rce-fl">全站字体（所有页面）<select id="rceGlobalFont"><option value="">默认（标题宋体 · 正文黑体）</option><option value="sans">黑体 · 无衬线</option><option value="serif">宋体 · 衬线</option><option value="kai">楷体</option><option value="round">圆体</option></select></label>' +
      THEME_KEYS.map(function (k) { return '<div class="rce-row"><label>' + esc(k[1]) + ' <code>--' + k[0] + '</code></label><input type="color" data-tk="' + k[0] + '" value="' + esc((th[k[0]] || getComputedStyle(document.documentElement).getPropertyValue('--' + k[0]) || '#c8a15a').trim()) + '"></div>'; }).join('') +
      '<button type="button" class="rce-btn" data-clear="1">恢复默认配色</button>';
    var snapDone = false;
    var gf = el.querySelector('#rceGlobalFont'); if (gf) gf.value = state.draft.font || '';
    el.onchange = function (e) {
      if (e.target.id === 'rceGlobalFont') {
        if (!snapDone) { snapshot(); snapDone = true; }
        state.draft.font = e.target.value || ''; applyAll(); markDirty(); toast('全站字体已改');
      }
    };
    el.onclick = function (e) {
      var b = e.target.closest('[data-preset]');
      if (b) { if (!snapDone) { snapshot(); snapDone = true; } state.draft.theme = Object.assign({}, PRESETS[+b.getAttribute('data-preset')].v); applyAll(); markDirty(); openTheme(x, y); return; }
      if (e.target.closest('[data-clear]')) { if (!snapDone) { snapshot(); snapDone = true; } state.draft.theme = {}; applyAll(); markDirty(); openTheme(x, y); return; }
      if (e.target.closest('[data-close]')) closePop();
    };
    el.oninput = function (e) {
      var tk = e.target.getAttribute('data-tk'); if (!tk) return;
      if (!snapDone) { snapshot(); snapDone = true; }
      state.draft.theme[tk] = e.target.value;
      document.documentElement.style.setProperty('--' + tk, e.target.value); markDirty();
    };
    popAt(el, x, y);
  }

  function fmtTime(t) {
    var d = new Date(t), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  function restoreVersion(idx) {
    if (idx < 0 || idx >= state.hist.length) return;
    snapshot();
    var j; try { j = JSON.parse(state.hist[idx].d); } catch (err) { toast('该版本记录已损坏', 'err'); return; }
    state.draft = normalize(j);
    applyAll(); markDirty(); closePop();
    toast('已回到「' + fmtTime(state.hist[idx].t) + '」的版本' + (TOK ? '，正在保存发布…' : '（未绑定令牌：仅本页预览，绑定后点「保存并发布」生效）'), 'ok');
    if (TOK) save(); else setState('已恢复旧版本（未保存）');
  }
  function openHist(x, y) {
    var el = $('#rceHist');
    histLoad();
    var n = state.hist.length;
    var rows = '';
    for (var i = n - 1; i >= 0; i--) {
      var h = state.hist[i], lab = (i === n - 1) ? '<b>当前版本</b>' : (i === n - 2 ? '上一个版本' : '更早');
      rows += '<div class="rce-histrow"><div><span class="rce-histtag' + (i === n - 1 ? ' is-cur' : '') + '">' + lab + '</span><br><small>' + fmtTime(h.t) + '</small></div>' +
        (i === n - 1 ? '<em>正在用</em>' : '<button type="button" class="rce-btn" data-ver="' + i + '">回到这个版本</button>') + '</div>';
    }
    if (!rows) rows = '<p class="rce-hint">还没有版本记录。每次点「保存并发布」都会在本机自动存一份；保存过之后这里就能回到之前的版本。</p>';
    el.innerHTML = '<h4>版本记录 · 撤销已保存的修改<button type="button" data-close="1">×</button></h4>' +
      (n >= 2 ? '<button type="button" class="rce-btn rce-btn--red" style="width:100%;margin-bottom:8px" data-ver="' + (n - 2) + '">↩ 撤销上次保存，回到上一个版本</button>' : '') +
      '<div class="rce-histlist">' + rows + '</div>' +
      '<p class="rce-hint">版本记录保存在本机浏览器（最近 12 次「保存并发布」）。回退会生成一次新的保存，网站约 1 分钟后恢复成旧版本；在 GitHub 仓库提交记录里也能看到每次改动。</p>';
    el.onclick = function (ev) {
      if (ev.target.closest('[data-close]')) { closePop(); return; }
      var b = ev.target.closest('[data-ver]');
      if (b) restoreVersion(+b.getAttribute('data-ver'));
    };
    popAt(el, x, y);
  }

  function openSections(x, y) {
    var el = $('#rceSec');
    function rows() {
      var d = state.draft, rows = BUILTIN.map(function (b) { var c = null; d.sections.forEach(function (s) { if (s.id === b.id) c = s; }); return { id: b.id, name: b.name, c: c }; });
      rows.sort(function (a, b) { return (a.c.order || 0) - (b.c.order || 0); });
      return rows;
    }
    function render() {
      el.innerHTML = '<h4>页面板块（显示 / 排序）<button type="button" data-close="1">×</button></h4><div class="rce-seclist">' +
        rows().map(function (r, i) {
          return '<div class="rce-secrow' + (r.c.visible === false ? ' is-off' : '') + '"><input type="checkbox" data-vis="' + r.id + '"' + (r.c.visible === false ? '' : ' checked') + '><span>' + esc(r.name) + '</span>' +
            '<button type="button" data-up="' + r.id + '"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" data-dn="' + r.id + '"' + (i === rows().length - 1 ? ' disabled' : '') + '>↓</button></div>';
        }).join('') + '</div>';
    }
    render();
    el.onchange = function (e) {
      var v = e.target.getAttribute('data-vis'); if (!v) return;
      snapshot(); state.draft.sections.forEach(function (s) { if (s.id === v) s.visible = e.target.checked; });
      applyAll(); markDirty(); render();
    };
    el.onclick = function (e) {
      if (e.target.closest('[data-close]')) { closePop(); return; }
      var up = e.target.closest('[data-up]'), dn = e.target.closest('[data-dn]');
      if (up || dn) {
        var id = (up || dn).getAttribute(up ? 'data-up' : 'data-dn'), dir = up ? -1 : 1;
        var rs = rows(), idx = -1; rs.forEach(function (r, i) { if (r.id === id) idx = i; });
        var j = idx + dir; if (j < 0 || j >= rs.length) return;
        snapshot(); var t = rs[idx]; rs[idx] = rs[j]; rs[j] = t;
        rs.forEach(function (r, n) { r.c.order = (n + 1) * 10; });
        applyAll(); markDirty(); render();
      }
    };
    popAt(el, x, y);
  }

  /* ---------- 添加 / 编辑自定义区域 ---------- */
  function openCustom(cs) {
    var m = $('#rceModal');
    cs = cs || null;
    m.innerHTML = '<div class="rce-modal__card"><h4>' + (cs ? '编辑区域' : '添加区域') + '</h4>' +
      '<div class="rce-2col"><label>标题<input id="rcT" value="' + esc(cs && cs.title || '') + '" placeholder="例如：企业专属定制服务"></label>' +
      '<label>英文小标（可选）<input id="rcE" value="' + esc(cs && cs.en || '') + '" placeholder="Custom Service"></label></div>' +
      '<label>描述（可选）<textarea id="rcD" rows="2">' + esc(cs && cs.desc || '') + '</textarea></label>' +
      '<div class="rce-2col"><label>布局<select id="rcL">' +
      [['text', '纯文字'], ['media', '图文（一张大图）'], ['gallery', '图片墙（多张图）'], ['cta', '行动号召横幅（渐变底 + 按钮）']].map(function (o) { return '<option value="' + o[0] + '"' + ((cs && cs.layout || 'text') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
      '</select></label><label>背景色<input type="color" id="rcB" value="' + esc((cs && cs.bg) || '#ffffff') + '" style="width:56px;height:34px;display:block;margin-top:4px;border:1px solid #E2D4B8;border-radius:8px;background:#fff;padding:2px"> <span style="font-weight:400">留空/白色 = 默认</span></label></div>' +
      '<label>正文（可选，支持 &lt;p&gt; &lt;b&gt; &lt;a&gt;）<textarea id="rcBody" rows="2">' + esc(cs && cs.body || '') + '</textarea></label>' +
      '<div class="rce-2col"><label>图片地址（图文用）<input id="rcImg" value="' + esc(cs && cs.image || '') + '" placeholder="assets/uploads/xxx.webp"><input type="file" id="rcFile" accept="image/*" style="margin-top:6px;font-size:12px"></label>' +
      '<label>图片墙图片（每行一个地址）<textarea id="rcImgs" rows="2">' + esc(cs && cs.images ? (Array.isArray(cs.images) ? cs.images.join('\n') : cs.images) : '') + '</textarea><input type="file" id="rcFiles" accept="image/*" multiple style="margin-top:6px;font-size:12px"></label></div>' +
      '<div class="rce-2col"><label>按钮文字<input id="rcBT" value="' + esc(cs && cs.btnText || '') + '" placeholder="立即咨询"></label><label>按钮链接<input id="rcBU" value="' + esc(cs && cs.btnUrl || '') + '" placeholder="contact.html"></label></div>' +
      '<div class="rce-modal__acts"><button type="button" class="rce-btn" data-m="cancel">取消</button><button type="button" class="rce-btn rce-btn--red" data-m="ok">' + (cs ? '保存修改' : '添加到页面') + '</button></div></div>';
    m.classList.add('is-open');
    m.onclick = function (e) {
      if (e.target === m || e.target.closest('[data-m=cancel]')) { m.classList.remove('is-open'); return; }
      if (!e.target.closest('[data-m=ok]')) return;
      var title = $('#rcT').value.trim(), body = $('#rcBody').value.trim(), img = $('#rcImg').value.trim();
      var imgs = $('#rcImgs').value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (!title && !body && !img && !imgs.length) { toast('请至少填标题 / 正文 / 图片', 'err'); return; }
      var obj = {
        id: cs ? cs.id : ('c' + Date.now().toString(36)), title: title, en: $('#rcE').value.trim(), desc: $('#rcD').value.trim(),
        layout: $('#rcL').value, bg: $('#rcB').value === '#ffffff' ? '' : $('#rcB').value, body: body, image: img, images: imgs,
        btnText: $('#rcBT').value.trim(), btnUrl: $('#rcBU').value.trim(),
        order: cs ? cs.order : 500, visible: cs ? cs.visible !== false : true
      };
      snapshot();
      if (cs) state.draft.customSections = state.draft.customSections.map(function (c) { return c.id === cs.id ? obj : c; });
      else state.draft.customSections.push(obj);
      m.classList.remove('is-open'); applyAll(); markDirty(); toast(cs ? '已更新区域' : '已添加区域（记得点「保存并发布」）', 'ok');
    };
    $('#rcFile').onchange = function () { uploadImages(this.files, $('#rcImg'), false); this.value = ''; };
    $('#rcFiles').onchange = function () { uploadImages(this.files, $('#rcImgs'), true); this.value = ''; };
  }
  function compressImage(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var max = 1600, w = img.naturalWidth, h = img.naturalHeight;
        if (Math.max(w, h) > max) { var s = max / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h);
        cv.toBlob(function (b) { b ? res({ blob: b, ext: b.type === 'image/webp' ? 'webp' : 'jpg' }) : rej(new Error('压缩失败')); }, 'image/webp', 0.82);
      };
      img.onerror = function () { rej(new Error('读取图片失败')); }; img.src = url;
    });
  }
  function blobB64(blob) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(',')[1]); }; fr.onerror = rej; fr.readAsDataURL(blob); }); }
  function uploadImages(files, input, append) {
    if (!files || !files.length) return;
    if (!TOK) { toast('未绑定令牌，无法上传图片（可先填外链地址）', 'err'); return; }
    var out = [];
    Array.prototype.slice.call(files).reduce(function (p, f) {
      return p.then(function () {
        return compressImage(f).then(function (r) { return blobB64(r.blob).then(function (b64) {
          var name = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.' + r.ext;
          return api(contentsPath(CFG.uploadDir + name), { method: 'PUT', body: JSON.stringify({ message: 'editor: 上传图片 ' + name, content: b64, branch: CFG.branch }) }).then(function (res) {
            if (res.ok) out.push('assets/uploads/' + name); else toast('上传失败（' + res.status + '）', 'err');
          });
        }); });
      });
    }, Promise.resolve()).then(function () {
      if (out.length) { if (append) input.value = (input.value.trim() ? input.value.trim() + '\n' : '') + out.join('\n'); else input.value = out[0]; toast('已上传 ' + out.length + ' 张图片', 'ok'); }
    }).catch(function (e) { toast(e.message || '上传失败', 'err'); });
  }

  /* ---------- 选项 / 换图 / 商品（价格）编辑 ---------- */
  function openChoices(x, y, title, options, current, cb) {
    var el = $('#rcePal');
    el.innerHTML = '<h4>' + esc(title) + '<button type="button" data-close="1">×</button></h4><div class="rce-choices">' +
      options.map(function (o) {
        var on = String(o[1]) === String(current);
        return '<button type="button" class="rce-choice' + (on ? ' is-on' : '') + '" data-v="' + esc(o[1]) + '">' + esc(o[0]) + '</button>';
      }).join('') + '</div>';
    el.onclick = function (e) {
      var b = e.target.closest('[data-v]');
      if (b) { cb(b.getAttribute('data-v')); closePop(); return; }
      if (e.target.closest('[data-close]')) closePop();
    };
    popAt(el, x, y);
  }
  function uploadOne(file) {
    if (!TOK) { toast('未绑定令牌，无法上传图片（可填图片地址）', 'err'); return Promise.resolve(null); }
    return compressImage(file).then(function (r) {
      return blobB64(r.blob).then(function (b64) {
        var name = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.' + r.ext;
        return api(contentsPath(CFG.uploadDir + name), { method: 'PUT', body: JSON.stringify({ message: 'editor: 上传图片 ' + name, content: b64, branch: CFG.branch }) }).then(function (res) {
          if (!res.ok) { toast('上传失败（' + res.status + '）', 'err'); return null; }
          return 'assets/uploads/' + name;
        });
      });
    }).catch(function (e) { toast(e.message || '上传失败', 'err'); return null; });
  }
  function openImgPop(key, imgEl) {
    var el = $('#rcePal');
    var cur = (state.draft.imageOverrides || {})[key] || '';
    el.innerHTML = '<h4>更换图片<button type="button" data-close="1">×</button></h4>' +
      '<div class="rce-imgprev"><img src="' + esc(imgEl.getAttribute('src') || '') + '" alt=""></div>' +
      '<label class="rce-upload">从电脑选择图片（自动压缩为 WebP 上传）<input type="file" accept="image/*" id="rceImgFile"></label>' +
      '<label class="rce-fl">或粘贴图片地址<input type="text" id="rceImgUrl" value="' + esc(cur) + '" placeholder="assets/uploads/xxx.webp"></label>' +
      '<div class="rce-row" style="justify-content:flex-end;gap:6px"><button type="button" class="rce-btn" data-clear="1">恢复原图</button><button type="button" class="rce-btn rce-btn--red" data-ok="1">应用</button></div>';
    el.onclick = function (e) {
      if (e.target.closest('[data-close]')) { closePop(); return; }
      if (e.target.closest('[data-clear]')) {
        snapshot(); if (state.draft.imageOverrides) delete state.draft.imageOverrides[key];
        applyAll(); markDirty(); closePop(); toast('已恢复原图'); return;
      }
      if (e.target.closest('[data-ok]')) {
        var v = ($('#rceImgUrl').value || '').trim();
        if (!v) { toast('请先上传或填写图片地址', 'err'); return; }
        snapshot(); state.draft.imageOverrides = state.draft.imageOverrides || {};
        state.draft.imageOverrides[key] = v; applyAll(); markDirty(); closePop(); toast('图片已更换（记得「保存并发布」）', 'ok');
      }
    };
    el.querySelector('#rceImgFile').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      toast('正在上传图片…');
      uploadOne(f).then(function (path) { if (path) { $('#rceImgUrl').value = path; toast('上传完成，点「应用」生效', 'ok'); } });
    };
    var r = imgEl.getBoundingClientRect();
    popAt(el, Math.min(window.innerWidth - 170, r.left + 60), Math.max(70, Math.min(window.innerHeight - 320, r.top + 30)));
  }
  function syncCatalog() {
    if (window.RC_SITE) window.RC_SITE.productOverrides = state.draft.productOverrides || {};
    if (window.RC_CATALOG_REFRESH) window.RC_CATALOG_REFRESH();
    applyCatalog(); markDirty();
  }
  function openProductPop(pid, card) {
    var o = (state.draft.productOverrides || {})[pid] || {};
    var h3 = card.querySelector('h3'), b = card.querySelector('.cat-card__price b'), sl = card.querySelector('.cat-card__price s'), sm = card.querySelector('.cat-card__price small');
    var curName = o.name || (h3 ? h3.textContent.trim() : '');
    var curDeal = (o.dealPrice != null && o.dealPrice !== '') ? o.dealPrice : (b ? b.textContent.replace(/[^\d.]/g, '') : '');
    var curOrig = (o.price != null && o.price !== '') ? o.price : (sl ? sl.textContent.replace(/[^\d.]/g, '') : '');
    var curLabel = o.dealLabel || (sm ? sm.textContent.trim() : '团购价');
    var specEl = card.querySelector('.cat-card__spec');
    var specTxt = specEl ? specEl.innerText.replace(/^\s*规格\s*/, '').replace(/\s+/g, ' ').trim() : '';
    var sp = specTxt.split('·');
    var curSize = o.size || (sp[0] || '').trim(), curColor = o.color || (sp[1] || '').trim();
    var el = $('#rcePal');
    el.innerHTML = '<h4>编辑商品 <code>' + esc(pid) + '</code><button type="button" data-close="1">×</button></h4>' +
      '<label class="rce-fl">商品名称<input type="text" id="ppName" value="' + esc(curName) + '"></label>' +
      '<div class="rce-2c"><label class="rce-fl">优惠主价（前台大字）<input type="number" id="ppDeal" min="0" step="0.01" value="' + esc(String(curDeal)) + '"></label>' +
      '<label class="rce-fl">划线原价<input type="number" id="ppOrig" min="0" step="0.01" value="' + esc(String(curOrig)) + '"></label></div>' +
      '<label class="rce-fl">价格标签<select id="ppLabel"><option>团购价</option><option>集采价</option><option>优惠价</option><option>销售价</option></select></label>' +
      '<div class="rce-2c"><label class="rce-fl">规格（如 203*229cm）<input type="text" id="ppSize" value="' + esc(curSize) + '"></label>' +
      '<label class="rce-fl">颜色 / 副文案<input type="text" id="ppColor" value="' + esc(curColor) + '"></label></div>' +
      '<label class="rce-fl">商品图地址<input type="text" id="ppImg" value="' + esc(o.img || '') + '" placeholder="留空 = 不改图"></label>' +
      '<label class="rce-upload">上传新商品图（自动压缩 WebP）<input type="file" accept="image/*" id="ppFile"></label>' +
      '<div class="rce-row" style="justify-content:flex-end;gap:6px"><button type="button" class="rce-btn" data-reset="1">还原默认</button><button type="button" class="rce-btn rce-btn--red" data-ok="1">保存修改</button></div>';
    el.querySelector('#ppLabel').value = curLabel;
    el.onclick = function (e) {
      if (e.target.closest('[data-close]')) { closePop(); return; }
      if (e.target.closest('[data-reset]')) { snapshot(); if (state.draft.productOverrides) delete state.draft.productOverrides[pid]; syncCatalog(); closePop(); toast('已还原默认（可撤销）'); return; }
      if (e.target.closest('[data-ok]')) {
        var mo = {}, nm = ($('#ppName').value || '').trim();
        if (nm) mo.name = nm;
        var dv = $('#ppDeal').value, ov2 = $('#ppOrig').value;
        if (dv !== '') mo.dealPrice = +dv;
        if (ov2 !== '') mo.price = +ov2;
        mo.dealLabel = $('#ppLabel').value;
        var im = ($('#ppImg').value || '').trim();
        if (im) mo.img = im;
        var sz = ($('#ppSize').value || '').trim(), cc = ($('#ppColor').value || '').trim();
        if (sz) mo.size = sz;
        if (cc) mo.color = cc;
        snapshot();
        state.draft.productOverrides = state.draft.productOverrides || {};
        state.draft.productOverrides[pid] = mo;
        syncCatalog(); closePop(); toast('已保存商品修改（记得「保存并发布」）', 'ok');
      }
    };
    el.querySelector('#ppFile').onchange = function () {
      var f = this.files && this.files[0];
      if (f) uploadOne(f).then(function (path) { if (path) { $('#ppImg').value = path; toast('图片已上传，点「保存修改」生效', 'ok'); } });
      this.value = '';
    };
    var rr = card.getBoundingClientRect();
    popAt(el, Math.min(window.innerWidth - 170, rr.left + 150), Math.max(70, Math.min(window.innerHeight - 420, rr.top + 50)));
  }

  /* ---------- 编辑任意元素（悬停出现「✎ 编辑这里」→ 弹窗） ---------- */
  function openElPop(el) {
    var sel = cssPath(el);
    if (!sel) { toast('这个位置不支持单独编辑，请点里面更具体的文字/图片', 'err'); return; }
    var store = storeKey(el);
    var all = state.draft.elOverrides || {};
    var ov = ((all[store] || {})[sel]) || {};
    var isImg = el.tagName === 'IMG', isA = el.tagName === 'A', leaf = isLeaf(el) && !isImg;
    var dk = el.getAttribute('data-k');
    var curText = el.textContent.replace(/\s+/g, ' ').trim();
    if (dk && state.draft.texts[dk] != null) curText = String(state.draft.texts[dk]).replace(/<[^>]+>/g, '');
    var curHref = isA ? (ov.href != null ? ov.href : (el.getAttribute('href') || '')) : '';
    var curSrc = isImg ? el.getAttribute('src') : '';
    var p0 = $('#rcePal');
    var SIZE_OPTS = ['', 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 36, 42, 48, 56].map(function (n) {
      return '<option value="' + n + '">' + (n === '' ? '默认' : n + ' px') + '</option>';
    }).join('');
    var colInit = /^#[0-9a-f]{6}$/i.test(ov.color || '') ? ov.color : '#3D3833';
    var bgInit = /^#[0-9a-f]{6}$/i.test(ov.bg || '') ? ov.bg : '#FFFFFF';
    p0.innerHTML = '<h4>编辑元素 <small style="font-weight:500;opacity:.6">' + esc(el.tagName.toLowerCase()) + (store === '_global' ? ' · 全站页头/页脚' : '') + '</small>' +
      '<button type="button" data-close="1">×</button></h4>' +
      (leaf ? '<label class="rce-fl">文字内容（改完点应用）<textarea id="epText" rows="2" style="width:100%;border:1px solid #E2D4B8;border-radius:8px;padding:7px 9px;font:13px/1.45 inherit;color:#231A14;background:#fff;box-sizing:border-box">' + esc(curText) + '</textarea></label>' : '') +
      '<div class="rce-2c"><label class="rce-fl">字体<select id="epFont"><option value="">默认（不指定）</option><option value="sans">黑体 · 无衬线</option><option value="serif">宋体 · 衬线</option><option value="kai">楷体</option><option value="round">圆体</option></select></label>' +
      '<label class="rce-fl">字号<select id="epSize">' + SIZE_OPTS + '</select></label></div>' +
      '<div class="rce-2c"><label class="rce-fl">文字颜色<input type="color" id="epColor" value="' + colInit + '"></label>' +
      '<label class="rce-fl">背景色<input type="color" id="epBg" value="' + bgInit + '"></label></div>' +
      (isA ? '<label class="rce-fl">链接地址<input type="text" id="epHref" value="' + esc(curHref) + '" placeholder="如 products.html 或 #contact"></label>' : '') +
      (isImg ? '<label class="rce-fl">图片地址<input type="text" id="epSrc" value="' + esc(curSrc) + '"></label><label class="rce-upload">上传新图片（自动压 WebP）<input type="file" accept="image/*" id="epFile"></label>' : '') +
      '<div class="rce-row" style="justify-content:flex-end;gap:6px"><button type="button" class="rce-btn" data-reset="1">恢复默认</button><button type="button" class="rce-btn rce-btn--red" data-ok="1">应用</button></div>' +
      '<p class="rce-hint">提示：这个窗口里能改字体、字号、颜色、背景、链接、图片；页头导航与页脚改动会应用到<b>所有页面</b>。</p>';
    p0.querySelector('#epFont').value = ov.fontFamily || '';
    p0.querySelector('#epSize').value = ov.fontSize ? String(ov.fontSize) : '';
    p0.onclick = function (e) {
      if (e.target.closest('[data-close]')) { closePop(); return; }
      if (e.target.closest('[data-reset]')) {
        snapshot();
        if (state.draft.elOverrides && state.draft.elOverrides[store]) delete state.draft.elOverrides[store][sel];
        applyAll(); markDirty(); closePop(); toast('已恢复默认'); return;
      }
      if (!e.target.closest('[data-ok]')) return;
      snapshot();
      var no = {}, textsChanged = false;
      var tEl = $('#epText');
      if (tEl) {
        var txt = tEl.value.replace(/\s+/g, ' ').trim();
        if (dk) {
          if (txt && txt !== curText) { state.draft.texts[dk] = esc(txt); textsChanged = true; }
          else if (!txt) { delete state.draft.texts[dk]; textsChanged = true; }
        } else if (txt !== curText) { no.text = txt; }
      }
      var fam = $('#epFont').value, sz = $('#epSize').value;
      if (fam) no.fontFamily = fam;
      if (sz) no.fontSize = +sz;
      var c = $('#epColor').value, b = $('#epBg').value;
      if (c.toLowerCase() !== colInit.toLowerCase()) no.color = c;
      if (b.toLowerCase() !== bgInit.toLowerCase()) no.bg = b;
      if (isA) { var hv = ($('#epHref').value || '').trim(); if (hv !== curHref) no.href = hv; }
      if (isImg) { var sv = ($('#epSrc').value || '').trim(); if (sv && sv !== curSrc) no.src = sv; }
      if (Object.keys(no).length) {
        state.draft.elOverrides = state.draft.elOverrides || {};
        state.draft.elOverrides[store] = state.draft.elOverrides[store] || {};
        state.draft.elOverrides[store][sel] = no;
      }
      applyAll(); markDirty(); closePop(); toast('已应用（记得「保存并发布」）', 'ok');
    };
    var fp = p0.querySelector('#epFile');
    if (fp) fp.onchange = function () {
      var f = this.files && this.files[0];
      if (f) uploadOne(f).then(function (path) { if (path) { p0.querySelector('#epSrc').value = path; toast('图片已上传，点「应用」生效', 'ok'); } });
      this.value = '';
    };
    var r = el.getBoundingClientRect();
    popAt(p0, Math.min(window.innerWidth - 180, Math.max(190, r.left + r.width / 2)), Math.max(64, Math.min(window.innerHeight - 430, r.top + 24)));
  }

  var hovEl = null, hovChip = null, hovRaf = 0, hovEv = null;
  function clearHover() {
    if (hovEl) { hovEl.classList.remove('rce-hov'); hovEl = null; }
    if (hovChip) hovChip.style.display = 'none';
  }
  function moveHoverChip() {
    if (!hovEl || !hovChip) return;
    var r = hovEl.getBoundingClientRect();
    hovChip.style.left = Math.min(window.innerWidth - 128, Math.max(6, r.right - 108)) + 'px';
    hovChip.style.top = Math.max(50, r.top - 30) + 'px';
  }
  function showHover() {
    var e = hovEv; if (!e) return;
    var el = e.target;
    if (!el || el.nodeType !== 1) { clearHover(); return; }
    if (el.closest('.rce-hovchip')) return;
    if (!isEditableTarget(el)) { clearHover(); return; }
    if (el === hovEl) { moveHoverChip(); return; }
    clearHover(); hovEl = el; el.classList.add('rce-hov');
    hovChip.textContent = el.tagName === 'IMG' ? '✎ 换图 / 编辑' : '✎ 编辑这里';
    hovChip.style.display = 'inline-flex';
    moveHoverChip();
  }
  function initHover() {
    hovChip = document.createElement('div'); hovChip.className = 'rce-hovchip'; hovChip.textContent = '✎ 编辑这里';
    hovChip.style.display = 'none'; document.body.appendChild(hovChip);
    hovChip.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (hovEl) openElPop(hovEl);
    }, true);
    document.addEventListener('mousemove', function (e) {
      hovEv = e; if (hovRaf) return;
      hovRaf = requestAnimationFrame(function () { hovRaf = 0; showHover(); });
    }, true);
    document.addEventListener('scroll', function () { clearHover(); }, true);
  }

  /* ---------- 绑定发布令牌（保存时用） ---------- */
  function openBindPop() {
    var el = $('#rcePal');
    el.innerHTML = '<h4>绑定发布令牌后即可保存<button type="button" data-close="1">×</button></h4>' +
      '<ol class="rce-steps">' +
      '<li>点下面按钮打开 GitHub 令牌页（如未登录，先登录 GitHub 账号 <code>RRR123RRRR</code>）<br>' +
      '<a class="rce-btn rce-btn--red" style="display:inline-block;margin-top:6px;text-decoration:none" target="_blank" rel="noopener" href="https://github.com/settings/tokens/new?scopes=repo&description=ruicheng-website-editor">打开 GitHub 令牌页 → 点绿色 Generate token</a></li>' +
      '<li>复制生成的那串 <code>ghp_</code> 开头的字符</li>' +
      '<li>粘贴到下面 → 点「绑定并保存」（随后会自动保存并发布）</li>' +
      '</ol>' +
      '<label class="rce-fl">粘贴令牌（只存本机浏览器）<input type="password" id="bindTok" autocomplete="off" placeholder="ghp_… 粘贴到这里"></label>' +
      '<div class="rce-row" style="justify-content:flex-end;gap:6px"><button type="button" class="rce-btn" data-close="1">先不绑</button><button type="button" class="rce-btn rce-btn--red" data-bind="1">绑定并保存</button></div>' +
      '<p class="rce-hint">令牌只存本机浏览器、不会提交到仓库；本窗口绑定的令牌在当前标签页有效。想长期免绑定：回 <a class="rce-link" href="admin/">/admin/</a> 用账户名密码登录，在「发布令牌」那一步粘贴一次并勾选「在本机浏览器保持登录」。</p>';
    el.onclick = function (e) {
      if (e.target.closest('[data-close]')) { closePop(); return; }
      var b = e.target.closest('[data-bind]'); if (!b) return;
      var tok = ($('#bindTok').value || '').trim();
      if (!tok) { toast('请先粘贴令牌', 'err'); return; }
      b.disabled = true; b.textContent = '校验中…';
      var oldTok = TOK; TOK = tok;
      api('/user').then(function (r) {
        if (!r.ok) { TOK = oldTok; b.disabled = false; b.textContent = '绑定并保存'; toast('令牌无效或已过期（' + r.status + '）', 'err'); return; }
        sessionStorage.setItem('rc_edit_tok', tok);
        closePop(); setState('已绑定令牌'); toast('令牌已绑定（当前标签页有效），开始保存…', 'ok');
        save();
      });
    };
    popAt(el, window.innerWidth / 2, 160);
  }

  /* ---------- 保存 ---------- */
  function save() {
    if (!TOK) { openBindPop(); return; }
    var btn = $('[data-rce=save]'); btn.disabled = true; setState('正在提交到 GitHub…');
    state.draft.updated = today();
    var jsonText = JSON.stringify(state.draft, null, 1) + '\n';
    var jsText = '/* 管理后台 /admin/ 维护：window.RC_SITE（主题色 / 板块顺序与显示 / 文案 / 商品隐藏 / 自定义区域） */\nwindow.RC_SITE = ' + JSON.stringify(state.draft) + ';\n';
    var msg = 'editor: 可视化编辑更新（' + new Date().toLocaleString('zh-CN') + '）';
    putWithRetry(CFG.pathJson, jsonText, msg, state.shaJson).then(function (r) {
      if (!r.ok) throw new Error('写入 site.json 失败（' + r.status + '）');
      state.shaJson = r.body.content.sha;
      return putWithRetry(CFG.pathJs, jsText, msg, state.shaJs);
    }).then(function (r) {
      if (!r.ok) throw new Error('写入 site.js 失败（' + r.status + '）');
      state.shaJs = r.body.content.sha;
      state.dirty = false; histPush(state.draft); toast('已发布！约 1 分钟后网站更新（点「退出编辑」看正式页面）', 'ok'); setState('已保存');
    }).catch(function (e) { toast(e.message || '保存失败', 'err'); setState('保存失败'); }).then(function () { btn.disabled = !state.dirty; });
  }

  /* ---------- 交互绑定 ---------- */
  function onDocClick(e) {
    // 1) 链接照常跳转（自动带上 ?edit=1，切换页面后仍是编辑模式）；编辑请点悬停出现的「✎ 编辑这里」
    var tgt = e.target;
    var link = tgt && tgt.closest ? tgt.closest('a[href]') : null;
    if (link && !(tgt.closest && tgt.closest('.rce-stool, .rce-pop, .rce-bar, .rce-modal'))) {
      var raw = link.getAttribute('href') || '';
      if (raw && !/^(https?:|mailto:|tel:|javascript:|#|\/\/)/i.test(raw)) {
        var hashI = raw.indexOf('#'), hash = hashI >= 0 ? raw.slice(hashI) : '';
        var noHash = hashI >= 0 ? raw.slice(0, hashI) : raw;
        var qI = noHash.indexOf('?'), base = qI >= 0 ? noHash.slice(0, qI) : noHash, qs = qI >= 0 ? noHash.slice(qI + 1) : '';
        if (base === '' || /\.html?$/i.test(base)) {
          var q = qs ? qs.split('&').filter(function (x) { return x && x.indexOf('edit=') !== 0; }) : [];
          q.push('edit=1');
          link.setAttribute('href', base + '?' + q.join('&') + hash);
        }
      }
      return; // 不拦截，让浏览器正常跳转
    }
    // ✎ 改价格 / 文案 / 图片（按钮，或直接点卡片里的价格 / 标题 / 规格）
    var yen = e.target.closest ? e.target.closest('.rce-yen') : null;
    if (yen) { e.preventDefault(); e.stopPropagation(); openProductPop(yen.getAttribute('data-pedit'), yen.closest('.cat-card')); return; }
    var pt = e.target.closest ? e.target.closest('.rce-ptitle') : null;
    if (pt) {
      var pcard = pt.closest('.cat-card'), pp = pcard && pcard.querySelector('[data-pedit]');
      if (pp) { e.preventDefault(); e.stopPropagation(); openProductPop(pp.getAttribute('data-pedit'), pcard); return; }
    }
    // × 删除
    var x = e.target.closest ? e.target.closest('.rce-x') : null;
    if (x) {
      e.preventDefault(); e.stopPropagation();
      if (x.hasAttribute('data-x-prod')) {
        snapshot();
        var pid = x.getAttribute('data-x-prod');
        if (state.draft.hiddenProducts.indexOf(pid) < 0) state.draft.hiddenProducts.push(pid);
        applyAll(); markDirty(); toast('已删除该商品（可点「撤销」恢复）');
      } else {
        snapshot();
        var sid = x.getAttribute('data-x-sec'), idx = +x.getAttribute('data-x-idx');
        var list = state.draft.hiddenItems[sid] || (state.draft.hiddenItems[sid] = []);
        if (list.indexOf(idx) < 0) list.push(idx);
        applyAll(); markDirty(); toast('已删除该项（可点「撤销」恢复）');
      }
      return;
    }
    // 工具条按钮
    var act = e.target.closest ? e.target.closest('[data-rce-act]') : null;
    if (act) {
      e.preventDefault(); e.stopPropagation();
      doAct(act.getAttribute('data-rce-act'), act, act.getBoundingClientRect());
      return;
    }
    // 顶栏按钮
    var bar = e.target.closest ? e.target.closest('[data-rce]') : null;
    if (bar) { e.preventDefault(); doBar(bar.getAttribute('data-rce'), bar.getBoundingClientRect()); return; }
    // 图片点击 → 换图
    var imgT = e.target;
    if (imgT && imgT.tagName === 'IMG' && !e.target.closest('.rce-stool') && !e.target.closest('.rce-pop') && imgT.closest('main > section')) {
      var isec = imgT.closest('section');
      if (isec && isec.getAttribute('data-section')) {
        e.preventDefault(); e.stopPropagation();
        var sid3 = isec.getAttribute('data-section');
        var idx3 = Array.prototype.indexOf.call(isec.querySelectorAll('img'), imgT);
        openImgPop(sid3 + ':' + idx3, imgT, isec, sid3);
        return;
      }
    }
    // 文字编辑（[data-k] 点一下直接在原位改字）
    var t = e.target.closest ? e.target.closest('[data-k]') : null;
    if (t && !t.isContentEditable) { e.preventDefault(); e.stopPropagation(); startEdit(t); return; }
  }
  function startEdit(el) {
    el.setAttribute('contenteditable', 'true'); el.classList.add('rce-editing'); el.focus();
    try { var r = document.createRange(); r.selectNodeContents(el); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { }
    function done() {
      el.removeAttribute('contenteditable'); el.classList.remove('rce-editing');
      el.removeEventListener('blur', done);
      var key = el.getAttribute('data-k'), html = el.innerHTML.trim();
      var orig = el.__rceOrig == null ? '' : String(el.__rceOrig).trim();
      snapshot();
      if (html === orig || !html) { el.innerHTML = el.__rceOrig; delete state.draft.texts[key]; }
      else state.draft.texts[key] = html;
      markDirty(); toast('文字已改（记得「保存并发布」）');
    }
    el.addEventListener('blur', done);
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.preventDefault(); el.innerHTML = el.__rceOrig; el.blur(); } });
  }
  function cfgOf(sid) {
    var r = null; state.draft.sections.forEach(function (s) { if (s.id === sid) r = s; });
    if (!r) { r = { id: sid, visible: true, order: 999, bg: '' }; state.draft.sections.push(r); }
    return r;
  }
  function doAct(act, btn, rr) {
    var sid = btn.getAttribute('data-sid'), cid = btn.getAttribute('data-cid');
    var cx = rr.left + rr.width / 2, cy = rr.bottom;
    if (act === 'up' || act === 'down') {
      var rows = state.draft.sections.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      var i = -1; rows.forEach(function (r, n) { if (r.id === sid) i = n; });
      var j = i + (act === 'up' ? -1 : 1); if (i < 0 || j < 0 || j >= rows.length) return;
      snapshot(); var t = rows[i]; rows[i] = rows[j]; rows[j] = t;
      rows.forEach(function (r, n) { r.order = (n + 1) * 10; });
      applyAll(); markDirty(); return;
    }
    if (act === 'hide') { snapshot(); cfgOf(sid).visible = false; applyAll(); markDirty(); toast('已隐藏该板块（顶栏「板块」可恢复）'); return; }
    if (act === 'fs') {
      var c0 = cfgOf(sid), cur = c0.fontSize || '';
      openChoices(cx, cy, '「' + (BNAME[sid] || sid) + '」字号', [
        ['默认（100%）', ''], ['紧凑（90%）', 0.9], ['偏大（110%）', 1.1], ['大（120%）', 1.2], ['特大（135%）', 1.35]
      ], cur, function (v) { snapshot(); c0.fontSize = v === '' ? '' : +v; applyAll(); markDirty(); toast('字号已改（整块等比缩放）'); });
      return;
    }
    if (act === 'ff') {
      var c1 = cfgOf(sid), curf = c1.fontFamily || '';
      openChoices(cx, cy, '「' + (BNAME[sid] || sid) + '」字体', [
        ['默认（标题宋体 / 正文黑体）', ''], ['黑体 · 无衬线', 'sans'], ['宋体 · 衬线', 'serif'], ['楷体', 'kai'], ['圆体', 'round']
      ], curf, function (v) { snapshot(); c1.fontFamily = v; applyAll(); markDirty(); toast('字体已改'); });
      return;
    }
    if (act === 'bg') {
      var c = cfgOf(sid);
      openPalette(cx, cy, '「' + (BNAME[sid] || sid) + '」背景色', PAL, c.bg || '', function (v) { snapshot(); c.bg = v; applyAll(); markDirty(); });
      return;
    }
    if (act === 'fg') {
      var c2 = cfgOf(sid);
      openPalette(cx, cy, '「' + (BNAME[sid] || sid) + '」文字颜色', PAL_TXT, c2.textColor || '', function (v) { snapshot(); c2.textColor = v; applyAll(); markDirty(); });
      return;
    }
    if (act === 'cedit') { var cs = null; state.draft.customSections.forEach(function (x) { if (x.id === cid) cs = x; }); if (cs) openCustom(cs); return; }
    if (act === 'cdel') { snapshot(); state.draft.customSections = state.draft.customSections.filter(function (x) { return x.id !== cid; }); applyAll(); markDirty(); toast('已删除自定义区域'); return; }
    if (act === 'cup' || act === 'cdown') {
      var arr = state.draft.customSections.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      var i2 = -1; arr.forEach(function (x, n) { if (x.id === cid) i2 = n; });
      var j2 = i2 + (act === 'cup' ? -1 : 1); if (i2 < 0 || j2 < 0 || j2 >= arr.length) return;
      snapshot(); var tmp = arr[i2]; arr[i2] = arr[j2]; arr[j2] = tmp;
      arr.forEach(function (x, n) { x.order = (n + 1) * 10; });
      applyAll(); markDirty(); return;
    }
  }
  function doBar(act, br) {
    var cx = br.left + br.width / 2, cy = br.bottom;
    if (act === 'undo') {
      if (!state.undo.length) { toast('没有可撤销的操作'); return; }
      state.draft = JSON.parse(state.undo.pop()); applyAll(); toast('已撤销'); return;
    }
    if (act === 'theme') { openTheme(cx, cy); return; }
    if (act === 'hist') { openHist(cx, cy); return; }
    if (act === 'sections') { openSections(cx, cy); return; }
    if (act === 'add') { openCustom(null); return; }
    if (act === 'save') { save(); return; }
    if (act === 'exit') {
      if (state.dirty && !confirm('有未保存的修改，确定退出编辑？')) return;
      sessionStorage.removeItem('rc_edit_tok');
      location.href = location.pathname;
    }
  }

  /* ---------- 启动 ---------- */
  function buildChrome() {
    document.documentElement.classList.add('rce-on');
    var link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'assets/css/editor.css?v=6'; document.head.appendChild(link);
    var bar = document.createElement('div'); bar.className = 'rce-bar';
    var PAGES = [['index.html', '首页'], ['about.html', '关于瑞呈'], ['products.html', '产品中心'], ['solutions.html', '行业解决方案'], ['cases.html', '客户案例'], ['handbook.html', '礼赠方案手册'], ['benyi.html', '2027 礼盒系列'], ['news.html', '新闻动态'], ['contact.html', '联系我们']];
    var curPage = pageKey() || 'index.html';
    bar.innerHTML = '<span class="rce-bar__seal">瑞</span><b>可视化编辑</b>' +
      '<select class="rce-pagesel" id="rcePageNav" title="切换要编辑的页面（保持编辑模式）">' + PAGES.map(function (pg) {
        return '<option value="' + pg[0] + '"' + (pg[0] === curPage ? ' selected' : '') + '>' + esc(pg[1]) + '</option>';
      }).join('') + '</select>' +
      '<span class="rce-bar__state" id="rceState">已载入</span><span class="rce-bar__sp"></span>' +
      '<button type="button" data-rce="undo" title="撤销本次编辑中还没保存的改动">撤销</button>' +
      '<button type="button" data-rce="hist" title="回到之前保存过的版本（已发布的也能回退）">版本</button>' +
      '<button type="button" data-rce="theme">配色</button>' +
      '<button type="button" data-rce="sections">板块</button>' +
      '<button type="button" data-rce="add">＋ 添加区域</button>' +
      '<button type="button" data-rce="exit">退出编辑</button>' +
      '<button type="button" data-rce="save" class="rce-primary">保存并发布</button>';
    document.body.appendChild(bar);
    ['rcePal', 'rceTheme', 'rceSec', 'rceHist'].forEach(function (id) { var d = document.createElement('div'); d.id = id; d.className = 'rce-pop'; document.body.appendChild(d); });
    var m = document.createElement('div'); m.id = 'rceModal'; m.className = 'rce-modal'; document.body.appendChild(m);
    var pn = document.getElementById('rcePageNav');
    if (pn) pn.onchange = function () { location.href = pn.value + '?edit=1'; };
    document.addEventListener('click', onDocClick, true);
    if (!document.querySelector('main > section[data-section]')) {
      $$('[data-rce="sections"],[data-rce="add"]').forEach(function (b) { b.style.display = 'none'; });
    }
    initHover();
    document.addEventListener('click', function (e) { if (popped && !e.target.closest('.rce-pop') && !e.target.closest('[data-rce-act]') && !e.target.closest('[data-rce]')) closePop(); }, false);
  }

  function start() {
    buildChrome();
    histLoad();
    var load = TOK ? getFile(CFG.pathJson).then(function (f) { state.shaJson = f.sha; return JSON.parse(f.text); }).then(function (j) { return getFile(CFG.pathJs).then(function (f2) { state.shaJs = f2.sha; }).then(function () { return j; }); })
      .catch(function () { setState('读取仓库配置失败，使用本地配置（只读预览）'); return fetch('assets/data/site.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }); })
      : fetch('assets/data/site.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); });
    load.then(function (j) {
      state.draft = normalize(j); state.orig = JSON.stringify(j);
      applyAll();
      if (TOK) setState('已载入（点文字直接改，悬停卡片点 × 删除）'); else setState('预览模式（未绑定令牌，无法保存）');
      var grid = document.getElementById('catalogGrid');
      if (grid) { new MutationObserver(function () { decorateCatalog(); }).observe(grid, { childList: true }); }
    }).catch(function (e) { toast('加载失败：' + (e.message || ''), 'err'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
