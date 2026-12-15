#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
通用 Excel 货盘导入器（多品牌合并）

用法：
    $PY scripts/import_excel.py --config scripts/configs/fulanna.json
    $PY scripts/import_excel.py --config scripts/configs/fulanna.json --xlsx "D:/新货盘.xlsx"

配置（scripts/configs/*.json）：
{
  "brand": "富安娜",              # 品牌名（用于合并：同品牌旧数据会被替换）
  "idPrefix": "fn",               # 产品 id 前缀 → fn-001
  "xlsx": "C:/.../富安娜报价.xlsx", # 默认 Excel 路径（可不填，用 --xlsx 传入）
  "sheet": 0,                     # sheet 序号或名称（默认第一个）
  "imageCol": 5,                  # 产品主图所在列（0 开始；F 列 = 5）。不知道就填 null，自动取每行第一张图
  "imageSize": 520, "quality": 76,
  "columns": {                    # Excel 表头名 → 网站字段（找不到的列可省略）
    "seq": "序号", "brand": "品牌", "barcode": "69条形码", "model": "厂家型号",
    "name": "上架产品名称", "series": "特征（产品系列）", "size": "规格尺寸",
    "color": "颜色", "desc": "产品介绍", "dealPrice": "价格", "price": "销售单价"
  },
  "categories": [                 # 网站类目 → 该列里包含的系列名
    {"id": "bedding", "name": "床品套件", "series": ["素绣套件", "纯棉套件"]},
    ...
  ],
  "defaultCategory": {"id": "other", "name": "其他家纺"}
}

输出：
    site/assets/data/products.js|json   （按品牌合并，window.RC_PRODUCTS）
    site/assets/products/<prefix>-<seq>.webp

规则：
    - price = 原销售价（划线价），dealPrice = 团购价/优惠价（主展示）；两者皆空 → 详询。
    - 追加新品牌时不会覆盖其它品牌的数据。
"""
import argparse, io, json, os, re, sys, time
import openpyxl
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
IMG_DIR = os.path.join(SITE, "assets", "products")
DATA_DIR = os.path.join(SITE, "assets", "data")
DEFAULT_COLUMNS = {
    "seq": "序号", "brand": "品牌", "barcode": "69条形码", "model": "厂家型号",
    "name": "上架产品名称", "series": "特征（产品系列）", "size": "规格尺寸",
    "color": "颜色", "desc": "产品介绍", "dealPrice": "价格", "price": "销售单价",
}


def norm(v):
    if v is None:
        return ""
    s = str(v).replace("\r", "\n")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n{2,}", "\n", s)
    return s.strip()


def clean_name(s):
    return re.sub(r"\s+", " ", s).strip()


def num(v):
    if isinstance(v, (int, float)):
        f = float(v)
        return int(f) if f == int(f) else round(f, 2)
    s = norm(v).replace("¥", "").replace("元", "").replace(",", "")
    try:
        f = float(s)
        return int(f) if f == int(f) else round(f, 2)
    except Exception:
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True, help="品牌配置 JSON（scripts/configs/xxx.json）")
    ap.add_argument("--xlsx", default="", help="Excel 路径（覆盖配置里的 xlsx）")
    ap.add_argument("--out-data", default="", help="可选：只输出到指定 json，不合并进 products.json（调试用）")
    args = ap.parse_args()

    cfg = json.load(open(args.config, encoding="utf-8"))
    xlsx = args.xlsx or cfg.get("xlsx", "")
    if not xlsx or not os.path.exists(xlsx):
        print("找不到 Excel:", xlsx); sys.exit(1)
    brand = cfg.get("brand", "未知品牌")
    prefix = cfg.get("idPrefix", "p")
    cols = dict(DEFAULT_COLUMNS); cols.update(cfg.get("columns", {}))
    img_col = cfg.get("imageCol", None)
    img_size = int(cfg.get("imageSize", 520))
    quality = int(cfg.get("quality", 76))

    cat_series = {}
    cat_names = {}
    for c in cfg.get("categories", []):
        cat_names[c["id"]] = c["name"]
        for s in c.get("series", []):
            cat_series[s] = c["id"]
    default_cat = cfg.get("defaultCategory", {"id": "other", "name": "其他"})
    cat_names.setdefault(default_cat["id"], default_cat["name"])

    os.makedirs(IMG_DIR, exist_ok=True)
    os.makedirs(DATA_DIR, exist_ok=True)
    t0 = time.time()
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    ws = wb[cfg["sheet"]] if isinstance(cfg.get("sheet"), str) else wb.worksheets[int(cfg.get("sheet", 0))]
    rows = list(ws.iter_rows(values_only=True))
    hdr = [norm(h) for h in rows[0]]
    # 表头容错：直接匹配 → 去空格包含匹配
    idx = {}
    for key, colname in cols.items():
        if colname in hdr:
            idx[key] = hdr.index(colname)
        else:
            for i, h in enumerate(hdr):
                if colname and colname in h.replace(" ", ""):
                    idx[key] = i; break
    if "name" not in idx:
        print("找不到产品名称列:", cols.get("name"), "| 实际表头:", hdr); sys.exit(1)

    # 每行主图：优先取 imageCol，否则取该行第一张图
    row_img = {}
    for im in getattr(ws, "_images", []):
        try:
            r = im.anchor._from.row + 1
            c = im.anchor._from.col
        except Exception:
            continue
        if img_col is not None and c != img_col:
            continue
        if r not in row_img:
            row_img[r] = im

    products, cat_counts = [], {}
    exported = skipped = missing_deal = 0
    for i, row in enumerate(rows[1:], start=2):
        def cell(key):
            j = idx.get(key)
            return row[j] if j is not None and j < len(row) else None
        name = clean_name(norm(cell("name")))
        if not name:
            continue
        seq = cell("seq")
        try:
            seq_i = int(float(seq))
        except Exception:
            seq_i = len(products) + 1
        pid = "%s-%03d" % (prefix, seq_i)
        series = norm(cell("series"))
        cat = cat_series.get(series, default_cat["id"])
        size = re.sub(r"\s*\n\s*", " / ", norm(cell("size")))
        desc = norm(cell("desc"))
        if desc and not desc.startswith("【") and "】" in desc[:14]:
            desc = "【" + desc
        price = num(cell("price"))
        deal = num(cell("dealPrice"))
        if deal is None:
            missing_deal += 1

        img_rel = ""
        im = row_img.get(i)
        if im is not None:
            out = os.path.join(IMG_DIR, pid + ".webp")
            if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(xlsx):
                skipped += 1
            else:
                try:
                    pil = Image.open(io.BytesIO(im._data()))
                    if pil.mode in ("RGBA", "LA", "P"):
                        bg = Image.new("RGB", pil.size, (255, 255, 255))
                        p2 = pil.convert("RGBA"); bg.paste(p2, mask=p2.split()[-1]); pil = bg
                    else:
                        pil = pil.convert("RGB")
                    pil.thumbnail((img_size, img_size), Image.LANCZOS)
                    pil.save(out, "WEBP", quality=quality, method=4)
                    exported += 1
                except Exception as e:
                    print("图片失败", pid, repr(e)[:80])
            if os.path.exists(out):
                img_rel = "assets/products/" + pid + ".webp"

        products.append({
            "id": pid, "brand": clean_name(norm(cell("brand"))) or brand,
            "name": name, "model": clean_name(norm(cell("model"))),
            "barcode": clean_name(norm(cell("barcode"))),
            "series": series, "category": cat, "size": size,
            "color": norm(cell("color")),
            "price": price, "dealPrice": deal, "dealLabel": "团购价",
            "desc": desc[:900], "img": img_rel,
        })
        cat_counts[cat] = cat_counts.get(cat, 0) + 1
    wb.close()

    # 合并进已有数据（同品牌替换）
    data_path = os.path.join(DATA_DIR, "products.json")
    existing = {"products": [], "categories": []}
    if os.path.exists(data_path):
        try:
            existing = json.load(open(data_path, encoding="utf-8"))
        except Exception:
            pass
    old = existing.get("products", [])
    merged = [p for p in old if p.get("brand") != brand] + products
    # 重算类目（跨品牌汇总），保持配置顺序
    all_counts = {}
    for p in merged:
        all_counts[p["category"]] = all_counts.get(p["category"], 0) + 1
    names = {}
    for c in existing.get("categories", []):
        names[c["id"]] = c["name"]
    names.update(cat_names)
    order = [c["id"] for c in cfg.get("categories", [])] + [default_cat["id"]]
    order += [c["id"] for c in existing.get("categories", []) if c["id"] not in order]
    categories = [{"id": cid, "name": names.get(cid, cid), "count": all_counts[cid]} for cid in order if all_counts.get(cid, 0)]

    payload = {
        "updated": time.strftime("%Y-%m-%d"),
        "brand": "、".join(dict.fromkeys(p.get("brand", "") for p in merged if p.get("brand"))),
        "brands": list(dict.fromkeys(p.get("brand", "") for p in merged if p.get("brand"))),
        "source": os.path.basename(xlsx),
        "note": "数据由 scripts/import_excel.py 自动导入；price=原销售价（划线），dealPrice=团购价；挂网链接/备注/店铺不对外。",
        "categories": categories,
        "products": merged,
    }
    if args.out_data:
        json.dump(payload, open(args.out_data, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    else:
        with open(os.path.join(DATA_DIR, "products.js"), "w", encoding="utf-8") as f:
            f.write("/* 自动生成：scripts/import_excel.py — 请勿手改 */\nwindow.RC_PRODUCTS = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
        json.dump(payload, open(data_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    img_total = sum(os.path.getsize(os.path.join(IMG_DIR, f)) for f in os.listdir(IMG_DIR) if f.endswith(".webp"))
    print("完成 %.1fs | 品牌: %s" % (time.time() - t0, brand))
    print("本次导入:", len(products), "| 有团购价:", len(products) - missing_deal, "| 合并后总数:", len(merged))
    print("类目:", "；".join("%s=%d" % (c["name"], c["count"]) for c in categories))
    print("图片: 新导出 %d，跳过 %d，目录合计 %d 张 %.1f MB" % (exported, skipped, len([f for f in os.listdir(IMG_DIR) if f.endswith('.webp')]), img_total / 1048576))


if __name__ == "__main__":
    main()
