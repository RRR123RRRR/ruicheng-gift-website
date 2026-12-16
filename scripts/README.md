# scripts/ · 货盘导入与工具脚本

| 文件 | 作用 | 用法 |
|---|---|---|
| `import_excel.py` | **通用 Excel 货盘导入器**（按配置映射列、类目、图片；按品牌合并进 `products.js|json`，图片压成 WebP） | `"$PY" scripts/import_excel.py --config scripts/configs/fulanna.json [--xlsx 路径]` |
| `configs/fulanna.json` | 富安娜表的列映射 / 7 个类目 / 图片列配置 | 新品牌复制一份改字段即可 |
| `import_fulanna.py` | 富安娜快捷入口（= import_excel + fulanna.json） | `"$PY" scripts/import_fulanna.py [xlsx路径]` |
| `import_hong.py` | **新欧科洪货盘表**专用多 sheet 导入器（11 品牌，表头/列名各异；支持 WPS DISPIMG 嵌入图 + 浮动图；按品牌合并） | `"$PY" scripts/import_hong.py [xlsx路径]` |
| `import_cups.py` | **新欧科 钛杯/保温杯/玻璃杯** 表导入器（3 sheet，合并单元格展开 + 组图共用，单价格列→团购价） | `"$PY" scripts/import_cups.py [xlsx路径]` |
| `extract_handbook.py` | **瑞呈礼品产品手册 PPT** 提取器：161 页 → 122 条礼赠方案（handbook.js + 主图 WebP）+ 4 个成功案例 + 44 个合作品牌 logo（`handbook_meta.json`） | `"$PY" scripts/extract_handbook.py [pptx路径]` |
| `extract_cases.py` | 客户案例图片+文案提取（富德 8-11 页 / 港中大 12-22 页）→ `site/assets/cases/{fude,cuhk}/` + `assets/data/cases.json` | `"$PY" scripts/extract_cases.py` |
| `build_case_pages.py` | 由 cases.json + cases.html 模板生成 `case-fude.html`、`case-cuhk.html` | `"$PY" scripts/build_case_pages.py` |
| `brand_logo_fix.py` | 修复 12 个过淡的细线合作品牌 logo（深棕墨色 + 加粗 1px），在 extract_handbook.py 之后跑一次 | `"$PY" scripts/brand_logo_fix.py` |
| `enhance_logos.py` | logo 亮度分位数压暗（旧方案，参考用） | `"$PY" scripts/enhance_logos.py` |
| `extract_benyi.py` | 国风礼盒 4 份 PPT → 25 款礼盒（benyi.js/json + 产品主图 + 案例图廊） | `"$PY" scripts/extract_benyi.py` |
| `build_benyi_pages.py` | 生成 `benyi.html`（产品中心）与 `case-benyi.html`（客户案例） | `"$PY" scripts/build_benyi_pages.py` |
| `extract_ppt.py` | PPT/PPTX 产品目录提取：逐页标题+文字+导出图片，写 `slides.json` | `"$PY" scripts/extract_ppt.py "xxx.pptx"` |

运行环境（openpyxl + Pillow + python-pptx）：

```bash
PY="$(hermes pm environment documents --extra documents --extra documents-pdf)"
```

流程与字段口径见 `docs/09_产品数据导入.md`、`docs/10_货盘上架流程.md`。
约定：脚本不参与网站运行，`site/` 保持零依赖可直接打开；不要手改 `site/assets/data/products.js`。
