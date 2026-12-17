#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
品牌 logo 高质量刷新：
  · 修复颜色错误的 10 个（LOCK&LOCK / 泰福高 / 摩飞 / 膳魔师 / 徕芬 / 双立人 / usmile / STANLEY / 有色 / 飞利浦）→ 官方彩色 logo
  · 新增 9 个品牌：小米、纽曼、苏泊尔、八马、倍轻松、英雄钢笔、九阳、晨光、金龙鱼（logo-45…53）
  · 其余 logo 统一「去白边留白 → 统一画布 → 白底净色 → WebP q90」清洗
候选图来源：Bing 图片搜索（人工挑选官方彩色版），放在 %LOCALAPPDATA%\\hermes\\cache\\scratch\\brandcand
用法：$PY scripts/brand_logo_refresh.py
"""
import os, glob, io
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
BR = os.path.join(SITE, "assets", "brands")
CAND = os.path.expandvars(r"%LOCALAPPDATA%\hermes\cache\scratch\brandcand")

REPLACE = {
    "logo-31": "locklock_2", "logo-34": "tafuco_0", "logo-35": "morphy_0", "logo-36": "thermos_0",
    "logo-37": "laifen_2", "logo-40": "zwilling_2", "logo-41": "usmile_2", "logo-42": "stanley_0",
    "logo-43": "yoose_2", "logo-44": "philips_3",
}
NEW = {
    "logo-45": "xiaomi_3", "logo-46": "newsmy_0", "logo-47": "supor_3", "logo-48": "bama_3",
    "logo-49": "breo_0", "logo-50": "hero_0", "logo-51": "joyoung_0", "logo-52": "mg_0",
    "logo-53": "jinlongyu_0",
}
MAX_W, MAX_H = 360, 120      # 品牌墙展示 120×48 @2x 足够
PAD = 10                     # 画布留白（像素）


def cand(key):
    hits = glob.glob(os.path.join(CAND, key + ".*"))
    if not hits:
        raise SystemExit("missing candidate for " + key)
    return hits[0]


def clean(src_path):
    im = Image.open(src_path)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bg.alpha_composite(im)
        im = bg
    im = im.convert("RGB")
    px = im.load()
    w, h = im.size
    # 1) 近白/浅灰杂色 → 纯白（去掉抠图残影、灰边、淡黄底）
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            mn, mx = min(r, g, b), max(r, g, b)
            if mn >= 236 or (mx - mn <= 14 and mn >= 214):
                px[x, y] = (255, 255, 255)
    # 2) 裁掉四周纯白留白
    diff = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).convert("L")
    bbox = diff.point(lambda v: 255 if v > 10 else 0).getbbox()
    if bbox:
        im = im.crop(bbox)
    # 3) 等比缩到 MAX_W×MAX_H（不放大）
    iw, ih = im.size
    sc = min(MAX_W / iw if iw > MAX_W else 1, MAX_H / ih if ih > MAX_H else 1)
    if sc < 1:
        im = im.resize((max(1, int(iw * sc)), max(1, int(ih * sc))), Image.LANCZOS)
    # 4) 统一画布 + 留白（白底，与品牌墙卡片白底融合）
    canvas = Image.new("RGB", (MAX_W + PAD * 2, MAX_H + PAD * 2), (255, 255, 255))
    canvas.paste(im, ((canvas.width - im.width) // 2, (canvas.height - im.height) // 2))
    return canvas


def main():
    todo = {}
    for name, key in list(REPLACE.items()) + list(NEW.items()):
        todo[name] = cand(key)
    # 其余现有 logo 原地清洗
    for f in sorted(os.listdir(BR)):
        if f.startswith("logo-") and f.endswith(".webp"):
            name = f[:-5]
            if name not in todo:
                todo[name] = os.path.join(BR, f)
    for name, src in sorted(todo.items()):
        out = clean(src)
        dst = os.path.join(BR, name + ".webp")
        out.save(dst, "WEBP", quality=90, method=6)
        print(name, "<-", os.path.basename(src), "->", out.size, round(os.path.getsize(dst) / 1024, 1), "KB")
    total = sum(os.path.getsize(os.path.join(BR, f)) for f in os.listdir(BR) if f.endswith(".webp"))
    print("logos:", len([f for f in os.listdir(BR) if f.startswith("logo-") and f.endswith(".webp")]), "| total %.0f KB" % (total / 1024))


if __name__ == "__main__":
    main()
