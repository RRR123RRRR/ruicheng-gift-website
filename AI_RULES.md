# AI_RULES.md · AI 接力规则（任何大模型必读）

本文件是 `D:\hermes\wangzhan` 工作区的最高协作约定。无论你是 Claude、GPT、Gemini、DeepSeek 还是其他模型，接手本项目请严格按以下顺序和规则工作。

---

## 1. 必读顺序（每次接手先读这 4 个文件）

1. `AI_RULES.md`（本文件）
2. `HANDOFF.md` —— 当前进度、占位内容、下一步
3. `memory/02_project-context.md` —— 项目背景速查
4. `memory/03_decisions-log.md` —— 已做决策，别推翻已验证的结论

需要改样式/适配时再读 `docs/04_设计规范.md`、`docs/05_多端适配规范.md`。

---

## 2. 项目一句话

为「深圳市瑞呈礼品有限公司」制作企业礼品公司官网，参考云中鹤、元隆雅图等头部礼品公司官网的结构与气质；先完成**框架**，后续再填充真实内容与后端能力。

- 技术栈：**纯静态 HTML5 + CSS3 + 原生 ES5 风格 JS，零依赖、零构建**（为了兼容微信内置浏览器与低端安卓，也为了任何人拿到就能改）。
- 站点目录：`site/`，8 个平铺的 HTML 页面 + `assets/`。
- 目标终端：微信内置浏览器（X5 / WKWebView）、iPhone Safari、Android Chrome、桌面浏览器。

---

## 3. 硬性规则（Do / Don't）

### 必须做
- **只改 `site/` 下的代码**；文档在 `docs/`，记忆在 `memory/`，GitHub 选型在 `github/`，各归其位。
- 新增 / 修改页面时，**保持 8 个页面的头部与页脚完全一致**（目前是复制式共享布局：改导航要 8 个文件一起改，可用搜索替换或写脚本同步）。
- `site/404.html` 使用绝对路径 `/ruicheng-gift-website/...`（GitHub Pages 项目站点根路径）；若绑定自定义域名，需同步改为 `/...`，并更新 `robots.txt`、`sitemap.xml` 里的域名。
- 占位信息必须保留「（占位）」标注或 `placeholder` 字样，方便识别替换项。
- 每次改完在 `memory/04_changelog.md` 追加一行（日期 + 改了什么 + 涉及文件）。
- 做出新决策时在 `memory/03_decisions-log.md` 追加（日期 + 决策 + 原因）。
- 页面上的公司信息（电话、地址、邮箱、备案号、客户案例、数据）**没有真实来源时一律用占位**，绝不编造真实号码 / 真实客户名。
- 修改后至少做一次验证：桌面 1440、平板 768、手机 390 三种宽度下无横向溢出；可参考第 6 节验证方法。

### 禁止做
- 不引入 npm 依赖、打包工具、CDN 外链字体/JS（离线与微信环境必须可用）。若确需第三方库，先写进 `memory/03_decisions-log.md` 说明理由。
- 不使用 `100vh` 做全屏高度（iOS 地址栏 / 微信会导致跳动），用 `100dvh` 兜底或自然高度。
- 不使用 hover 作为唯一交互手段（触屏无 hover）。
- 不把 `overflow-x: hidden` 放在 `body/html` 上（会破坏 iOS Safari 的 `position: sticky` 吸顶导航）。
- 不在页面里写大段行内样式（除极少数一次性布局微调，如 `max-width` 居中）。
- 不删除 `docs/screenshots/`（验收留档）。

---

## 4. 目录职责速查

| 目录 | 放什么 | 谁维护 |
|---|---|---|
| `site/` | 网站源码（唯一交付物） | 所有开发者 / AI |
| `docs/` | 需求、竞品、架构、规范、路线图、部署运维（08） | 产品 / 设计 / AI |
| `docs/screenshots/` | 桌面端 + 手机端验收截图 | 改版后更新 |
| `memory/` | 长期记忆、决策、变更日志 | 每个接手者 |
| `github/` | 开源项目选型与仓库分类 | 技术选型时更新 |
| `scripts/` | 可复用的辅助脚本（预留） | 按需 |
| `AI_RULES.md` `HANDOFF.md` | 接力入口与状态 | 每次里程碑更新 |

---

## 5. 代码约定

- **CSS**：设计变量集中在 `site/assets/css/style.css` 顶部 `:root`（品牌色 `--red` `--gold`，字体 `--font-sans` `--font-serif`，圆角、阴影）；类名用 BEM 近似风格（`.p-card__body`、`.sol-tab.is-active`）；新增区块优先复用已有 `.section` `.section-head` `.btn` `.reveal`。
- **断点**：`1080px`（导航折叠 / 移动端底栏 / 侧栏隐藏）、`900px`、`600px`、`390px` 四档；内页样式放 `pages.css`，并在文件末尾对应断点内补充规则。
- **JS**：`site/assets/js/main.js` 是唯一脚本，IIFE 包裹，`'use strict'`，ES5 风格（`var`、无箭头函数）以兼容旧版微信 X5；功能按编号注释分块，新增功能往对应块加；事件用 `addEventListener`，滚动监听 `{ passive: true }`。
- **产品数据**：`site/products.html` 由 `site/assets/data/products.js`（`window.RC_PRODUCTS`）驱动渲染，数据由 `scripts/import_excel.py`（富安娜：`import_fulanna.py`）从客户 Excel 生成，**不要手改 products.js**；导入规则见 `docs/09_产品数据导入.md`、上架流程见 `docs/10_货盘上架流程.md`。`price`=原销售价（划线小字），`dealPrice`=团购价（表格「价格」列，客户指定主展示）；挂网链接/备注/店铺不导入。数据由 `scripts/import_excel.py --config scripts/configs/<brand>.json` 生成，新品牌只加 config 不改代码（见 `docs/10_货盘上架流程.md`）。
- **图片**：静态占位素材在 `assets/img/*.svg`；产品实拍图在 `assets/products/*.webp`（≤520px）；礼赠方案图 `assets/handbook/*.webp`（≤900px）、案例图 `assets/cases/`（≤1200px）、合作品牌 logo `assets/brands/`（≤200px）。新图片加 `width` `height` 与 `loading="lazy"`（首屏/跑马灯图用 eager）。
- **可视化编辑**：`assets/js/editor.js`（仅 `?edit=1` 加载，配 `editor.css`）；修改草稿 `state.draft` 后 `applyAll()` 重放；新增可隐藏/编辑对象要同时改 `editor.js` 的 `ITEM_SEL` / `BUILTIN`、`site.js` 的 `ITEM_SEL`、`admin.js` 的 `BUILTIN`。编辑与 `/admin/` 共用 `site.json` 结构（sections/texts/hiddenProducts/hiddenItems/customSections/theme）。
- **管理后台**：`site/admin/`（静态 + GitHub API），配置存 `site/assets/data/site.json`（同步生成 `site.js`）；前台由 `assets/js/site.js` 在 main.js 之前应用：`theme` → `:root` 变量、`sections` → 首页 `[data-section]` 排序/隐藏/背景、`texts` → `[data-k]`、`hiddenProducts` → `window.RC_HIDE`（main.js 过滤）、`customSections` → 追加 `.csec` 区块。改首页结构（新增内置板块）需手工加 `data-section`/`data-k` 并同步 `admin.js` 的 BUILTIN。
- **本一物礼盒**：`benyi.html` 复用 main.js（数据 `benyi.js` → `RC_BENYI`，价格 `dealPrice`+`dealLabel`，`price` 为划线原价）；`case-benyi.html` 由 `build_benyi_pages.py` 生成，图注含名称与价格。改内容改 `scripts/extract_benyi.py` 的 DECKS 配置后重跑，勿手改。
- **案例页**：`cases.html` 为 2 个入口；详情页 `case-fude.html` / `case-cuhk.html` 由 `scripts/extract_cases.py` + `scripts/build_case_pages.py` 从 `cases.json` 生成，勿手改（改配置后重跑）；图廊用 CSS 多列 `.masonry`，点击新窗口看原图。
- **合作品牌**：首页 `#partners` 为静态彩色网格（严禁加灰度/滚动动画）；细线 logo 见 `scripts/brand_logo_fix.py`。
- **礼赠方案页**：`site/handbook.html` 复用 products 页交互，数据源 `assets/data/handbook.js`（`window.RC_HANDBOOK`，脚本 `scripts/extract_handbook.py` 生成）；手册无价格，卡片显示「详询」。首页品牌墙与 `handbook_meta.json` 的 `brands` 一一对应。
- **HTML**：每页 `<head>` 包含 viewport（含 `viewport-fit=cover`）、`format-detection`、`theme-color`、description、favicon、`style.css`、`<script>document.documentElement.className += ' js';</script>`；内页额外引入 `pages.css`。

---

## 6. 改完必做的验证（无需安装任何东西）

1. 用浏览器（或 Hermes `browser_exec`）打开 `site/*.html`。
2. 在 1440 / 1024 / 768 / 390 / 360 宽度下检查 `document.documentElement.scrollWidth - clientWidth` 是否 ≤ 1（横向溢出 = 0）。
3. 手机宽度下点一下汉堡菜单、Tab 切换（首页行业方案）、产品页筛选、表单空提交校验。
4. 截图存入 `docs/screenshots/`（桌面 `desk_*.png`，手机 `m_*.png`）。

---

## 7. 当前待办（详情见 HANDOFF.md 与 docs/07_待办与路线图.md）

- 替换占位信息（电话 / 地址 / 邮箱 / 备案号 / 案例 / 数据 / 二维码 / 产品图）
- 接真实表单后端（或企业微信 / CRM webhook）
- GitHub 远程仓库创建与推送（待登录）
- SEO：`sitemap.xml`、`robots.txt`、Open Graph、结构化数据
- 可选：接入 CMS、案例详情页、新闻详情页、多语言
