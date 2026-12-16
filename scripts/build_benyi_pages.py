#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
生成「本一物 2027 新欧科礼盒」两个页面：
  site/benyi.html       产品中心 · 2027 礼盒系列（复用 handbook.html 模板，数据 window.RC_BENYI）
  site/case-benyi.html  客户案例 · 2027 新欧科本一物国风礼盒系列（4 大系列图廊，带名称与价格图注）
依赖：先跑 scripts/extract_benyi.py 生成 benyi.json / benyi_cases.json / 图片
用法：$PY scripts/build_benyi_pages.py
"""
import json, os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
D = os.path.join(SITE, "assets", "data")
BENYI = json.load(open(os.path.join(D, "benyi.json"), encoding="utf-8"))
BC = json.load(open(os.path.join(D, "benyi_cases.json"), encoding="utf-8"))


def esc(s):
    return html.escape(s or "", quote=True)


def paras(text):
    return "".join("<p>%s</p>" % esc(t.strip()) for t in (text or "").split("\n") if t.strip())


# ------------------------------------------------------------------ benyi.html
def build_benyi():
    tpl = open(os.path.join(SITE, "handbook.html"), encoding="utf-8").read()
    # 去掉模板里可能已有的入口条（handbook.html 自己也有一个 hb-banner），避免重复
    tpl = re.sub(r'\s*<div class="container">\s*<div class="hb-banner"[^>]*>.*?</div>\s*</div>\n', "\n", tpl, count=1, flags=re.S)
    t = tpl
    t = re.sub(r'<meta name="description" content="[^"]*">',
               '<meta name="description" content="%s">' % esc(
                   "2027 新欧科 · 本一物礼盒系列：平安喜乐、羊羊得亿、梅兰芳钛杯与星澈钛葫芦、二苏雅集线香商务礼，4 大系列 25 款国风礼盒，团购价 ¥143 起，支持内容物定制、画心腰封与 LOGO 定制。"),
               t, count=1)
    t = t.replace("<title>礼赠方案 · 瑞呈礼产品手册 - 深圳市瑞呈礼品有限公司</title>",
                  "<title>2027 礼盒系列 · 本一物 - 深圳市瑞呈礼品有限公司</title>")
    old_hero = '''        <nav class="breadcrumb" aria-label="面包屑">
          <a href="index.html">首页</a><span>/</span><span aria-current="page">礼赠方案</span>
        </nav>
        <span class="eyebrow">GIFT COLLECTION</span>
        <h1>礼赠方案 · 瑞呈礼产品手册</h1>
        <p>节庆礼盒、商务伴手礼、办公用品、保险行销、高校文创、员工福利…… 122 款瑞呈礼自研礼赠方案，支持 LOGO 定制、专属包装与组合搭配。</p>'''
    new_hero = '''        <nav class="breadcrumb" aria-label="面包屑">
          <a href="index.html">首页</a><span>/</span><a href="products.html">产品中心</a><span>/</span><span aria-current="page">2027 本一物礼盒</span>
        </nav>
        <span class="eyebrow">2027 NEW COLLECTION</span>
        <h1>2027 礼盒系列 · 本一物</h1>
        <p>新欧科 · 本一物 2027 国风礼盒：平安喜乐、羊羊得亿、梅兰芳钛杯与星澈钛葫芦、二苏雅集线香商务礼—— 4 大系列 25 款，团购价 ¥143 起，支持内容物定制、画心 / 腰封与 LOGO 定制。</p>'''
    assert old_hero in t
    t = t.replace(old_hero, new_hero)
    t = t.replace('placeholder="搜索方案 / 产品，如：开门红、保温杯、GX-001、国风"',
                  'placeholder="搜索礼盒 / 系列，如：平安喜乐、焖壶、钛杯、二苏雅集"')
    t = t.replace('<span id="catUpdated">当前货盘：富安娜家纺</span>', '<span id="catUpdated">当前货盘：新欧科 · 本一物</span>')
    # 顶部入口条
    banner = '''    <div class="container">
      <div class="hb-banner" style="margin-top: 28px;">
        <span><strong>2027 新欧科 · 本一物礼盒系列</strong>：平安喜乐 / 羊羊得亿 / 梅兰芳钛杯星澈 / 二苏雅集，25 款整盒方案；点击卡片可查看礼盒配置、尺寸与团购价。</span>
        <span style="display: flex; gap: 10px; flex-wrap: wrap;">
          <a class="btn btn--line btn--sm" href="handbook.html">礼赠方案手册 122 款</a>
          <a class="btn btn--line btn--sm" href="products.html">全站货盘</a>
          <a class="btn btn--primary btn--sm" href="case-benyi.html">查看系列案例</a>
        </span>
      </div>
    </div>

'''
    t = t.replace('    <section class="section catalog">', banner + '    <section class="section catalog">', 1)
    # 底部说明
    t = re.sub(r'<p class="filter-note"[^>]*>.*?</p>',
               '<p class="filter-note" style="margin-top: 28px; text-align: center;">以上内容来自《本一物 2027 新欧科礼盒系列》4 份产品 PPT（自动提取）。团购价 / 集采价为企业集采参考价，全国统一零售价（或销售价）为划线原价；LOGO 定制、专属画心 / 腰封与内容物调整可按预算另行配置。</p>',
               t, count=1, flags=re.S)
    # 数据脚本
    t = t.replace('<script src="assets/data/handbook.js"></script>\n  <script>window.RC_PRODUCTS = window.RC_HANDBOOK;</script>',
                  '<script src="assets/data/benyi.js"></script>\n  <script>window.RC_PRODUCTS = window.RC_BENYI;</script>')
    # 页脚加链接
    if '<li><a href="benyi.html">2027 本一物礼盒</a></li>' not in t:
        t = t.replace('<li><a href="handbook.html">礼赠方案手册</a></li>',
                      '<li><a href="handbook.html">礼赠方案手册</a></li>\n            <li><a href="benyi.html">2027 本一物礼盒</a></li>', 1)
    out = os.path.join(SITE, "benyi.html")
    open(out, "w", encoding="utf-8").write(t)
    print("built benyi.html", len(t), "bytes")


# -------------------------------------------------------------- case-benyi.html
def build_case():
    tpl = open(os.path.join(SITE, "cases.html"), encoding="utf-8").read()
    head = tpl[:tpl.find("  <main>")]
    head = re.sub(r'<section class="page-hero"[^>]*>.*?</section>', "", head, flags=re.S)
    tail = tpl[tpl.find("  </main>") + len("  </main>"):]
    head = head.replace("<title>客户案例 - 深圳市瑞呈礼品有限公司</title>",
                        "<title>%s - 客户案例 - 深圳市瑞呈礼品有限公司</title>" % esc(BC["title"]))
    head = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="%s">' % esc(BC["title"] + "：" + BC["desc"][:70]), head, count=1)

    facts = "".join('<div class="fact"><small>%s</small><b>%s</b></div>' % (esc(k), esc(v)) for k, v in BC["facts"])
    subnav = "".join('<a href="#%s"><b>%s</b>%s <em style="font-style:normal;color:var(--muted);font-size:12px;">%d 款</em></a>'
                     % (esc(s["key"]), esc(s["no"]), esc(s["title"].replace("系列", "")), len(s["images"])) for s in BC["sections"])
    caps = {p["id"].split("-")[-1]: p for p in BENYI["products"]}
    secs_html = ""
    for ci, c in enumerate(BC["cases"]):
        s = BC["sections"][ci]
        figs = ""
        for i, g in enumerate(c["images"]):
            nm = esc(g["name"])
            price = ""
            if g.get("deal"):
                price = "¥%d" % g["deal"] + ("<s>¥%d</s>" % g["orig"] if g.get("orig") and g["orig"] > g["deal"] else "")
            figs += ('<figure class="masonry__item"><a href="%s" target="_blank" rel="noopener" aria-label="查看大图">'
                     '<img src="%s" alt="%s" loading="lazy"></a>'
                     '<figcaption><b>%s</b><span>%s</span></figcaption></figure>'
                     % (esc(g["src"]), esc(g["src"]), nm, nm, price))
        secs_html += f'''
        <article class="case-block reveal" id="{esc(s['key'])}">
          <div class="case-block__head">
            <span class="case-block__no" aria-hidden="true">{esc(s['no'])}</span>
            <h2>{esc(c['title'])}<span class="case-block__count">共 {c['count']} 款</span></h2>
          </div>
          <div class="case-block__desc"><p>{esc(c['intro'])}</p></div>
          <div class="masonry">
            {figs}
          </div>
        </article>'''

    main = f'''  <main>
    <section class="case-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="面包屑">
          <a href="index.html">首页</a><span>/</span><a href="cases.html">客户案例</a><span>/</span><span aria-current="page">{esc(BC['client'])}</span>
        </nav>
        <span class="case-hero__tag">{esc(BC['tag'])}</span>
        <h1>{esc(BC['title'])}</h1>
        <p class="case-hero__lead">{esc(BC['desc'])}</p>
      </div>
    </section>

    <div class="case-cover">
      <div class="container">
        <figure class="case-cover__fig">
          <img src="assets/cases/benyi/hero-ti.webp" alt="{esc(BC['title'])}" width="1600" height="900" fetchpriority="high">
        </figure>
      </div>
    </div>

    <section class="section case-body">
      <div class="container">
        <div class="case-facts reveal">
          {facts}
        </div>

        <div class="case-intro reveal">
          <span class="section-head__en">Project Overview</span>
          <h2>项目概览</h2>
          <p>{esc(BC['desc'])}</p>
          <p>全套礼盒统一国风视觉：平安喜乐以画心 + 吉祥纹样贯穿，羊羊得亿以「吉羊纳福」为礼盒主题配实木画框与腰封，梅兰芳钛杯以书法礼盒呈现器物之美，二苏雅集把书法画框做成可独立陈列的「礼毕留物」。<a class="text-link" href="benyi.html">查看 25 款礼盒报价 →</a></p>
        </div>
        <nav class="case-subnav reveal" aria-label="系列导航">{subnav}</nav>
        {secs_html}
      </div>
    </section>

    <section class="section section--tight-top">
      <div class="container">
        <div class="cta-band reveal">
          <div>
            <h3>想用 2027 新欧科礼盒做年度礼赠方案？</h3>
            <p>告诉我们预算与数量，顾问按系列输出组合建议、画心 / 腰封定制与打样排期</p>
          </div>
          <a class="btn btn--gold" href="contact.html">立即咨询
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>
          </a>
        </div>
        <nav class="case-pager" aria-label="案例导航">
          <a class="case-pager__back" href="cases.html">← 返回全部案例</a>
          <a class="case-pager__next" href="case-fude.html"><small>下一个案例</small><strong>富德生命人寿 · 健康生命美好生活随手礼</strong> →</a>
        </nav>
      </div>
    </section>
  </main>'''
    out = os.path.join(SITE, "case-benyi.html")
    open(out, "w", encoding="utf-8").write(head + main + tail)
    print("built case-benyi.html", len(head + main + tail), "bytes")


if __name__ == "__main__":
    build_benyi()
    build_case()
