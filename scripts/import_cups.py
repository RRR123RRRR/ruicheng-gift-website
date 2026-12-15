#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
新欧科 钛杯 / 保温杯 / 玻璃杯 产品表导入器
源文件：新欧科 钛杯 保温杯 玻璃杯 产品表 最新.xlsx（3 sheet：钛杯 / 保温杯 / 玻璃杯）
用法：
    $PY scripts/import_cups.py [xlsx路径]
输出：
    site/assets/data/products.js|json（按品牌合并：本表 3 类旧数据被替换，其它品牌保留）
    site/assets/products/<前缀>-<序号>.webp（每款一张主图，≤480px）
口径：
    - 表格只有一个价格列（钛杯=「优惠价」，保温杯/玻璃杯=「单价/元」）→ 全部作为 dealPrice（前台「团购价」大字），不设划线原价。
    - 合并单元格（图片/颜色/材质/包装/外箱/装箱数）自动展开到组内每一行；一张图覆盖多行时组内共用。
    - 类目：钛杯 / 保温杯 / 玻璃杯 各成一类（便于选品）；品牌统一「新欧科」。
"""
import io, json, os, re, sys, time, zipfile
import openpyxl
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
IMG_DIR = os.path.join(SITE, "assets", "products")
DATA_DIR = os.path.join(SITE, "assets", "data")
DEFAULT_XLSX = r"C:\Users\admin\Desktop\采购\采购成本表\12月销售表\新欧科 钛杯 保温杯 玻璃杯 产品表 最新.xlsx"
BRAND = "新欧科"
IMG_SIZE, QUALITY = 480, 74

CATS = [("cup-titanium", "钛杯"), ("cup-thermos", "保温杯"), ("cup-glass", "玻璃杯")]
SHEETS = [
    {"sheet": "钛杯", "prefix": "xkt", "cat": "cup-titanium", "price": "优惠价"},
    {"sheet": "保温杯", "prefix": "xkb", "cat": "cup-thermos", "price": "单价/元"},
    {"sheet": "玻璃杯", "prefix": "xkg", "cat": "cup-glass", "price": "单价/元"},
]


def hkey(v):
    return re.sub(r"\s+", "", str(v).replace("\xa0", "")) if v is not None else ""


def txt(v):
    if v is None:
        return ""
    s = str(v).replace("\r", "\n")
    s = re.sub(r"[ \t]+", " ", s)
    return re.sub(r"\n+", "\n", s).strip()


def num(v):
    if isinstance(v, (int, float)):
        f = float(v)
        return int(f) if f == int(f) else round(f, 2)
    try:
        f = float(txt(v).replace("¥", "").replace("元", "").replace(",", ""))
        return int(f) if f == int(f) else round(f, 2)
    except Exception:
        return None


def save_webp(raw, out_path):
    pil = Image.open(io.BytesIO(raw))
    if pil.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", pil.size, (255, 255, 255))
        p2 = pil.convert("RGBA"); bg.paste(p2, mask=p2.split()[-1]); pil = bg
    else:
        pil = pil.convert("RGB")
    pil.thumbnail((IMG_SIZE, IMG_SIZE), Image.LANCZOS)
    pil.save(out_path, "WEBP", quality=QUALITY, method=4)


def main():
    xlsx = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_XLSX
    if not os.path.exists(xlsx):
        print("找不到文件:", xlsx); sys.exit(1)
    os.makedirs(IMG_DIR, exist_ok=True); os.makedirs(DATA_DIR, exist_ok=True)
    t0 = time.time()
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    zf = zipfile.ZipFile(xlsx)
    all_products = []
    exported = skipped = noimg = 0

    for cfg in SHEETS:
        ws = wb[cfg["sheet"]]
        rows = [list(r) for r in ws.iter_rows(values_only=True)]
        hdr = [hkey(h) for h in rows[0]]
        def ci(name):
            k = hkey(name)
            return hdr.index(k) if k in hdr else None
        i_no, i_cap, i_color = ci("货号"), ci("容量(ml)"), ci("颜色")
        i_mat, i_pack, i_box, i_qty, i_bar = ci("材质"), ci("包装"), ci("外箱") if ci("外箱") is not None else ci("外箱尺寸/cm"), ci("装箱数/只"), ci("条码")
        i_price = ci(cfg["price"])

        # 合并单元格展开（图片 / 颜色 / 材质 / 包装 / 外箱 / 装箱数）
        for rng in ws.merged_cells.ranges:
            val = rows[rng.min_row - 1][rng.min_col - 1] if rng.min_row - 1 < len(rows) else None
            for r in range(rng.min_row, rng.max_row + 1):
                if r - 1 < len(rows) and rng.min_col - 1 < len(rows[r - 1]):
                    rows[r - 1][rng.min_col - 1] = val

        # 图片按行（B 列）映射；合并区域内的行共用组首行图片
        imgrow = {}
        for im in getattr(ws, "_images", []):
            try:
                if im.anchor._from.col == 1:
                    imgrow[im.anchor._from.row + 1] = im
            except Exception:
                continue
        cover = {}
        for rng in ws.merged_cells.ranges:
            if rng.min_col <= 2 <= rng.max_col and rng.min_row in imgrow:
                for r in range(rng.min_row, rng.max_row + 1):
                    cover[r] = rng.min_row

        seq = 0
        for ri in range(2, len(rows) + 1):
            row = rows[ri - 1]
            def cell(j):
                return row[j] if j is not None and j < len(row) else None
            no = txt(cell(i_no))
            if not no:
                continue
            price = num(cell(i_price))
            if price is None:
                continue
            seq += 1
            pid = "%s-%03d" % (cfg["prefix"], seq)
            cap = txt(cell(i_cap)).replace("\n", " ")
            colors = [c.strip() for c in txt(cell(i_color)).split("\n") if c.strip() and c.strip() != "-"]
            color_s = " / ".join(colors)
            name = re.sub(r"\s+", " ", "%s %s %s %s" % (BRAND, cfg["sheet"], no, cap)).strip()

            desc_lines = []
            if txt(cell(i_mat)) and txt(cell(i_mat)) != "-":
                desc_lines.append("材质：" + txt(cell(i_mat)))
            if txt(cell(i_pack)) and txt(cell(i_pack)) != "-":
                desc_lines.append("包装：" + txt(cell(i_pack)))
            if txt(cell(i_box)) and txt(cell(i_box)) != "-":
                desc_lines.append("外箱：" + txt(cell(i_box)))
            if txt(cell(i_qty)) and txt(cell(i_qty)) != "-":
                desc_lines.append("装箱数：" + txt(cell(i_qty)))

            img_src = imgrow.get(ri) or imgrow.get(cover.get(ri, -1))
            img_rel = ""
            if img_src is not None:
                out = os.path.join(IMG_DIR, pid + ".webp")
                if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(xlsx):
                    skipped += 1
                else:
                    try:
                        # 同一张图会被合并区域的多行共用：每次都从 zip 按路径读取，避免 BytesIO 被关闭
                        path = getattr(img_src, "path", None)
                        raw = zf.read(path.lstrip("/")) if path else img_src._data()
                        save_webp(raw, out); exported += 1
                    except Exception as e:
                        print("图片失败", pid, repr(e)[:70])
                if os.path.exists(out):
                    img_rel = "assets/products/" + pid + ".webp"
            if not img_rel:
                noimg += 1

            all_products.append({
                "id": pid, "brand": BRAND, "name": name, "model": no,
                "barcode": txt(cell(i_bar)), "series": cfg["sheet"], "category": cfg["cat"],
                "size": cap, "color": color_s,
                "price": None, "dealPrice": price, "dealLabel": "团购价",
                "desc": "\n".join(desc_lines)[:900], "img": img_rel,
            })
        print("  %-6s 导入 %3d 款" % (cfg["sheet"], seq))
    wb.close()

    # 合并（按品牌替换本表数据）
    data_path = os.path.join(DATA_DIR, "products.json")
    existing = json.load(open(data_path, encoding="utf-8")) if os.path.exists(data_path) else {"products": [], "categories": []}
    old = existing.get("products", [])
    merged = [p for p in old if p.get("brand") != BRAND] + all_products
    counts = {}
    for p in merged:
        counts[p["category"]] = counts.get(p["category"], 0) + 1
    names = {c["id"]: c["name"] for c in existing.get("categories", [])}
    order = [c["id"] for c in existing.get("categories", [])]
    for cid, cn in CATS:
        names[cid] = cn
        if cid not in order:
            order.append(cid)
    categories = [{"id": cid, "name": names.get(cid, cid), "count": counts[cid]} for cid in order if counts.get(cid, 0)]
    payload = {
        "updated": time.strftime("%Y-%m-%d"),
        "brand": "、".join(dict.fromkeys(p.get("brand", "") for p in merged if p.get("brand"))),
        "brands": list(dict.fromkeys(p.get("brand", "") for p in merged if p.get("brand"))),
        "note": "数据由 scripts/import_excel.py / import_hong.py / import_cups.py 自动导入；price=零售价（划线），dealPrice=团购价（主展示）。",
        "categories": categories, "products": merged,
    }
    with open(os.path.join(DATA_DIR, "products.js"), "w", encoding="utf-8") as f:
        f.write("/* 自动生成：scripts/import_cups.py — 请勿手改 */\nwindow.RC_PRODUCTS = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
    json.dump(payload, open(data_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    img_total = sum(os.path.getsize(os.path.join(IMG_DIR, f)) for f in os.listdir(IMG_DIR) if f.endswith(".webp"))
    print("完成 %.1fs | 本次 %d 款 | 合并后 %d 款 / %d 品牌" % (time.time() - t0, len(all_products), len(merged), len(payload["brands"])))
    print("类目:", "；".join("%s=%d" % (c["name"], c["count"]) for c in categories))
    print("图片: 新导出 %d 跳过 %d 无图 %d | 目录共 %d 张 %.1f MB | products.js %d KB" % (
        exported, skipped, noimg, len([f for f in os.listdir(IMG_DIR) if f.endswith(".webp")]),
        img_total / 1048576, os.path.getsize(os.path.join(DATA_DIR, "products.js")) // 1024))


if __name__ == "__main__":
    main()
