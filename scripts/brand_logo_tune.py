#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
品牌 logo 统一「视觉大小 + 清晰度」调优（第二轮）
- 允许适度放大（LANCZOS + UnsharpMask），让原本偏小/发虚的 logo 在同一卡片里视觉大小一致
- 内容对齐到 380×140 白色画布的 330×84 内容框，居中留白
- 源：候选图（brandcand / bankcand / bankcand2）+ 已在库的 logo-*.webp
用法：$PY scripts/brand_logo_tune.py
"""
import os, glob
from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BR = os.path.join(ROOT, "site", "assets", "brands")
SCR = os.path.expandvars(r"%LOCALAPPDATA%\hermes\cache\scratch")
CAND, BC1, BC2 = os.path.join(SCR, "brandcand"), os.path.join(SCR, "bankcand"), os.path.join(SCR, "bankcand2")

CANVAS = (380, 140)
BOX_W, BOX_H_WIDE, BOX_H_STD = 330, 84, 104
MAX_UP = 2.6

# 来自候选图的 logo（官方彩色原图，清晰度最好）
FROM_CAND = {
    "logo-31": "locklock_2", "logo-34": "tafuco_0", "logo-35": "morphy_0", "logo-36": "thermos_0",
    "logo-37": "laifen_2", "logo-40": "zwilling_2", "logo-41": "usmile_2", "logo-42": "stanley_0",
    "logo-43": "yoose_2", "logo-44": "philips_3", "logo-45": "xiaomi_3", "logo-46": "newsmy_0",
    "logo-47": "supor_3", "logo-48": "bama_3", "logo-49": "breo_0", "logo-50": "hero_0",
    "logo-51": "joyoung_0", "logo-52": "mg_0", "logo-53": "jinlongyu_0",
}
FROM_BANK = {"logo-54": "boc_3.jpg", "logo-55": "cib_3.jpg", "logo-56": "ccb_0.png"}


def pingan_source():
    """从 pa_6 裁出右侧「平安银行 PING AN BANK」主体（去掉左侧中国平安与边缘水印）"""
    out = os.path.join(SCR, "pingan_crop.png")
    im = Image.open(os.path.join(BC2, "pa_6.jpg")).convert("RGB")
    w, h = im.size
    px = im.load()
    x0, x1 = int(w * 0.40), int(w * 0.88)
    minx, maxx, miny, maxy = 10 ** 9, -1, 10 ** 9, -1
    for y in range(h):
        for x in range(x0, x1):
            r, g, b = px[x, y]
            sat = max(r, g, b) - min(r, g, b)
            if sat > 70 and max(r, g, b) > 120:          # 橙色字
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
    if maxx < 0:
        raise SystemExit("pingan crop failed")
    pad = 14
    box = (max(0, minx - pad), max(0, miny - pad), min(w, maxx + pad + 1), min(h, maxy + pad + 1))
    im.crop(box).save(out)
    return out


def clean2(path):
    im = Image.open(path)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bg.alpha_composite(im)
        im = bg
    im = im.convert("RGB")
    w, h = im.size
    px = im.load()
    # 近白 / 低饱和浅灰（去水印、残影、灰边）→ 纯白
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            mn, mx = min(r, g, b), max(r, g, b)
            if mn >= 232 or (mx - mn <= 18 and mn >= 205):
                px[x, y] = (255, 255, 255)
    # 裁四周白边
    diff = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).convert("L")
    bbox = diff.point(lambda v: 255 if v > 12 else 0).getbbox()
    if bbox:
        im = im.crop(bbox)
    # 缩放到内容框（允许放大，最多 MAX_UP 倍）
    iw, ih = im.size
    # 横幅字标（≥1.6:1）按宽 330 对齐；方形/竖式标志按高 104 对齐，让视觉重量更均衡
    if iw >= ih * 1.6:
        sc = min(BOX_W / iw, BOX_H_WIDE / ih)
    else:
        sc = min(BOX_H_STD / ih, BOX_W / iw)
    sc = min(sc, MAX_UP)
    nw, nh = max(1, int(round(iw * sc))), max(1, int(round(ih * sc)))
    im = im.resize((nw, nh), Image.LANCZOS)
    if sc > 1.05:
        im = im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=55, threshold=2))
    canvas = Image.new("RGB", CANVAS, (255, 255, 255))
    canvas.paste(im, ((CANVAS[0] - nw) // 2, (CANVAS[1] - nh) // 2))
    return canvas


def main():
    srcs = {}
    for name, key in FROM_CAND.items():
        hits = glob.glob(os.path.join(CAND, key + ".*")) if os.path.isdir(CAND) else []
        # 候选图已被清理时，退回已在库的（已清洗过的）webp
        srcs[name] = hits[0] if hits else os.path.join(BR, name + ".webp")
    for name, fn in FROM_BANK.items():
        fp = os.path.join(BC1, fn)
        srcs[name] = fp if os.path.exists(fp) else os.path.join(BR, name + ".webp")
    try:
        srcs["logo-57"] = pingan_source()
    except SystemExit:
        srcs["logo-57"] = os.path.join(BR, "logo-57.webp")
    for f in sorted(os.listdir(BR)):
        if f.startswith("logo-") and f.endswith(".webp"):
            nm = f[:-5]
            if nm not in srcs:
                srcs[nm] = os.path.join(BR, f)
    tot = 0
    for name, src in sorted(srcs.items()):
        out = clean2(src)
        dst = os.path.join(BR, name + ".webp")
        out.save(dst, "WEBP", quality=90, method=6)
        tot += os.path.getsize(dst)
        print(name, os.path.basename(src), "%.1fKB" % (os.path.getsize(dst) / 1024))
    print("total %d files, %.0f KB" % (len(srcs), tot / 1024))


if __name__ == "__main__":
    main()
