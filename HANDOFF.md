# HANDOFF.md · 交接状态（2026-12-15）

## 一句话状态

官网**已上线并稳定运行**：https://rrr123rrrr.github.io/ruicheng-gift-website/ （GitHub Pages，电脑关机也可访问）；框架 8 页 + 404；**产品中心已接入 13 品牌 1653 款货盘**；**新增 2027 本一物礼盒 25 款**；**新增礼赠方案页 122 款**（来自《瑞呈礼品产品手册》PPT，10 个类目）+ **成功案例 4 个真实项目** + **首页合作品牌 logo 墙 44 个**；仓库：https://github.com/RRR123RRRR/ruicheng-gift-website；其它版块仍为占位；仓库：https://github.com/RRR123RRRR/ruicheng-gift-website

---

## 已完成

| 项 | 说明 | 位置 |
|---|---|---|
| 工作区目录 | 记忆 / 文档 / 源码 / GitHub 选型四区分明 | `D:\hermes\wangzhan` |
| AI 接力体系 | `AI_RULES.md` + 本文件 + `memory/` 记忆区 | 根目录 / `memory/` |
| 文档体系 | 需求、竞品分析、信息架构、设计规范、适配规范、开发规范、路线图 | `docs/` |
| 官网首页 | Hero、数据条、服务行业、8 大品类、6 行业解决方案 Tab、六步流程、4 大优势、3 案例、关于、3 新闻、联系表单、页脚、悬浮侧栏、移动底栏 | `site/index.html` |
| 7 个内页 | 关于 / 产品（筛选）/ 解决方案 / 定制服务（FAQ）/ 案例 / 新闻 / 联系 | `site/*.html` |
| 样式与交互 | 红金商务风、4 档断点、抽屉菜单、滚动显现、数字滚动、Tab、筛选、表单校验 | `site/assets/` |
| 多端验证 | 320 / 360 / 390 / 768 / 1024 / 1440 / 1920 宽度全部无横向溢出；截图留档 | `docs/screenshots/` |
| GitHub 选型 | 3 类 20 个开源项目（含用途、许可证、使用建议） | `github/` |
| 本地 Git 仓库 | `git init` + 首次提交（分支 `main`） | `D:\hermes\wangzhan\.git` |

---

## 占位内容清单（上线前必须替换）

| 位置 | 占位内容 | 替换为 |
|---|---|---|
| 全部页面 顶部 / 页脚 / 联系区 | ✅ 已替换：服务热线 / 联系人 **小呈 19042498668**；地址 **广东省深圳市福田区金田路与福中一路富德生命大厦1305**；无邮箱（原邮箱位改为联系人） | 如需企业邮箱可再补 |
| 首页 Hero 数据条 | 500+ / 1000+ / 300+ / 99%（已标「占位」） | 真实数据或删除 |
| 关于页 公司简介 | ✅ 已按手册官方文案更新（瑞气盈门 呈献祥福 / 四大板块） | — |
| 产品页价格 | ✅ 已按客户口径：`团购价`（表格「价格」列，大字）+ 划线 `原销售价`（表格「销售单价」列） | — |
| 首页 合作品牌 | ✅ 44 个 logo 彩色静态网格（8 列居中，移动端 3 列，不滚动）；12 个源文件过淡的细线 logo 已做深棕墨色修复 + 放大显示 | 如需更清晰的官方 SVG/PNG 原色 logo 可逐一替换（源 PPT 本身是浅色线稿） |
| 首页 / 案例页 | ✅ 2 个案例入口 + 2 个详情页：`case-fude.html`（手册 8-11 页，8 图）、`case-cuhk.html`（12-22 页，3 子项 26 图） | 可再补充其余案例；如需更多页可改 `scripts/extract_cases.py` 的 CASES 配置后重跑 |
| 首页 / 新闻页 | ⏳ 仍是 6 篇示例文章标题与摘要 | 真实文章；详情页待建 |
| 礼赠方案页 | ✅ `handbook.html` 122 款（节庆礼盒 10 / 商务伴手礼 14 / 办公用品 9 / 保险行销 32 / 高校文创 7 / 常备现货 10 / 宣传随手礼 5 / 员工福利 6 / ZGA 11 / REMAX 18）；手册无价格 → 显示「详询」 | 如需标价可补价格列后重跑脚本 |
| 产品页 | ✅ 富安娜 207 + 新欧科洪 1057 + 新欧科杯壶（钛杯 36/保温杯 246/玻璃杯 107）= **1653 款 / 13 品牌 / 1627 张图**；`scripts/import_fulanna.py` / `import_hong.py` / `import_cups.py` 可重复导入；⏳ 待导入：新欧科燕之屋、飞剑钛杯、新欧科产品目录表、若干 PPT/PDF | 其余 Excel/PPT |
| 关于页 | 发展历程年份、4 个资质占位框 | 真实历程、证书图 |
| 全站 | ✅ 品牌 Logo 已替换为客户提供的「瑞呈礼」徽标（`assets/img/logo-mark.png`、`logo-lockup.png`、favicon-64.png、apple-touch-icon.png）；⏳ 仍为占位：`粤ICP备XXXXXXXX号（占位）`、微信二维码 `assets/img/qr-placeholder.svg` | 真实备案号、微信二维码（可放小呈微信码） |
| 联系表单 | 前端演示提交（`data-form`），无后端 | 接后端接口 / 企业微信机器人 / CRM |

建议用全局搜索关键词一次性定位：`占位`、`placeholder`、`0755-0000`、`ruicheng-gift.com`、`XXXXXXXX`。

---

## 待办（按优先级）

1. **P0 收真实资料**：向客户要 公司简介定稿、Logo 源文件、联系方式、产品图、案例授权、备案号。
2. **P0 GitHub 远程仓库**：✅ 已完成。仓库 https://github.com/RRR123RRRR/ruicheng-gift-website （Public，`main` 分支，已推送）。
   - `gh` CLI 已安装并登录：`%LOCALAPPDATA%\hermes\tools\gh\bin\gh.exe`（账号 RRR123RRRR，密钥环存储）
   - 已加 Topics：`gift` `corporate-gifts` `website` `static-site` `responsive` `wechat` `chinese`
   - 已加 GitHub Actions 工作流 `.github/workflows/pages.yml`，自动把 `site/` 发布到 GitHub Pages
   - 线上地址（已部署并验证，电脑关机也可访问）：https://rrr123rrrr.github.io/ruicheng-gift-website/
   - 已加 404 页面、robots.txt、sitemap.xml；已加自动巡检 `.github/workflows/healthcheck.yml`（每 6 小时，失败自动开 issue）
   - 部署 / 更新 / 回滚 / 自定义域名 / 国内加速：见 `docs/08_部署与运维.md`
   - 后续更新：`cd /d/hermes/wangzhan && git add -A && git commit -m "..." && git push`
   - 改仓库名 / 转私有：`gh repo edit RRR123RRRR/ruicheng-gift-website --visibility private`（私有后 Pages 可能不可用）
2.5 **P1 更多品牌货盘导入**：`12月销售表` 目录还有 燕之屋、飞剑钛杯、新欧科目录表 等 Excel 与多个 PPT/PDF；单 sheet 表用 `scripts/import_excel.py --config scripts/configs/<brand>.json`（复制 `fulanna.json`）；多 sheet 多品牌表参考 `scripts/import_hong.py`（`SHEETS` 配置 + DISPIMG 解析）；PPT 先用 `scripts/extract_ppt.py` 抽摘要。流程见 `docs/10_货盘上架流程.md`。
3. **P1 表单接后端**：替换 `main.js` 中「5. 表单演示提交」为 `fetch` 提交；可选企业微信机器人 webhook。
4. **P1 图片替换**：产品图、案例图、关于页配图（WebP，带 width/height）。
5. **P2 SEO**：`sitemap.xml`、`robots.txt`、Open Graph、JSON-LD（Organization）。
6. **P2 部署上线**：静态托管（腾讯云 COS / 阿里云 OSS / 腾讯云 EdgeOne / GitHub Pages），绑定域名 + HTTPS。
7. **P3 增强**：新闻 / 案例详情页、CMS 接入、多语言、在线选品单。

---

## 未决问题（需用户确认）

- 站点是否要备案 / 部署在境内？（影响地图、统计、微信分享）
- 参考的两家（云中鹤、元隆雅图）更偏好哪家的气质？（当前：红金 + 商务稳重，偏元隆雅图）
- 是否需要在线选品 / 报价计算器（后期可做）
- GitHub 仓库公开还是私有？仓库名是否用 `ruicheng-gift-website`？

---

## 接手第一步

```bash
cd /d/hermes/wangzhan
git log --oneline -5          # 看最近改动
cat HANDOFF.md               # 看状态（本文件）
cat AI_RULES.md              # 看规则
```


## 新欧科 · 勿一 货盘（2026-12-16）

- `scripts/extract_wuyi.py`（Excel + WPS DISPIMG 单元格图 → `assets/data/wuyi.js|json` + `assets/wuyi/*.webp` 318 张 + `assets/cases/wuyi/hero-wy-*.webp`）
- `scripts/build_wuyi_pages.py`（生成 `site/wuyi.html`、`site/case-wuyi.html` 并接线 products/handbook/cases/各页菜单页脚）
- 8 品类：wy-gf 国风礼盒 68 / wy-jq 节庆礼盒 39 / wy-sw 商务套装 99 / wy-kj 科技好礼 19 / wy-yd 运动户外 42 / wy-by 毕业季·入职礼 10 / wy-rs 热销爆款 21 / wy-lm 品牌联名专区 20
- `pages.css` 新增 `body.page-wuyi` 规则（封面 3:2、标题两行）；`main.js` 单品牌隐藏品牌筛选行


## 产品中心合并 / 价格区间 / 排序 / 移动端（2026-12-16）

- 产品中心（products.html）合并 wuyi 318 款：类目 `wy`「组合礼品」+ `P.subcats.wy` 8 个细分 → main.js `renderSubChips()`
- main.js：`state.sub / pmin / pmax`、`initPrice()` 注入价格区间到 `.cat-toolbar`、按价格过滤、清除/空态提示、contact 预填读 `RC_WUYI`
- 首页品牌墙去掉腾讯 logo-01（43 个）；全站清理「勿一」字样
- 兼容：`html{overflow-x:clip}`、≤860px 价格控件铺满且输入 16px；viewport 不设 maximum-scale，双指缩放可用


## 年货礼盒（新欧科 2027 年货节报价表）— 2026-12-16

- `.xls` 老格式 + 87MB 图片：**WPS COM (`Ket.Application`) 转 xlsx** 后按 drawing 锚点行号取图；`scripts/extract_nianhuo.py` 产出 `nianhuo.js|json` + `assets/nh/*.webp`（526 款，502 图）
- `products.html` 内联合并 `RC_NIANHUO` → 类目 `nh`「年货礼盒」+ `subcats.nh` 8 细分类；`main.js` 品牌 chips 改为「仅有货 + 前 14 个 + 展开更多」
- 数据源 xlsx 缓存：`%LOCALAPPDATA%\hermes\cache\scratch\nianhuo\nianhuo.xlsx`


## 2026-12-17：首页 v2 + 删除定制服务页 + 年货图片修正

- `site/assets/css/home-v2.css`（仅 `body.page-home` 生效，index.html 单独引入）：深酒红渐变 Hero + 玻璃数据条 + 金线标题组 + 编辑部式品类卡（覆盖原 nth-child 浅色封面）+ 时间轴流程 + 案例/新闻/关于/联系升级；`index.html` 加 `page-home`、`hero__seal`、`hero__chips`
- 删除 `customization.html` 及全部导航/页脚/菜单/`editor.js PAGES`/sitemap 引用（14 个页面清理）
- 年货图修正：`extract_nianhuo.py` 支持 WPS `xl/cellimages.xml` + DISPIMG 公式优先，drawing 同行多图取面积最大


## 2026-12-17：品牌墙刷新（52 个彩色 logo + 9 个新品牌）

- `scripts/brand_logo_refresh.py`：把颜色错误的 10 个（31 LOCK&LOCK / 34 泰福高 / 35 摩飞 / 36 膳魔师 / 37 徕芬 / 40 双立人 / 41 usmile / 42 STANLEY / 43 yoose / 44 飞利浦）换成官方彩色版；新增 45–53（小米、纽曼、苏泊尔、八马茶业、倍轻松、英雄钢笔、九阳、晨光文具、金龙鱼）
- 来源：Bing 图片搜索候选（`%LOCALAPPDATA%\hermes\cache\scratch\brandcand\`）→ 人工/vision 挑选官方彩色版
- 统一清洗：近白/浅灰杂色归白 → 裁掉四周白边 → 限 360×120 不放大 → 380×140 白底画布居中 → WebP q90（53 个共 217 KB）
- index.html 品牌墙 43 → 52 项、说明文案改为「…小米、九阳、苏泊尔、晨光、金龙鱼…等 50+ 品牌」；handbook_meta.json brands 同步
- 注：38 飞剑 / 39 太可 未找到可用官方彩色图（保持灰色版）；白底 Logo 与白色卡片融合，页面无白框痕迹


## 2026-12-21：会员登录 + 价格权限 + 账户管理

- 新增 `site/assets/js/auth.js`（14 个页面在 main.js 之前引入）：导航「获取定制方案」左侧注入「会员登录」；PBKDF2-SHA256(120000) 校验 `site/assets/data/users.json`；登录后写 localStorage `rc_user`（exp = 7 天），同步恢复登录态（脚本一加载就 loadSession，保证 main.js 首次渲染即按权限出价）
- `main.js`：新增 `rcPrice(p)`——有 `groupPrice` 权限 → 团购价红 + 原价划线；游客/普通会员 → 只显示销售价（原划线价变红色主价、标签「销售价」、无划线）。卡片 / 详情弹窗 / 询价预填 三处统一；导出 `window.RC_CATALOG_REFRESH` 供登录/退出即时重渲染
- `users.json` 首个账号：`xs` / `123456`，perms {groupPrice:true, edit:false}；perms.edit=true 的账号在用户菜单里多一个「进入可视化编辑」（= 当前页 ?edit=1）
- 后台 `/admin/` 新增第 6 个标签「账户管理」：列表 + 增/删/改权限/停用/重置密码（浏览器内算哈希），保存走 GitHub Contents API 写 `site/assets/data/users.json`
- 测试：游客 销售价 ¥899 无划线；xs 登录 → 团购价 ¥273 + 划线 ¥899；刷新仍保持；退出恢复；普通会员（无 groupPrice）只看到销售价；弹窗 / 询价预填同规则
- 注意：auth.js 里 `$` 是 querySelector，id 选择器必须写 `#`（曾因 `$('rcRemember', ov)` 报 null 导致登录无响应）


## 2026-12-21（二）：品牌墙 56 个 + 视觉大小调优

- 新增 4 家银行：`logo-54` 中国银行（红）、`logo-55` 兴业银行（蓝）、`logo-56` 中国建设银行（蓝）、`logo-57` 平安银行（橙，从 pa_6 裁出右侧「平安银行 PING AN BANK」去水印）
- 候选图：Bing 图片搜索 `bankcand/`（boc_3 / cib_3 / ccb_0）、`bankcand2/pa_6`；vision 选图核对颜色
- 新脚本 `scripts/brand_logo_tune.py`：去近白/低饱和杂色 → 裁白边 → **横幅标（≥1.6:1）按宽 330 对齐，方形/竖式标按高 104 对齐**（允许最多 2.6× 放大 + UnsharpMask 锐化）→ 380×140 白底画布 → WebP q90；57 个共 238 KB
- index.html 品牌墙 52 → 56 项（7×8 整行），说明文案经 owner 的 site.json 覆盖也已同步为「…飞利浦、中国银行、建设银行、兴业银行、平安银行等 60+ 品牌长期合作」（site.json + site.js 双胞胎同改）
- 注意：`brandcand` 候选目录 24h 后被 scratch 清理；脚本已做「候选缺失 → 退回在库 webp」的兜底


## 2026-12-21（三）：导入 ZGA 电子产品（43 款）到产品中心

- 源：`C:\Users\admin\Desktop\采购\采购成本表\12月销售表\ZGA 电子产品报价单 新欧科.xlsx`（77.8MB，4 个 sheet：音频类 29 / 电源类 10 / 多功能礼品类 2 / 大礼包 2）
- `scripts/extract_zga.py` → `site/assets/zga/zga-001…043.webp`（43 张，长边≤1000，WebP q80，共 1.06MB）+ `site/assets/data/zga.js|json`（`window.RC_ZGA`）
- 字段：`dealPrice`=团购价 / `dealLabel`='团购价'；`price`=零售价 → 游客/普通会员看到红色「销售价」=零售价（无划线）；有团购价权限的会员看到团购价红 + 零售价划线
- 图片用 openpyxl 锚点 `im.anchor._from.(row,col)` 按「产品展示」列取（找不到退邻行 / 包装列、取字节最大）；42→43 全有图
- `products.html` 引入 zga.js，并在合并 IIFE 里 unshift 分类 `zga`「ZGA 电子」（subcats：音频类/电源类/多功能礼品类/大礼包，subcatLabels 'ZGA 分类'）；全部产品 2497 → 2540，品牌 59 个（新增 ZGA）


## 2026-12-21（四）：导入歌帝梵巧克力（35 款）

- 源：`C:\Users\admin\Desktop\采购\采购成本表\12月销售表\新欧科-歌帝梵常规巧克力报价单.xlsx`（单 sheet，35 款，全有图）
- `scripts/extract_godiva.py` → `site/assets/godiva/gd-001…035.webp`（35 张，长边≤1000 WebP q80，共 1.07MB）+ `data/godiva.js|json`（`window.RC_GODIVA`）
- 字段：零售价=price（游客红色「销售价」）、团购价=dealPrice（会员可见）；净含量→size，箱规→color，配置/保质期/尺寸/条码→desc，货品编号→model
- `products.html` 引入 godiva.js 并 unshift 分类 `godiva`「歌帝梵巧克力」（无子分类）；全部产品 2540 → 2575


## 2026-12-23：删完无图商品 + 修复「编辑模式删除后点加载更多会复原/刷新」

- **删除无图商品**：新脚本 `scripts/prune_noimg.py`（可反复运行；`--dry` 先看名单）→ 删掉 `products.js` 26 个（fn-053、mf-001…）+ `nianhuo.js` 15 个（nh-051…）= 41 个，重算 categories count/imgs 与 brands；全部产品 2575 → **2534**，页面「图片待补」占位 0 个。
  - 坑：`prune_noimg.py` 第一版把 `window.RC_PRODUCTS = {` 的 `=` 弄丢了导致整页白屏，已修为 `prefix = t[:m.end()] + " "`（保留等号）；以后重写数据文件务必 `node --check`。
- **编辑器删除 × 加载更多复原**：原因 = 删除只做了 DOM `display:none`（`editor.js applyCatalog`），main.js `render()` 重新出卡时按 `site.hiddenProducts`（已保存值）过滤 → 卡片复活且编辑按钮丢失。
  - main.js：新增 `XHIDE`（`window.RC_SET_EXTRA_HIDDEN(arr)` 由编辑器同步草稿里的 hiddenProducts），`isHidden()` 同时看 HIDE 与 XHIDE；`render()` 末尾回调 `window.RCE_AFTER_RENDER()`。
  - editor.js：`applyAll()` 在 `RC_CATALOG_REFRESH()` 之前先同步 XHIDE（撤销后能立刻恢复）；`applyCatalog()` 也同步；新增 `window.RCE_AFTER_RENDER = decorateCatalog + applyCatalog`，重绘后自动补回 × / 改价格按钮；`editor.js?v=7`。
  - 实测：删 2 张 → 计数 2534→2533→2532 且不再出现；点加载更多 24→48 张已删仍隐藏、新卡都有 ×；撤销后 fn-001 立即恢复、计数回 2534；全程无刷新（`window.__mark` 仍在）。
