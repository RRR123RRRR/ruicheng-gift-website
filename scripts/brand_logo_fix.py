#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
合作品牌 logo「细线稿」可读性修复（针对手册 PPT 第 6 页里 12 个发白/细线的 logo）
  步骤：非白像素亮度分位数取窗 [p35, p70] → 二值化软边 alpha → 以保留色相的深棕墨色合成 → MinFilter(3) 加粗 1px
  幂等性：不幂等，请在 `scripts/extract_handbook.py` 重新生成 logo 之后运行一次。
用法：$PY scripts/brand_logo_fix.py
默认处理编号：31,34,35,36,37,38,39,40,41,42,43,44（对应 LOCK&LOCK、TAFUCO、摩飞、新秀丽、徕芬、飞剑、太可、双立人、usmile、STANLEY、yoose、飞利浦）
"""
import os, json, colorsys
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
BRANDS = json.load(open(os.path.join(SITE, "assets", "data", "handbook_meta.json"), encoding="utf-8"))["brands"]
IDS = [31] + list(range(34, 45))
INK_V = 0.33  # 墨色明度
INK_S_MIN, INK_S_MAX = 0.26, 0.50


def fix(im):
    px = list(im.getdata())
    lum = [0.299 * r + 0.587 * g + 0.114 * b for r, g, b in px]
    nw = [l for l in lum if l < 240]
    if len(nw) < 30:
        return None
    ls = sorted(nw)
    p35 = ls[int(len(ls) * 0.35)]
    p70 = ls[int(len(ls) * 0.70)]
    dark = [c for l, c in zip(lum, px) if l <= max(p35, 1)]
    r = sum(c[0] for c in dark) / len(dark)
    g = sum(c[1] for c in dark) / len(dark)
    b = sum(c[2] for c in dark) / len(dark)
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    s = min(INK_S_MAX, max(INK_S_MIN, s * 2.0))
    r, g, b = [int(x * 255) for x in colorsys.hsv_to_rgb(h, s, INK_V)]
    lo, hi = float(p35), float(max(p70, p35 + 8))
    out = []
    for l in lum:
        a = min(1.0, max(0.0, (hi - l) / (hi - lo)))
        if a < 0.12:
            a = 0.0
        out.append((int(255 - a * (255 - r)), int(255 - a * (255 - g)), int(255 - a * (255 - b))))
    res = Image.new("RGB", im.size)
    res.putdata(out)
    return res.filter(ImageFilter.MinFilter(3))


if __name__ == "__main__":
    for i in IDS:
        p = os.path.join(SITE, BRANDS[i - 1])
        res = fix(Image.open(p).convert("RGB"))
        if res:
            res.save(p, "WEBP", quality=92, method=6)
            print(i, os.path.basename(p), "ok")
