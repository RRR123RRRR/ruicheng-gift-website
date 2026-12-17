#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
导入「新欧科 2027年年货节报价表.xls」到官网货盘（产品中心 · 年货礼盒）：
  源 xls：C:\\Users\\admin\\Desktop\\采购\\采购成本表\\12月销售表\\新欧科 2027年年货节报价表.xls
  先转 xlsx（本机 WPS COM，一次即可）：
    powershell -NoProfile -Command "$et=New-Object -ComObject Ket.Application; $wb=$et.Workbooks.Open('<xls>',0,$true); $wb.SaveAs('<out.xlsx>',51); $wb.Close($false); $et.Quit()"
  再跑：$PY scripts/extract_nianhuo.py [可选: xlsx 路径]
输出：
  site/assets/nh/nh-001….webp         商品图（长边 ≤900，WebP q80）
  site/assets/data/nianhuo.json/.js   window.RC_NIANHUO（categories=8 类 / products）
"""
import io, os, re, sys, json, zipfile, collections
import openpyxl
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
OUT_IMG = os.path.join(SITE, "assets", "nh")
DATA = os.path.join(SITE, "assets", "data")
XLSX = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\admin\AppData\Local\hermes\cache\scratch\nianhuo\nianhuo.xlsx"

CATS = [
    ("nh-snack", "休闲零食礼盒", ["百草味", "三只松鼠", "良品铺子", "自然派", "旺旺", "徐福记", "徐福记常规品", "奥利奥", "谷米多", "如水", "茶颜悦色", "澳门永辉"]),
    ("nh-nut", "坚果炒货", ["洽洽&臻味&蒙鑫坚果系列"]),
    ("nh-choc", "巧克力糕点", ["德芙巧克力", "费列罗&瑞士莲&皇冠&蓝罐&角力士", "迪士尼&法丽兹&来利洪", "ADOL高端曲奇", "云上布拉"]),
    ("nh-cereal", "麦片冲饮", ["西麦", "雀巢"]),
    ("nh-meat", "肉类腊味", ["双汇", "卡宴&名门匠师腊味", "广州酒家&皇上皇腊味"]),
    ("nh-tonic", "滋补养生", ["官栈"]),
    ("nh-grain", "米面粮油", ["米面粮油"]),
    ("nh-home", "家居日用", ["洁丽雅"]),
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
    return s.strip()


def num(v):
    if v is None or v == "":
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


def main():
    os.makedirs(OUT_IMG, exist_ok=True)
    z = zipfile.ZipFile(XLSX)
    wb = openpyxl.load_workbook(XLSX, read_only=True, data_only=True)
    wb_f = openpyxl.load_workbook(XLSX, read_only=True, data_only=False)  # 取 =DISPIMG("ID_...") 公式

    # WPS 单元格图片：xl/cellimages.xml 里 ID -> media（这类行在 drawing 里只挂了「主推品/王炸爆品」小勋章，必须用单元格图）
    cellimg = {}
    if "xl/cellimages.xml" in z.namelist() and "xl/_rels/cellimages.xml.rels" in z.namelist():
        ci = z.read("xl/cellimages.xml").decode("utf-8", "ignore")
        crels = z.read("xl/_rels/cellimages.xml.rels").decode("utf-8", "ignore")
        crmap = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="(?:/xl/)?(?:media/)?([^"]+)"', crels))
        for m in re.finditer(r'<xdr:cNvPr[^>]*name="([^"]+)"[^>]*/>.*?<a:blip[^>]*r:embed="(rId\d+)"', ci, re.S):
            tgt = crmap.get(m.group(2), "")
            cellimg[m.group(1)] = tgt.split("/")[-1]
    print("cellimages:", len(cellimg))

    # 每张 sheet 的 drawing → media
    def sheet_images(sheet_names):
        """返回 {sheet_name: {row0: media_path}}"""
        # workbook.xml: sheet name -> rId；workbook.xml.rels: rId -> sheetN.xml
        wbx = z.read("xl/workbook.xml").decode("utf-8", "ignore")
        wbrels = z.read("xl/_rels/workbook.xml.rels").decode("utf-8", "ignore")
        rid2target = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="([^"]+)"', wbrels))
        name2rid = {n.replace("&amp;", "&"): r for n, r in re.findall(r'<sheet[^>]*name="([^"]+)"[^>]*r:id="(rId\d+)"', wbx)}
        out = {}
        for nm in sheet_names:
            rid = name2rid.get(nm)
            res = {}
            if not rid:
                out[nm] = res
                continue
            sheetxml = rid2target.get(rid, "").replace("worksheets/", "worksheets/")
            rels_path = "xl/worksheets/_rels/" + os.path.basename(sheetxml) + ".rels"
            if rels_path not in z.namelist():
                out[nm] = res
                continue
            rels = z.read(rels_path).decode("utf-8", "ignore")
            m = re.search(r'Target="\.\./drawings/(drawing\d+\.xml)"', rels)
            if not m:
                out[nm] = res
                continue
            dpath = "xl/drawings/" + m.group(1)
            drels_path = "xl/drawings/_rels/" + m.group(1) + ".rels"
            drels = z.read(drels_path).decode("utf-8", "ignore") if drels_path in z.namelist() else ""
            rid2media = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="\.\./media/([^"]+)"', drels))
            dxml = z.read(dpath).decode("utf-8", "ignore")
            for am in re.finditer(r'<xdr:(?:twoCellAnchor|oneCellAnchor)[^>]*>(.*?)</xdr:(?:twoCellAnchor|oneCellAnchor)>', dxml, re.S):
                blk = am.group(1)
                fr = re.search(r'<xdr:from><xdr:col>(\d+)</xdr:col>.*?<xdr:row>(\d+)</xdr:row>', blk)
                bl = re.search(r'<a:blip[^>]*r:embed="(rId\d+)"', blk)
                if not (fr and bl):
                    continue
                col0, row0 = int(fr.group(1)), int(fr.group(2))
                media = rid2media.get(bl.group(1))
                if not media:
                    continue
                res.setdefault(row0, []).append((col0, media))
            # 同一行可能叠了「主推品/王炸爆品」勋章等小图：取面积最大的一张（= 礼盒主图）
            out[nm] = {r: pick_best(v) for r, v in res.items() if v}
        return out

    _dim_cache = {}

    def media_area(media):
        if media in _dim_cache:
            return _dim_cache[media]
        try:
            im = Image.open(io.BytesIO(z.read("xl/media/" + media)))
            a = im.size[0] * im.size[1]
        except Exception:
            a = 0
        _dim_cache[media] = a
        return a

    def pick_best(cands):
        # 先限 B 列（col==1）；再按像素面积取最大
        bcol = [c for c in cands if c[0] == 1]
        pool = bcol if bcol else cands
        return max(pool, key=lambda c: media_area(c[1]))[1]

    names = wb.sheetnames
    imgmap = sheet_images(names)
    dispimg = {}  # (sheet, row_index) -> media
    for wsf in wb_f.worksheets:
        for i, r in enumerate(wsf.iter_rows(values_only=True)):
            for c in r:
                if isinstance(c, str) and "DISPIMG" in c:
                    mm = re.search(r'DISPIMG\(\s*"([^"]+)"', c)
                    if mm and mm.group(1) in cellimg:
                        dispimg[(wsf.title.strip(), i)] = cellimg[mm.group(1)]
                    break
    print("dispimg cells:", len(dispimg))
    print("sheets:", len(names), "| sheets with images:", sum(1 for v in imgmap.values() if v))

    rows = []
    for ws in wb.worksheets:
        sheet = clean(ws.title).replace("&", "&")
        cat = SHEET2CAT.get(sheet)
        if not cat:
            print("  [skip sheet]", sheet)
            continue
        data = list(ws.iter_rows(values_only=True))
        hdr = None
        for i, r in enumerate(data[:6]):
            txt = [str(c) for c in r if c is not None]
            if any(("产品名称" in t or "礼盒名称" in t or "品名" in t) for t in txt):
                hdr = i
                break
        if hdr is None:
            print("  [no header]", sheet)
            continue
        cols = [clean(c) for c in data[hdr]]
        idx = {}
        for j, h in enumerate(cols):
            if ("产品名称" in h or "礼盒名称" in h or "品名" in h) and "name" not in idx:
                idx["name"] = j
            elif "内配" in h and "comp" not in idx:
                idx["comp"] = j
            elif ("净含量" in h or "克重" in h) and "net" not in idx:
                idx["net"] = j
            elif "箱规" in h and "carton" not in idx:
                idx["carton"] = j
            elif h == "零售价" or ("零售价" in h and "price" not in idx):
                idx["price"] = j
            elif "特惠团购价" in h and "deal" not in idx:
                idx["deal"] = j
            elif "条形码" in h and "code" not in idx:
                idx["code"] = j
            elif ("链接" in h) and "link" not in idx:
                idx["link"] = j
            elif "备注" in h and "note" not in idx:
                idx["note"] = j
        if "name" not in idx or "deal" not in idx:
            print("  [no name/deal col]", sheet, cols[:10])
            continue
        im = imgmap.get(sheet, {})

        def cell(r, k):
            j = idx.get(k)
            return r[j] if j is not None and j < len(r) else None

        for i in range(hdr + 1, len(data)):
            r = data[i]
            nm = re.sub(r"\s*\n\s*", " ", clean(cell(r, "name"))).strip()
            nm = re.sub(r"\s{2,}", " ", nm)
            if not nm:
                continue
            media = dispimg.get((ws.title.strip(), i)) or dispimg.get((sheet, i)) or im.get(i)
            deal = num(cell(r, "deal"))
            price = num(cell(r, "price"))
            if deal is None and price is None:
                continue
            rows.append({
                "sheet": sheet, "cat": cat, "name": nm,
                "comp": clean(cell(r, "comp")), "net": clean(cell(r, "net")),
                "carton": clean(cell(r, "carton")), "note": clean(cell(r, "note")),
                "code": clean(cell(r, "code")), "link": clean(cell(r, "link")),
                "price": price, "deal": deal, "media": media, "_row": i + 1,
            })

    # 去重
    seen = set()
    uniq = []
    for r in rows:
        key = (r["sheet"], re.sub(r"\s+", "", r["name"]), r["code"], r["price"])
        if key in seen:
            continue
        seen.add(key)
        uniq.append(r)
    with_img = [r for r in uniq if r["media"]]
    print("rows:", len(rows), "-> unique:", len(uniq), "| with image:", len(with_img))

    order = {c[0]: i for i, c in enumerate(CATS)}
    uniq.sort(key=lambda r: (order[r["cat"]], r["sheet"], r["_row"]))

    def save_webp(media, out_path, max_side=900, quality=80):
        raw = z.read("xl/media/" + media)
        im2 = Image.open(io.BytesIO(raw))
        if im2.mode in ("RGBA", "LA", "P"):
            bg = Image.new("RGB", im2.size, (255, 255, 255))
            im3 = im2.convert("RGBA")
            bg.paste(im3, mask=im3.split()[-1])
            im2 = bg
        else:
            im2 = im2.convert("RGB")
        w, h = im2.size
        sc = min(1.0, float(max_side) / max(w, h))
        if sc < 1.0:
            im2 = im2.resize((max(1, int(w * sc)), max(1, int(h * sc))), Image.LANCZOS)
        im2.save(out_path, "WEBP", quality=quality, method=6)

    products, stats = [], collections.OrderedDict((c[0], {"name": c[1], "n": 0, "imgs": 0}) for c in CATS)
    n = 0
    for r in uniq:
        n += 1
        pid = "nh-%03d" % n
        img = ""
        if r["media"]:
            img = "assets/nh/%s.webp" % pid
            save_webp(r["media"], os.path.join(OUT_IMG, pid + ".webp"))
            stats[r["cat"]]["imgs"] += 1
        deal = round(r["deal"], 1) if r["deal"] is not None else None
        price = round(r["price"], 1) if r["price"] is not None else None
        if price is not None and deal is not None and price <= deal:
            price = None
        desc_bits = []
        if r["comp"]:
            desc_bits.append("内配：" + r["comp"])
        if r["net"]:
            desc_bits.append("净含量：" + r["net"])
        if r["carton"]:
            desc_bits.append("箱规：" + r["carton"])
        if r["code"]:
            desc_bits.append("条形码：" + r["code"])
        if r["note"]:
            desc_bits.append("备注：" + r["note"])
        products.append({
            "id": pid, "category": "nh", "sub": r["cat"], "subName": next(c[1] for c in CATS if c[0] == r["cat"]),
            "series": next(c[1] for c in CATS if c[0] == r["cat"]),
            "brand": (re.search(r"【([^】]{1,12})】", r["name"]).group(1).strip() if re.search(r"【([^】]{1,12})】", r["name"]) else r["sheet"]), "model": r["code"] if r["code"] not in ("", "/", "-") else "",
            "name": r["name"], "size": r["net"], "color": r["carton"], "img": img,
            "dealPrice": deal, "price": price, "dealLabel": "特惠团购价",
            "desc": "\n".join(desc_bits)[:600],
        })
        stats[r["cat"]]["n"] += 1

    cats = [{"id": c[0], "name": c[1], "count": stats[c[0]]["n"], "imgs": stats[c[0]]["imgs"]} for c in CATS if stats[c[0]]["n"] > 0]
    out = {
        "updated": "2026-12-16",
        "brand": "新欧科 · 年货节",
        "brands": sorted({p["brand"] for p in products}),
        "source": "新欧科 2027年年货节报价表",
        "note": "特惠团购价（含税不含运）为主价，零售价为划线原价；数据来自《新欧科 2027年年货节报价表》Excel（自动提取）。",
        "categories": cats,
        "products": products,
    }
    json.dump(out, open(os.path.join(DATA, "nianhuo.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(DATA, "nianhuo.js"), "w", encoding="utf-8").write(
        "/* 自动生成：scripts/extract_nianhuo.py — 请勿手改 */\nwindow.RC_NIANHUO = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")

    tot = sum(os.path.getsize(os.path.join(OUT_IMG, f)) for f in os.listdir(OUT_IMG))
    print("products:", len(products), "| no image:", len(products) - len([p for p in products if p["img"]]))
    print("categories:", [(c["id"], c["name"], c["count"], c["imgs"]) for c in cats])
    print("images: %d (%.1f MB) | nianhuo.js %.0f KB" % (len(os.listdir(OUT_IMG)), tot / 1e6, os.path.getsize(os.path.join(DATA, "nianhuo.js")) / 1024))
    for p in products[:3]:
        print(" sample:", p["id"], p["subName"], "|", p["name"], "| deal", p["dealPrice"], "orig", p["price"], "|", p["img"])


if __name__ == "__main__":
    main()
