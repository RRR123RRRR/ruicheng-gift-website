#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
合作品牌 logo 对比度/色彩增强（针对 PPT 里半透明叠加导致发白发灰的 logo）
用法：$PY scripts/enhance_logos.py [编号,编号,...]
默认增强：31,34,35,36,37,38,39,40,41,42,43,44
"""
import os, sys, json, math
from PIL import Image, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
BRANDS = json.load(open(os.path.join(SITE, "assets", "data", "handbook_meta.json"), encoding="utf-8"))["brands"]
DEFAULT = [31] + list(range(34, 45))


def enhance(path, target=95, color=1.5, max_gamma=3.2):
    """把非白像素的中位亮度 p50 压到 target，白底保持 255；已够深的跳过（幂等）"""
    im = Image.open(path).convert("RGB")
    h = im.convert("L").histogram()
    tot = sum(h[:240])
    if tot < 30:
        return None
    acc, lo = 0, 0
    for v in range(240):
        acc += h[v]
        if acc >= tot * 0.02:
            lo = v
            break
    acc, p50 = 0, 239
    for v in range(240):
        acc += h[v]
        if acc >= tot * 0.5:
            p50 = v
            break
    if p50 <= target * 1.25:
        return "skip p50=%d" % p50
    lo2, hi = max(10, lo), 248.0
    u50 = max(0.05, min(0.95, (p50 - lo2) / (hi - lo2)))
    g = math.log(target / 255.0) / math.log(u50)
    g = max(1.2, min(max_gamma, g))
    lut = []
    for v in range(256):
        if v >= hi:
            nv = 255
        else:
            u = max(0.0, (v - lo2) / (hi - lo2))
            nv = int(round(255 * (u ** g)))
        lut.append(min(255, max(0, nv)))
    out = im.point(lut * 3)
    out = ImageEnhance.Color(out).enhance(color)
    out.save(path, "WEBP", quality=92, method=6)
    return "p50=%d gamma=%.2f -> %d" % (p50, g, target)


if __name__ == "__main__":
    ids = [int(x) for x in sys.argv[1].split(",")] if len(sys.argv) > 1 else DEFAULT
    for i in ids:
        rel = BRANDS[i - 1]
        p = os.path.join(SITE, rel)
        r = enhance(p)
        print(i, os.path.basename(p), r)
