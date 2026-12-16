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
  function param(key) {
    var m = new RegExp('[?&]' + key + '=([^&]*)').exec(window.location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  var state = { cat: param('cat') || 'all', brand: param('brand') || 'all', q: '', sort: 'default', shown: PAGE };
  var HIDE = window.RC_HIDE || [];
  function isHidden(p) { return HIDE.length > 0 && HIDE.indexOf(p.id) >= 0; }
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

  // 类目 chips（全部 + 各分类 + 数量）
  function renderChips() {
    if (!chipsBox) return;
    var html = '<button class="chip' + (state.cat === 'all' ? ' is-active' : '') + '" type="button" data-cat="all">全部产品<b>' + visibleTotal + '</b></button>';
    for (var i = 0; i < data.categories.length; i++) {
      var c = data.categories[i];
      html += '<button class="chip' + (state.cat === c.id ? ' is-active' : '') + '" type="button" data-cat="' + esc(c.id) + '">' + esc(c.name) + '<b>' + (catCounts[c.id] || 0) + '</b></button>';
    }
    chipsBox.innerHTML = html;
  }

  function renderBrandChips() {
    if (!brandBox) return;
    var html = '<button class="chip' + (state.brand === 'all' ? ' is-active' : '') + '" type="button" data-brand="all">全部品牌<b>' + visibleTotal + '</b></button>';
    for (var i = 0; i < brandList.length; i++) {
      html += '<button class="chip' + (state.brand === brandList[i] ? ' is-active' : '') + '" type="button" data-brand="' + esc(brandList[i]) + '">' + esc(brandList[i]) + '<b>' + brandCounts[brandList[i]] + '</b></button>';
    }
    brandBox.innerHTML = html;
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var out = [];
    for (var i = 0; i < data.products.length; i++) {
      var p = data.products[i];
      if (isHidden(p)) continue;
      if (state.cat !== 'all' && p.category !== state.cat) continue;
      if (state.brand !== 'all' && p.brand !== state.brand) continue;
      if (q) {
        var hay = (p.name + ' ' + p.brand + ' ' + p.model + ' ' + p.barcode + ' ' + p.size + ' ' + p.series + ' ' + p.color + ' ' + p.category).toLowerCase();
        if (hay.indexOf(q) === -1) continue;
      }
      out.push(p);
    }
    function dp(p) { return p.dealPrice != null ? p.dealPrice : p.price; }
    if (state.sort === 'price-asc') out.sort(function (a, b) { return (dp(a) == null ? 1e9 : dp(a)) - (dp(b) == null ? 1e9 : dp(b)); });
    else if (state.sort === 'price-desc') out.sort(function (a, b) { return (dp(b) == null ? -1 : dp(b)) - (dp(a) == null ? -1 : dp(a)); });
    else if (state.sort === 'name') out.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-Hans-CN'); });
    return out;
  }

  function card(p) {
    var img = p.img
      ? '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" width="520" height="520">'
      : '<span class="cat-card__noimg">图片待补</span>';
    var spec = '';
    if (p.size) spec += '规格 ' + esc(p.size);
    if (p.color) spec += (spec ? ' · ' : '') + '<i>' + esc(p.color) + '</i>';
    var price = '', label = '';
    if (p.dealPrice != null) {
      label = p.dealLabel || '团购价';
      price = '<b>¥' + esc(money(p.dealPrice)) + '</b>';
      if (p.price != null && p.price > p.dealPrice) price += '<s>¥' + esc(money(p.price)) + '</s>';
    } else if (p.price != null) {
      label = '销售价';
      price = '<b>¥' + esc(money(p.price)) + '</b>';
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
    if (emptyEl) emptyEl.hidden = list.length !== 0;
    if (moreBtn) moreBtn.hidden = state.shown >= list.length;
    if (shownEl) {
      shownEl.textContent = list.length ? ('已显示 ' + slice.length + ' / ' + list.length + ' 件') : '';
    }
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
      var btn = e.target.closest ? e.target.closest('[data-brand]') : null;
      if (!btn) return;
      state.brand = btn.getAttribute('data-brand');
      state.shown = PAGE;
      renderBrandChips();
      render();
    });
  }

  if (chipsBox) {
    chipsBox.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-cat]') : null;
      if (!btn) return;
      state.cat = btn.getAttribute('data-cat');
      state.shown = PAGE;
      renderChips();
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
      render();
      searchBox.focus();
    });
  }
  if (sortSel) {
    sortSel.addEventListener('change', function () {
      state.sort = sortSel.value;
      state.shown = PAGE;
      render();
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
    if (p.dealPrice != null) {
      priceEl.textContent = '¥' + money(p.dealPrice); priceEl.className = '';
      if (labelEl) labelEl.textContent = p.dealLabel || '团购价';
      if (oldEl) { oldEl.textContent = (p.price != null && p.price > p.dealPrice) ? '原销售价 ¥' + money(p.price) : ''; oldEl.hidden = !(p.price != null && p.price > p.dealPrice); }
      if (noteEl) noteEl.hidden = false;
    } else if (p.price != null) {
      priceEl.textContent = '¥' + money(p.price); priceEl.className = '';
      if (labelEl) labelEl.textContent = '销售价';
      if (oldEl) { oldEl.textContent = ''; oldEl.hidden = true; }
      if (noteEl) noteEl.hidden = true;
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
  if (!ps.length) return;
  var p = null;
  for (var i = 0; i < ps.length; i++) if (ps[i].id === id) { p = ps[i]; break; }
  if (!p) return;
  var lines = ['咨询产品：' + p.name];
  if (p.model) lines.push('厂家型号：' + p.model);
  if (p.size) lines.push('规格尺寸：' + p.size);
  if (p.color) lines.push('颜色：' + p.color);
  if (p.dealPrice != null) lines.push((p.dealLabel || '团购价') + '：¥' + p.dealPrice + (p.price != null && p.price > p.dealPrice ? '（原销售价 ¥' + p.price + '）' : ''));
  else lines.push('销售价：' + (p.price == null ? '需询价' : '¥' + p.price));
  if (!msg.value) msg.value = lines.join('\n') + '\n\n我的需求（数量 / 预算 / 交期 / 是否需要定制 LOGO 或包装）：';
  var pre = doc.getElementById('formPrefill');
  if (pre) {
    pre.hidden = false;
    var showP = p.dealPrice != null ? p.dealPrice : p.price;
    pre.innerHTML = '正在咨询：<strong>' + p.name.replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }) + '</strong>（' + (showP == null ? '详询' : '¥' + showP) + '）· <a href="products.html" style="text-decoration:underline">返回产品中心</a>';
  }
})();
