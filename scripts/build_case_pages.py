#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
生成两个客户案例详情页（复用 cases.html 的头部/页脚）
    case-fude.html  ← 富德生命人寿（PPT 8-11 页）
    case-cuhk.html  ← 香港中文大学（深圳）（PPT 12-22 页，3 个子项目）
用法：$PY scripts/build_case_pages.py   （先运行 extract_cases.py 生成 cases.json 与图片）
"""
import json, os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
CASES = json.load(open(os.path.join(SITE, "assets", "data", "cases.json"), encoding="utf-8"))
TPL = open(os.path.join(SITE, "cases.html"), encoding="utf-8").read()
HEAD = TPL[:TPL.find("  <main>")]
# 模板（cases.html）<main> 之前不应有 page-hero；若存在则剔除，避免详情页顶部出现总览头图
HEAD = re.sub(r'\s*<section class="page-hero"[^>]*>.*?</section>', "", HEAD, flags=re.S)
TAIL = TPL[TPL.find("  </main>") + len("  </main>"):]
META = json.load(open(os.path.join(SITE, "assets", "data", "handbook_meta.json"), encoding="utf-8"))

PAGES = [("fude", "case-fude.html", "cuhk", "case-cuhk.html"), ("cuhk", "case-cuhk.html", "fude", "case-fude.html")]


def esc(s):
    return html.escape(s, quote=True)


def paras(text):
    parts = [p.strip() for p in (text or "").split("\n") if p.strip()]
    return "".join("<p>%s</p>" % esc(p) for p in parts)


def build(cid, page, other_id, other_page):
    c = CASES[cid]
    lead = c["desc"].split("\n")[0]
    facts = "".join('<div class="fact"><small>%s</small><b>%s</b></div>' % (esc(k), esc(v)) for k, v in c["facts"])
    secs = c["sections"]
    subnav = ""
    if len(secs) > 1:
        links = "".join('<a href="#%s"><b>%s</b>%s</a>' % (esc(s["key"]), esc(s["no"]), esc(s["title"])) for s in secs)
        subnav = '<nav class="case-subnav reveal" aria-label="案例分项导航">%s</nav>' % links
    blocks = ""
    for s in secs:
        figs = "".join(
            '<figure class="masonry__item"><a href="%s" target="_blank" rel="noopener" aria-label="查看大图"><img src="%s" alt="%s - %s" loading="lazy"></a></figure>'
            % (esc(img), esc(img), esc(c["title"]), esc(s["title"])) for img in s["images"])
        desc = '<div class="case-block__desc">%s</div>' % paras(s["desc"]) if s["desc"] else ""
        blocks += f'''
        <article class="case-block reveal" id="{esc(s['key'])}">
          <div class="case-block__head">
            <span class="case-block__no" aria-hidden="true">{esc(s['no'])}</span>
            <h2>{esc(s['title'])}</h2>
          </div>
          {desc}
          <div class="masonry">
            {figs}
          </div>
        </article>'''
    other = CASES[other_id]
    main = f'''  <main>
    <section class="case-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="面包屑">
          <a href="index.html">首页</a><span>/</span><a href="cases.html">客户案例</a><span>/</span><span aria-current="page">{esc(c['client'])}</span>
        </nav>
        <span class="case-hero__tag">{esc(c['tag'])}</span>
        <h1>{esc(c['title'])}</h1>
        <p class="case-hero__lead">{esc(lead)}</p>
      </div>
    </section>

    <div class="case-cover">
      <div class="container">
        <figure class="case-cover__fig">
          <img src="{esc(c['hero'])}" alt="{esc(c['title'])}" width="1600" height="900" fetchpriority="high">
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
          {paras(c['desc'])}
        </div>
        {subnav}
        {blocks}
      </div>
    </section>

    <section class="section section--tight-top">
      <div class="container">
        <div class="cta-band reveal">
          <div>
            <h3>想为您的企业定制同款礼赠方案？</h3>
            <p>告诉我们行业、预算与使用场景，顾问 1 对 1 输出整案策划与产品组合</p>
          </div>
          <a class="btn btn--gold" href="contact.html">立即咨询
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>
          </a>
        </div>
        <nav class="case-pager" aria-label="案例导航">
          <a class="case-pager__back" href="cases.html">← 返回全部案例</a>
          <a class="case-pager__next" href="{other_page}"><small>下一个案例</small><strong>{esc(other['title'])}</strong> →</a>
        </nav>
      </div>
    </section>
  </main>'''
    head = HEAD.replace("<title>客户案例 - 深圳市瑞呈礼品有限公司</title>", "<title>%s - 客户案例 - 深圳市瑞呈礼品有限公司</title>" % esc(c["title"]))
    head = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="%s">' % esc(c["title"] + "：" + c["desc"].split("\n")[0][:80]), head, count=1)
    # 去掉 head 里可能残留的旧内联；cases.html 无额外脚本，直接拼接
    out = head + main + TAIL
    with open(os.path.join(SITE, page), "w", encoding="utf-8") as f:
        f.write(out)
    print("built", page, len(out), "bytes")


for cid, page, oid, opage in PAGES:
    build(cid, page, oid, opage)
