#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
新欧科洪货盘表（多 sheet、多品牌）导入器
源文件：新欧科洪货盘表-膳魔师 SKG 艾美特 摩飞 福库 乐扣 徕芬 笑容加 北鼎 双立人 .xlsx
用法：
    $PY scripts/import_hong.py [xlsx路径]
输出：
    site/assets/data/products.js|json （按品牌合并：本表 11 个品牌旧数据被替换，其它品牌保留）
    site/assets/products/<前缀>-<序号>.webp（每款取一张主图，≤480px）
说明：
    - 各 sheet 表头位置/列名不同，见 SHEETS 配置；主图支持两种来源：
        a) 单元格 =DISPIMG("ID_xxx") → 解析 xl/cellimages.xml + rels 取 WPS 嵌入图
        b) Excel 浮动图片（anchors）→ 取该行图片列的一张
    - 价格：price=零售价（划线），dealPrice=优惠价（主展示，标签「团购价」）。
    - 跳过：「目录」sheet；「摩飞个护」sheet（批发价整列为 129，数据疑似合并单元格，且与「摩飞」重复）；
      「康巴赫」仅导入「是否已打开前端展示=是」的行。
"""
import io, json, os, re, sys, time, zipfile
import xml.etree.ElementTree as ET
import openpyxl
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
IMG_DIR = os.path.join(SITE, "assets", "products")
DATA_DIR = os.path.join(SITE, "assets", "data")
DEFAULT_XLSX = r"C:\Users\admin\Desktop\采购\采购成本表\12月销售表\新欧科洪货盘表-膳魔师 SKG 艾美特 摩飞 福库 乐扣 徕芬 笑容加 北鼎 双立人 .xlsx"
IMG_SIZE = 480
QUALITY = 74

CATS = [
    ("kitchen", "厨房电器"), ("living", "生活电器"), ("personal", "个护健康"),
    ("drinkware", "杯壶水具"), ("cookware", "锅具厨具"), ("home", "家居餐具"), ("misc", "其他好物"),
]

# 每个 sheet 的列映射（按表头名归一化后匹配；headerRow 为表头所在行，1-based）
SHEETS = [
    {"sheet": "膳魔师电器", "brand": "膳魔师", "prefix": "ts", "headerRow": 2,
     "name": "颜色SKU", "model": "型号", "series": "品类", "orig": "统一零售价", "deal": "优惠价（含税运）",
     "img": "图片", "desc": ["备注"]},
    {"sheet": "艾美特电风扇", "brand": "艾美特", "prefix": "amt", "headerRow": 1,
     "name": "品名", "model": "型号", "color": "颜色", "barcode": "条形码", "orig": "零售价", "deal": "优惠价含税运",
     "img": "图片", "desc": ["参数", "介绍"]},
    {"sheet": "摩飞", "brand": "摩飞", "prefix": "mf", "headerRow": 2,
     "name": "产品名称", "model": "型号", "series": "类目", "orig": "零售价", "deal": "优惠价【含税远】",
     "img": "图片", "desc": ["赠品权益", "备注"]},
    {"sheet": "徕芬", "brand": "徕芬", "prefix": "lf", "headerRow": 1,
     "name": "产品名称", "model": "型号", "color": "颜色", "barcode": "69码", "orig": "标准零售价", "deal": "优惠价",
     "img": "图片", "size": "产品尺寸", "desc": ["产品参数", "箱规"]},
    {"sheet": "SKG", "brand": "SKG", "prefix": "skg", "headerRow": 1,
     "name": "产品名称", "model": "型号", "color": "颜色", "series": "类型", "barcode": "69码",
     "orig": "标准零售价", "deal": "优惠价格", "img": "图片", "desc": ["产品参数"]},
    {"sheet": "usmile笑容加", "brand": "usmile笑容加", "prefix": "usm", "headerRow": 1,
     "name": "型号", "model": "型号", "orig": "官旗价", "deal": "优惠价格", "img": "产品图片"},
    {"sheet": "有色", "brand": "有色", "prefix": "ys", "headerRow": 1,
     "name": "产品名称", "model": "型号", "color": "颜色", "barcode": "69码", "orig": "标准零售价", "deal": "优惠价格",
     "img": "图片", "size": "尺寸", "desc": ["产品参数", "箱规"]},
    {"sheet": "BUYDEEM北鼎", "brand": "北鼎", "prefix": "bdy", "headerRow": 1,
     "name": "产品名称", "model": "物料号", "series": "品类", "barcode": "69码", "orig": "零售价", "deal": "优惠价格",
     "img": "产品图片", "size": "产品尺寸", "desc": ["核心卖点", "产品参数", "彩盒尺寸", "箱规"]},
    {"sheet": "乐扣乐扣", "brand": "乐扣乐扣", "prefix": "lkl", "headerRow": 1,
     "name": "产品名称", "model": "产品型号", "barcode": "商品条码", "orig": "零售价", "deal": "优惠价格",
     "img": "产品图片", "desc": ["产品参数"]},
    {"sheet": "康巴赫", "brand": "康巴赫", "prefix": "kbh", "headerRow": 2,
     "name": "商品名称", "model": "型号", "barcode": "商品条形码(69码)", "orig": "零售价", "deal": "优惠价（元）",
     "img": "产品图片", "desc": ["参数", "商品描述"], "filter": ("是否已打开前端展示", "是")},
    {"sheet": "BRUNO博鲁诺", "brand": "BRUNO博鲁诺", "prefix": "bruno", "headerRow": 2,
     "name": "产品名称", "model": "型号", "color": "颜色", "barcode": "产品条码", "orig": "零售价", "deal": "优惠价",
     "img": "图片", "desc": []},
]

PERSONAL_SHEETS = {"徕芬", "SKG", "usmile笑容加", "有色"}


def classify(sheet, series, name):
    s = (name or "") + " " + (series or "")
    if sheet in PERSONAL_SHEETS:
        return "personal"
    if sheet == "艾美特电风扇":
        return "living"
    if sheet == "BUYATEM":
        return "kitchen"
    if sheet == "BUYDEEM北鼎":
        m = {"餐饮具": "home", "烹饪具": "cookware", "烹饪具配件": "cookware"}
        if series in m:
            return m[series]
        if series in ("养生壶", "养生壶配件", "电热水壶", "饮水机", "饮水机配件", "空气炸锅", "烤箱", "烤箱配件", "电器", "蒸锅", "蒸锅配件"):
            return "kitchen"
    if sheet == "摩飞":
        m = {"西式厨电": "kitchen", "中式厨电": "kitchen", "净水电器": "kitchen", "母婴电器": "kitchen",
             "环境电器": "living", "家居电器": "living", "生活电器": "living", "个护电器": "personal"}
        if series in m:
            return m[series]
    if sheet == "BRUNO博鲁诺":
        return "cookware" if any(k in s for k in ("刀", "铲", "砧板")) else "kitchen"
    if any(k in s for k in ("保温杯", "保温壶", "杯", "水壶", "热水瓶", "焖烧")):
        return "drinkware"
    if any(k in s for k in ("炒锅", "锅具", "煎锅", "汤锅", "奶锅", "刀具", "砧板", "锅铲", "不粘锅")):
        return "cookware"
    if any(k in s for k in ("按摩", "吹风", "剃须", "牙刷", "冲牙", "美容", "筋膜")):
        return "personal"
    if any(k in s for k in ("风扇", "净化", "取暖", "加湿", "空气循环")):
        return "living"
    if any(k in s for k in ("餐具", "碗", "盘", "收纳", "饭盒", "保鲜")):
        return "home"
    return "kitchen"


def norm(v):
    return re.sub(r"[ \t]+", " ", str(v).replace("\r", "\n")).strip() if v is not None else ""


def hkey(v):
    return re.sub(r"\s+", "", str(v).replace("\xa0", "")) if v is not None else ""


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


def parse_cellimages(z):
    """WPS cellimages.xml → {ID_xxx: 'xl/media/imageN.png'}"""
    out = {}
    try:
        rels = z.read("xl/_rels/cellimages.xml.rels").decode("utf-8")
    except KeyError:
        return out
    rel_map = {m.group(1): m.group(2) for m in re.finditer(r'Id="([^"]+)"[^>]*Target="([^"]+)"', rels)}
    xml = z.read("xl/cellimages.xml").decode("utf-8")
    for block in re.findall(r"<(?:\w+:)?cellImage\b.*?</(?:\w+:)?cellImage>", xml, re.S):
        nm = re.search(r'name="(ID_[^"]+)"', block)
        em = re.search(r'r:embed="([^"]+)"', block)
        if nm and em and em.group(1) in rel_map:
            tgt = rel_map[em.group(1)].lstrip("/")
            if not tgt.startswith("xl/"):
                tgt = "xl/" + tgt
            out[nm.group(1)] = tgt
    return out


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
    z = zipfile.ZipFile(xlsx)
    cellimg = parse_cellimages(z)
    print("cellimages 映射:", len(cellimg))
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    print("workbook loaded %.1fs" % (time.time() - t0))

    all_products, brand_set = [], set()
    exported = skipped = no_img = 0
    for cfg in SHEETS:
        ws = wb[cfg["sheet"]]
        rows = list(ws.iter_rows(values_only=True))
        hr = cfg["headerRow"]
        hdr = [hkey(h) for h in rows[hr - 1]]
        def col(key):
            v = cfg.get(key)
            if not v: return None
            k = hkey(v)
            return hdr.index(k) if k in hdr else None
        name_i = col("name")
        if name_i is None:
            print("!! 找不到名称列", cfg["sheet"], cfg.get("name"), "| hdr:", hdr[:12]); continue
        idx = {k: col(k) for k in ("model", "color", "barcode", "series", "size", "orig", "deal", "img")}
        desc_idxs = [hdr.index(hkey(d)) for d in (cfg.get("desc") or []) if hkey(d) in hdr]
        filt = None
        if cfg.get("filter"):
            fk, fv = cfg["filter"]
            if hkey(fk) in hdr: filt = (hdr.index(hkey(fk)), fv)
        name_i_0 = name_i

        # 该 sheet 的浮动图片：行 → {列: image}
        anchors = {}
        for im in getattr(ws, "_images", []):
            try:
                r = im.anchor._from.row + 1; c = im.anchor._from.col
            except Exception:
                continue
            anchors.setdefault(r, {})[c] = im

        seq = 0; cnt = 0
        for i, row in enumerate(rows[hr:], start=hr + 1):
            def cell(k):
                j = idx.get(k)
                return row[j] if j is not None and j < len(row) else None
            if filt and str(row[filt[0]] or "").strip() != filt[1]:
                continue
            raw_name = norm(cell("name")) if False else norm(row[name_i])
            if not raw_name or raw_name.startswith("="):
                continue
            if raw_name in ("品名", "产品名称", "商品名称", "型号"):
                continue
            seq += 1
            brand = cfg["brand"]
            name = raw_name if brand.split("/")[0][:2] in raw_name or brand in raw_name else (brand + " " + raw_name)
            name = re.sub(r"\s+", " ", name).strip()
            series = norm(cell("series")) if idx.get("series") is not None else ""
            desc_parts = []
            for di in desc_idxs:
                t = norm(row[di] if di < len(row) else "")
                if t and t not in ("/", "-"):
                    desc_parts.append(t)
            desc = "\n".join(desc_parts)
            orig = num(cell("orig")); deal = num(cell("deal"))
            if deal is None and orig is not None:
                deal, orig = orig, None
            if deal is None and orig is None:
                continue
            pid = "%s-%03d" % (cfg["prefix"], seq)

            # 主图
            image_ref = None  # ('media', path) or ('anchored', img)
            if idx.get("img") is not None and idx["img"] < len(row):
                v = row[idx["img"]]
                if isinstance(v, str) and "DISPIMG" in v:
                    m = re.search(r"ID_[0-9A-Fa-f]+", v)
                    if m and m.group(0) in cellimg:
                        image_ref = ("media", cellimg[m.group(0)])
            if image_ref is None and i in anchors:
                a = anchors[i]
                if idx.get("img") is not None and idx["img"] in a:
                    image_ref = ("anchored", a[idx["img"]])
                else:
                    image_ref = ("anchored", a[sorted(a.keys())[0]])

            img_rel = ""
            if image_ref is not None:
                out = os.path.join(IMG_DIR, pid + ".webp")
                if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(xlsx):
                    skipped += 1
                else:
                    try:
                        raw = z.read(image_ref[1]) if image_ref[0] == "media" else image_ref[1]._data()
                        save_webp(raw, out); exported += 1
                    except Exception as e:
                        print("图片失败", pid, repr(e)[:70])
                if os.path.exists(out):
                    img_rel = "assets/products/" + pid + ".webp"
            if not img_rel:
                no_img += 1

            size = norm(cell("size")) if idx.get("size") is not None else ""
            size = re.sub(r"\s*\n\s*", " ", size)[:60]
            all_products.append({
                "id": pid, "brand": brand, "name": name,
                "model": norm(cell("model")) if idx.get("model") is not None else "",
                "barcode": re.sub(r"\s+", " ", norm(cell("barcode")))[:80] if idx.get("barcode") is not None else "",
                "series": series, "category": classify(cfg["sheet"], series, raw_name),
                "size": size, "color": re.sub(r"\s+", " ", norm(cell("color")))[:40] if idx.get("color") is not None else "",
                "price": orig, "dealPrice": deal, "dealLabel": "团购价",
                "desc": desc[:900], "img": img_rel,
            })
            brand_set.add(brand); cnt += 1
        print("  %-12s %-10s 导入 %3d 行" % (cfg["sheet"], cfg["brand"], cnt))
    wb.close()

    # 合并
    data_path = os.path.join(DATA_DIR, "products.json")
    existing = {"products": [], "categories": []}
    if os.path.exists(data_path):
        existing = json.load(open(data_path, encoding="utf-8"))
    old = existing.get("products", [])
    merged = [p for p in old if p.get("brand") not in brand_set] + all_products
    counts = {}
    for p in merged:
        counts[p["category"]] = counts.get(p["category"], 0) + 1
    names = {c["id"]: c["name"] for c in existing.get("categories", [])}
    order = [c["id"] for c in existing.get("categories", [])] + [c for c, _ in CATS]
    for cid, cn in CATS:
        names[cid] = cn
    categories = [{"id": cid, "name": names.get(cid, cid), "count": counts[cid]} for cid in order if counts.get(cid, 0)]
    payload = {
        "updated": time.strftime("%Y-%m-%d"),
        "brands": sorted(set(p.get("brand", "") for p in merged if p.get("brand"))),
        "note": "数据由 scripts/import_excel.py / import_hong.py 自动导入；price=零售价（划线），dealPrice=团购价（主展示）。",
        "categories": categories, "products": merged,
    }
    with open(os.path.join(DATA_DIR, "products.js"), "w", encoding="utf-8") as f:
        f.write("/* 自动生成：scripts/import_hong.py — 请勿手改 */\nwindow.RC_PRODUCTS = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
    json.dump(payload, open(data_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    img_total = sum(os.path.getsize(os.path.join(IMG_DIR, f)) for f in os.listdir(IMG_DIR) if f.endswith(".webp"))
    print("完成 %.1fs | 本次 %d 款（%d 个品牌）| 合并后共 %d 款" % (time.time() - t0, len(all_products), len(brand_set), len(merged)))
    print("类目:", "；".join("%s=%d" % (c["name"], c["count"]) for c in categories))
    print("图片: 新导出 %d 跳过 %d 无图 %d | 目录共 %d 张 %.1f MB | products.js %d KB" % (
        exported, skipped, no_img, len([f for f in os.listdir(IMG_DIR) if f.endswith(".webp")]),
        img_total / 1048576, os.path.getsize(os.path.join(DATA_DIR, "products.js")) // 1024))


if __name__ == "__main__":
    main()
