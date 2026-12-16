#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
生成「新欧科 · 勿一」两个页面并接入全站入口：
  site/wuyi.html       产品中心 · 新欧科 · 勿一礼赠系列（复用 benyi.html 目录模板，数据 window.RC_WUYI）
  site/case-wuyi.html  客户案例 · 新欧科 · 勿一企业礼赠整案货盘（8 大系列图廊）
依赖：先跑 scripts/extract_wuyi.py
用法：$PY scripts/build_wuyi_pages.py
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
D = os.path.join(SITE, "assets", "data")
W = json.load(open(os.path.join(D, "wuyi.json"), encoding="utf-8"))
PRODUCTS = W["products"]
CATS = W["categories"]
_P = [p["dealPrice"] for p in PRODUCTS if p.get("dealPrice") is not None]
PMIN, PMAX = (round(min(_P)), round(max(_P))) if _P else (0, 0)


def esc(s):
    return html.escape(s or "", quote=True)


def money(v):
    return ("%g" % v) if v is not None else ""


# ------------------------------------------------------------------ wuyi.html
def build_catalog():
    t = open(os.path.join(SITE, "benyi.html"), encoding="utf-8").read()

    t = re.sub(r'<meta name="description" content="[^"]*">',
               '<meta name="description" content="%s">' % esc(
                   "新欧科 · 勿一企业礼赠系列：国风礼盒、节庆礼盒、商务套装、科技好礼、运动户外、毕业季入职礼等 8 大品类 %d 款组合礼盒，集采价 ¥%s 起，支持 LOGO 定制、专属包装与内容物调整。" % (len(PRODUCTS), money(PMIN))),
               t, count=1)
    t = t.replace("<title>2027 礼盒系列 - 深圳市瑞呈礼品有限公司</title>",
                  "<title>新欧科 · 勿一礼赠系列 - 深圳市瑞呈礼品有限公司</title>")

    # hero
    old_hero_start = t.find('<nav class="breadcrumb" aria-label="面包屑">')
    old_hero_end = t.find("</p>", old_hero_start)
    assert old_hero_start > 0 and old_hero_end > old_hero_start
    new_hero = '''<nav class="breadcrumb" aria-label="面包屑">
          <a href="index.html">首页</a><span>/</span><a href="products.html">产品中心</a><span>/</span><span aria-current="page">新欧科 · 勿一礼赠系列</span>
        </nav>
        <span class="eyebrow">WUYI GIFT COLLECTION</span>
        <h1>新欧科 · 勿一礼赠系列</h1>
        <p>8 大品类 318 款组合礼盒：国风礼盒、节庆礼盒、商务套装、科技好礼、运动户外、毕业季入职礼…… 从 见山 · 永丰源、巳巳如意、鲤跃龙门 到 智享未来、YOU CAN，按预算与场景快速选品，支持 LOGO 定制、专属包装与内容物调整'''
    t = t[:old_hero_start] + new_hero + t[old_hero_end:]

    t = t.replace('placeholder="搜索礼盒 / 系列，如：平安喜乐、焖壶、钛杯、二苏雅集"',
                  'placeholder="搜索礼盒 / 型号，如：见山、巳巳如意、咖啡、QY1018"')
    t = t.replace('<span id="catUpdated">当前货盘：新欧科</span>', '<span id="catUpdated">当前货盘：新欧科 · 勿一</span>')

    # 顶部入口条
    old_banner = re.search(r'\s*<div class="container">\s*<div class="hb-banner"[^>]*>.*?</div>\s*</div>\n', t, re.S)
    assert old_banner, "banner not found"
    new_banner = '''
    <div class="container">
      <div class="hb-banner" style="margin-top: 28px;">
        <span><strong>新欧科 · 勿一 2027 企业礼赠货盘</strong>：8 大品类 318 款，含 见山&福盈门 / 巳巳如意 / 高端国潮 / 智享科技 / 咖啡套装 / 运动套装 / 毕业季入职礼 等系列；点击卡片可查看配置、型号与集采价。</span>
        <span style="display: flex; gap: 10px; flex-wrap: wrap;">
          <a class="btn btn--line btn--sm" href="handbook.html">礼赠方案手册 122 款</a>
          <a class="btn btn--line btn--sm" href="benyi.html">2027 礼盒系列 25 款</a>
          <a class="btn btn--primary btn--sm" href="case-wuyi.html">查看系列案例</a>
        </span>
      </div>
    </div>

'''
    t = t[:old_banner.start()] + new_banner + t[old_banner.end():]

    # 底部说明
    t = re.sub(r'<p class="filter-note"[^>]*>.*?</p>',
               '<p class="filter-note" style="margin-top: 28px; text-align: center;">以上内容来自《勿一产品目录表（货盘）》Excel（自动提取）。集采价为集采参考价，市场价格为划线原价；LOGO 定制、专属包装、内容物调整可按预算另行配置，最终以报价单为准。</p>',
               t, count=1, flags=re.S)

    t = t.replace('<script src="assets/data/benyi.js"></script>\n  <script>window.RC_PRODUCTS = window.RC_BENYI;</script>',
                  '<script src="assets/data/wuyi.js"></script>\n  <script>window.RC_PRODUCTS = window.RC_WUYI;</script>')
    # 确保所有 benyi 链接/说明都被替换完整
    t = t.replace("assets/data/benyi.js", "assets/data/wuyi.js").replace("window.RC_BENYI", "window.RC_WUYI")
    t = t.replace("<body>", '<body class="page-wuyi">', 1)
    open(os.path.join(SITE, "wuyi.html"), "w", encoding="utf-8").write(t)
    print("built wuyi.html", len(t), "bytes")


# -------------------------------------------------------------- case-wuyi.html
def build_case():
    tpl = open(os.path.join(SITE, "cases.html"), encoding="utf-8").read()
    head = tpl[:tpl.find("  <main>")]
    head = re.sub(r'<section class="page-hero"[^>]*>.*?</section>', "", head, flags=re.S)
    tail = tpl[tpl.find("  </main>") + len("  </main>"):]
    title = "新欧科 · 勿一 · 企业礼赠整案货盘"
    desc = ("新欧科 · 勿一 2027 企业礼赠货盘：国风礼盒、节庆礼盒、商务套装、科技好礼、运动户外、毕业季入职礼、热销爆款与品牌联名 8 大品类 318 款组合礼盒，"
            "集采价 ¥%s 起，统一礼盒视觉与 LOGO / 包装定制，覆盖年会、节庆、商务答谢与员工福利全场景。" % money(PMIN))
    head = head.replace("<title>客户案例 - 深圳市瑞呈礼品有限公司</title>",
                        "<title>%s - 客户案例 - 深圳市瑞呈礼品有限公司</title>" % esc(title))
    head = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="%s">' % esc(desc[:120]), head, count=1)

    prices = [p["dealPrice"] for p in PRODUCTS if p.get("dealPrice") is not None]
    pmin = min(prices) if prices else 0
    pmax = max(prices) if prices else 0
    n_sheets = len({p["series"] for p in PRODUCTS})
    facts = [("8 大品类", "礼赠货盘"), ("318 款", "在售组合"), ("25 个", "细分主题系列"),
             ("¥%s 起" % money(PMIN), "集采价 · 最高 ¥%s" % money(PMAX)), ("2026-12", "货盘更新")]
    facts_html = "".join('<div class="fact"><small>%s</small><b>%s</b></div>' % (esc(a), esc(b)) for a, b in facts)

    subnav = "".join('<a href="#%s"><b>%s</b> <em style="font-style:normal;color:var(--muted);font-size:12px;">%d 款</em></a>'
                     % (esc(c["id"]), esc(c["name"]), c["count"]) for c in CATS)

    cos = {
        "wy-gf": "见山 · 永丰源联名、巳巳如意、鲤跃龙门、繁花系列、二苏雅集…… 以东方器物与礼盒语言呈现，适合春节、开年与高端商务答谢。",
        "wy-jq": "2025 中秋、乐享好运、好运熊起、岁岁皆甜、喜汽洋洋、月来越好、烟火派对…… 按节庆主题成套搭配，节点礼赠一步到位。",
        "wy-sw": "经典商务套装、咖啡套装、拼筑未来…… 不锈钢杯壶、皮具、雨伞、办公文具组合，预算从百元内到数百元可选。",
        "wy-kj": "智享未来 1.0 / 2.0：与飞利浦、SKG 等品牌联名的科技好礼组合，数码与小家电兼顾实用与品质感。",
        "wy-yd": "YOU CAN 运动套装、KeepMoving、奇迹绽放：运动服饰、水杯与户外周边组合，适合年会、团建与年轻团队。",
        "wy-by": "毕业季与入职礼专属组合：笔记本、徽章、帆布袋、杯壶，支持院校 / 企业 IP 定制。",
        "wy-rs": "时尚热销系列：小预算、高出彩的组合礼盒，适合批量派发、活动伴手礼与会务礼赠。",
        "wy-lm": "勿一品牌联名专区：与永丰源、SKG、飞利浦、朱炳仁铜等品牌联名款，可按预算自由挑选组合。",
    }

    blocks = ""
    for i, c in enumerate(CATS):
        prods = [p for p in PRODUCTS if p["category"] == c["id"]]
        # 均匀抽样最多 12 张
        n = min(12, len(prods))
        step = max(1, len(prods) // n)
        picks = [prods[min(len(prods) - 1, j * step)] for j in range(n)]
        series = []
        for p in prods:
            if p["series"] not in series:
                series.append(p["series"])
        figs = ""
        for p in picks:
            price = ""
            if p.get("dealPrice") is not None:
                price = "¥%s" % money(p["dealPrice"])
                if p.get("price") and p["price"] > p["dealPrice"]:
                    price += "<s>¥%s</s>" % money(p["price"])
            figs += ('<figure class="masonry__item"><a href="%s" aria-label="%s">'
                     '<img src="%s" alt="%s" loading="lazy"></a>'
                     '<figcaption><b>%s</b><span>%s</span></figcaption></figure>'
                     % (esc(p["img"]), esc(p["name"] + " · " + p["series"]), esc(p["img"]), esc(p["name"]),
                        (p["name"] if len(p["name"]) <= 24 else p["name"][:23] + "…"), price))
        blocks += f'''
        <article class="case-block reveal" id="{esc(c['id'])}">
          <div class="case-block__head">
            <span class="case-block__no" aria-hidden="true">{i + 1:02d}</span>
            <h2>{esc(c['name'])}<span class="case-block__count">共 {c['count']} 款</span></h2>
          </div>
          <div class="case-block__desc">
            <p>{esc(cos.get(c['id'], ''))}</p>
            <p style="color:var(--muted);font-size:13.5px;">细分主题：{esc(' / '.join(series))}　·　<a class="text-link" href="wuyi.html?cat={esc(c['id'])}">查看「{esc(c['name'])}」全部 {c['count']} 款 →</a></p>
          </div>
          <div class="masonry">
            {figs}
          </div>
        </article>'''

    main = f'''  <main>
    <section class="case-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="面包屑">
          <a href="index.html">首页</a><span>/</span><a href="cases.html">客户案例</a><span>/</span><span aria-current="page">新欧科 · 勿一</span>
        </nav>
        <span class="case-hero__tag">品牌货盘 · 8 大品类 318 款</span>
        <h1>{esc(title)}</h1>
        <p class="case-hero__lead">{esc(desc)}</p>
      </div>
    </section>

    <div class="case-cover">
      <div class="container">
        <figure class="case-cover__fig">
          <img src="assets/cases/wuyi/hero-wy-jq.webp" alt="{esc(title)}" width="1600" height="899" fetchpriority="high">
        </figure>
      </div>
    </div>

    <section class="section case-body">
      <div class="container">
        <div class="case-facts reveal">
          {facts_html}
        </div>

        <div class="case-intro reveal">
          <span class="section-head__en">Collection Overview</span>
          <h2>货盘概览</h2>
          <p>新欧科 · 勿一 企业礼赠货盘覆盖 8 大品类、{n_sheets} 个细分主题系列，共 318 款组合礼盒。每一款都配好礼盒、内衬与手提袋，可直接作为成品礼赠，也可按企业需求替换内容物、加印 LOGO、定制腰封与画心。</p>
          <p>价格区间 ¥{money(round(pmin))} – ¥{money(round(pmax))}（集采价，含税），可在 <a class="text-link" href="wuyi.html">新欧科 · 勿一礼赠系列产品页</a> 按品类筛选、搜索型号（QY 开头）并直接询价；页面展示的配置清单、型号与图样均来自品牌方最新货盘表。</p>
        </div>
        <nav class="case-subnav reveal" aria-label="品类导航">{subnav}</nav>
        {blocks}
      </div>
    </section>

    <section class="section section--tight-top">
      <div class="container">
        <div class="cta-band reveal">
          <div>
            <h3>想用 新欧科 · 勿一 货盘做年度礼赠方案？</h3>
            <p>告诉我们预算、数量与使用场景，顾问按品类输出 2–3 套组合建议与打样排期</p>
          </div>
          <a class="btn btn--gold" href="contact.html">立即咨询
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>
          </a>
        </div>
        <nav class="case-pager" aria-label="案例导航">
          <a class="case-pager__back" href="cases.html">← 返回全部案例</a>
          <a class="case-pager__next" href="wuyi.html"><small>查看全部产品</small><strong>新欧科 · 勿一礼赠系列 · 318 款</strong> →</a>
        </nav>
      </div>
    </section>
  </main>'''
    out = os.path.join(SITE, "case-wuyi.html")
    open(out, "w", encoding="utf-8").write(head + main + tail)
    print("built case-wuyi.html", len(head + main + tail), "bytes")


# ------------------------------------------------------------- 全站入口链接
def wire_links():
    # 1) cases.html：新增案例条目 + 顶部说明
    p = os.path.join(SITE, "cases.html")
    t = open(p, encoding="utf-8").read()
    if 'id="case-wuyi"' not in t:
        entry = '''
        <article class="case-detail reveal" id="case-wuyi">
          <div class="case-detail__media">
            <img src="assets/cases/wuyi/hero-wy-jq.webp" alt="新欧科 · 勿一 · 企业礼赠整案货盘" loading="lazy" width="1200" height="675">
            <span class="case-detail__media-count">案例详情 · 8 大品类 · 318 款</span>
          </div>
          <div class="case-detail__body">
            <span class="case-detail__tag">品牌货盘 · 企业礼赠</span>
            <h2>新欧科 · 勿一 · 企业礼赠整案货盘</h2>
            <p>覆盖国风礼盒、节庆礼盒、商务套装、科技好礼、运动户外、毕业季入职礼、热销爆款与品牌联名 8 大品类，共 318 款组合礼盒，集采价 ¥35 起。每款均配好礼盒、内衬与手提袋，可按企业需求替换内容物、加印 LOGO 与定制腰封画心，适用于年会、节庆、商务答谢与员工福利全场景。</p>
            <div class="case-detail__meta"><a href="case-wuyi.html#wy-gf">国风礼盒 · 68 款</a><a href="case-wuyi.html#wy-jq">节庆礼盒 · 39 款</a><a href="case-wuyi.html#wy-sw">商务套装 · 99 款</a><a href="case-wuyi.html#wy-kj">科技好礼 · 19 款</a><a href="case-wuyi.html#wy-yd">运动户外 · 42 款</a></div>
            <a class="btn btn--primary btn--sm" href="case-wuyi.html">查看案例详情
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>
            </a>
          </div>
        </article>'''
        anchor = '      </div>\n    </section>\n\n    <section class="section section--tight-top">'
        assert anchor in t
        t = t.replace(anchor, entry + '\n' + anchor, 1)
    t = t.replace("以及 2027 新欧科国风礼盒系列，点击进入查看完整方案与产品展示。",
                  "2027 新欧科国风礼盒系列，以及 新欧科 · 勿一 8 大品类 318 款企业礼赠货盘，点击进入查看完整方案与产品展示。")
    open(p, "w", encoding="utf-8").write(t)

    # 2) products.html 横幅增加入口
    p = os.path.join(SITE, "products.html")
    t = open(p, encoding="utf-8").read()
    if 'href="wuyi.html"' not in t:
        old = '<a class="btn btn--line btn--sm" href="benyi.html">2027 礼盒系列 25 款</a>'
        assert old in t
        t = t.replace(old, old + '\n            <a class="btn btn--line btn--sm" href="wuyi.html">新欧科 · 勿一 318 款</a>', 1)
    open(p, "w", encoding="utf-8").write(t)

    # 3) handbook.html 横幅增加入口
    p = os.path.join(SITE, "handbook.html")
    t = open(p, encoding="utf-8").read()
    if 'href="wuyi.html"' not in t:
        old = '<a class="btn btn--primary btn--sm" href="benyi.html">查看 2027 礼盒</a>'
        assert old in t
        t = t.replace(old, old + '\n        <a class="btn btn--line btn--sm" href="wuyi.html">新欧科 · 勿一 318 款</a>', 1)
    open(p, "w", encoding="utf-8").write(t)

    # 4) 所有页面：下拉菜单 / 页脚 在 benyi 链接后加一条
    n = 0
    for f in sorted(os.listdir(SITE)):
        if not f.endswith(".html"):
            continue
        p = os.path.join(SITE, f)
        t = open(p, encoding="utf-8").read()
        if f in ("wuyi.html", "case-wuyi.html"):
            continue
        o = t
        if 'href="wuyi.html"' not in t:
            t = t.replace('<li><a href="benyi.html">2027 礼盒系列</a></li>',
                          '<li><a href="benyi.html">2027 礼盒系列</a></li>\n            <li><a href="wuyi.html">新欧科 · 勿一礼赠系列</a></li>')
        if t != o:
            open(p, "w", encoding="utf-8").write(t)
            n += 1
    print("link wiring:", n, "pages updated")


if __name__ == "__main__":
    build_catalog()
    build_case()
    wire_links()
