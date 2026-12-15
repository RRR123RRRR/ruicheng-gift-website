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
