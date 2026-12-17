# 02 · 项目上下文速查

## 项目
- **客户**：深圳市瑞呈礼品有限公司（英文：SHENZHEN RUICHENG GIFTS CO., LTD.）
- **品牌口号**：以礼传情 · 以心呈瑞
- **定位**：企业礼品定制 · 一站式礼赠解决方案服务商（深圳，服务全国）
- **参考站点**：云中鹤 https://www.yunzhonghe.com/ ；元隆雅图 https://www.ylyato.com/

## 业务描述（写在网站上，均为框架级通用描述，待客户确认）
- 服务行业：金融·银行、保险、互联网·科技、央国企、汽车、医药健康（+ 高等院校作为示例）
- 八大品类：商务礼品 / 节日礼盒 / 员工福利 / 定制文创 / 智能数码 / 家居生活 / 茗茶食品 / 品牌周边
- 六步定制流程：需求沟通 → 选品提案 → 设计打样 → 批量生产 → 质检包装 → 交付售后
- 四大优势：源头供应链 / 专属设计团队 / 严苛品控 / 全国仓配交付
- 定制能力：LOGO 工艺（激光、丝印、烫金、压印、刺绣、UV）、包装定制、产品开模、预算组合、履约（分装贴标、多地址、代发、卡册兑换）

## 站点地图（site/，平铺 8 页）
index（首页）/ about（关于瑞呈）/ products（产品中心，8 类 × 4 示例 + 筛选）/ solutions（6 行业）/ customization（流程 + FAQ）/ cases（6 案例）/ news（6 条）/ contact（联系卡片 + 表单）

## 设计语言
- 主色：朱砂红 `#A3141D`（深 `#7C0D14` / `#5E090F`），金色 `#C8A15A`（浅 `#EBD3A0`），墨色 `#1B1613`，米白底 `#FBF8F3` / 暖底 `#F4EEE4`
- 字体：正文 PingFang SC / HarmonyOS / 微软雅黑 栈；标题衬线宋体栈（Songti SC / Noto Serif SC）
- 视觉：红金渐变 Hero + 礼盒 SVG 插画 + 细金线 + 大号"瑞/礼"字水印 + 英文小标（字距拉大）

## 关键文件
- 主样式 `site/assets/css/style.css`（约 1300 行，含 4 档响应式）
- 内页样式 `site/assets/css/pages.css`
- 脚本 `site/assets/js/main.js`
- 素材 `site/assets/img/`（全是 SVG 占位：favicon / logo / hero-gift / qr-placeholder）

## 验证结论（2026-12-15）
- 8 个页面在 320 / 360 / 390 / 768 / 1024 / 1440 / 1920 宽度下横向溢出均为 0
- 手机抽屉菜单、Tab 切换、产品筛选、表单校验均通过人工点击验证
- 截图见 `docs/screenshots/`

## 已知坑（改代码前看）
- 手机抽屉 `.nav` 在 ≤1080px 用 `display:none` → `.is-open{display:flex}`，不能用 `transform: translateX(105%)` 隐藏（会把文档 scrollWidth 撑大 ~330px）。
- `.nav-mask` z-index 105 必须低于 `.header`（120），因为 `.nav` 是 header 内的 fixed 元素，受 header 层叠上下文限制。
- 横向滚动容器（`.sol-tabs`）作为 grid 子项要 `min-width: 0`，否则会把页面撑宽。
- 关于页 `.about__frame small` 左对齐是为了避开右下角 `.about__badge`。

## 产品货盘（2026-12-15 接入）
- 来源：`C:\Users\admin\Desktop\采购\采购成本表\12月销售表\富安娜报价 - 新欧科-最新.xlsx`（sheet「报价表」，207 行 × 16 列，内嵌 412 张图）
- 结果：207 款富安娜家纺（床品套件 65 / 被芯 76 / 枕芯 13 / 凉席 12 / 毛毯 29 / 毛巾浴巾 5 / 其他 7），180 有销售价、27 详询；主图 205 张 WebP 共 4.9MB
- 数据文件：`site/assets/data/products.js`（102KB，`window.RC_PRODUCTS`）+ `.json`；脚本 `scripts/import_fulanna.py`
- 前台：products.html 搜索 / 类目 chips（含数量）/ 排序 / 24 条加载更多 / 详情弹窗 / `contact.html?product=id` 预填咨询
- 安全：仅展示「销售单价」；「价格」（成本/供货价）、挂网链接、备注、店铺均不导入
- 待办：新欧科洪 / 燕之屋 / 飞剑钛杯 / 新欧科目录表 等 Excel 尚未导入

## 2026-12-15 第二轮更新（品牌/联系方式/价格）
- 品牌 Logo：客户提供「瑞呈礼」标识图（深红底金色海棠花窗徽标 + 瑞呈礼 + 瑞气盈门 呈献祥福）→ 裁剪为 `assets/img/logo-mark.png`（页头/页脚徽章 46px）、`logo-lockup.png`（关于页品牌组合 640×850）、`favicon-64.png`、`apple-touch-icon.png`；brand__seal 全部替换为 logo-mark。
- 联系方式（已确定，全站）：联系人/服务热线 **小呈 19042498668**；地址 **广东省深圳市福田区金田路与福中一路富德生命大厦1305**；无企业邮箱（原邮箱位改为「联系人：小呈」）。服务时间仍为 周一至周六 09:00-18:00。
- 价格口径（客户确认）：`销售单价`=原销售价（划线小字，price）；`价格`=更低价=团购价（大字，dealPrice，标签「团购价」）。207 款全部有团购价，180 款有原价；排序按团购价。
- 脚本：`scripts/import_excel.py`（通用多品牌 Excel 导入，按 configs/*.json 配置）+ `scripts/import_fulanna.py`（快捷入口）+ `scripts/extract_ppt.py`（PPT 目录抽文字/图片）；文档 `docs/10_货盘上架流程.md`。
- 其余 Excel（新欧科洪、燕之屋、飞剑、产品目录表）与 PPT/PDF 均未导入。

## 2026-12-15 第三轮：新欧科洪货盘上架（1057 款 / 11 品牌）
- 源：`新欧科洪货盘表-膳魔师 SKG 艾美特 摩飞 福库 乐扣 徕芬 笑容加 北鼎 双立人 .xlsx`（218MB，13 sheet，1125 张图，WPS DISPIMG + 浮动图混用）
- 脚本 `scripts/import_hong.py`（SHEETS 配置 11 个 sheet；解析 `xl/cellimages.xml` 494 条映射；`classify()` 归类）
- 结果：膳魔师 138 / 艾美特 28 / 摩飞 247 / 徕芬 14 / SKG 75 / usmile笑容加 20 / 有色 39 / 北鼎 369 / 乐扣乐扣 46 / 康巴赫 32（仅「前端展示=是」）/ BRUNO博鲁诺 49；共 1057 款；合并富安娜后 **总 1264 款 / 12 品牌 / 1240 张图（8.4MB）**；products.js 628KB
- 类目：厨房电器 461 / 生活电器 97 / 个护健康 187 / 杯壶水具 87 / 锅具厨具 97 / 家居餐具 128（+ 富安娜 7 类：床品套件/被芯/枕芯/凉席/毛毯/毛巾浴巾/其他家纺）
- 跳过：「摩飞个护」sheet（批发价整列 129，疑合并单元格异常且与摩飞重复）
- 前台新增品牌筛选 chips（12 品牌）+ `?brand=` 参数，类目/品牌可叠加筛选
- 待导入：新欧科 燕之屋、飞剑钛杯、新欧科产品目录表（Excel）；若干 PPT/PDF 目录

## 2026-12-15 第四轮：新欧科杯壶表上架（389 款）
- 源：`新欧科 钛杯 保温杯 玻璃杯 产品表 最新.xlsx`（398MB，3 sheet：钛杯 36 / 保温杯 246 / 玻璃杯 107；243 张图，大量合并单元格组图）
- 脚本 `scripts/import_cups.py`；品牌=新欧科；类目新增 钛杯(cup-titanium)/保温杯(cup-thermos)/玻璃杯(cup-glass)
- 价格：唯一价格列（钛杯「优惠价」、保温杯/玻璃杯「单价/元」）→ dealPrice（团购价），无划线原价（price=null）
- 名称无品名列 → `新欧科 + 品类 + 货号 + 容量`；颜色多行用 ` / `；材质/包装/外箱/装箱数→desc
- 图片：合并区域组内共用；从 zip 按 `im.path` 读取（`im._data()` 只能读一次，会报 I/O on closed file）
- 结果：389 款（仅 2 款无图）；合并后 **1653 款 / 13 品牌 / 1627 图（12.9MB）**；products.js 782KB
- 待导入：新欧科 燕之屋、飞剑钛杯等；新欧科 产品目录表；`瑞呈礼品产品手册202612 14.pptx`（918MB）等 PPT

## 2026-12-15 第五轮：产品手册 PPT 内容上线
- 源：`瑞呈礼品产品手册202612 14.pptx`（919MB，161 页，550 图 875MB）
- 脚本 `scripts/extract_handbook.py`（42s）：→ 122 条礼赠方案（10 类：节庆礼盒10/商务伴手礼14/办公用品9/保险行销32/高校文创7/常备现货快反10/宣传随手礼5/员工福利6/ZGA精选11/REMAX精选18）；4 个案例；44 个合作品牌 logo
- 压缩：875MB 原图 → handbook 4.2MB + cases 0.6MB + brands 0.2MB（WebP q80-86，≤900/1200/200px）
- 页面：`handbook.html`（复用产品页交互，数据 `handbook.js`，无价显示详询）；`cases.html` 重写为 4 个真实案例（富德生命人寿、港中大深圳 APEC/胸针/第八书院）；首页 logo 墙（44 品牌，跑马灯+白底卡+渐隐）；关于页公司简介换手册官方文案
- 注意：PPT 无价格列；`handbook.html` 里 `window.RC_PRODUCTS = window.RC_HANDBOOK` 复用主 JS；品牌墙图片须 eager（否则跑马灯懒加载露白）

## 2026-12-15 第六轮：合作品牌彩色静态墙 + 客户案例详情页
- 品牌墙：去灰度/去跑马灯 → 44 个彩色 logo 静态网格（8 列，末行 4 居中；移动端 3 列）；源文件 12 个过淡细线 logo（31,34-44）用 `scripts/brand_logo_fix.py` 做深棕墨色+加粗修复，`.brandwall__item--lg` 放大显示
- 案例：`scripts/extract_cases.py`（9s）→ 36 张 WebP（1.8MB）+ `assets/data/cases.json`；`scripts/build_case_pages.py` 生成 `case-fude.html`（8 图）/`case-cuhk.html`（3 子项 26 图，锚点 #apec #pin #8th）
- cases.html 改为 2 个入口；首页 3 张案例卡 → case-fude.html / case-cuhk.html#apec / #8th
- 坑：build_case_pages 模板曾把 cases.html `<main>` 前的旧 page-hero 带进详情页（出现双红区+占位文案），已在脚本内正则剔除；浏览器截图会缓存旧 logo 图，验证要 `Network.setCacheDisabled` + 给图片 URL 加版本号

## 2026-12-16：本一物 2027 新欧科礼盒系列上线
- 源：`C:\Users\admin\Desktop\采购\采购成本表\12月销售表\本一物` 4 份 PPT（羊羊得亿 / 平安喜乐 / 梅兰芳钛杯星澈 / 二苏雅集，共 234MB）
- `scripts/extract_benyi.py`（12s）→ 25 款（6/8/6/5），带团购价（或集采价）+ 全国统一零售价，¥143–¥523；图片 1.9MB 主图 + 2.7MB 案例图
- 页面：`benyi.html`（产品中心，RC_BENYI）+ `case-benyi.html`（客户案例，4 系列锚点 + 图注价格）；首页案例区 3→4 卡改 2×2；cases.html 3 入口
- 细节：平安喜乐/钛杯海报右侧有品牌色块/留白 → 卡片图裁 64.5%/50%；案例图廊平安喜乐也裁 64.5%；二苏雅集葫芦香道重名 → 小盒/大盒

## 2026-12-16：管理后台 /admin/ + 站点配置化（site.json）
- 新增：`site/admin/index.html|admin.css|admin.js`（静态后台，GitHub Contents API，PAT 登录存 localStorage）、`site/assets/data/site.json|site.js`、`site/assets/js/site.js`
- 首页 10 个 section 加 `data-section`，31 个文案位加 `data-k`；`main.js` 支持 `window.RC_HIDE`（隐藏商品计数与列表同步过滤）
- 后台 5 页签：板块布局（排序/显示/背景色/自定义区域）、文字内容（DOM 自动发现 data-k）、配色方案（4 预设+12 变量 → CSS vars）、商品显示（benyi 25 / handbook 122 / products 1653 逐条隐藏）、添加区域（text/media/gallery/cta，图片前端压缩 ≤1600px WebP 上传 assets/uploads/）
- 保存 = PUT site.json + site.js（带 sha，409/422 自动重取 sha 重试）；Actions 自动部署
- 测试：本地 http.server + 浏览器 mock fetch 全流程通过；线上 /admin/ 200

- 2026-12-16 后台登录改为账号密码：账户 RR / 密码 qwe123（PBKDF2-SHA256 120k 迭代存哈希，admin.js AUTH.hash）；GitHub 令牌首次在本机绑定一次，AES-GCM（密码派生密钥）加密存 localStorage/sessionStorage，不进仓库；顶栏加「更换令牌」

- 2026-12-16 二次修复：
  - 产品中心：类目/品牌 chips 改为联动计数（facet），0 数量置灰不可点；空结果给「清除类目/品牌/搜索/查看全部」按钮；卡片 img decoding=async、content-visibility:auto
  - 管理后台：登录（RR/qwe123）直接进后台（未绑定令牌时只读配置预览 + 顶栏提示），点保存才要求绑一次令牌并自动续存；红配金重做 admin.css；admin.js/admin.css 加 ?v= 防缓存；支持仓库内 admin-auth.json 自动解锁（未写入，用户暂未授权 device flow）

## 2026-12-16（三）：可视化编辑模式（in-page editor）
- 新增 `site/assets/js/editor.js` + `assets/css/editor.css`（仅 `?edit=1` 注入）：点 [data-k] 改字、卡片 ×（hiddenItems 按序号）、商品卡 ×（hiddenProducts）、板块工具条（↑↓／背景／文字色／隐藏）、顶栏（撤销／配色／板块／＋添加区域／退出／保存）
- `site.json` 新字段 `hiddenItems: {sectionId: [idx]}`；`site.js` 支持隐藏子项；`editor.js` 与 `/admin/` 共用 site.json/site.js；令牌走 sessionStorage `rc_edit_tok`（admin 登录/绑定后写入）
- `/admin/` 增加金色「可视化编辑」入口卡片（首页/产品中心/礼赠方案/本一物）
- 坑：editor 里 GitHub 路径要带 `site/` 前缀（site/assets/data/site.json）；测试时注意浏览器缓存（site.js/site.json）

## 2026-12-16（四）：可视化编辑增强（价格 / 字号 / 字体 / 图片）
- `productOverrides`（site.json）：{ pid: {name, dealPrice, price, dealLabel, img} }；main.js applyOverrides 幂等（保存 `p.__ov` 原始值，每次先还原再套用）；目录卡/弹窗/contact 预填都生效；改后调 `window.RC_CATALOG_REFRESH()`
- `sections[].fontSize`（zoom 0.9/1.1/1.2/1.35）与 `fontFamily`（sans/serif/kai/round → section[data-rce-font] + style.css 规则 !important）
- `imageOverrides`：键 `板块id:第几张img`，site.js 应用；编辑模式点图片弹「更换图片」（上传 WebP 或地址）
- editor.js 商品卡左上 ¥ 按钮 → 编辑商品弹层（名称/主价/原价/标签/图/还原默认）
- 触屏 ≤900px 时 × 与 ¥ 常驻显示
- editor 增强：商品卡悬停出现「✎ 改价格·文案」胶囊；点价格/标题/规格也弹编辑窗（含 size/color 覆盖）；保存无令牌时弹「绑定发布令牌」窗（链接 github tokens/new?scopes=repo）→ 校验 /user → 写 sessionStorage 并自动保存

## 2026-12-16（五）：任意元素可视化编辑 + 全站字体
- `elOverrides: { _global: {cssPath: {text,fontFamily,fontSize,color,bg,href,src}}, "about.html": {...} }`；cssPath 规则与 runtime 一致（editor 生成，site.js 只按 selector querySelector）
- 页头/页脚 → `_global` 全站生效；正文 → 按页面文件名（index 为 ''）
- 悬停任意元素 → `.rce-hov` 虚线框 + `.rce-hovchip` 浮标 → `openElPop` 弹窗；点击任意元素兜底也弹窗且 preventDefault 阻止跳转
- 全站字体：`site.json → font` → `html[data-rce-font]`；CSS 顺序/特异性：元素内联 important > `body section[data-rce-font]` > `html[data-rce-font] body *`
- 注意：导航是 `#nav > a:nth-of-type(n)`（直接子 a，无 ul/li）
- 编辑模式链接恢复跳转（站内链接自动加 edit=1），编辑只走悬停浮标；新增「版本」面板（localStorage rc_site_hist_v1 存最近 12 次保存，可一键回退上次保存/任意旧版本并自动重发）

## 2026-12-16（六）：导入新欧科 · 勿一 货盘（318 款 / 8 品类）
- 源：桌面 采购\采购成本表\12月\(已瘦身)勿一产品目录表（货盘）(1).xlsx（WPS DISPIMG 单元格图，393 张，cellimages.xml → media）
- scripts/extract_wuyi.py：318 unique products（345 rows w/ image），含税价→dealPrice（集采价）、市场价→price，参数→desc，尺寸→size，sheet→series；图片 → site/assets/wuyi/wy-001..318.webp（1000px q80 共 8.3MB）+ 8 张 hero 封面
- scripts/build_wuyi_pages.py：site/wuyi.html（clone benyi 模板 + body.page-wuyi，3:2 封面 + 标题两行 + 搜索占位/文案）+ site/case-wuyi.html（8 品类 masonry，每类 12 张）+ products/handbook 横幅、cases.html 第 4 条、13 页菜单/页脚加链接
- main.js：brandList ≤1 时隐藏品牌筛选行；注意 wire_links 需有 guard 防重复插入

## 2026-12-16（七）：组合礼品并入产品中心 + 价格区间/排序 + 去勿一/腾讯 + 移动端
- products.html 合并 wuyi.js（category 'wy' 组合礼品 318，sub 8 细分类 → P.subcats）；main.js 新增 sub 细分 chips、价格区间 min/max 注入过滤、排序沿用 catSort；contact 预填加 RC_WUYI
- index 品牌墙删 logo-01(腾讯) 剩 43；全站「勿一」→「新欧科」（892 处）；scripts 同步清理（注意 SRC 路径行不动）
- CSS：.cat-price/.cat-subchips；html{overflow-x:clip}（body hidden 会破坏 sticky）；≤860px 输入 16px 防 iOS 缩放

## 2026-12-16（八）：年货节报价表(.xls 87MB) → 产品中心「年货礼盒」526 款
- .xls 无法直接取图：用 WPS COM Ket.Application 转 xlsx（FileFormat 51）到 scratch/nianhuo/nianhuo.xlsx，再 zip 读 xl/drawings 锚点行→media
- extract_nianhuo.py：deal=特惠团购价、price=零售价；brand 取名称【xx】；8 细分类；526 款/502 图/4.6MB；洁丽雅表头是「礼盒名称/克重」
- products.html 合并 RC_NIANHUO → 类目 nh「年货礼盒」+ subcats.nh + subcatLabels；main.js 品牌 chips 只显有货、前 14 + 展开更多；P.brands 合并去重（58 品牌）

## 2026-12-17：年货图修正 / 删定制服务页 / 首页 v2
- 年货 xlsx 有 WPS 单元格图（xl/cellimages.xml + DISPIMG 公式）+ drawing 浮动勋章图；extract_nianhuo.py 改为「DISPMIMG 优先，否则同行取像素面积最大」
- 删 customization.html + 全站导航/菜单/页脚/editor PAGES/sitemap 引用（改为不出现，不重定向）
- 首页改版：新增 site/assets/css/home-v2.css（body.page-home 作用域；index.html 引入；hero 加 hero__seal / hero__chips；p-card 封面需 body.page-home .p-card:nth-child(n) .p-card__cover 才能压过原 style.css nth-child 规则）
- 品牌墙刷新：scripts/brand_logo_refresh.py（Bing 候选→vision 选图→统一清洗白底画布 380×140 WebP q90）；43→52 个 logo，新增 小米/纽曼/苏泊尔/八马/倍轻松/英雄钢笔/九阳/晨光/金龙鱼；31/34-37/40-44 换官方彩色；品牌墙卡片白底与白底 logo 融合无白框
