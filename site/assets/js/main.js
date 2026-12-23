/* ==========================================================================
   深圳市瑞呈礼品有限公司 · 官网脚本（主脚本）
   --------------------------------------------------------------------------
   纯原生 JS，零依赖。包含：
     1. 顶部导航：滚动阴影、移动端抽屉菜单、遮罩、ESC 关闭
     2. 滚动显现动画（IntersectionObserver，尊重 prefers-reduced-motion）
     3. 数字滚动动画（[data-count]）
     4. 行业解决方案 Tab 切换（[data-sol-tab] / [data-sol-panel]）
     5. 表单演示提交与基础校验（[data-form]）→ 正式上线需替换为后端接口
     6. 返回顶部
     7. 当前年份写入（[data-year]）
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var body = doc.body;

  /* ---------- 1. 导航 ---------- */
  var header = doc.getElementById('header');
  var burger = doc.getElementById('burger');
  var nav = doc.getElementById('nav');
  var navMask = doc.getElementById('navMask');
  var navClose = doc.getElementById('navClose');

  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    if (!nav || !burger) return;
    nav.classList.toggle('is-open', open);
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    if (navMask) navMask.classList.toggle('is-open', open);
    body.classList.toggle('is-locked', open);
  }

  if (burger && nav) {
    burger.addEventListener('click', function () {
      setMenu(!nav.classList.contains('is-open'));
    });
    if (navMask) navMask.addEventListener('click', function () { setMenu(false); });
    if (navClose) navClose.addEventListener('click', function () { setMenu(false); });
    // 点击菜单内链接后收起（同页锚点也能收起，避免遮挡）
    nav.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('a') : null;
      if (t && nav.classList.contains('is-open')) setMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false);
    });
    // 窗口变宽到桌面断点时复位菜单
    var mq = window.matchMedia('(min-width: 1081px)');
    if (mq && mq.addEventListener) {
      mq.addEventListener('change', function (ev) { if (ev.matches) setMenu(false); });
    }
  }

  /* ---------- 2. 滚动显现 ---------- */
  var revealEls = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 3. 数字滚动 ---------- */
  var counters = Array.prototype.slice.call(doc.querySelectorAll('[data-count]'));
  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    var suffix = el.getAttribute('data-suffix') || '';
    var dur = 1400;
    var start = null;
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (counters.length) {
    if (!('IntersectionObserver' in window) || reduceMotion) {
      counters.forEach(function (el) {
        el.textContent = el.getAttribute('data-count') + (el.getAttribute('data-suffix') || '');
      });
    } else {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            cio.unobserve(entry.target);
          }
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { cio.observe(el); });
    }
  }

  /* ---------- 4. 行业解决方案 Tab ---------- */
  var solTabs = Array.prototype.slice.call(doc.querySelectorAll('[data-sol-tab]'));
  var solPanels = Array.prototype.slice.call(doc.querySelectorAll('[data-sol-panel]'));
  if (solTabs.length) {
    solTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute('data-sol-tab');
        solTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        solPanels.forEach(function (p) {
          var show = p.getAttribute('data-sol-panel') === key;
          p.hidden = !show;
        });
      });
    });
  }

  /* ---------- 5. 表单演示提交 ---------- */
  var forms = Array.prototype.slice.call(doc.querySelectorAll('[data-form]'));
  forms.forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      Array.prototype.slice.call(form.querySelectorAll('[required]')).forEach(function (input) {
        var field = input.closest('.field');
        var valid = String(input.value || '').trim().length > 0;
        if (input.type === 'tel') valid = /^1[3-9]\d{9}$|^0\d{2,3}-?\d{7,8}$/.test(String(input.value).trim());
        if (field) field.classList.toggle('is-error', !valid);
        if (!valid && ok) { ok = false; input.focus(); }
      });
      var success = form.querySelector('.form-success');
      if (!ok) {
        if (success) success.classList.remove('is-visible');
        return;
      }
      if (success) {
        success.classList.add('is-visible');
        success.textContent = '提交成功！我们将在 1 个工作日内与您联系。\n（当前为演示表单，正式上线请对接后端接口或企业微信/CRM）';
      }
      form.reset();
    });
    // 输入时清除错误态
    form.addEventListener('input', function (e) {
      var field = e.target.closest ? e.target.closest('.field') : null;
      if (field) field.classList.remove('is-error');
    });
  });

  /* ---------- 6. 返回顶部 ---------- */
  Array.prototype.slice.call(doc.querySelectorAll('[data-backtop]')).forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      try { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); }
      catch (err) { window.scrollTo(0, 0); }
    });
  });

  /* ---------- 7. 产品分类筛选（[data-filter] → [data-cat-block]） ---------- */
  var filterBtns = Array.prototype.slice.call(doc.querySelectorAll('[data-filter]'));
  var catBlocks = Array.prototype.slice.call(doc.querySelectorAll('[data-cat-block]'));
  if (filterBtns.length && catBlocks.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-filter');
        filterBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        catBlocks.forEach(function (block) {
          block.hidden = !(key === 'all' || block.getAttribute('data-cat-block') === key);
        });
      });
    });
  }

  /* ---------- 8. 年份 ---------- */
  var year = String(new Date().getFullYear());
  Array.prototype.slice.call(doc.querySelectorAll('[data-year]')).forEach(function (el) {
    el.textContent = year;
  });
})();


/* ==========================================================================
   9. 产品货盘（products.html）：读取 window.RC_PRODUCTS（site/assets/data/products.js）
      搜索 / 类目筛选 / 排序 / 分页加载 / 详情弹窗 / 询价跳转
   ========================================================================== */
(function () {
  var doc = document;
  var body = doc.body;
  var data = window.RC_PRODUCTS;
  var grid = doc.getElementById('catalogGrid');
  if (!data || !grid || !data.products) return;

  var chipsBox = doc.getElementById('catChips');
  var brandBox = doc.getElementById('brandChips');
  var searchBox = doc.getElementById('catSearch');
  var searchWrap = doc.getElementById('catSearchWrap');
  var searchClear = doc.getElementById('catSearchClear');
  var sortSel = doc.getElementById('catSort');
  var countEl = doc.getElementById('catCount');
  var brandEl = doc.getElementById('catUpdated');
  var emptyEl = doc.getElementById('catalogEmpty');
  var moreBtn = doc.getElementById('catalogMore');
  var shownEl = doc.getElementById('catalogShown');
  var PAGE = 24;

  var catNames = {};
  for (var ci = 0; ci < data.categories.length; ci++) catNames[data.categories[ci].id] = data.categories[ci].name;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    if (typeof n !== 'number' || isNaN(n)) return '';
    return (n % 1 === 0) ? String(n) : n.toFixed(2);
  }
  /* ---- 会员权限：团购价仅对有权限的登录会员可见，其他人只看到销售价（红色主价） ---- */
  function rcCanGroup() { return !!(window.RC_AUTH && window.RC_AUTH.canGroupPrice && window.RC_AUTH.canGroupPrice()); }
  function rcPrice(p) {
    if (rcCanGroup()) {
      if (p.dealPrice != null) return { label: p.dealLabel || '团购价', main: p.dealPrice, old: (p.price != null && p.price > p.dealPrice) ? p.price : null };
      if (p.price != null) return { label: '销售价', main: p.price, old: null };
      return { label: '价格', main: null, old: null };
    }
    if (p.price != null) return { label: '销售价', main: p.price, old: null };
    return { label: '价格', main: null, old: null };
  }
  function param(key) {
    var m = new RegExp('[?&]' + key + '=([^&]*)').exec(window.location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  // 可视化编辑的价格 / 名称 / 图片覆盖（site.json → productOverrides）；每次调用都先还原原始值再套用
  function applyOverrides() {
    var OV = (window.RC_SITE && window.RC_SITE.productOverrides) || {};
    for (var oi = 0; oi < data.products.length; oi++) {
      var op = data.products[oi];
      if (!op.__ov) op.__ov = { name: op.name, price: op.price, dealPrice: op.dealPrice, dealLabel: op.dealLabel, img: op.img, size: op.size, color: op.color };
      var o = OV[op.id];
      op.name = (o && o.name) ? o.name : op.__ov.name;
      op.price = (o && o.price != null && o.price !== '') ? +o.price : op.__ov.price;
      op.dealPrice = (o && o.dealPrice != null && o.dealPrice !== '') ? +o.dealPrice : op.__ov.dealPrice;
      op.dealLabel = (o && o.dealLabel) ? o.dealLabel : op.__ov.dealLabel;
      op.img = (o && o.img) ? o.img : op.__ov.img;
      op.size = (o && o.size) ? o.size : op.__ov.size;
      op.color = (o && o.color) ? o.color : op.__ov.color;
    }
  }
  applyOverrides();
  var state = { cat: param('cat') || 'all', sub: 'all', brand: param('brand') || 'all', brandExpand: false, q: '', sort: 'default', pmin: '', pmax: '', shown: PAGE };
  var HIDE = window.RC_HIDE || [];
  var XHIDE = []; /* 编辑模式下「已删除但未保存」的商品：不刷新页面也保持隐藏（加载更多/筛选重绘时生效） */
  window.RC_SET_EXTRA_HIDDEN = function (arr) { XHIDE = (arr || []).slice(); };
  function isHidden(p) { return (HIDE.length > 0 && HIDE.indexOf(p.id) >= 0) || (XHIDE.length > 0 && XHIDE.indexOf(p.id) >= 0); }
  var visibleTotal = 0, catCounts = {};
  for (var hi = 0; hi < data.products.length; hi++) {
    var hp = data.products[hi];
    if (isHidden(hp)) continue;
    visibleTotal++;
    catCounts[hp.category] = (catCounts[hp.category] || 0) + 1;
  }
  var brandCounts = {}, brandList = [];
  for (var bi = 0; bi < data.products.length; bi++) {
    if (isHidden(data.products[bi])) continue;
    var bb = data.products[bi].brand || '其他';
    if (!brandCounts[bb]) { brandCounts[bb] = 0; brandList.push(bb); }
    brandCounts[bb]++;
  }

  // 搜索匹配（名称 / 品牌 / 型号 / 条码 / 规格 / 系列 / 颜色 / 类目名）
  function catName(id) {
    for (var i = 0; i < data.categories.length; i++) if (data.categories[i].id === id) return data.categories[i].name;
    return id;
  }
  function matchesQ(p, q) {
    var hay = (p.name + ' ' + p.brand + ' ' + (p.model || '') + ' ' + (p.barcode || '') + ' ' + (p.size || '') + ' ' + (p.series || '') + ' ' + (p.color || '') + ' ' + (p.subName || '') + ' ' + p.category + ' ' + catName(p.category)).toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  // 联动数量（facet）：类目 chip 数量 = 当前品牌 & 搜索下该类的数量；品牌 chip 数量 = 当前类目 & 搜索下该品牌的数量
  function facets() {
    var q = state.q.trim().toLowerCase();
    var r = { catAll: 0, cat: {}, brandAll: 0, brand: {}, total: 0 };
    for (var i = 0; i < data.products.length; i++) {
      var p = data.products[i];
      if (isHidden(p)) continue;
      if (q && !matchesQ(p, q)) continue;
      r.total++;
      var okBrand = (state.brand === 'all' || (p.brand || '其他') === state.brand);
      var okCat = (state.cat === 'all' || p.category === state.cat);
      if (okBrand) { r.catAll++; r.cat[p.category] = (r.cat[p.category] || 0) + 1; }
      if (okCat) { var b = p.brand || '其他'; r.brandAll++; r.brand[b] = (r.brand[b] || 0) + 1; }
    }
    return r;
  }

  // 类目 chips（联动数量；当前品牌下没有的类目置灰不可点）
  function renderChips() {
    if (!chipsBox) return;
    var f = facets();
    var html = '<button class="chip' + (state.cat === 'all' ? ' is-active' : '') + '" type="button" data-cat="all">全部产品<b>' + f.catAll + '</b></button>';
    for (var i = 0; i < data.categories.length; i++) {
      var c = data.categories[i];
      var n = f.cat[c.id] || 0;
      var off = n === 0 && state.cat !== c.id;
      html += '<button class="chip' + (state.cat === c.id ? ' is-active' : '') + (off ? ' is-zero' : '') + '" type="button" data-cat="' + esc(c.id) + '"' + (off ? ' disabled' : '') + '>' + esc(c.name) + '<b>' + n + '</b></button>';
    }
    chipsBox.innerHTML = html;
    renderSubChips();
  }

  // 组合礼品等「组内细分」chips（仅当当前类目在 data.subcats 里有定义时显示）
  var subBox = null;
  function renderSubChips() {
    var subs = data.subcats && data.subcats[state.cat];
    if (!chipsBox) return;
    if (!subs || !subs.length) { if (subBox && subBox.parentNode) subBox.parentNode.removeChild(subBox); subBox = null; return; }
    if (!subBox) {
      subBox = doc.createElement('div');
      subBox.className = 'filter-bar cat-chips cat-subchips';
      subBox.id = 'catSubChips';
      subBox.setAttribute('role', 'tablist');
      subBox.setAttribute('aria-label', '细分品类');
      chipsBox.parentNode.insertBefore(subBox, chipsBox.nextSibling);
      subBox.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-sub]') : null;
        if (!b || b.disabled) return;
        state.sub = b.getAttribute('data-sub');
        state.shown = PAGE;
        renderChips(); renderBrandChips(); render();
      });
    }
    var q = state.q.trim().toLowerCase(), counts = {}, all = 0, i, p;
    for (i = 0; i < data.products.length; i++) {
      p = data.products[i];
      if (isHidden(p) || p.category !== state.cat) continue;
      if (state.brand !== 'all' && (p.brand || '其他') !== state.brand) continue;
      if (q && !matchesQ(p, q)) continue;
      all++;
      if (p.sub) counts[p.sub] = (counts[p.sub] || 0) + 1;
    }
    var lab = (data.subcatLabels && data.subcatLabels[state.cat]) || '细分分类';
    var html = '<span class="cat-subchips__label">' + esc(lab) + '</span><button class="chip' + (state.sub === 'all' ? ' is-active' : '') + '" type="button" data-sub="all">全部<b>' + all + '</b></button>';
    for (var j = 0; j < subs.length; j++) {
      var sc = subs[j], n = counts[sc.id] || 0, off = n === 0 && state.sub !== sc.id;
      html += '<button class="chip' + (state.sub === sc.id ? ' is-active' : '') + (off ? ' is-zero' : '') + '" type="button" data-sub="' + esc(sc.id) + '"' + (off ? ' disabled' : '') + '>' + esc(sc.name) + '<b>' + n + '</b></button>';
    }
    subBox.innerHTML = html;
  }

  // 品牌 chips（联动数量；当前类目下没有的品牌置灰不可点）
  function renderBrandChips() {
    if (!brandBox) return;
    if (brandList.length <= 1) { brandBox.style.display = 'none'; if (brandBox.parentElement && brandBox.parentElement.classList.contains('cat-filters__row')) brandBox.parentElement.style.display = 'none'; return; }
    var f = facets();
    var html = '<button class="chip' + (state.brand === 'all' ? ' is-active' : '') + '" type="button" data-brand="all">全部品牌<b>' + f.brandAll + '</b></button>';
    // 只显示当前类目/搜索下有商品的品牌；品牌较多时默认折叠为前 14 个（按数量降序）
    var items = [];
    for (var i = 0; i < brandList.length; i++) {
      var bn = brandList[i], n = f.brand[bn] || 0;
      if (n === 0 && state.brand !== bn) continue;
      items.push([bn, n]);
    }
    items.sort(function (a, b) { return b[1] - a[1]; });
    var LIMIT = 14, more = 0;
    if (!state.brandExpand && items.length > LIMIT) {
      more = items.length - LIMIT;
      var cur = state.brand !== 'all' ? items.filter(function (it) { return it[0] === state.brand; })[0] : null;
      items = items.slice(0, LIMIT);
      if (cur && !items.some(function (it) { return it[0] === cur[0]; })) items.push(cur);
    }
    for (var k = 0; k < items.length; k++) {
      html += '<button class="chip' + (state.brand === items[k][0] ? ' is-active' : '') + '" type="button" data-brand="' + esc(items[k][0]) + '">' + esc(items[k][0]) + '<b>' + items[k][1] + '</b></button>';
    }
    if (more > 0) html += '<button class="chip chip--more" type="button" data-brand-more="1">展开更多品牌 +' + more + '</button>';
    else if (state.brandExpand && items.length > LIMIT) html += '<button class="chip chip--more" type="button" data-brand-more="0">收起品牌</button>';
    brandBox.innerHTML = html;
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var out = [];
    for (var i = 0; i < data.products.length; i++) {
      var p = data.products[i];
      if (isHidden(p)) continue;
      if (state.cat !== 'all' && p.category !== state.cat) continue;
      if (state.sub !== 'all' && (p.sub || '') !== state.sub) continue;
      if (state.brand !== 'all' && (p.brand || '其他') !== state.brand) continue;
      if (q && !matchesQ(p, q)) continue;
      out.push(p);
    }
    function dp(p) { return p.dealPrice != null ? p.dealPrice : p.price; }
    var lo = state.pmin === '' ? null : parseFloat(state.pmin), hi = state.pmax === '' ? null : parseFloat(state.pmax);
    if ((lo != null && !isNaN(lo)) || (hi != null && !isNaN(hi))) {
      out = out.filter(function (p) {
        var v = dp(p);
        if (v == null || isNaN(v)) return false;
        if (lo != null && !isNaN(lo) && v < lo) return false;
        if (hi != null && !isNaN(hi) && v > hi) return false;
        return true;
      });
    }
    if (state.sort === 'price-asc') out.sort(function (a, b) { return (dp(a) == null ? 1e9 : dp(a)) - (dp(b) == null ? 1e9 : dp(b)); });
    else if (state.sort === 'price-desc') out.sort(function (a, b) { return (dp(b) == null ? -1 : dp(b)) - (dp(a) == null ? -1 : dp(a)); });
    else if (state.sort === 'name') out.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-Hans-CN'); });
    return out;
  }

  // 空结果：给出当前条件 + 一键清除
  function emptyState() {
    if (!emptyEl) return;
    var cond = [];
    if (state.cat !== 'all') cond.push('类目「' + esc(catName(state.cat)) + '」');
    if (state.brand !== 'all') cond.push('品牌「' + esc(state.brand) + '」');
    if (state.pmin !== '' || state.pmax !== '') cond.push('价格 ' + esc(state.pmin || '0') + '–' + esc(state.pmax || '不限') + ' 元');
    if (state.q.trim()) cond.push('搜索「' + esc(state.q.trim()) + '」');
    var acts = '';
    if (state.cat !== 'all') acts += '<button type="button" class="btn btn--line btn--sm" data-clear="cat">清除类目筛选</button>';
    if (state.brand !== 'all') acts += '<button type="button" class="btn btn--line btn--sm" data-clear="brand">清除品牌筛选</button>';
    if (state.q.trim()) acts += '<button type="button" class="btn btn--line btn--sm" data-clear="q">清除搜索</button>';
    if (state.pmin !== '' || state.pmax !== '') acts += '<button type="button" class="btn btn--line btn--sm" data-clear="price">清除价格筛选</button>';
    acts += '<button type="button" class="btn btn--primary btn--sm" data-clear="all">查看全部商品</button>';
    emptyEl.innerHTML = '<strong>没有找到匹配的商品</strong>' + (cond.length ? '<br><span class="catalog-empty__cond">当前条件：' + cond.join(' + ') + '（该组合下没有货品，换个条件即可）</span>' : '') +
      '<br><span class="catalog-empty__acts">' + acts + '</span>';
  }
  function clearFilter(kind) {
    if (kind === 'cat' || kind === 'all') { state.cat = 'all'; state.sub = 'all'; }
    if (kind === 'price' || kind === 'all') {
      state.pmin = ''; state.pmax = '';
      var _mn = doc.getElementById('catPriceMin'), _mx = doc.getElementById('catPriceMax'), _cl = doc.getElementById('catPriceClear');
      if (_mn) _mn.value = ''; if (_mx) _mx.value = ''; if (_cl) _cl.hidden = true;
    }
    if (kind === 'brand' || kind === 'all') state.brand = 'all';
    if (kind === 'q' || kind === 'all') {
      state.q = '';
      if (searchBox) searchBox.value = '';
      if (searchWrap) searchWrap.classList.remove('has-value');
    }
    state.shown = PAGE;
    renderChips(); renderBrandChips(); render();
  }

  function card(p) {
    var img = p.img
      ? '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" width="520" height="520">'
      : '<span class="cat-card__noimg">图片待补</span>';
    var spec = '';
    if (p.size) spec += '规格 ' + esc(p.size);
    if (p.color) spec += (spec ? ' · ' : '') + '<i>' + esc(p.color) + '</i>';
    var rp = rcPrice(p), label = rp.label, price = '';
    if (rp.main != null) {
      price = '<b>¥' + esc(money(rp.main)) + '</b>';
      if (rp.old != null) price += '<s>¥' + esc(money(rp.old)) + '</s>';
    } else {
      price = '<b class="is-inq">详询</b>';
    }
    return '<article class="cat-card">' +
      '<button class="cat-card__cover" type="button" data-open="' + esc(p.id) + '" aria-label="查看 ' + esc(p.name) + ' 详情">' + img +
        '<span class="cat-card__badge">' + esc(catNames[p.category] || '其他') + '</span></button>' +
      '<div class="cat-card__body">' +
        '<h3 data-open="' + esc(p.id) + '">' + esc(p.name) + '</h3>' +
        (spec ? '<p class="cat-card__spec">' + spec + '</p>' : '') +
        '<div class="cat-card__foot">' +
          '<div class="cat-card__price"><small>' + label + '</small>' + price + '</div>' +
          '<a class="cat-card__btn" href="contact.html?product=' + encodeURIComponent(p.id) + '">询价</a>' +
        '</div>' +
      '</div></article>';
  }

  function render() {
    var list = filtered();
    var slice = list.slice(0, state.shown);
    var html = '';
    for (var i = 0; i < slice.length; i++) html += card(slice[i]);
    grid.innerHTML = html;
    if (countEl) countEl.innerHTML = '共 <strong>' + list.length + '</strong> 件商品';
    if (emptyEl) { emptyEl.hidden = list.length !== 0; if (list.length === 0) emptyState(); }
    if (moreBtn) moreBtn.hidden = state.shown >= list.length;
    if (shownEl) {
      shownEl.textContent = list.length ? ('已显示 ' + slice.length + ' / ' + list.length + ' 件') : '';
    }
    if (typeof window.RCE_AFTER_RENDER === 'function') { try { window.RCE_AFTER_RENDER(); } catch (e) { } }
  }

  if (brandEl && data.updated) {
    var bTxt = (data.brands && data.brands.length === 1) ? (data.brands[0] + ' 礼赠方案') : ((data.brands && data.brands.length) ? (data.brands.length + ' 个品牌') : ((data.brand || '') + '家纺'));
    brandEl.textContent = '当前货盘：' + bTxt + ' · 更新于 ' + data.updated;
  }

  renderChips();
  renderBrandChips();
  render();

  if (brandBox) {
    brandBox.addEventListener('click', function (e) {
      var mb = e.target.closest ? e.target.closest('[data-brand-more]') : null;
      if (mb) { state.brandExpand = mb.getAttribute('data-brand-more') === '1'; renderBrandChips(); return; }
      var btn = e.target.closest ? e.target.closest('[data-brand]') : null;
      if (!btn) return;
      state.brand = btn.getAttribute('data-brand');
      state.shown = PAGE;
      renderChips();
      renderBrandChips();
      render();
    });
  }

  if (chipsBox) {
    chipsBox.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-cat]') : null;
      if (!btn) return;
      state.cat = btn.getAttribute('data-cat');
      state.sub = 'all';
      state.shown = PAGE;
      renderChips();
      renderBrandChips();
      render();
    });
  }

  var timer = null;
  if (searchBox) {
    searchBox.addEventListener('input', function () {
      if (searchWrap) searchWrap.classList.toggle('has-value', searchBox.value.length > 0);
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        state.q = searchBox.value;
        state.shown = PAGE;
        renderChips();
        renderBrandChips();
        render();
      }, 160);
    });
  }
  if (searchClear) {
    searchClear.addEventListener('click', function () {
      if (!searchBox) return;
      searchBox.value = '';
      if (searchWrap) searchWrap.classList.remove('has-value');
      state.q = '';
      state.shown = PAGE;
      renderChips();
      renderBrandChips();
      render();
      searchBox.focus();
    });
  }
  /* ---- 价格区间筛选（所有货盘页共用，自动注入到工具栏） ---- */
  (function initPrice() {
    if (!sortSel) return;
    var bar = sortSel.closest ? sortSel.closest('.cat-toolbar') : null;
    if (!bar || doc.getElementById('catPriceMin')) return;
    var box = doc.createElement('div');
    box.className = 'cat-price';
    box.innerHTML = '<label for="catPriceMin">价格区间</label>' +
      '<input id="catPriceMin" type="number" inputmode="decimal" min="0" step="1" placeholder="最低" aria-label="最低价格">' +
      '<span class="cat-price__sep">–</span>' +
      '<input id="catPriceMax" type="number" inputmode="decimal" min="0" step="1" placeholder="最高" aria-label="最高价格">' +
      '<span class="cat-price__unit">元</span>' +
      '<button type="button" class="cat-price__clr" id="catPriceClear" aria-label="清空价格区间" hidden>×</button>';
    bar.appendChild(box);
    var mn = doc.getElementById('catPriceMin'), mx = doc.getElementById('catPriceMax'), cl = doc.getElementById('catPriceClear'), tmr = null;
    function apply() {
      state.pmin = mn.value; state.pmax = mx.value; state.shown = PAGE;
      if (cl) cl.hidden = !(mn.value || mx.value);
      renderChips(); renderBrandChips(); render();
    }
    mn.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(apply, 220); });
    mx.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(apply, 220); });
    mn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
    mx.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
    cl.addEventListener('click', function () { mn.value = ''; mx.value = ''; apply(); });
  })();
  if (sortSel) {
    sortSel.addEventListener('change', function () {
      state.sort = sortSel.value;
      state.shown = PAGE;
      render();
    });
  }
  if (emptyEl) {
    emptyEl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-clear]') : null;
      if (b) clearFilter(b.getAttribute('data-clear'));
    });
  }
  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      state.shown += PAGE;
      render();
    });
  }

  /* ---- 详情弹窗 ---- */
  var modal = doc.getElementById('pModal');
  var lastFocus = null;
  function byId(id) {
    for (var i = 0; i < data.products.length; i++) if (data.products[i].id === id) return data.products[i];
    return null;
  }
  function openModal(id) {
    var p = byId(id);
    if (!p || !modal) return;
    var img = doc.getElementById('pmImg');
    var wrap = doc.getElementById('pmImgWrap');
    if (p.img) { img.src = p.img; img.alt = p.name; img.hidden = false; if (wrap) wrap.style.display = ''; }
    else { img.hidden = true; img.removeAttribute('src'); }
    doc.getElementById('pmBrand').textContent = (p.brand || '') + (p.series ? ' · ' + p.series : '');
    doc.getElementById('pmTitle').textContent = p.name;
    doc.getElementById('pmSize').textContent = p.size || '—';
    doc.getElementById('pmColor').textContent = p.color || '—';
    doc.getElementById('pmSeries').textContent = (catNames[p.category] || '—') + (p.series ? ' / ' + p.series : '');
    doc.getElementById('pmModel').textContent = p.model || '—';
    var desc = doc.getElementById('pmDesc');
    desc.textContent = p.desc || '暂无详细介绍，可点击「详细询价」获取完整产品资料与报价。';
    desc.hidden = false;
    var priceEl = doc.getElementById('pmPrice');
    var labelEl = doc.getElementById('pmPriceLabel');
    var oldEl = doc.getElementById('pmOldPrice');
    var noteEl = doc.getElementById('pmPriceNote');
    var mrp = rcPrice(p);
    if (mrp.main != null) {
      priceEl.textContent = '¥' + money(mrp.main); priceEl.className = '';
      if (labelEl) labelEl.textContent = mrp.label;
      if (oldEl) { oldEl.textContent = mrp.old != null ? '原销售价 ¥' + money(mrp.old) : ''; oldEl.hidden = mrp.old == null; }
      if (noteEl) noteEl.hidden = mrp.old == null;
    } else {
      priceEl.textContent = '详询'; priceEl.className = 'is-inq';
      if (labelEl) labelEl.textContent = '价格';
      if (oldEl) { oldEl.textContent = ''; oldEl.hidden = true; }
      if (noteEl) noteEl.hidden = true;
    }
    var inq = doc.getElementById('pmInquire');
    if (inq) inq.href = 'contact.html?product=' + encodeURIComponent(p.id);
    lastFocus = doc.activeElement;
    modal.hidden = false;
    body.classList.add('p-modal-open');
    var closeBtn = modal.querySelector('.p-modal__close');
    if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    body.classList.remove('p-modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  grid.addEventListener('click', function (e) {
    var opener = e.target.closest ? e.target.closest('[data-open]') : null;
    if (opener) { openModal(opener.getAttribute('data-open')); }
  });
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-close-modal]')) closeModal();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });
  }
  // 可视化编辑用：改了价格 / 名称 / 图片覆盖后刷新列表
  window.RC_CATALOG_REFRESH = function () { applyOverrides(); renderChips(); renderBrandChips(); render(); };
})();

/* ==========================================================================
   10. 联系页：从产品卡跳转过来时（contact.html?product=fn-001）自动预填咨询内容
   ========================================================================== */
(function () {
  var doc = document;
  var msg = doc.getElementById('f-msg');
  if (!msg) return;
  var m = /[?&]product=([^&]+)/.exec(window.location.search);
  if (!m) return;
  var id = decodeURIComponent(m[1]);
  var ps = [];
  if (window.RC_PRODUCTS && window.RC_PRODUCTS.products) ps = ps.concat(window.RC_PRODUCTS.products);
  if (window.RC_HANDBOOK && window.RC_HANDBOOK.products) ps = ps.concat(window.RC_HANDBOOK.products);
  if (window.RC_BENYI && window.RC_BENYI.products) ps = ps.concat(window.RC_BENYI.products);
  if (window.RC_WUYI && window.RC_WUYI.products) ps = ps.concat(window.RC_WUYI.products);
  if (!ps.length) return;
  // 价格 / 名称覆盖（与产品列表一致）
  var OVP = (window.RC_SITE && window.RC_SITE.productOverrides) || {};
  for (var pi2 = 0; pi2 < ps.length; pi2++) {
    var ov = OVP[ps[pi2].id];
    if (ov) { if (ov.name) ps[pi2].name = ov.name; if (ov.dealPrice != null && ov.dealPrice !== '') ps[pi2].dealPrice = +ov.dealPrice; if (ov.price != null && ov.price !== '') ps[pi2].price = +ov.price; }
  }
  var p = null;
  for (var i = 0; i < ps.length; i++) if (ps[i].id === id) { p = ps[i]; break; }
  if (!p) return;
  var lines = ['咨询产品：' + p.name];
  if (p.model) lines.push('厂家型号：' + p.model);
  if (p.size) lines.push('规格尺寸：' + p.size);
  if (p.color) lines.push('颜色：' + p.color);
  var canG = !!(window.RC_AUTH && window.RC_AUTH.canGroupPrice && window.RC_AUTH.canGroupPrice());
  if (canG && p.dealPrice != null) lines.push((p.dealLabel || '团购价') + '：¥' + p.dealPrice + (p.price != null && p.price > p.dealPrice ? '（原销售价 ¥' + p.price + '）' : ''));
  else if (p.price != null) lines.push('销售价：¥' + p.price);
  else lines.push('价格：需询价');
  if (!msg.value) msg.value = lines.join('\n') + '\n\n我的需求（数量 / 预算 / 交期 / 是否需要定制 LOGO 或包装）：';
  var pre = doc.getElementById('formPrefill');
  if (pre) {
    pre.hidden = false;
    var showP = (canG && p.dealPrice != null) ? p.dealPrice : p.price;
    pre.innerHTML = '正在咨询：<strong>' + p.name.replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }) + '</strong>（' + (showP == null ? '详询' : '¥' + showP) + '）· <a href="products.html" style="text-decoration:underline">返回产品中心</a>';
  }
})();
