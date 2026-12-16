/* ==========================================================================
   深圳市瑞呈礼品有限公司 · 站点运行时配置（site.js）
   --------------------------------------------------------------------------
   读取 window.RC_SITE（由 site/assets/data/site.js 提供，管理后台 /admin/ 维护）：
     1. theme         → 写入 :root 的 CSS 变量（--red / --gold / --bg ...）
     2. sections      → 首页 [data-section] 板块：显示/隐藏、排序(order)、背景色
     3. texts         → [data-k] 文案覆盖（innerHTML）
     4. hiddenProducts→ 商品隐藏（供 main.js 过滤）
     5. customSections→ 自定义区域（标题/正文/图片/图片墙/行动号召）
   纯原生 ES5，无依赖。必须在 main.js 之前加载。
   ========================================================================== */
(function () {
  var S = window.RC_SITE || {};
  var d = document;
  var root = d.documentElement;

  /* ---- 1. 主题色 ---- */
  if (S.theme) {
    for (var k in S.theme) {
      if (S.theme.hasOwnProperty(k) && /^[a-z0-9-]+$/i.test(k) && S.theme[k]) {
        root.style.setProperty('--' + k, String(S.theme[k]));
      }
    }
  }

  /* ---- 2. 商品隐藏清单（main.js 读取） ---- */
  window.RC_HIDE = (S.hiddenProducts && S.hiddenProducts.length) ? S.hiddenProducts.slice() : [];

  /* ---- 1b. 全站字体（可视化编辑的「全站字体」） ---- */
  if (S.font) root.setAttribute('data-rce-font', String(S.font).replace(/[^a-z]/g, ''));

  /* ---- 4b. 板块内子项隐藏（可视化编辑删除的卡片 / logo / 步骤等） ---- */
  var ITEM_SEL = { partners: '.brandwall__item', products: '.p-card', process: '.step', advantages: '.adv-card', cases: '.case-card', news: '.news-card' };
  var HI = S.hiddenItems || {};

  /* ---- 5. 自定义区域（仅含首页板块的页面） ---- */
  var main = d.querySelector('main');
  var hasSections = main && main.querySelector('section[data-section]');
  if (hasSections) {
    main.style.display = 'flex';
    main.style.flexDirection = 'column';

    // 2. 板块显示 / 排序 / 背景色
    var secs = S.sections || [];
    var nodes = main.querySelectorAll('section[data-section]');
    var map = {};
    for (var i = 0; i < nodes.length; i++) map[nodes[i].getAttribute('data-section')] = nodes[i];
    for (var j = 0; j < secs.length; j++) {
      var cfg = secs[j];
      var el = map[cfg.id];
      if (!el) continue;
      if (cfg.visible === false) {
        el.style.display = 'none';
        continue;
      }
      if (cfg.order != null) el.style.order = String(cfg.order);
      if (cfg.bg) el.style.background = cfg.bg;
      if (cfg.textColor) el.style.color = cfg.textColor;
      el.style.zoom = cfg.fontSize ? String(cfg.fontSize) : '';
      if (cfg.fontFamily) el.setAttribute('data-rce-font', cfg.fontFamily); else el.removeAttribute('data-rce-font');
    }

    // 4b. 隐藏子项
    for (var vs in ITEM_SEL) {
      if (!ITEM_SEL.hasOwnProperty(vs) || !HI[vs] || !HI[vs].length) continue;
      var vsEl = map[vs]; if (!vsEl) continue;
      var its = vsEl.querySelectorAll(ITEM_SEL[vs]);
      for (var vi = 0; vi < its.length; vi++) {
        if (HI[vs].indexOf(vi) >= 0) its[vi].style.display = 'none';
      }
    }

    // 4c. 图片替换（imageOverrides: "sectionId:imgIndex" → 新地址）
    var IMG = S.imageOverrides || {};
    for (var ik in IMG) {
      if (!IMG.hasOwnProperty(ik) || !IMG[ik]) continue;
      var ip = String(ik).split(':'), isec = map[ip[0]];
      if (!isec) continue;
      var imgs = isec.querySelectorAll('img'), iel = imgs[+ip[1]];
      if (iel) iel.src = IMG[ik];
    }

    // 5. 追加自定义区域
    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function safeUrl(u) {
      u = String(u || '').trim();
      if (!u) return '';
      if (/^(javascript|data|vbscript):/i.test(u)) return '';
      return u;
    }
    var customs = S.customSections || [];
    for (var c = 0; c < customs.length; c++) {
      var cs = customs[c];
      if (!cs || cs.visible === false) continue;
      var layout = cs.layout || 'text';
      var style = 'order:' + (cs.order != null ? Number(cs.order) : 500) + ';';
      if (cs.bg) style += 'background:' + String(cs.bg).replace(/[;{}<>]/g, '') + ';';
      var head = '';
      if (cs.title || cs.en || cs.desc) {
        head = '<div class="section-head">' +
          (cs.en ? '<span class="section-head__en">' + esc(cs.en) + '</span>' : '') +
          (cs.title ? '<h2>' + esc(cs.title) + '</h2>' : '') +
          '<div class="section-head__line"></div>' +
          (cs.desc ? '<p class="section-head__desc">' + esc(cs.desc) + '</p>' : '') +
          '</div>';
      }
      var inner = '';
      var img = safeUrl(cs.image);
      var btn = cs.btnText ? '<div class="csec__foot"><a class="btn btn--primary" href="' + esc(safeUrl(cs.btnUrl) || '#') + '">' + esc(cs.btnText) + '</a></div>' : '';

      if (layout === 'cta') {
        inner = '<div class="cta-band">' +
          '<div><h3>' + esc(cs.title || '') + '</h3>' + (cs.desc ? '<p>' + esc(cs.desc) + '</p>' : '') + '</div>' +
          (cs.btnText ? '<a class="btn btn--gold" href="' + esc(safeUrl(cs.btnUrl) || '#') + '">' + esc(cs.btnText) + '</a>' : '') +
          '</div>';
      } else {
        inner = head;
        if (layout === 'media' && img) {
          inner += '<figure class="csec__media"><img src="' + esc(img) + '" alt="' + esc(cs.title || '') + '" loading="lazy"></figure>';
        }
        if (layout === 'gallery') {
          var imgs = cs.images || [];
          if (typeof imgs === 'string') imgs = imgs.split(/[\n,]+/);
          var g = '';
          for (var gi = 0; gi < imgs.length; gi++) {
            var iu = safeUrl(imgs[gi]);
            if (iu) g += '<img src="' + esc(iu) + '" alt="' + esc(cs.title || '') + '" loading="lazy">';
          }
          inner += '<div class="csec__gallery">' + g + '</div>';
        }
        if (cs.body) inner += '<div class="csec__body">' + cs.body + '</div>';
        if (layout !== 'cta' && layout !== 'gallery') inner += btn;
        else inner += btn;
      }
      var sec = d.createElement('section');
      sec.className = 'section csec csec--' + layout.replace(/[^a-z]/g, '');
      sec.setAttribute('data-custom', cs.id || ('c' + c));
      sec.setAttribute('style', style);
      sec.innerHTML = '<div class="container">' + inner + '</div>';
      main.appendChild(sec);
    }
  }

  /* ---- 6. 元素级覆盖（导航栏 / 页脚 / 任意元素：文字 / 字体 / 字号 / 颜色 / 链接 / 图片） ---- */
  (function () {
    var EO = S.elOverrides || {};
    var pth = location.pathname.split('/').pop() || '';
    var pk = (pth === 'index.html' || pth === '') ? '' : pth;
    var merged = {}, g = EO['_global'] || {}, pg = EO[pk] || {}, k;
    for (k in g) if (g.hasOwnProperty(k)) merged[k] = g[k];
    for (k in pg) if (pg.hasOwnProperty(k)) merged[k] = pg[k];
    var FONTS = {
      sans: '"PingFang SC","HarmonyOS Sans SC","MiSans","Microsoft YaHei","Noto Sans SC",Arial,sans-serif',
      serif: '"Songti SC","STSong","Noto Serif SC","Source Han Serif SC","SimSun",Georgia,serif',
      kai: '"Kaiti SC","STKaiti","KaiTi","FangSong",serif',
      round: '"Yuanti SC","YouYuan","Quicksand","PingFang SC",sans-serif'
    };
    for (var sel in merged) {
      if (!merged.hasOwnProperty(sel)) continue;
      var v = merged[sel]; if (!v) continue;
      var el; try { el = d.querySelector(sel); } catch (e) { continue; }
      if (!el) continue;
      if (v.fontFamily && FONTS[v.fontFamily]) el.style.setProperty('font-family', FONTS[v.fontFamily], 'important');
      if (v.fontSize) el.style.setProperty('font-size', v.fontSize + 'px', 'important');
      if (v.color) el.style.setProperty('color', v.color, 'important');
      if (v.bg) el.style.setProperty('background', v.bg, 'important');
      if (v.href != null && el.tagName === 'A') el.setAttribute('href', v.href);
      if (v.src != null && el.tagName === 'IMG') el.setAttribute('src', v.src);
      if (typeof v.text === 'string' && !el.hasAttribute('data-k') && !el.querySelector('*')) el.textContent = v.text;
    }
  })();

  /* ---- 3. 文案覆盖 ---- */
  var T = S.texts || {};
  for (var key in T) {
    if (!T.hasOwnProperty(key)) continue;
    var t = d.querySelector('[data-k="' + key + '"]');
    if (t && typeof T[key] === 'string') t.innerHTML = T[key];
  }
})();
