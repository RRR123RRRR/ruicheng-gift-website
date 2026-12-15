#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
客户案例详情页图片 + 文案提取（瑞呈礼品产品手册 PPT）
  - 富德生命人寿：幻灯片 8-11 页（封面/大图/品牌规划/成品展示）
  - 香港中文大学（深圳）：幻灯片 12-22 页（APEC 会议随手礼 13-18、胸针套装 19-20、第八书院 21-22）
用法：$PY scripts/extract_cases.py
输出：
    site/assets/cases/<case>/<slide>-<n>.webp  （主图 ≤1600px q82，其它 ≤1100px q80，高品质压缩）
    site/assets/data/cases.json                （结构：hero / facts / sections[{key,title,desc,images[]}]）
"""
import hashlib, io, json, os, re, sys, time
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
CASES_DIR = os.path.join(SITE, "assets", "cases")
DATA_DIR = os.path.join(SITE, "assets", "data")
DEFAULT_PPTX = r"C:\Users\admin\Desktop\采购\采购成本表\12月销售表\瑞呈礼品产品手册202612 14.pptx"

CASES = [
    {
        "id": "fude", "prefix": "case-fude", "client": "富德生命人寿", "tag": "保险 · 客户礼赠",
        "title": "富德生命人寿 · 健康生命美好生活随手礼",
        "hero_slide": 9,
        "slides": range(8, 12),
        "desc_slides": [11],
        "facts": [("客户", "富德生命人寿"), ("服务内容", "整案策划 · 视觉设计 · 产品组合"), ("覆盖品类", "厨房厨具 / 家居家纺 / 日用消耗 / 服饰伞具"), ("应用场景", "客户维护 · 线下沙龙 · 节日慰问")],
        "sections": [
            {"key": "plan", "no": "01", "title": "品牌视觉规划", "slides": [10], "desc_slides": []},
            {"key": "gifts", "no": "02", "title": "礼赠组合与成品展示", "slides": [11], "desc_slides": []},
        ],
    },
    {
        "id": "cuhk", "prefix": "case-cuhk", "client": "香港中文大学（深圳）", "tag": "高校 · 文创定制",
        "title": "香港中文大学（深圳）· 校园文创与会议礼赠整案",
        "hero_slide": 13,
        "slides": range(12, 23),
        "desc_slides": [],
        "desc": "围绕香港中文大学（深圳）校园地标、书院文化与学术活动，从会议伴手礼、纪念徽章到书院 IP 周边，形成统一视觉的校园文创产品体系，把院校精神融入日常使用场景。",
        "facts": [("客户", "香港中文大学（深圳）"), ("服务内容", "会议伴手礼 · 徽章文创 · 书院 IP 周边"), ("项目单元", "APEC 大学论坛 / 港中深胸针 / 第八书院"), ("应用场景", "国际论坛 · 校庆纪念 · 书院活动")],
        "sections": [
            {"key": "apec", "no": "01", "title": "APEC 大学论坛会议随手礼", "slides": list(range(13, 19)), "desc_slides": [14, 18], "hero_slide": 13},
            {"key": "pin", "no": "02", "title": "港中深胸针套装", "slides": [19, 20], "desc_slides": [19, 20], "hero_slide": 19},
            {"key": "8th", "no": "03", "title": "第八书院文创周边", "slides": list(range(21, 23)), "desc_slides": [22], "hero_slide": 21},
        ],
    },
]


def walk(shapes):
    for sh in shapes:
        if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
            for s2 in walk(sh.shapes):
                yield s2
        else:
            yield sh


def clean(t):
    return re.sub(r"\s+", " ", (t or "").replace("\r", " ")).strip()


def long_texts(slides_tx, min_len=40, max_out=3):
    out = []
    for tx in slides_tx:
        cand = sorted([t for t in tx if len(t) >= min_len and "A Choice" not in t and re.search(r"[\u4e00-\u9fff]", t)], key=len, reverse=True)
        if cand:
            t = cand[0]
            if all(t[:30] != o[:30] for o in out) and "BRAND COMPREHENSIVE" not in t:
                out.append(t)
        if len(out) >= max_out:
            break
    return out


def main():
    pptx = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_PPTX
    t0 = time.time()
    prs = Presentation(pptx)
    slides = list(prs.slides)
    os.makedirs(CASES_DIR, exist_ok=True)
    os.makedirs(DATA_DIR, exist_ok=True)
    result, summary = {}, []

    for cfg in CASES:
        cid = cfg["id"]
        out_dir = os.path.join(CASES_DIR, cid)
        os.makedirs(out_dir, exist_ok=True)
        for f in os.listdir(out_dir):
            if f.endswith(".webp"):
                os.remove(os.path.join(out_dir, f))

        # 文本
        slide_tx = {}
        for sn in cfg["slides"]:
            slide_tx[sn] = [clean(sh.text_frame.text) for sh in walk(slides[sn - 1].shapes) if sh.has_text_frame and clean(sh.text_frame.text)]

        seen_hash = set()

        def extract_slide(sn, max_px, quality, hero=False):
            """提取某页的合格图片，返回相对路径列表"""
            s = slides[sn - 1]
            paths = []
            n = 0
            for sh in walk(s.shapes):
                if sh.shape_type != MSO_SHAPE_TYPE.PICTURE:
                    continue
                w_in, h_in = (sh.width or 0) / 914400, (sh.height or 0) / 914400
                area = w_in * h_in
                ratio = (w_in / h_in) if h_in else 0
                if hero:
                    ok = w_in >= 10 and area >= 60
                else:
                    ok = area >= 2.2 and min(w_in, h_in) >= 1.3 and 0.45 <= ratio <= 2.25
                if not ok:
                    continue
                try:
                    blob = sh.image.blob
                except Exception:
                    continue
                hsh = hashlib.md5(blob).hexdigest()
                if hsh in seen_hash:
                    continue
                seen_hash.add(hsh)
                n += 1
                im = Image.open(io.BytesIO(blob))
                if im.mode in ("RGBA", "LA", "P"):
                    bg = Image.new("RGB", im.size, (255, 255, 255))
                    p = im.convert("RGBA"); bg.paste(p, mask=p.split()[-1]); im = bg
                else:
                    im = im.convert("RGB")
                if max(im.size) > max_px:
                    im.thumbnail((max_px, max_px), Image.LANCZOS)
                fn = "s%02d-%d.webp" % (sn, n)
                im.save(os.path.join(out_dir, fn), "WEBP", quality=quality, method=4)
                paths.append("assets/cases/%s/%s" % (cid, fn))
            return paths

        hero_paths = extract_slide(cfg["hero_slide"], 1600, 82, hero=True)
        hero = hero_paths[0] if hero_paths else ""
        used_hero_slide = cfg["hero_slide"]

        sections_out = []
        for sec in cfg.get("sections", []):
            imgs = []
            for sn in sec["slides"]:
                if sn == used_hero_slide:
                    continue
                imgs += extract_slide(sn, 1100, 80)
            descs = long_texts([slide_tx.get(sn, []) for sn in (sec.get("desc_slides") or [])])
            sections_out.append({"key": sec["key"], "no": sec["no"], "title": sec["title"],
                                 "desc": "\n".join(descs), "images": imgs})
            summary.append((cid, sec["key"], sec["title"], len(imgs)))

        if cfg.get("desc_slides"):
            desc = "\n".join(long_texts([slide_tx.get(sn, []) for sn in cfg["desc_slides"]], max_out=2))
        else:
            desc = cfg.get("desc", "")
        result[cid] = {"id": cfg["prefix"], "title": cfg["title"], "client": cfg["client"], "tag": cfg["tag"],
                       "hero": hero, "desc": desc, "facts": cfg["facts"], "sections": sections_out}

    json.dump(result, open(os.path.join(DATA_DIR, "cases.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    total = 0
    for cid in result:
        d = os.path.join(CASES_DIR, cid)
        sz = sum(os.path.getsize(os.path.join(d, f)) for f in os.listdir(d) if f.endswith(".webp"))
        cnt = len([f for f in os.listdir(d) if f.endswith(".webp")])
        total += sz
        print("== %s: hero=%s, %d imgs %.1fMB, desc %d 字" % (cid, result[cid]["hero"], cnt, sz / 1048576, len(result[cid]["desc"])))
        for c, k, t, n in summary:
            if c == cid:
                print("   - %s %s: %d 图 | desc %d 字" % (k, t, n, len([s for s in result[cid]["sections"] if s["key"] == k][0]["desc"])))
    print("完成 %.1fs | 图片合计 %.1fMB" % (time.time() - t0, total / 1048576))


if __name__ == "__main__":
    main()
