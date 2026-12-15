#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
导入【富安娜报价 - 新欧科-最新.xlsx】货盘 → 网站产品库
用法：
    $PY scripts/import_fulanna.py [excel路径]
输出：
    site/assets/data/products.js   （window.RC_PRODUCTS = {...}，供页面直接 <script> 加载，file:// 也能用）
    site/assets/data/products.json （同内容 JSON，供其他程序 / 后续品牌合并使用）
    site/assets/products/<id>.webp （产品图，压缩到 ≤520px）
说明：
    - 只导出台面上的「销售单价」；「价格」列为成本/供货价，不进入前台数据。
    - 销售单价为空的产品 price=null，页面显示「详询」。
    - 品牌/系列/规格/颜色等字段可继续被其它品牌的导入脚本复用（见 scripts/README.md）。
"""
import sys, os, json, re, time
import openpyxl
from openpyxl.utils import get_column_letter
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
IMG_DIR = os.path.join(SITE, "assets", "products")
DATA_DIR = os.path.join(SITE, "assets", "data")
DEFAULT_XLSX = r"C:\Users\admin\Desktop\采购\采购成本表\12月销售表\富安娜报价 - 新欧科-最新.xlsx"

# 系列 → 网站类目（可按需要扩充）
CATEGORY_MAP = [
    ("bedding", "床品套件", ["素绣套件", "磨毛套件", "纯棉套件", "素色套件", "素提套件", "印花套件", "中性套件", "涤棉套件", "牛奶绒四件套"]),
    ("quilt", "被芯", ["夏被", "四季被", "蚕丝被", "羊毛被", "冬厚被", "化纤冬被", "鹅绒被", "纯棉冬被", "二合一被"]),
    ("pillow", "枕芯", ["慢回弹枕", "草本枕", "乳胶枕", "化纤枕"]),
    ("mat", "凉席", ["凉席"]),
    ("blanket", "毛毯", ["毛毯"]),
    ("towel", "毛巾浴巾", ["毛方浴"]),
]
CAT_NAME = {cid: name for cid, name, _ in CATEGORY_MAP}
SERIES2CAT = {s: cid for cid, _, series in CATEGORY_MAP for s in series}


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
    xlsx = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_XLSX
    if not os.path.exists(xlsx):
        print("找不到文件:", xlsx); sys.exit(1)
    os.makedirs(IMG_DIR, exist_ok=True)
    os.makedirs(DATA_DIR, exist_ok=True)

    t0 = time.time()
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    ws = wb.worksheets[0]
    rows = list(ws.iter_rows(values_only=True))
    hdr = [norm(h) for h in rows[0]]
    idx = {h: i for i, h in enumerate(hdr)}
    need = ["序号", "品牌", "69条形码", "厂家型号", "上架产品名称", "特征（产品系列）", "规格尺寸", "颜色", "产品介绍", "销售单价"]
    for n in need:
        if n not in idx:
            print("缺少列:", n); sys.exit(1)

    # 每行主图（F 列 = 产品图片，第 6 列）→ 行号 → PIL Image
    row_img = {}
    for im in ws._images:
        try:
            r = im.anchor._from.row + 1  # excel 行号（1-based）
            c = im.anchor._from.col     # 0-based 列
        except Exception:
            continue
        if c == 5 and r not in row_img:
            row_img[r] = im

    products = []
    cat_counts = {}
    exported = 0
    skipped_existing = 0
    missing_price = 0
    for i, row in enumerate(rows[1:], start=2):
        name = clean_name(norm(row[idx["上架产品名称"]]))
        if not name:
            continue
        seq = row[idx["序号"]]
        try:
            seq_i = int(seq)
        except Exception:
            seq_i = len(products) + 1
        pid = "fn-%03d" % seq_i
        series = norm(row[idx["特征（产品系列）"]])
        cat = SERIES2CAT.get(series, "other")
        size = norm(row[idx["规格尺寸"]])
        size = re.sub(r"\s*\n\s*", " / ", size)
        desc = norm(row[idx["产品介绍"]])
        if desc and not desc.startswith("【") and "】" in desc[:14]:
            desc = "【" + desc
        price = num(row[idx["销售单价"]])
        if price is None:
            missing_price += 1

        img_rel = ""
        im = row_img.get(i)
        if im is not None:
            out = os.path.join(IMG_DIR, pid + ".webp")
            if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(xlsx):
                skipped_existing += 1
            else:
                try:
                    import io as _io
                    pil = Image.open(_io.BytesIO(im._data()))
                    if pil.mode in ("RGBA", "LA", "P"):
                        bg = Image.new("RGB", pil.size, (255, 255, 255))
                        p2 = pil.convert("RGBA")
                        bg.paste(p2, mask=p2.split()[-1])
                        pil = bg
                    else:
                        pil = pil.convert("RGB")
                    pil.thumbnail((520, 520), Image.LANCZOS)
                    pil.save(out, "WEBP", quality=76, method=4)
                    exported += 1
                except Exception as e:
                    print("图片失败", pid, repr(e)[:80])
            if os.path.exists(out):
                img_rel = "assets/products/" + pid + ".webp"

        products.append({
            "id": pid, "brand": clean_name(norm(row[idx["品牌"]])) or "富安娜",
            "name": name, "model": clean_name(norm(row[idx["厂家型号"]])),
            "barcode": clean_name(norm(row[idx["69条形码"]])),
            "series": series, "category": cat, "size": size,
            "color": norm(row[idx["颜色"]]), "price": price,
            "desc": desc[:900], "img": img_rel,
        })
        cat_counts[cat] = cat_counts.get(cat, 0) + 1

    wb.close()
    order = [c for c, _, _ in CATEGORY_MAP] + ["other"]
    cats = [{"id": c, "name": CAT_NAME.get(c, "其他家纺"), "count": cat_counts.get(c, 0)} for c in order if cat_counts.get(c, 0)]
    payload = {
        "updated": time.strftime("%Y-%m-%d"),
        "brand": "富安娜",
        "source": os.path.basename(xlsx),
        "note": "数据由 scripts/import_fulanna.py 自动导入；仅展示销售单价，成本价不公开；空价显示「详询」。",
        "categories": cats,
        "products": products,
    }
    js = "/* 自动生成：scripts/import_fulanna.py — 请勿手改 */\nwindow.RC_PRODUCTS = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n"
    with open(os.path.join(DATA_DIR, "products.js"), "w", encoding="utf-8") as f:
        f.write(js)
    with open(os.path.join(DATA_DIR, "products.json"), "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)

    img_total = sum(os.path.getsize(os.path.join(IMG_DIR, f)) for f in os.listdir(IMG_DIR) if f.endswith(".webp"))
    print("完成 %.1fs" % (time.time() - t0))
    print("产品数:", len(products), "| 有售价:", len(products) - missing_price, "| 无售价(详询):", missing_price)
    print("类目:", "；".join("%s=%d" % (c["name"], c["count"]) for c in cats))
    print("图片: 新导出 %d，已存在跳过 %d，共 %d 张，合计 %.1f MB" % (exported, skipped_existing, len([f for f in os.listdir(IMG_DIR) if f.endswith('.webp')]), img_total / 1048576))
    print("数据文件: %s (%d KB)" % (os.path.join("site", "assets", "data", "products.js"), os.path.getsize(os.path.join(DATA_DIR, "products.js")) // 1024))


if __name__ == "__main__":
    main()
