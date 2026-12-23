#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
删除「没有图片」的商品（img 为空字符串 / img 文件不存在），并重算各类目 count / imgs。
覆盖：assets/data/{products,nianhuo,wuyi,zga,godiva,benyi,handbook}.js|json
用法：$PY scripts/prune_noimg.py            # 真删
      $PY scripts/prune_noimg.py --dry      # 只看会删哪些
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
DATA = os.path.join(SITE, "assets", "data")
FILES = ["products", "nianhuo", "wuyi", "zga", "godiva", "benyi", "handbook"]
DRY = "--dry" in sys.argv


def load(fn):
    t = open(os.path.join(DATA, fn), encoding="utf-8").read()
    m = re.search(r"=", t)  # 第一个 '=' 之前是 `window.RC_XXX`
    m2 = re.search(r"\{.*\}", t, re.S)
    return t[:m.end()] + " ", json.loads(t[m2.start():m2.end()]), t[m2.end():]


def save(fn, prefix, j, suffix):
    sfx = suffix if suffix.strip() else ";\n"
    if not sfx.lstrip().startswith(";"):
        sfx = ";" + sfx
    js = prefix + json.dumps(j, ensure_ascii=False, separators=(",", ":")) + sfx
    open(os.path.join(DATA, fn), "w", encoding="utf-8").write(js)
    if os.path.exists(os.path.join(DATA, fn.replace(".js", ".json"))):
        json.dump(j, open(os.path.join(DATA, fn.replace(".js", ".json")), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def main():
    grand = 0
    for name in FILES:
        fn = name + ".js"
        path = os.path.join(DATA, fn)
        if not os.path.exists(path):
            continue
        prefix, j, suffix = load(fn)
        ps = j.get("products") or []
        keep, drop = [], []
        for p in ps:
            img = (p.get("img") or "").strip()
            ok = bool(img) and os.path.exists(os.path.join(SITE, img.split("?")[0]))
            (keep if ok else drop).append(p)
        if not drop:
            print(name, "ok", len(ps), "无缺图")
            continue
        print(name, "total", len(ps), "-> keep", len(keep), "drop", len(drop), [p["id"] for p in drop][:20])
        j["products"] = keep
        # 重算 categories 计数
        for c in j.get("categories") or []:
            cid = c.get("id")
            if name == "nianhuo" or name == "wuyi" or name == "zga":
                sub = [p for p in keep if p.get("sub") == cid]
            else:
                sub = [p for p in keep if p.get("category") == cid]
            c["count"] = len(sub)
            if "imgs" in c:
                c["imgs"] = sum(1 for p in sub if p.get("img"))
        # 品牌列表按实际商品去重（保留原顺序）
        if "brands" in j:
            seen, bl = set(), []
            for p in keep:
                b = p.get("brand") or ""
                if b and b not in seen:
                    seen.add(b); bl.append(b)
            j["brands"] = bl or j["brands"]
        grand += len(drop)
        if not DRY:
            save(fn, prefix, j, suffix)
    print(("DRY RUN, " if DRY else "DONE, ") + "共删 %d 个无图商品" % grand)


if __name__ == "__main__":
    main()
