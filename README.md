# 深圳市瑞呈礼品有限公司 · 官网项目工作区

> **一句话**：这里是「瑞呈礼品」官网项目与 AI 协作记忆的唯一根目录，任何人 / 任何大模型接手都先读 `AI_RULES.md`。

- **项目根目录**：`D:\hermes\wangzhan`
- **官方网站框架**：`site/`（纯静态 HTML + CSS + 原生 JS，零依赖，可直接双击打开）
- **最后更新**：2026-12-15

---

## 目录结构（分类说明）

```
D:\hermes\wangzhan\
├── README.md                 ← 你正在看的文件：总入口
├── AI_RULES.md                 ← ★ AI 接力规则：任何大模型先读这个
├── HANDOFF.md                ← 交接状态：做到哪了、下一步做什么、哪些是占位
├── .gitignore                ← Git 忽略规则（GitHub 仓库用）
│
├── memory/                   ← 记忆区（给 AI 和人的长期记忆）
│   ├── 00_user-profile.md    ← 用户画像与偏好
│   ├── 01_agent-memory.md    ← Hermes 持久记忆的落盘副本
│   ├── 02_project-context.md ← 项目上下文速查
│   ├── 03_decisions-log.md   ← 决策记录（为什么这么做）
│   └── 04_changelog.md       ← 变更日志（每次改动记一行）
│
├── docs/                     ← 文档区（需求 / 竞品 / 架构 / 规范 / 路线图）
│   ├── 01_需求说明.md
│   ├── 02_竞品分析.md
│   ├── 03_信息架构与页面清单.md
│   ├── 04_设计规范.md
│   ├── 05_多端适配规范.md
│   ├── 06_开发与协作规范.md
│   ├── 07_待办与路线图.md
│   ├── 08_部署与运维.md       ← 上线、更新、回滚、自定义域名、国内加速
│   ├── 09_产品数据导入.md     ← Excel 货盘导入规则、字段映射、类目体系
│   ├── 10_货盘上架流程.md     ← 收到 Excel / PPT 后怎么自动整理上架
│   └── screenshots/          ← 桌面端 / 手机端验收截图
│
├── .github/workflows/          ← pages.yml 自动部署；healthcheck.yml 每 6 小时自动巡检
├── site/                     ← 网站源码（交付物）
│   ├── index.html            ← 首页（完整框架）
│   ├── about.html            ← 关于瑞呈
│   ├── products.html         ← 产品中心（8 大类 × 4 示例，带筛选）
│   ├── solutions.html        ← 行业解决方案（6 大行业）
│   ├── customization.html    ← 定制服务（六步流程 + FAQ）
│   ├── cases.html            ← 客户案例（6 个示例）
│   ├── news.html             ← 新闻动态（6 条示例）
│   ├── handbook.html         ← 礼赠方案 · 瑞呈礼产品手册（122 款，复用产品页交互）
│   ├── benyi.html            ← 2027 礼盒系列 · 本一物（新欧科 25 款，团购价 + 划线原价）
│   ├── case-benyi.html       ← 案例详情：2027 新欧科 · 本一物国风礼盒系列（4 大系列 25 款图廊）
│   ├── case-fude.html        ← 案例详情：富德生命人寿（产品手册 8-11 页，瀑布流图廊）
│   ├── case-cuhk.html        ← 案例详情：香港中文大学（深圳）（12-22 页，3 个子项目：APEC / 胸针 / 第八书院）
│   ├── admin/                ← 管理后台（index.html + admin.css + admin.js，GitHub 令牌登录，改板块/文字/配色/商品/新增区域）
│   ├── contact.html          ← 联系我们（联系卡片 + 表单）
│   ├── 404.html              ← 404 页面（GitHub Pages 自动使用）
│   ├── robots.txt / sitemap.xml ← SEO 文件
│   └── assets/
│       ├── css/style.css     ← 主样式（含全部响应式断点）
│       ├── css/pages.css     ← 内页样式
│       ├── js/main.js        ← 交互脚本（菜单 / 动画 / Tab / 筛选 / 表单 / 货盘渲染 / 弹窗）
│       ├── data/products.js|json ← 品牌货盘数据（1653 条 / 13 品牌，由 Excel 自动生成）
│       ├── data/site.json|site.js ← 后台配置（主题色 / 板块顺序与显示 / 文案 / 商品隐藏 / 自定义区域）
│       ├── js/site.js        ← 站点运行时（读取 RC_SITE 应用配置，先于 main.js 加载）
│       ├── js/editor.js + css/editor.css ← 可视化编辑模式（仅 ?edit=1 加载：点字改字、卡片 ×、板块工具条、配色面板、添加区域）
│       ├── data/handbook.js|json + handbook_meta.json ← 礼赠方案 122 条 / 案例 4 个 / 品牌 logo 44 个（来自 PPT）
│       ├── products/*.webp   ← 产品主图（1627 张，自动从 Excel 提取压缩）
│       ├── handbook/ cases/ brands/ ← 手册方案图 122 张 / 案例图 / 合作品牌 logo 44 个（来自 PPT，已压缩）
│       └── img/              ← SVG 占位素材（logo、favicon、礼盒插画、二维码占位）
│
├── github/                   ← GitHub 资源区（分类选型 6 类 25 个项目 / 仓库清单）
│   ├── README.md             ← GitHub 分类体系与仓库说明
│   ├── 01_开源项目选型.md     ← 精选开源项目（按用途分类）
│   └── repos.json            ← 机器可读清单
│
└── scripts/                  ← 工具脚本（预留）
```

---

## 30 秒预览网站

直接双击 `site/index.html`，或在 `site/` 目录下起本地服务：

```bash
cd /d/hermes/wangzhan/site
python -m http.server 8080
# 浏览器打开 http://localhost:8080
```

手机预览：同一 Wi-Fi 下用手机访问 `http://<电脑IP>:8080`；微信内预览可把站点部署到 HTTPS 域名后用微信打开。

---

## 当前状态（2026-12-15）

- ✅ 目录结构、记忆 / 文档体系、AI 接力说明已建立
- ✅ 官网框架 8 个页面完成，纯静态零依赖，桌面 / 平板 / 手机响应式已验证（320–1920px 无横向溢出）
- ✅ 微信内置浏览器、iPhone（含安全区）、安卓、桌面端适配要点已落实并写入规范
- ✅ GitHub 开源项目选型清单已完成；本地 git 仓库已初始化
- ✅ GitHub 远程仓库已创建并推送：https://github.com/RRR123RRRR/ruicheng-gift-website （`main` 分支）
- ✅ 线上地址（GitHub Pages，7×24 在线，电脑关机也可访问）：https://rrr123rrrr.github.io/ruicheng-gift-website/
- ✅ 产品中心已接入真实货盘：**13 个品牌 1653 款**（富安娜 207 + 新欧科洪 1057 + 新欧科杯壶 389），支持类目 + 品牌双筛选、搜索、排序、详情弹窗、询价预填，团购价大字 + 原价划线
- ✅ 品牌升级：使用客户提供的「瑞呈礼」徽标（页头/页脚徽章 + 关于页品牌组合图 + favicon）；联系方式已替换为 小呈 19042498668 / 福田区富德生命大厦 1305
- ✅ 货盘上架流水线：`scripts/import_excel.py`（多品牌合并）+ `scripts/extract_handbook.py`（产品手册 PPT → 122 款礼赠方案 / 4 个案例 / 44 个合作品牌 logo）+ `scripts/extract_ppt.py`，流程见 `docs/10_货盘上架流程.md`
- ✅ 首页「合作品牌」：44 个彩色 logo 静态网格（不滚动、无灰度）；成功案例：2 个案例入口 + 2 个详情页（富德生命人寿 / 香港中文大学（深圳），共 36 张图廊图，1.8MB WebP）
- ✅ 已配自动部署（push 即上线）与每 6 小时自动巡检（失败自动开 issue），见 `docs/08_部署与运维.md`
- ⏳ 占位内容（电话、地址、邮箱、备案号、案例、产品图、统计数字）待替换为真实资料

---

## 快速接力（给下一个大模型 / 开发者）

1. 读 `AI_RULES.md`（规则）→ `HANDOFF.md`（状态）→ `memory/02_project-context.md`（背景）
2. 改代码只动 `site/`；改完在 `memory/04_changelog.md` 记一行
3. 设计 / 适配细节查 `docs/04_设计规范.md`、`docs/05_多端适配规范.md`
4. 占位数据清单在 `HANDOFF.md`，**不要凭空编造公司真实信息**
