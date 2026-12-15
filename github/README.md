# github/ · GitHub 资源区

这里负责两件事：**① 记录从 GitHub 精选的优质开源项目与代码（分类）；② 记录本站项目在 GitHub 上的仓库组织方式。**

## 1. 分类体系（本目录）

```
github/
├── README.md                  ← 本文件
├── 01_开源项目选型.md          ← 20 个精选仓库，按 A–E 五类（人读）
└── repos.json                 ← 同内容的机器可读版（大模型 / 脚本可直接解析）
```

| 分类 | 含义 | 代表仓库 |
|---|---|---|
| A-官网可直接用 | 官网交互 / 动效 / 图标库 | Swiper、AOS、Alpine.js、RemixIcon、Tabler Icons |
| B-样式与组件框架 | 整体样式方案（当前未引入） | Bootstrap、Tailwind CSS |
| C-移动端与多端 | H5 商城 / 小程序 / 后台组件 | Vant、uni-app、Element Plus、Ant Design |
| D-电商与礼品商城（后期） | 选品商城 / 福利商城服务端参考 | Medusa、Saleor、Vercel Commerce、mall、newbee-mall |
| E-模板与起始项目 | 结构与设计参考模板 | startbootstrap-agency、Tailwind 落地页模板、WordPress |

> 星标数、许可证以各仓库页面为准（API 限流时不写死数字）。使用任何仓库前先确认许可证。

## 2. 本站项目的 GitHub 仓库组织建议

**推荐方案：一个主仓库 + 清晰目录 + Topics/Labels 分类**

- 仓库名：`ruicheng-gift-website`
- 可见性：由用户决定（Public / Private）
- 分支：`main`（主），功能 `feat/xxx`，修复 `fix/xxx`

仓库内目录即本工作区结构：

```
ruicheng-gift-website/
├── AI_RULES.md / HANDOFF.md / README.md
├── site/          # 网站源码（可单独作为 GitHub Pages 发布目录）
├── docs/          # 需求 / 竞品 / 设计 / 适配 / 路线图 / 截图
├── memory/        # AI 记忆与变更日志
├── github/        # 开源选型清单（本目录）
└── .gitignore
```

- **GitHub Topics 建议**：`gift` `corporate-gifts` `website` `static-site` `responsive` `wechat` `chinese`
- **Issues 标签建议**：`content`（占位替换）、`design`、`bug`、`enhancement`、`deploy`、`seo`
- **GitHub Pages**：Settings → Pages → Source 选 `main` 分支 `/site` 目录即可发布静态站点（需仓库为 Public 或按套餐）。
- 若要公开「开源选型」给别人用，可另建 `awesome-gift-website-stack` 仓库，把 `github/01_开源项目选型.md` 作为 README。

## 3. 推送命令（登录后执行）

```bash
cd /d/hermes/wangzhan
git remote add origin https://github.com/<你的用户名>/ruicheng-gift-website.git
git push -u origin main
```

或使用 GitHub CLI（需先安装并 `gh auth login`）：

```bash
gh repo create ruicheng-gift-website --public --source=. --remote=origin --push
```

## 4. 状态

- [x] 本地 git 仓库已初始化，首次提交完成（`main`）
- [x] 远程仓库已创建并推送：https://github.com/RRR123RRRR/ruicheng-gift-website （Public，账号 RRR123RRRR，Topics 已设置）
- [x] GitHub Pages 自动部署：`.github/workflows/pages.yml`（push 到 main 时把 `site/` 发布）
