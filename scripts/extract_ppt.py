#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
PPT / PPTX 货盘提取器（给“发我一份 PPT 目录”用的第一步）

用法：
    $PY scripts/extract_ppt.py "D:/xxx/产品目录.pptx" [--out extract_out] [--max-text 600]

输出（默认到 $LOCALAPPDATA/hermes/cache/scratch/ppt_extract/<文件名>/）：
    slides.json   — [{index, title, texts:[...], imageCount, images:[相对路径...]}]
    images/       — slide-001-img-1.png ...（按页导出，用于后续挑选产品图）
    终端打印每页的标题 / 首段文字 / 图片数，便于大模型只读摘要、不吞整份 PPT。
说明：
    - 只提取文字与图片，不改 PPT；每个 slide 的文本框内容按阅读顺序（形状顺序）输出。
    - 后续如需“PPT 产品页 → products.json”，按页标题/规格/价格从 slides.json 解析，或在
      scripts/configs/ 里配好字段规则后扩展本脚本；图片可直接作为产品主图（建议压缩为 WebP）。
"""
import argparse, json, os, re, sys

try:
    from pptx import Presentation
    from pptx.enum.shapes import MSO_SHAPE_TYPE
except Exception as e:
    print("缺少 python-pptx:", repr(e)); sys.exit(1)

TEXT_EXTS = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp")


def clean(s):
    return re.sub(r"\s+", " ", (s or "").replace("\r", " ")).strip()


def iter_shapes(shapes):
    for sh in shapes:
        if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
            for sub in iter_shapes(sh.shapes):
                yield sub
        else:
            yield sh


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pptx")
    ap.add_argument("--out", default="")
    ap.add_argument("--max-text", type=int, default=600)
    args = ap.parse_args()
    src = args.pptx
    if not os.path.exists(src):
        print("找不到文件:", src); sys.exit(1)
    stem = os.path.splitext(os.path.basename(src))[0]
    out = args.out or os.path.join(os.environ.get("LOCALAPPDATA", "."), "hermes", "cache", "scratch", "ppt_extract", stem)
    img_dir = os.path.join(out, "images")
    os.makedirs(img_dir, exist_ok=True)

    prs = Presentation(src)
    slides = []
    total_imgs = 0
    for si, slide in enumerate(prs.slides, start=1):
        texts, images, title = [], [], ""
        for sh in iter_shapes(slide.shapes):
            if sh.has_text_frame:
                t = clean(sh.text_frame.text)
                if t:
                    if not title and len(t) <= 60:
                        title = t
                    texts.append(t[:args.max_text])
            elif sh.shape_type == MSO_SHAPE_TYPE.PICTURE:
                try:
                    blob = sh.image.blob
                    ext = "." + (sh.image.ext or "png").lower()
                    if ext not in TEXT_EXTS:
                        ext = ".png"
                    fn = "slide-%03d-img-%d%s" % (si, len(images) + 1, ext)
                    with open(os.path.join(img_dir, fn), "wb") as f:
                        f.write(blob)
                    images.append("images/" + fn)
                except Exception as e:
                    print("第 %d 页图片提取失败: %r" % (si, e))
        slides.append({"index": si, "title": title, "texts": texts, "imageCount": len(images), "images": images})
        total_imgs += len(images)
        preview = " | ".join(texts[:3])[:120]
        print("[%03d] %s ｜图 %d ｜ %s" % (si, title[:34] or "(无标题)", len(images), preview))

    with open(os.path.join(out, "slides.json"), "w", encoding="utf-8") as f:
        json.dump({"source": os.path.basename(src), "slideCount": len(slides), "slides": slides}, f, ensure_ascii=False, indent=1)
    print("完成：%d 页，%d 张图 → %s" % (len(slides), total_imgs, out))


if __name__ == "__main__":
    main()
