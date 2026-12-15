#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
瑞呈礼品产品手册 PPT 提取器（161 页 → 网站「礼赠方案」页 + 成功案例 + 合作品牌 logo 墙）

源：瑞呈礼品产品手册202612 14.pptx（~919MB，161 页，550 张图 875MB）
用法：
    $PY scripts/extract_handbook.py [pptx路径]
输出：
    site/assets/data/handbook.js|json   → window.RC_HANDBOOK（与 products.js 同结构，直接复用 products 页渲染）
    site/assets/handbook/<id>.webp      → 每款/每页主图（≤900px，WebP q80，高品质压缩）
    site/assets/cases/<id>-N.webp       → 案例图（≤1200px，WebP q82）
    site/assets/brands/logo-XX.webp     → 合作品牌 logo（去白边、增强对比、≤180px）
    site/assets/data/handbook_meta.json → 案例信息 + 品牌 logo 列表（供 cases.html / index.html 使用）
说明：
    - PPT 里没有价格列 → 手册产品 price/dealPrice 均为 null，前台显示「详询」，点询价走 contact.html?product=...
    - 产品标题自动提取（短文本候选 + 跨页重复 + 编号前缀打分；无候选时从描述首句截取），原始结果见输出报告。
    - 分类按手册章节：节庆礼盒 / 商务伴手礼 / 办公用品 / 保险行销 / 高校文创 / 常备现货快反 / 宣传随手礼 / 员工福利 / ZGA精选 / REMAX精选。
"""
import io, json, os, re, sys, time
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from PIL import Image, ImageOps, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
A = os.path.join(SITE, "assets")
for d in ("handbook", "cases", "brands", "data"):
    os.makedirs(os.path.join(A, d), exist_ok=True)
DEFAULT_PPTX = r"C:\Users\admin\Desktop\采购\采购成本表\12月销售表\瑞呈礼品产品手册202612 14.pptx"

# 产品章节：(起始页, 结束页, 类目id, 类目名, 前缀)
SECTIONS = [
    (23, 33, "hb-festival", "节庆礼盒", "hbf"),
    (34, 49, "hb-business", "商务伴手礼", "hbb"),
    (50, 59, "hb-office", "办公用品", "hbo"),
    (60, 94, "hb-insurance", "保险行销", "hbi"),
    (95, 102, "hb-campus", "高校文创", "hbc"),
    (103, 113, "hb-ready", "常备现货快反", "hbr"),
    (114, 119, "hb-promo", "宣传随手礼", "hbp"),
    (120, 126, "hb-welfare", "员工福利", "hbw"),
    (127, 138, "hb-zga", "ZGA精选单品", "hbz"),
    (139, 160, "hb-remax", "REMAX精选单品", "hbx"),
]
# 成功案例：(id, 页范围, 标题, 客户, 标签, 描述来源页)
CASES = [
    ("case-fude", 8, 11, "富德生命人寿 · 健康生命美好生活随手礼", "富德生命人寿", "保险 · 客户礼赠", 11),
    ("case-cuhk-apec", 12, 18, "香港中文大学（深圳）· APEC 大学论坛会议随手礼", "香港中文大学（深圳）", "高校 · 会议伴手礼", 18),
    ("case-cuhk-pin", 19, 20, "香港中文大学（深圳）· 港中深胸针套装", "香港中文大学（深圳）", "高校文创 · 纪念礼", 20),
    ("case-cuhk-8th", 21, 22, "香港中文大学（深圳）· 第八书院文创周边", "香港中文大学（深圳）", "高校文创 · IP周边", 22),
]
SEASON_WORDS = ("春节", "中秋", "端午", "元旦", "新年", "圣诞")
LOGO_SKIP = {7, 8, 26, 36, 45, 50, 51}  # 过淡/图形不明，不适合直接上墙（1-based，按提取顺序）

NOISE = re.compile(
    r"A Choice of Quality|BRAND COMPREHENSIVE|^产品配置|^产品配置[:：]|^规格[:：]|^属性[:：]|^材质[:：]|^产品整套明细"
    r"|^产品介绍|^尺寸|^颜色分类|^适用|^工艺|^特点|^款式|^可选|^容量|^装箱|^礼盒尺寸|^礼袋尺寸|^产品参数"
    r"|^参数|^包装|^备注|^More info|^v$|^\d+$|^[A-Za-z]$|^RUI CHENG|^PARTNER SUPPLIER|^PARTHER SUPPLIER"
    r"|^成品尺寸|^产品材质|^装箱|^温馨提示|^尺寸[：:]|^规格[：:]|^颜色[：:]|^货号"
)


def clean(s):
    return re.sub(r"\s+", " ", (s or "").replace("\r", " ")).strip()


def despace(s):
    # "六 六 大 顺 葫 芦 · 覆 钛 杯 礼 盒" → "六六大顺葫芦·覆钛杯礼盒"
    if len(s) < 4:
        return s
    if " " in s and len(s.replace(" ", "")) >= 4 and len(s.split(" ")) > len(s) // 3:
        s = re.sub(r"(?<=[\u4e00-\u9fff·])\s+(?=[\u4e00-\u9fff·])", "", s)
    return re.sub(r"\s*·\s*", "·", s).strip()


def is_title_like(t):
    if not t:
        return False
    if len(t) > 48 and not re.search(r"[A-Z0-9]{2,}[-‑ ]?\d", t):
        return False
    if NOISE.search(t) or "A Choice" in t:
        return False
    if any(p in t for p in "，。；;,、"):  # 带句读的更像描述
        return False
    if re.fullmatch(r"[\d\s.*xX×cmml]+", t):
        return False
    return True


def derive_title(desc):
    d = desc
    d = re.sub(r"^(这款|这套|本款|本套|该款|该套|此款|一套|一套|这款|一)", "", d)
    cut = re.split(r"[，。；;、,.！!？?]|采用|选用|甄选|以|使用|设计|搭配|是|为|将|由|拥有|具备|支持", d, maxsplit=1)[0].strip()
    cut = re.sub(r"^(这款|这套|本款|本套)", "", cut)
    if not cut:
        cut = d[:12]
    return cut[:16]


def to_webp(raw, out_path, max_px, quality, white_bg=True):
    im = Image.open(io.BytesIO(raw))
    if im.mode in ("RGBA", "LA", "P"):
        if white_bg:
            bg = Image.new("RGB", im.size, (255, 255, 255))
            p = im.convert("RGBA")
            bg.paste(p, mask=p.split()[-1])
            im = bg
        else:
            im = im.convert("RGBA")
    else:
        im = im.convert("RGB")
    if max(im.size) > max_px:
        im.thumbnail((max_px, max_px), Image.LANCZOS)
    if im.mode == "RGBA":
        im.save(out_path, "WEBP", quality=quality, method=4, exact=False)
    else:
        im.save(out_path, "WEBP", quality=quality, method=4)


def iter_shapes(shapes):
    for sh in shapes:
        if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
            for s2 in iter_shapes(sh.shapes):
                yield s2
        else:
            yield sh


def slide_pics(slide):
    out = []
    for sh in iter_shapes(slide.shapes):
        if sh.shape_type == MSO_SHAPE_TYPE.PICTURE:
            try:
                out.append({"area": (sh.width or 0) * (sh.height or 0), "blob": sh.image.blob,
                            "ext": sh.image.ext})
            except Exception:
                pass
    return sorted(out, key=lambda x: -x["area"])


def save_logo(raw, out_path):
    im = Image.open(io.BytesIO(raw))
    if im.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", im.size, (255, 255, 255))
        p = im.convert("RGBA")
        bg.paste(p, mask=p.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    # 去白边
    g = ImageOps.grayscale(im).point(lambda v: 0 if v > 246 else 255)
    bbox = g.getbbox()
    if bbox:
        pad = 2
        box = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(im.width, bbox[2] + pad), min(im.height, bbox[3] + pad))
        im = im.crop(box)
    # 偏淡的 logo 自动拉对比（按亮度分位数映射到 [0,255]）
    stat = ImageStat.Stat(ImageOps.grayscale(im))
    if stat.mean[0] > 170:
        gray = ImageOps.grayscale(im)
        hist = gray.histogram()
        total = sum(hist)
        acc, lo = 0, 0
        for v, c in enumerate(hist):
            acc += c
            if acc >= total * 0.01:
                lo = v; break
        if lo > 90:
            im = im.point(lambda v, lo=lo: max(0, min(255, int((v - lo) * 255 / max(1, 255 - lo)))))
    if max(im.size) > 200:
        im.thumbnail((200, 200), Image.LANCZOS)
    im.save(out_path, "WEBP", quality=86, method=4)


def main():
    pptx = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_PPTX
    if not os.path.exists(pptx):
        print("找不到文件:", pptx); sys.exit(1)
    t0 = time.time()
    prs = Presentation(pptx)
    slides = list(prs.slides)
    print("slides:", len(slides), "loaded %.1fs" % (time.time() - t0))

    # 读取每页文本（一次遍历，不保存图片 blob）
    all_texts = []
    for s in slides:
        tx = []
        for sh in iter_shapes(s.shapes):
            if sh.has_text_frame:
                t = clean(sh.text_frame.text)
                if t:
                    tx.append(t)
        all_texts.append(tx)

    products, categories = [], []
    case_raw = {}   # cid -> list of (slide_no, area, blob)
    case_desc = {}
    logo_files = []
    seen_titles = {}  # (section_start, title) -> count

    def section_of(n):
        for sec in SECTIONS:
            if sec[0] <= n <= sec[1]:
                return sec
        return None

    def case_of(n):
        for c in CASES:
            if c[1] <= n <= c[2]:
                return c
        return None

    # 预统计每章节内重复出现的标题候选
    sec_title_freq = {}
    for si, tx in enumerate(all_texts, start=1):
        sec = section_of(si)
        if not sec:
            continue
        for t in tx:
            t2 = despace(t)
            if is_title_like(t2):
                sec_title_freq.setdefault(sec[2], {}).setdefault(t2, 0)
                sec_title_freq[sec[2]][t2] += 1

    for si, slide in enumerate(slides, start=1):
        # 合作品牌 logo 页
        if si == 6:
            pics = slide_pics(slide)
            # 按版面阅读顺序（从上到下、从左到右）未保留，按面积排序会打乱；改用形状顺序重新取
            ordered = []
            for sh in iter_shapes(slide.shapes):
                if sh.shape_type == MSO_SHAPE_TYPE.PICTURE:
                    try:
                        ordered.append(sh.image.blob)
                    except Exception:
                        pass
            n = 0
            for k, blob in enumerate(ordered, start=1):
                if k in LOGO_SKIP:
                    continue
                n += 1
                fn = "logo-%02d.webp" % n
                try:
                    save_logo(blob, os.path.join(A, "brands", fn))
                    logo_files.append("assets/brands/" + fn)
                except Exception as e:
                    print("logo 失败", k, repr(e)[:50])
            print("合作品牌 logo:", len(logo_files))
            continue

        sec = section_of(si)
        cs = case_of(si)
        tx = [despace(t) for t in all_texts[si - 1]]

        if cs:
            cid = cs[0]
            if si == cs[6]:  # 描述页：取最长文本
                cand = sorted([t for t in tx if len(t) > 20], key=len, reverse=True)
                case_desc[cid] = (cand[0] if cand else "")[:700]
            pics = slide_pics(slide)
            if pics:
                case_raw.setdefault(cid, []).append((si, pics[0]["area"], pics[0]["blob"]))
                # 额外保留该页第二张作为细节图候选
                if len(pics) > 1:
                    case_raw[cid].append((si, pics[1]["area"], pics[1]["blob"]))
            continue

        if not sec:
            continue
        s0, s1, cat_id, cat_name, prefix = sec
        if si == s0 or not tx:      # 章节封面 / 无文字页
            continue

        # ---------- 标题 ----------
        cands = []
        freq = sec_title_freq.get(cat_id, {})
        for idx, t in enumerate(tx):
            if not is_title_like(t):
                continue
            score = 0
            if re.match(r"^[A-Za-z]{1,5}[- ]?\d", t) or re.search(r"[A-Z0-9]{2,}[- ]?[A-Z0-9]+", t):
                score += 5
            if freq.get(t, 0) >= 2:
                score += 4
            if tx.count(t) >= 2:
                score += 3
            if any(k in t for k in ("礼盒", "礼包", "套盒", "套装", "组合", "系列", "随手礼", "伴手礼")):
                score += 2
            if idx == 0:
                score += 1
            cands.append((score, -idx, t))
        if cands:
            title = despace(max(cands)[2])
            if title in SEASON_WORDS:
                title = title + "礼盒"
        else:
            descs = sorted([t for t in tx if len(t) > 6], key=len, reverse=True)
            title = derive_title(descs[0]) if descs else ("%s %02d" % (cat_name, len([p for p in products if p["category"] == cat_id]) + 1))

        # ---------- 描述 ----------
        desc_parts = []
        for t in tx:
            if t == title or t in desc_parts:
                continue
            if "A Choice of Quality" in t or "BRAND COMPREHENSIVE" in t:
                continue
            desc_parts.append(t)
        desc = "\n".join(desc_parts)[:900]

        # 同章节同名去重（保留信息更全的一条）
        key = (cat_id, title)
        if key in seen_titles:
            i_prev = seen_titles[key]
            if len(desc) > len(products[i_prev]["desc"]):
                products[i_prev]["desc"] = desc
            continue

        # ---------- 主图 ----------
        pics = slide_pics(slide)
        pid = "%s-%03d" % (prefix, len([p for p in products if p["category"] == cat_id]) + 1)
        img_rel = ""
        if pics:
            out = os.path.join(A, "handbook", pid + ".webp")
            try:
                to_webp(pics[0]["blob"], out, 900, 80)
                img_rel = "assets/handbook/" + pid + ".webp"
            except Exception as e:
                print("图片失败", pid, repr(e)[:60])
        seen_titles[key] = len(products)
        products.append({
            "id": pid, "brand": "瑞呈礼", "name": title, "model": "", "barcode": "",
            "series": cat_name, "category": cat_id, "size": "", "color": "",
            "price": None, "dealPrice": None, "dealLabel": "团购价",
            "desc": desc, "img": img_rel, "slide": si,
        })

    # 类目统计
    counts = {}
    for p in products:
        counts[p["category"]] = counts.get(p["category"], 0) + 1
    categories = [{"id": c[2], "name": c[3], "count": counts.get(c[2], 0)} for c in SECTIONS if counts.get(c[2], 0)]
    payload = {
        "updated": time.strftime("%Y-%m-%d"), "brand": "瑞呈礼", "brands": ["瑞呈礼"],
        "source": os.path.basename(pptx),
        "note": "来自《瑞呈礼品产品手册202612 14.pptx》，由 scripts/extract_handbook.py 提取；手册无价格，前台显示「详询」。",
        "categories": categories, "products": products,
    }
    with open(os.path.join(A, "data", "handbook.js"), "w", encoding="utf-8") as f:
        f.write("/* 自动生成：scripts/extract_handbook.py — 请勿手改 */\nwindow.RC_HANDBOOK = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
    json.dump(payload, open(os.path.join(A, "data", "handbook.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # ---------- 案例 ----------
    cases_out = []
    for cid, s0, s1, title, client, tag, dslide in CASES:
        items = case_raw.get(cid, [])
        # 每页先取最大一张，再按面积排序取前 3
        by_slide = {}
        for sno, area, blob in items:
            if sno not in by_slide or area > by_slide[sno][0]:
                by_slide[sno] = (area, blob)
        top = sorted(by_slide.items(), key=lambda kv: -kv[1][0])[:3]
        imgs = []
        for i, (sno, (area, blob)) in enumerate(top, start=1):
            out = os.path.join(A, "cases", "%s-%d.webp" % (cid, i))
            try:
                to_webp(blob, out, 1200, 82)
                imgs.append("assets/cases/%s-%d.webp" % (cid, i))
            except Exception as e:
                print("案例图失败", cid, repr(e)[:60])
        cases_out.append({"id": cid, "title": title, "client": client, "tag": tag,
                          "desc": case_desc.get(cid, ""), "images": imgs, "slides": [s0, s1]})
    json.dump({"updated": time.strftime("%Y-%m-%d"), "cases": cases_out, "brands": logo_files},
              open(os.path.join(A, "data", "handbook_meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # ---------- 报告 ----------
    hb_size = sum(os.path.getsize(os.path.join(A, "handbook", f)) for f in os.listdir(os.path.join(A, "handbook")))
    cs_size = sum(os.path.getsize(os.path.join(A, "cases", f)) for f in os.listdir(os.path.join(A, "cases")))
    br_size = sum(os.path.getsize(os.path.join(A, "brands", f)) for f in os.listdir(os.path.join(A, "brands")))
    print("完成 %.1fs | 手册条目 %d | 类目: %s" % (time.time() - t0, len(products),
          "；".join("%s=%d" % (c["name"], c["count"]) for c in categories)))
    print("图片: handbook %.1fMB(%d) | cases %.1fMB | brands %.1fMB(%d) | handbook.js %dKB" % (
        hb_size / 1048576, len(os.listdir(os.path.join(A, "handbook"))), cs_size / 1048576,
        br_size / 1048576, len(logo_files), os.path.getsize(os.path.join(A, "data", "handbook.js")) // 1024))
    print("--- titles ---")
    cur = None
    for p in products:
        if p["series"] != cur:
            cur = p["series"]; print("##", cur)
        print("  %s|%s" % (p["id"], p["name"]))


if __name__ == "__main__":
    main()
