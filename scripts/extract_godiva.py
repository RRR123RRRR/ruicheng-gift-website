#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
导入「新欧科-歌帝梵常规巧克力报价单.xlsx」到官网产品中心：
  C:\\Users\\admin\\Desktop\\采购\\采购成本表\\12月销售表\\新欧科-歌帝梵常规巧克力报价单.xlsx
字段：团购价 → dealPrice（仅会员可见）/ 零售价 → price（游客看到的主价，标签「销售价」）
输出：
  site/assets/godiva/gd-*.webp            商品图（长边 ≤1000，WebP q80）
  site/assets/data/godiva.json / godiva.js  window.RC_GODIVA
用法：$PY scripts/extract_godiva.py
"""
import io, os, re, json
import openpyxl
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
OUT_IMG = os.path.join(SITE, "assets", "godiva")
DATA = os.path.join(SITE, "assets", "data")
SRC = r"C:\Users\admin\Desktop\采购\采购成本表\12月销售表\新欧科-歌帝梵常规巧克力报价单.xlsx"
MAX_SIDE, QUALITY = 1000, 80


def clean(s):
    if s is None:
        return ""
    s = str(s).replace("\u00a0", " ").replace("\r", "\n")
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
    if not s or s in ("/", "-", "—"):
        return None
    try:
        return float(s)
    except Exception:
        return None


def nh(v):
    return re.sub(r"[\s（）()：:]+", "", str(v or ""))


def main():
    os.makedirs(OUT_IMG, exist_ok=True)
    print("loading", round(os.path.getsize(SRC) / 1048576, 1), "MB ...")
    wb = openpyxl.load_workbook(SRC, data_only=True)
    ws = wb.active
    rows = [list(r) for r in ws.iter_rows(values_only=True)]
    hr = None
    for i, r in enumerate(rows[:8]):
        if any("品名" in nh(c) for c in r):
            hr = i
            break
    if hr is None:
        raise SystemExit("no header")
    header = rows[hr]
    col = {}
    for i, h in enumerate(header):
        h = nh(h)
        if not h:
            continue
        for k, name in [("series", "品牌系列"), ("code", "货品编号"), ("name", "品名"), ("img", "图片"),
                        ("conf", "配置"), ("net", "净含量"), ("shelf", "保质期"), ("retail", "零售价"),
                        ("deal", "团购价"), ("bar", "条码"), ("size", "产品尺寸"), ("ctn", "箱规")]:
            if name in h and k not in col:
                col[k] = i
    print("header row", hr + 1, col)

    imgs = {}
    for im in ws._images:
        try:
            fr = im.anchor._from
            data = im._data()
            if data:
                key = (fr.row, fr.col)
                if key not in imgs or len(data) > len(imgs[key]):
                    imgs[key] = data
        except Exception:
            continue

    prod_rows = [i for i in range(hr + 1, len(rows)) if one_line(rows[i][col["name"]] if col["name"] < len(rows[i]) else "")]
    products = []
    for idx, r in enumerate(prod_rows):
        nxt = prod_rows[idx + 1] if idx + 1 < len(prod_rows) else len(rows)

        def cell(c):
            k = col.get(c)
            if k is None or r >= len(rows) or k >= len(rows[r]):
                return ""
            return rows[r][k]

        nm = one_line(cell("name"))
        blob = None
        for cols, lo, hi in (([col.get("img")], r, nxt), ([col.get("img"), col.get("name") if col.get("name") else None, col.get("conf")], max(hr + 1, r - 1), min(len(rows), nxt + 1))):
            want = [x for x in cols if x is not None]
            cand = [d for (rr, cc), d in imgs.items() if cc in want and lo <= rr < hi]
            if cand:
                blob = max(cand, key=len)
                break
        pid = "gd-%03d" % (len(products) + 1)
        img_rel = ""
        if blob:
            try:
                im = Image.open(io.BytesIO(blob))
                if im.mode in ("RGBA", "LA", "P"):
                    im = im.convert("RGBA")
                    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
                    bg.alpha_composite(im)
                    im = bg.convert("RGB")
                else:
                    im = im.convert("RGB")
                w, h = im.size
                sc = min(1.0, MAX_SIDE / max(w, h))
                if sc < 1.0:
                    im = im.resize((max(1, int(w * sc)), max(1, int(h * sc))), Image.LANCZOS)
                im.save(os.path.join(OUT_IMG, pid + ".webp"), "WEBP", quality=QUALITY, method=6)
                img_rel = "assets/godiva/%s.webp" % pid
            except Exception as e:
                print("  img fail", nm, e)
        else:
            print("  no image:", nm)
        desc = []
        conf = clean(cell("conf"))
        if conf:
            desc.append("配置：" + conf)
        shelf = one_line(cell("shelf"))
        if shelf:
            desc.append("保质期：" + shelf)
        psize = one_line(cell("size"))
        if psize:
            desc.append("外盒尺寸：" + psize)
        bar = one_line(cell("bar")).lstrip("'")
        if bar:
            desc.append("条码：" + bar)
        products.append({
            "id": pid, "category": "godiva", "sub": "", "subName": "",
            "brand": "歌帝梵", "model": one_line(cell("code")), "series": one_line(cell("series")),
            "name": nm, "size": clean(cell("net")), "color": one_line(cell("ctn")),
            "img": img_rel, "dealPrice": num(cell("deal")), "price": num(cell("retail")),
            "dealLabel": "团购价", "desc": "\n".join(desc),
        })

    data = {
        "updated": "2026-12-21", "source": "新欧科-歌帝梵常规巧克力报价单", "brands": ["歌帝梵"],
        "note": "团购价（含税）为主价，零售价为划线原价；数据来自《新欧科-歌帝梵常规巧克力报价单.xlsx》（自动提取）。",
        "categories": [{"id": "godiva", "name": "歌帝梵巧克力", "count": len(products),
                        "imgs": sum(1 for p in products if p["img"])}],
        "products": products,
    }
    json.dump(data, open(os.path.join(DATA, "godiva.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(DATA, "godiva.js"), "w", encoding="utf-8").write(
        "/* 自动生成：scripts/extract_godiva.py — 请勿手改 */\nwindow.RC_GODIVA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    tot = sum(os.path.getsize(os.path.join(OUT_IMG, f)) for f in os.listdir(OUT_IMG)) / 1024
    print("TOTAL %d products, %d imgs, %.0f KB, js %.0f KB" % (len(products), sum(1 for p in products if p["img"]), tot, os.path.getsize(os.path.join(DATA, "godiva.js")) / 1024))


if __name__ == "__main__":
    main()
