#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
导入「ZGA 电子产品报价单 新欧科.xlsx」到官网产品中心：
  C:\\Users\\admin\\Desktop\\采购\\采购成本表\\12月销售表\\ZGA 电子产品报价单 新欧科.xlsx
字段：团购价 → dealPrice（仅会员可见）/ 零售价 → price（游客看到的主价，标签「销售价」）
输出：
  site/assets/zga/zga-*.webp            商品图（长边 ≤1000，WebP q80）
  site/assets/data/zga.json / zga.js    window.RC_ZGA（categories / products）
用法：$PY scripts/extract_zga.py
"""
import io, os, re, sys, json
import openpyxl
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
OUT_IMG = os.path.join(SITE, "assets", "zga")
DATA = os.path.join(SITE, "assets", "data")
SRC = r"C:\Users\admin\Desktop\采购\采购成本表\12月销售表\ZGA 电子产品报价单 新欧科.xlsx"

SHEETS = [("音频类", "zga-audio"), ("电源类", "zga-power"), ("多功能礼品类", "zga-multi"), ("大礼包", "zga-pack")]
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
    if not s or s in ("/", "-", "—", "更新中"):
        return None
    try:
        return float(s)
    except Exception:
        return None


def norm_header(v):
    return re.sub(r"[\s（）()：:]+", "", str(v or ""))


def find_col(header, *names):
    for i, h in enumerate(header):
        hh = norm_header(h)
        for n in names:
            if n in hh:
                return i
    return None


def main():
    os.makedirs(OUT_IMG, exist_ok=True)
    print("loading", round(os.path.getsize(SRC) / 1048576, 1), "MB ...")
    wb = openpyxl.load_workbook(SRC, data_only=True)
    products, cats = [], []
    n = 0
    for sheet, code in SHEETS:
        if sheet not in wb.sheetnames:
            print("skip missing sheet", sheet)
            continue
        ws = wb[sheet]
        rows = [[c for c in r] for r in ws.iter_rows(values_only=True)]
        # 表头行
        hr = None
        for i, r in enumerate(rows[:8]):
            if any("产品名称" in norm_header(c) for c in r):
                hr = i
                break
        if hr is None:
            print("no header", sheet)
            continue
        header = rows[hr]
        C_NAME = find_col(header, "产品名称")
        C_PROD = find_col(header, "产品展示")
        C_PACK = find_col(header, "包装展示")
        C_PARA = find_col(header, "产品参数")
        C_SELL = find_col(header, "产品卖点")
        C_COLOR = find_col(header, "颜色")
        C_BAR = find_col(header, "条码")
        C_DEAL = find_col(header, "团购价")
        C_RETAIL = find_col(header, "零售价")
        C_WT = find_col(header, "毛重")
        C_CTN = find_col(header, "装箱")
        print(sheet, "header row", hr + 1, "cols", C_NAME, C_PROD, C_PACK, C_DEAL, C_RETAIL)

        # 图片：按锚点 (row0, col0) 归集，取字节最大者
        imgs = {}
        for im in ws._images:
            try:
                fr = im.anchor._from
                r0, c0 = fr.row, fr.col
                data = im._data()
                if not data:
                    continue
                key = (r0, c0)
                if key not in imgs or len(data) > len(imgs[key]):
                    imgs[key] = data
            except Exception:
                continue
        imgrows = sorted(set(k[0] for k in imgs))
        print("  images:", len(ws._images), "anchored rows:", len(imgrows))

        # 找出所有产品行的行号（0-based）
        prod_rows = []
        for i in range(hr + 1, len(rows)):
            nm = one_line(rows[i][C_NAME]) if C_NAME is not None and C_NAME < len(rows[i]) else ""
            if not nm:
                continue
            if "更多新品" in nm or "报价单" in nm or "不断更新" in nm:
                continue
            prod_rows.append(i)

        def cell(r, c):
            if c is None or r >= len(rows) or c >= len(rows[r]):
                return ""
            return rows[r][c]

        cnt = 0
        for idx, r in enumerate(prod_rows):
            nm = one_line(cell(r, C_NAME))
            nxt = prod_rows[idx + 1] if idx + 1 < len(prod_rows) else len(rows)
            # 颜色 / 条码：自己的行 + 后续变体行（名称列为空的行）
            colors, bars = [], []
            for k in range(r, nxt):
                if k > r and one_line(cell(k, C_NAME)):
                    break
                col = one_line(cell(k, C_COLOR))
                if col:
                    for part in re.split(r"[\n/、,，]+", col):
                        part = part.strip()
                        if part and part not in colors:
                            colors.append(part)
                bar = one_line(cell(k, C_BAR))
                if bar and bar not in bars:
                    bars.append(bar)
            deal = num(cell(r, C_DEAL))
            retail = num(cell(r, C_RETAIL))
            if deal is None and retail is None:
                for k in range(r + 1, nxt):
                    if deal is None:
                        deal = num(cell(k, C_DEAL))
                    if retail is None:
                        retail = num(cell(k, C_RETAIL))
            # 图片：先找产品展示列（本行~下一产品行前），再退到包装展示列
            blob = None
            for cols, lo, hi in (([C_PROD], r, nxt), ([C_PROD], max(hr + 1, r - 1), min(len(rows), nxt + 1)), ([C_PACK], r, nxt), ([C_PROD, C_PACK], max(hr + 1, r - 1), min(len(rows), nxt + 1))):
                cand = []
                want = [x for x in cols if x is not None]
                for (rr, cc), data in imgs.items():
                    if cc in want and lo <= rr < hi:
                        cand.append(data)
                if cand:
                    blob = max(cand, key=len)
                    break
            if blob is None:
                print("  no image:", nm)
            cnt += 1
            n += 1
            pid = "zga-%03d" % n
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
                    out = os.path.join(OUT_IMG, pid + ".webp")
                    im.save(out, "WEBP", quality=QUALITY, method=6)
                    img_rel = "assets/zga/%s.webp" % pid
                except Exception as e:
                    print("  img fail", nm, e)
            desc_parts = []
            para = clean(cell(r, C_PARA))
            sell = clean(cell(r, C_SELL))
            if para:
                desc_parts.append(para)
            if sell:
                desc_parts.append("卖点：" + sell)
            ctn = one_line(cell(r, C_CTN))
            wt = one_line(cell(r, C_WT))
            size = ""
            if ctn:
                size = "装箱 " + ctn + " 件/箱"
            if wt:
                size = (size + " · " if size else "") + "毛重 " + wt + "kg"
            items = {
                "id": pid, "category": "zga", "sub": code, "subName": sheet,
                "brand": "ZGA", "model": bars[0] if bars else "",
                "name": nm, "size": size, "color": " / ".join(colors[:8]),
                "img": img_rel, "dealPrice": deal, "price": retail, "dealLabel": "团购价",
                "desc": "\n".join(desc_parts),
            }
            products.append(items)
        cats.append({"id": code, "name": sheet, "count": cnt, "imgs": sum(1 for p in products if p["sub"] == code and p["img"])})
        print("  products:", cnt)

    data = {
        "updated": "2026-12-21",
        "source": "ZGA 电子产品报价单 新欧科",
        "brands": ["ZGA"],
        "note": "团购价（含税）为主价，零售价为划线原价；数据来自《ZGA 电子产品报价单 新欧科.xlsx》（自动提取）。",
        "categories": cats,
        "products": products,
    }
    json.dump(data, open(os.path.join(DATA, "zga.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    js = "/* 自动生成：scripts/extract_zga.py — 请勿手改 */\nwindow.RC_ZGA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(DATA, "zga.js"), "w", encoding="utf-8").write(js)
    total_img = sum(os.path.getsize(os.path.join(OUT_IMG, f)) for f in os.listdir(OUT_IMG)) / 1024
    print("TOTAL %d products, %d imgs, %.0f KB, zga.js %.0f KB" % (len(products), sum(1 for p in products if p["img"]), total_img, os.path.getsize(os.path.join(DATA, "zga.js")) / 1024))
    for c in cats:
        print("  ", c)


if __name__ == "__main__":
    main()
