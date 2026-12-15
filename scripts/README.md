# scripts/ · 辅助脚本

| 文件 | 作用 | 用法 |
|---|---|---|
| `import_fulanna.py` | 把《富安娜报价 - 新欧科-最新.xlsx》货盘导入网站：生成 `site/assets/data/products.js|json` + 压缩 `site/assets/products/*.webp` | `"$PY" scripts/import_fulanna.py [xlsx路径]` |

运行环境（openpyxl + Pillow）：

```bash
PY="$(hermes pm environment documents --extra documents --extra documents-pdf)"
"$PY" scripts/import_fulanna.py
```

约定：脚本不参与网站运行，`site/` 必须保持零依赖可直接打开；数据字段映射与类目体系见 `docs/09_产品数据导入.md`。

后续可放：`import_other_brand.py`（其它品牌货盘导入，复用同一结构）、`sync_layout.mjs`（同步 8 页头部/页脚）、`deploy.sh`。
