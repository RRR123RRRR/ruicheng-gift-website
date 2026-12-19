# 04 · 变更日志

> 每次改动追加一行：日期 · 内容 · 涉及文件

## 2026-12-15
- 初始化工作区目录结构（memory / docs / site / github / scripts）· 全目录
- 编写 AI 接力规则、总入口 README、交接状态 HANDOFF · `AI_RULES.md` `README.md` `HANDOFF.md`
- 建立 7 份项目文档（需求 / 竞品 / 信息架构 / 设计规范 / 适配规范 / 开发规范 / 路线图）· `docs/*.md`
- 完成官网 8 页框架 + 主样式 + 内页样式 + 脚本 · `site/*.html` `site/assets/**`
- 制作 SVG 占位素材（favicon / logo / hero 礼盒插画 / 二维码）· `site/assets/img/*.svg`
- 修复：手机端 `.sol-tabs` 撑宽页面（min-width:0）；抽屉菜单隐藏方式改 display:none；遮罩层级调整；关于页英文小标被徽章遮挡
- 多端溢出检测通过（320–1920px），截图留档 · `docs/screenshots/*.png`
- 完成 GitHub 开源项目选型清单 · `github/*`
- 初始化本地 git 仓库并首次提交
- 安装 gh CLI 到 `%LOCALAPPDATA%\hermes\tools\gh\bin\gh.exe`；发起 GitHub 设备授权（未完成，代码已过期）；状态与命令写入 HANDOFF
- GitHub 授权成功（gh CLI 登录账号 RRR123RRRR）；创建公有仓库 ruicheng-gift-website 并推送 main；添加 Topics；新增 `.github/workflows/pages.yml` 自动发布 site/ 到 GitHub Pages；更新 HANDOFF/README/github README 状态
- GitHub Pages 部署成功，线上预览 https://rrr123rrrr.github.io/ruicheng-gift-website/ 可访问；记录进 HANDOFF/README
- 上线加固：新增 `site/404.html`、`site/robots.txt`、`site/sitemap.xml`；新增 `.github/workflows/healthcheck.yml`（每 6 小时巡检、失败自动开 issue）；新增 `docs/08_部署与运维.md`；设置仓库 homepage；更新 AI_RULES / README / HANDOFF
- 上线验证：8 页 + 404 + robots + sitemap 线上均为 200（未知路径返回自定义 404 页）；healthcheck 工作流已注册为 active 且手动触发成功；部署 run 曾遇一次 GitHub 侧 artifact 瞬时失败，rerun 后 success。404 截图存 docs/screenshots/desk_404.png
- 产品货盘接入：新增 `scripts/import_fulanna.py`，从《富安娜报价 - 新欧科-最新.xlsx》导入 207 款产品 + 205 张 WebP 图 → `site/assets/data/products.js|json`、`site/assets/products/`；重写 `site/products.html` 为数据驱动货盘页（搜索/类目筛选 chips 带数量/排序/加载更多/详情弹窗/询价预填）；contact.html 加预填条与 products.js；全站页脚产品链接改为 床品套件/被芯/枕芯/毛毯；新增 `docs/09_产品数据导入.md`；修复产品弹窗移动端底部吸底与详情首字符缺【
- 按客户反馈改版：①价格改为「团购价(价格列,大字) + 原销售价(销售单价列,划线小字)」，卡片/弹窗/询价预填/排序同步；②全站联系方式替换为 小呈 19042498668、福田区富德生命大厦1305（邮箱位改联系人）；③客户 Logo 接入页头/页脚/关于页/favicon；④新增通用 `scripts/import_excel.py` + `configs/fulanna.json` + `scripts/extract_ppt.py`，新增 `docs/10_货盘上架流程.md`，github 选型新增 F 类 5 个项目；⑤关于页加品牌故事区
- 新欧科洪多品牌货盘上架：新增 `scripts/import_hong.py`（11 sheet 配置、DISPIMG 解析、分类规则），导入 1057 款 → 总货盘 1264 款/12 品牌/1240 图；前台加品牌筛选 chips 与 `?brand=`；修「当前货盘」标签 undefined；docs/10、README、HANDOFF、scripts/README 同步
- 新欧科杯壶表上架：新增 `scripts/import_cups.py`（3 sheet、合并单元格展开、组图共用、单价格列→团购价），导入 389 款（钛杯36/保温杯246/玻璃杯107）→ 总 1653 款/13 品牌/1627 图；docs/10、README、HANDOFF、scripts/README 同步
- 产品手册 PPT 上线：新增 `scripts/extract_handbook.py`（122 方案/10 类/4 案例/44 logo，875MB→5MB 高品质 WebP）；新增 `handbook.html`；重写 `cases.html`（真实案例）；首页加合作品牌 logo 墙、真实案例、手册入口；关于页简介更新；docs/10、README、HANDOFF、AI_RULES、scripts/README 同步
- 合作品牌墙改彩色静态网格（不滚动）+ 12 个细线 logo 修复；新增 `case-fude.html`/`case-cuhk.html` 案例详情页（36 图 1.8MB WebP，瀑布流+项目概览+翻页）；`cases.html` 改 2 入口；新增 `scripts/extract_cases.py`、`build_case_pages.py`、`brand_logo_fix.py`、`enhance_logos.py`；docs/10 增 6.4/6.5
- 本一物 2027 新欧科礼盒系列上线：新增 `extract_benyi.py`、`build_benyi_pages.py`、`benyi.html`（25 款）、`case-benyi.html`（4 系列 25 图 + 价格图注）、`assets/benyi/`、`assets/cases/benyi/`；首页案例 2×2 4 卡、cases 3 入口、products/handbook banner、contact 预填支持 benyi；docs/10 增 6.6
- 管理后台：新增 `/admin/`（登录/板块/文字/配色/商品/添加区域/保存发布）、`site.json|site.js`、`assets/js/site.js`；index 加 data-section(10)+data-k(31)；main.js 隐藏商品支持；docs/11 使用说明
- 后台登录改账号密码（RR/qwe123，哈希校验）+ 令牌本机加密绑定；docs/11 同步
- 产品筛选联动计数+空结果一键清除；后台红配金改版+未绑定令牌可进入+缓存版本号
- 新增可视化编辑模式 editor.js/editor.css（点字改字、×删除、板块工具条、配色面板、添加区域、撤销、保存）；site.js 支持 hiddenItems；/admin/ 加编辑入口卡片
- 2026-12-19 首页合作品牌墙升级：新增中国银行/中国农业银行/中国建设银行/招商银行 4 个 logo（`assets/brands/logo-bank-*.webp`，380×140 白底 WebP），品牌墙按行业分 6 组（金融·银行 4、通信·数码 3C 12、家电·厨房小电 12、厨具·杯壶·家居 12、茗茶·食品·礼盒 12、文具·办公 4，共 56 个），卡片放大（桌面 104px 高 / logo 最大 78px，银行 4 列 116px）；02-44 号 logo 补真实 alt；修复 desc「等 等」重复与无对应 logo 的「新秀丽」；style.css/home-v2.css 同步 grid 与分类标题；site.json/site.js 文案同步；截图 docs/screenshots/{desk,m}_partners_*.png
