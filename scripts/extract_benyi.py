#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
「本一物」2027 新欧科礼盒系列 PPT 提取器（4 份 PPT → 产品中心 + 客户案例）
  源目录：C:\\Users\\admin\\Desktop\\采购\\采购成本表\\12月销售表\\本一物
  输出：
    site/assets/benyi/by-*.webp          产品主图（≤900px，WebP q80）
    site/assets/data/benyi.json|benyi.js 产品数据（window.RC_BENYI，结构同 handbook.js）
    site/assets/cases/benyi/*.webp       案例页用图（hero + 各系列产品图，复用到 cases 目录）
  Python 依赖：python-pptx、Pillow
用法：$PY scripts/extract_benyi.py
"""
import io, json, os, re, sys, time
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
A = os.path.join(SITE, "assets")
OUT = os.path.join(A, "benyi")
DATA = os.path.join(A, "data")
DECK_DIR = r"C:\Users\admin\Desktop\采购\采购成本表\12月销售表\本一物"
for d in (OUT, DATA, os.path.join(A, "cases", "benyi")):
    os.makedirs(d, exist_ok=True)

DECKS = [
    {"key": "yy", "cat": "by-yy", "catName": "羊羊得亿 · 国风礼", "series": "羊羊得亿系列",
     "ppt": "2027 新欧科-羊羊得亿系列国风礼(2).pptx",
     "slides": [7, 10, 13, 16, 19, 22], "hero": 1,
     "intro": "2027 新欧科羊羊得亿系列国风礼盒，以「吉羊纳福」为主题：285×285×140mm 方形礼盒，配皮提手、实木装饰画框与腰封；6 款组合覆盖焖茶壶茶香、焖壶花茶、冰裂葫芦茶具、纯钛杯茶香道与汝瓷茶香道，可按预算定制内容物。"},
    {"key": "pa", "cat": "by-pa", "catName": "平安喜乐系列", "series": "平安喜乐系列",
     "ppt": "2027 新欧科平安喜乐系列11.24(3).pptx",
     "slides": [7, 8, 9, 10, 11, 12, 13, 14], "hero": 1,
     "intro": "平安喜乐系列 350×275×135mm 礼盒（富贵金 / 如意红两色），通版平安喜乐画心，可增配透明吉羊画心或选配插画吉羊画心；8 款组合从焖壶陈皮茶、冰裂葫芦到纯钛杯与滋补四拼，覆盖员工福利与节庆礼赠。"},
    {"key": "ti", "cat": "by-ti", "catName": "梅兰芳 · 钛杯星澈", "series": "梅兰芳 · 钛杯与星澈钛葫芦",
     "ppt": "2027新欧科-钛杯系列+星澈钛葫芦(2)(2).pptx",
     "slides": [5, 7, 9, 16, 19, 22], "hero": 3,
     "intro": "梅兰芳联名钛杯与星澈钛葫芦礼盒：580ml 纯钛杯（黑色 / 金色 / 钛本色）与 180ml 钛葫芦（钛蓝 / 钛紫 / 钛黑）共 6 款，配磁吸杯盖、滤网、亚克力盒与毛毡手提袋。"},
    {"key": "es", "cat": "by-es", "catName": "二苏雅集 · 线香烟道", "series": "二苏雅集系列",
     "ppt": "27新欧科新品-二苏雅集-线香商务礼(5)(2).pptx",
     "slides": [7, 9, 12, 14, 16], "hero": 1,
     "intro": "二苏雅集系列线香商务礼：以香为媒介复刻宋代文人雅集，书法画框可单独陈列——「礼毕留物，雅韵长存」。5 款组合含葫芦香道、汝瓷茉莉香道、汝瓷花香道、葫芦香道（大盒）与钛杯香道。"},
]
BRAND = "新欧科 · 本一物"
DECK_BRAND = "新欧科"
PREFIX = {"yy": "by-yy", "pa": "by-pa", "ti": "by-ti", "es": "by-es"}
META = {"key": "by", "note": "数据来自《本一物 2027 新欧科礼盒系列》4 份 PPT（平安喜乐 / 羊羊得亿 / 梅兰芳钛杯星澈 / 二苏雅集），由 scripts/extract_benyi.py 自动提取；团购价（集采价）为主价，全国统一零售价为划线原价。"}


def clean(t):
    return re.sub(r"\s+", " ", (t or "").replace("\r", " ").replace("\u00a0", " ")).strip()


def walk(shapes):
    for sh in shapes:
        if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
            for s2 in walk(sh.shapes):
                yield s2
        else:
            yield sh


def slide_items(slide):
    items = []
    for sh in walk(slide.shapes):
        if sh.has_text_frame:
            t = clean(sh.text_frame.text)
            if t:
                items.append(t)
    return items


def slide_pics(slide):
    """返回 [(area_in2, shape)]，按面积降序"""
    out = []
    for sh in walk(slide.shapes):
        if sh.shape_type != MSO_SHAPE_TYPE.PICTURE:
            continue
        try:
            w, h = (sh.width or 0) / 914400.0, (sh.height or 0) / 914400.0
        except Exception:
            continue
        if w > 0 and h > 0:
            out.append((w * h, w, h, sh))
    out.sort(key=lambda x: -x[0])
    return out


def save_webp(blob, path, max_px, quality):
    im = Image.open(io.BytesIO(blob))
    if im.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", im.size, (255, 255, 255))
        p = im.convert("RGBA")
        bg.paste(p, mask=p.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    if max(im.size) > max_px:
        im.thumbnail((max_px, max_px), Image.LANCZOS)
    im.save(path, "WEBP", quality=quality, method=4)
    return im.size


def joined(items):
    return "\n".join(items)


def norm_dim(s):
    return re.sub(r"(\d)\s*[xX*]\s*(\d)", r"\1×\2", s or "")


# 各系列产品卡封面裁切比例 (x0, y0, x1, y1)，应对 PPT 里 16:9 海报版式（右侧是品牌色块/留白）
CROP = {"yy": None, "pa": (0.0, 0.0, 0.645, 1.0), "ti": (0.0, 0.04, 0.50, 0.94), "es": None}
# 案例页图廊用图：平安喜乐海报右侧是大片留白，裁掉；其他系列保留完整海报/Cover
CASE_CROP = {"yy": None, "pa": (0.0, 0.0, 0.645, 1.0), "ti": None, "es": None}


def crop_box(im, frac):
    if not frac:
        return im
    w, h = im.size
    return im.crop((int(frac[0] * w), int(frac[1] * h), int(frac[2] * w), int(frac[3] * h)))


def rx(pattern, text, flags=0):
    m = re.search(pattern, text, flags)
    return m.group(1).strip() if m else ""


def after_label(items, label_rx):
    """取匹配 label_rx 的条目之后的那一条（配置行）"""
    for i, it in enumerate(items):
        if re.search(label_rx, it):
            rest = re.sub(label_rx, "", it).strip("：: ")
            if rest:
                return rest
            for j in range(i + 1, len(items)):
                return items[j]
    return ""


def bullets(items):
    out = []
    for it in items:
        if "•" not in it:
            continue
        for seg in it.split("•"):
            seg = seg.strip(" ：:、")
            if not seg or re.search(r"[：:]", seg) or len(seg) > 42:
                continue
            if seg not in out:
                out.append(seg)
    return out


def price_of(text, items):
    t = text.replace(" ", "")
    m = re.search(r"(团购价|集采价)[：:]\s*(\d+)", t)
    deal, label = (int(m.group(2)), m.group(1)) if m else (None, "")
    m2 = re.search(r"全国统一(?:零售价|销售价)[：:]\s*(\d+)", t)
    orig = int(m2.group(1)) if m2 else None
    return deal, label or "团购价", orig


def build_products(deck, prs):
    prods = []
    seq = 0
    for sn in deck["slides"]:
        slide = prs.slides[sn - 1]
        items = slide_items(slide)
        text = joined(items)
        pics = slide_pics(slide)
        k = deck["key"]
        name = ""
        cfg = []
        design = ""
        if k == "yy":
            m = re.search(r"(吉羊纳福\s*[–\-—]\s*[^\s•]+)", text)
            name = "吉羊纳福 · " + re.split(r"[–\-—]", m.group(1))[-1].strip() if m else "吉羊纳福"
            cfg = bullets(items)
            size = rx(r"单盒尺寸[：:]\s*([0-9*×xX]+mm)", text)
            bag = rx(r"手\s*提\s*袋[：:]\s*([0-9*×xX]+mm)", text)
            color = rx(r"礼\s*盒\s*颜\s*色[：:]\s*([^\s]+)", text) or "红色 / 金色"
            extra = " · ".join(x for x in [rx(r"容量[：:]\s*([^\s]+)", text), rx(r"材质[：:]\s*([^\s]+)", text)] if x)
            carton = rx(r"箱\s*规[：:]\s*([0-9]+\s*套/箱)", text).replace(" ", "")
        elif k == "pa":
            m = re.search(r"平安喜乐\s*[-–—]\s*([^\n]+)", text)
            name = "平安喜乐 · " + m.group(1).strip() if m else "平安喜乐"
            cfg = [x for x in [after_label(items, r"产品配置[：:]")] if x]
            size = rx(r"礼盒尺寸[：:]\s*([0-9*×xX]+mm)", text)
            bag = rx(r"礼袋尺寸[：:]\s*([0-9*×xX]+mm)", text)
            color = rx(r"礼盒颜色[：:]\s*([^\s]+)", text)
            extra = ""
            carton = rx(r"装箱数量[：:]\s*([0-9]+\s*套(?:/箱)?)", text).replace(" ", "")
        elif k == "ti":
            m = re.search(r"梅兰芳\s*[-–—]\s*(钛杯系列|星澈钛葫芦礼盒)\s*[-–—]\s*([^\n]+)", text)
            fam, col = (m.group(1), m.group(2).strip()) if m else ("钛杯系列", "")
            fam_cn = "钛杯系列" if fam == "钛杯系列" else "星澈钛葫芦礼盒"
            name = "梅兰芳 · " + fam_cn + "（" + col + "）"
            cfg = [x for x in [after_label(items, r"产品配置[：:]")] if x]
            size = rx(r"礼盒尺寸[：:]\s*([0-9*×xX]+mm)", text)
            bag = rx(r"礼袋尺寸[：:]\s*([0-9*×xX]+mm)", text)
            color = col
            extra = ""
            carton = rx(r"装箱数量[：:]\s*([0-9]+\s*套(?:/箱)?)", text).replace(" ", "")
        else:  # es
            m = re.search(r"产品名称[：:]\s*二苏雅集\s*(.+?)\s*色\s*别", text)
            sub = m.group(1).strip() if m else ""
            name = "二苏雅集 · " + sub if sub else "二苏雅集"
            first_cfg = after_label(items, r"产品配置[：:]")
            cfg = [x for x in [first_cfg] if x]
            for it in items:
                if re.search(r"\*\s*[0-9]", it) and not re.search(r"[：:]", it) and it not in cfg and len(it) < 60:
                    cfg.append(it)
            color = rx(r"色\s*别[：:]\s*([^\s]+)", text)
            size = rx(r"礼盒尺寸[：:]\s*([0-9*×xX]+mm)", text)
            bag = rx(r"礼袋尺寸[：:]\s*([0-9*×xX]+mm)", text)
            carton = rx(r"装箱数量[：:]\s*([0-9]+\s*套(?:/箱)?)", text).replace(" ", "")
            extra = ""
            design = rx(r"设计理念[：:]\s*(.+)", text)
            design = design[:210]

        deal, dlabel, orig = price_of(text, items)
        seq += 1
        pid = "%s-%02d" % (PREFIX[k], seq)
        img_rel = ""
        if pics:
            blob = pics[0][3].image.blob
            fn = pid + ".webp"
            # 产品卡片图：按系列裁切（pa/ti 去掉海报右侧品牌色块），≤900px q80
            im = Image.open(io.BytesIO(blob))
            if im.mode in ("RGBA", "LA", "P"):
                bg = Image.new("RGB", im.size, (255, 255, 255))
                pg = im.convert("RGBA"); bg.paste(pg, mask=pg.split()[-1]); im = bg
            else:
                im = im.convert("RGB")
            im = crop_box(im, CROP[k])
            if max(im.size) > 900:
                im.thumbnail((900, 900), Image.LANCZOS)
            im.save(os.path.join(OUT, fn), "WEBP", quality=80, method=4)
            img_rel = "assets/benyi/" + fn
            # 案例页图：完整海报图（平安喜乐裁掉右侧留白），≤1100px q82
            im2 = Image.open(io.BytesIO(blob)).convert("RGB")
            im2 = crop_box(im2, CASE_CROP[k])
            if max(im2.size) > 1100:
                im2.thumbnail((1100, 1100), Image.LANCZOS)
            im2.save(os.path.join(A, "cases", "benyi", fn), "WEBP", quality=82, method=4)
            pic_dim = (pics[0][1], pics[0][2])
        else:
            pic_dim = None

        # 规格 / 描述
        spec_bits = []
        if size:
            spec_bits.append("礼盒 " + norm_dim(size))
        if bag:
            spec_bits.append("礼袋 " + norm_dim(bag))
        if carton:
            spec_bits.append("装箱 " + carton)
        desc_lines = []
        if cfg:
            desc_lines.append("产品配置：" + "、".join(cfg))
        if spec_bits:
            desc_lines.append("规格：" + " ｜ ".join(spec_bits))
        if extra:
            desc_lines.append("材质 / 容量：" + extra)
        if color:
            desc_lines.append("颜色：" + color)
        if design:
            desc_lines.append("设计理念：" + design)
        desc_lines.append("支持 LOGO 定制、专属画心 / 腰封与组合搭配；" + dlabel + "为企业集采价，可按预算调整内容物。")

        prods.append({
            "id": pid, "brand": BRAND, "name": name, "model": carton or "—",
            "series": deck["series"], "category": deck["cat"],
            "size": ("礼盒 " + norm_dim(size) + (" ｜ 礼袋 " + norm_dim(bag) if bag else "")) if size else "",
            "color": color, "price": orig, "dealPrice": deal, "dealLabel": dlabel,
            "desc": "\n".join(desc_lines), "img": img_rel,
            "src": {"ppt": deck["ppt"], "slide": sn, "cfg": cfg, "extra": extra, "carton": carton, "design": design},
        })
        print("  %s | %-34s | deal=%s %s / orig=%s | cfg=%d | img=%s %s" % (
            pid, name[:34], deal, dlabel, orig, len(cfg), img_rel.split("/")[-1] or "-", pic_dim))
    return prods


def main():
    t0 = time.time()
    t = os.path.join(DECK_DIR, DECKS[0]["ppt"])
    if not os.path.exists(t):
        print("找不到目录:", DECK_DIR); sys.exit(1)
    categories, all_products, cases = [], [], []
    for deck in DECKS:
        p = os.path.join(DECK_DIR, deck["ppt"])
        print("=" * 8, deck["key"], os.path.basename(p), round(os.path.getsize(p) / 1048576, 1), "MB")
        prs = Presentation(p)
        prods = build_products(deck, prs)
        for pr in prods:
            pr.pop("src", None)
        # 同名款（如二苏雅集 葫芦香道 小盒/大盒）按礼盒体积补后缀
        byname = {}
        for pr in prods:
            byname.setdefault(pr["name"], []).append(pr)
        for nm, arr in byname.items():
            if len(arr) < 2:
                continue
            def vol(p):
                nums = re.findall(r"(\d+)", (p.get("size") or "").split("｜")[0])
                return int(nums[0]) * int(nums[1]) * int(nums[2]) if len(nums) >= 3 else 0
            arr.sort(key=vol)
            tags = ["（小盒）", "（大盒）", "（特大盒）"]
            for i, pr in enumerate(arr):
                pr["name"] = nm + (tags[min(i, 2)] if len(arr) <= 3 else "（%d）" % (i + 1))
        categories.append({"id": deck["cat"], "name": deck["catName"], "count": len(prods)})
        all_products += prods
        # 案例用图：hero + 各系列产品图（复制到 cases/benyi，统一放大到 ≤1400/≤1100）
        hero_rel = ""
        hs = deck["hero"]
        hpics = slide_pics(prs.slides[hs - 1])
        if hpics:
            hb = save_webp(hpics[0][3].image.blob, os.path.join(A, "cases", "benyi", "hero-%s.webp" % deck["key"]), 1600, 82)
            hero_rel = "assets/cases/benyi/hero-%s.webp" % deck["key"]
            print("  hero slide %d: %.1f x %.1f in -> %s %s" % (hs, hpics[0][1], hpics[0][2], hero_rel, hb))
        # 案例图廊：完整海报图（已在 build_products 时保存到 cases/benyi）
        gal = []
        for pr in prods:
            if not pr["img"]:
                continue
            fn = os.path.basename(pr["img"])
            gal.append({"src": "assets/cases/benyi/" + fn, "name": pr["name"], "deal": pr["dealPrice"], "orig": pr["price"]})
        cases.append({"key": deck["key"], "cat": deck["cat"], "title": deck["series"], "catName": deck["catName"],
                      "intro": deck["intro"], "hero": hero_rel, "images": gal, "count": len(prods)})

    products_sorted = sorted(all_products, key=lambda p: (["by-yy", "by-pa", "by-ti", "by-es"].index(p["category"]), p["id"]))
    data = {
        "updated": time.strftime("%Y-%m-%d"), "brand": BRAND, "brands": [BRAND], "brandName": DECK_BRAND,
        "source": "本一物 2027 新欧科礼盒系列（4 份 PPT）",
        "note": META["note"], "categories": categories, "products": products_sorted,
    }
    json.dump(data, open(os.path.join(DATA, "benyi.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    with open(os.path.join(DATA, "benyi.js"), "w", encoding="utf-8") as f:
        f.write("/* 自动生成：scripts/extract_benyi.py — 请勿手改 */\nwindow.RC_BENYI = ")
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    cdata = {"updated": time.strftime("%Y-%m-%d"), "title": "2027 新欧科 · 本一物国风礼盒系列",
             "client": "新欧科 · 本一物", "tag": "国风礼盒 · 2027 新品",
             "desc": "本一物 2027 新欧科礼盒系列：平安喜乐、羊羊得亿、梅兰芳钛杯与星澈钛葫芦、二苏雅集线香商务礼，四大系列 25 款组合礼盒，统一国风视觉与画心 / 腰封定制，覆盖节庆礼赠、商务往来与员工福利。",
             "facts": [("合作品牌", "新欧科 · 本一物"), ("产品系列", "平安喜乐 / 羊羊得亿 / 梅兰芳钛杯 / 二苏雅集"), ("在售组合", "25 款礼盒（可定制内容物）"), ("价格区间", "¥143 – ¥523 / 套（团购价）")],
             "sections": [{"key": c["key"], "no": "%02d" % (i + 1), "title": c["title"], "desc": c["intro"],
                           "images": [g["src"] for g in c["images"]]} for i, c in enumerate(cases)],
             "cases": cases}
    json.dump(cdata, open(os.path.join(DATA, "benyi_cases.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    sz = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    sz2 = sum(os.path.getsize(os.path.join(A, "cases", "benyi", f)) for f in os.listdir(os.path.join(A, "cases", "benyi")))
    print("完成 %.1fs | 产品 %d | 主图 %.1fMB | 案例图 %.1fMB | benyi.js %dKB" % (
        time.time() - t0, len(products_sorted), sz / 1048576, sz2 / 1048576,
        os.path.getsize(os.path.join(DATA, "benyi.js")) // 1024))
    print("类目:", [(c["name"], c["count"]) for c in categories])


if __name__ == "__main__":
    main()
