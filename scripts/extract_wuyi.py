#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
导入「新欧科 · 勿一」产品目录 Excel（WPS 单元格图片版）到官网货盘：
  C:\\Users\\admin\\Desktop\\采购\\采购成本表\\12月\\(已瘦身)勿一产品目录表（货盘）(1).xlsx
输出：
  site/assets/wuyi/*.webp                商品主图（长边 ≤1000，WebP q80）
  site/assets/cases/wuyi/hero-*.webp      各大类封面（长边 ≤1600，WebP q82）
  site/assets/data/wuyi.json / wuyi.js    window.RC_WUYI（含 categories / products）
用法：$PY scripts/extract_wuyi.py
"""
import io, os, re, sys, json, zipfile, hashlib
import openpyxl
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
OUT_IMG = os.path.join(SITE, "assets", "wuyi")
OUT_COVER = os.path.join(SITE, "assets", "cases", "wuyi")
DATA = os.path.join(SITE, "assets", "data")
SRC = r"C:\Users\admin\Desktop\采购\采购成本表\12月\(已瘦身)勿一产品目录表（货盘）(1).xlsx"

CATS = [
    ("wy-gf", "国风礼盒", ["见山&福盈门", "巳巳如意", "高端国潮系列", "吉祥如意", "领头羊 五福呈详", "繁花系列", "如鱼得水", "联名茶礼套装"]),
    ("wy-jq", "节庆礼盒", ["2025中秋", "乐享好运", "好运熊起", "岁岁皆甜", "喜汽洋洋", "满载而归", "月来越好", "烟火派对"]),
    ("wy-sw", "商务套装", ["经典商务套装", "咖啡套装系列", "拼筑未来"]),
    ("wy-kj", "科技好礼", ["智享未来科技1.0", "智享科技2.0"]),
    ("wy-yd", "运动户外", ["YOU CAN 运动套装", "KeepMoving运动套装", "奇迹绽放"]),
    ("wy-by", "毕业季·入职礼", ["毕业季&入职礼"]),
    ("wy-rs", "热销爆款", ["时尚热销系列"]),
    ("wy-lm", "品牌联名专区", ["勿一品牌联名专区"]),
]
SHEET2CAT = {}
for code, cname, sheets in CATS:
    for sh in sheets:
        SHEET2CAT[sh] = code


def clean(s):
    if s is None:
        return ""
    s = str(s).replace("\u00a0", " ").replace("\r", " ")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\s*\n\s*", "\n", s).strip()
    return s


def one_line(s):
    return re.sub(r"\s+", " ", clean(s)).strip()


def num(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip().replace("¥", "").replace("元", "").replace(",", "")
    if not s or s in ("/", "-", "—", "更新中", "上架中，敬请期待"):
        return None
    try:
        return float(s)
    except Exception:
        return None


def main():
    os.makedirs(OUT_IMG, exist_ok=True)
    os.makedirs(OUT_COVER, exist_ok=True)
    z = zipfile.ZipFile(SRC)
    ci = z.read("xl/cellimages.xml").decode("utf-8", "ignore")
    rels = z.read("xl/_rels/cellimages.xml.rels").decode("utf-8", "ignore")
    rel_map = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="media/([^"]+)"', rels))
    id2media = {}
    for m in re.finditer(r'<xdr:cNvPr[^>]*name="([^"]+)"[^>]*/>.*?<a:blip[^>]*r:embed="(rId\d+)"', ci, re.S):
        if m.group(2) in rel_map:
            id2media[m.group(1)] = rel_map[m.group(2)]
    print("cellimages:", len(id2media))

    wb_f = openpyxl.load_workbook(SRC, read_only=True, data_only=False)
    wb_v = openpyxl.load_workbook(SRC, read_only=True, data_only=True)

    rows = []  # raw rows with image
    for wsf, wsv in zip(wb_f.worksheets, wb_v.worksheets):
        sheet = clean(wsf.title)
        cat = SHEET2CAT.get(sheet) or SHEET2CAT.get(re.sub(r"\s+", " ", sheet))
        if not cat:
            print("  [skip sheet]", sheet)
            continue
        rf = list(wsf.iter_rows(values_only=True))
        rv = list(wsv.iter_rows(values_only=True))
        hdr = None
        for i, r in enumerate(rf[:6]):
            txt = [str(c) for c in r if c is not None]
            if any("型号" in t for t in txt) and any("名称" in t or "参数" in t for t in txt):
                hdr = i
                break
        if hdr is None:
            print("  [no header]", sheet)
            continue
        cols = [one_line(c) for c in rf[hdr]]
        idx = {}
        for j, h in enumerate(cols):
            if "型号" in h and "model" not in idx:
                idx["model"] = j
            if "参数" in h and "params" not in idx:
                idx["params"] = j
            if "图片" in h and "img" not in idx:
                idx["img"] = j
            if "含税价格" in h and "含税" not in h.replace("含税价格", "含税"):
                pass
            if h == "含税价格":
                idx["incl"] = j
            if "不含税" in h:
                idx["excl"] = j
            if "市场价格" in h:
                idx["market"] = j
            if "尺寸" in h and "size" not in idx:
                idx["size"] = j
            if "名称" in h:
                idx["name"] = j  # 取最后一个“名称”列
        if "name" not in idx:
            print("  [no name col]", sheet, cols[:8])
            continue
        for i in range(hdr + 1, min(len(rf), len(rv))):
            f, v = rf[i], rv[i]
            def cell(key, src=None):
                j = idx.get(key)
                arr = src if src else v
                return arr[j] if j is not None and j < len(arr) else None
            img_raw = str(cell("img", f) or "")
            mid = re.search(r'DISPIMG\(\s*"([^"]+)"', img_raw)
            media = id2media.get(mid.group(1)) if mid else None
            model = one_line(cell("model", v))
            name = one_line(cell("name", v))
            if not name and not model:
                continue
            if not media:
                continue
            params = clean(cell("params", v))
            incl = num(cell("incl", v))
            market = num(cell("market", v))
            size = one_line(cell("size", v))
            if size in ("/", "-"):
                size = ""
            rows.append({
                "sheet": sheet, "cat": cat, "model": model, "name": name, "params": params,
                "incl": incl, "market": market, "size": size, "media": media, "_row": i + 1,
            })

    # 名称清理 + 重名加配置
    import collections
    name_cnt = collections.Counter((r["sheet"], re.sub(r"^[#\s]+", "", r["name"])) for r in rows)
    for r in rows:
        nm = re.sub(r"^[#\s]+", "", r["name"]).strip()
        nm = re.sub(r"\s+", " ", nm)
        first = ""
        for ln in (r["params"] or "").split("\n"):
            t = re.sub(r"^[\s\d、.．·\-–—①-⑳⑴-⒇]+", "", ln).strip()
            if t and t not in ("/", "无"):
                first = t
                break
        if name_cnt[(r["sheet"], nm)] > 1 and first:
            short = re.sub(r"[（(].*?[）)]", "", first).strip(" ，,;；")
            short = re.sub(r"\s+", " ", short)[:20]
            if short and short not in nm:
                nm = nm + " · " + short
        if r["model"] and len(r["model"]) > 2 and nm.count(r["model"]) == 0 and len(nm) < 8:
            nm = nm + "（" + r["model"] + "）"
        r["clean_name"] = nm

    # 去重：同一 (型号, 名称, 图片) 只保留第一次出现
    seen = set()
    uniq = []
    for r in rows:
        key = (r["model"].lower(), re.sub(r"\s+", "", r["clean_name"]), r["media"], r["market"])
        if key in seen:
            continue
        seen.add(key)
        uniq.append(r)
    print("rows with image:", len(rows), "-> unique:", len(uniq))

    # 按分类排序
    order = {c[0]: i for i, c in enumerate(CATS)}
    uniq.sort(key=lambda r: (order[r["cat"]], r["sheet"], r["_row"]))

    def save_webp(media, out_path, max_side, quality):
        data = z.read("xl/media/" + media)
        im = Image.open(io.BytesIO(data))
        if im.mode in ("RGBA", "LA", "P"):
            bg = Image.new("RGB", im.size, (255, 255, 255))
            im2 = im.convert("RGBA")
            bg.paste(im2, mask=im2.split()[-1])
            im = bg
        else:
            im = im.convert("RGB")
        w, h = im.size
        sc = min(1.0, float(max_side) / max(w, h))
        if sc < 1.0:
            im = im.resize((max(1, int(w * sc)), max(1, int(h * sc))), Image.LANCZOS)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        im.save(out_path, "WEBP", quality=quality, method=6)

    products = []
    covers = {}
    stats = collections.OrderedDict((c[0], {"name": c[1], "n": 0, "hero": None, "hero_price": -1}) for c in CATS)
    n_img = 0
    for i, r in enumerate(uniq):
        pid = "wy-%03d" % (i + 1)
        rel = "assets/wuyi/%s.webp" % pid
        save_webp(r["media"], os.path.join(OUT_IMG, pid + ".webp"), 1000, 80)
        n_img += 1
        deal = r["incl"]
        orig = r["market"]
        if orig is not None and deal is not None and orig <= deal:
            orig = None
        if deal is None and orig is not None:
            deal, orig = orig, None
        p = {
            "id": pid, "category": r["cat"], "series": r["sheet"], "brand": "新欧科 · 勿一",
            "model": r["model"], "name": r["clean_name"], "size": r["size"] or r["model"],
            "color": "", "img": rel,
            "dealPrice": round(deal, 2) if deal is not None else None,
            "price": round(orig, 2) if orig is not None else None,
            "dealLabel": "集采价" if deal is not None else "",
            "desc": r["params"][:600],
        }
        products.append(p)
        st = stats[r["cat"]]
        st["n"] += 1
        if r["market"] and r["market"] > st["hero_price"]:
            st["hero_price"] = r["market"]
            st["hero_media"] = r["media"]

    for code, st in stats.items():
        if st.get("hero_media"):
            save_webp(st["hero_media"], os.path.join(OUT_COVER, "hero-%s.webp" % code), 1600, 82)
            st["hero"] = "assets/cases/wuyi/hero-%s.webp" % code
            st.pop("hero_media", None)
            st.pop("hero_price", None)

    cats = [{"id": c[0], "name": c[1], "count": stats[c[0]]["n"], "hero": stats[c[0]].get("hero") or ""} for c in CATS if stats[c[0]]["n"] > 0]
    data = {
        "updated": "2026-12-16",
        "brand": "新欧科 · 勿一",
        "brandName": "新欧科",
        "brands": ["新欧科 · 勿一"],
        "source": "新欧科 · 勿一 产品目录表（货盘）",
        "note": "数据来自《勿一产品目录表（货盘）》Excel（自动提取）；集采价为主价，市场价格为划线原价；LOGO 定制、包装与内容物调整可按预算另行配置。",
        "categories": cats,
        "products": products,
    }
    json.dump(data, open(os.path.join(DATA, "wuyi.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(DATA, "wuyi.js"), "w", encoding="utf-8").write(
        "/* 自动生成：scripts/extract_wuyi.py — 请勿手改 */\nwindow.RC_WUYI = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")

    total_img = sum(os.path.getsize(os.path.join(OUT_IMG, f)) for f in os.listdir(OUT_IMG))
    total_cov = sum(os.path.getsize(os.path.join(OUT_COVER, f)) for f in os.listdir(OUT_COVER))
    print("products:", len(products), "| categories:", [(c["id"], c["name"], c["count"]) for c in cats])
    print("card images: %d (%.1f MB) | covers: %d (%.1f MB) | wuyi.js %.0f KB" % (
        n_img, total_img / 1e6, len(cats), total_cov / 1e6, os.path.getsize(os.path.join(DATA, "wuyi.js")) / 1024))
    for p in products[:3]:
        print(" sample:", p["id"], p["category"], "|", p["name"], "|", p["model"], "| deal", p["dealPrice"], "orig", p["price"])


if __name__ == "__main__":
    main()
