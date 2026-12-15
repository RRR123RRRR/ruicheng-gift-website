# 01 · Hermes 持久记忆（落盘副本）

> 对应 Hermes `memory(memory)` 中的条目，便于非 Hermes 模型了解"上一个 AI 知道什么"。

- 用户的项目工作区约定在 `D:\hermes\wangzhan`（分类：`memory/` `docs/` `site/` `github/`），所有 AI 接力先读根目录 `AI_RULES.md` 与 `HANDOFF.md`。
- 用户所在公司为「深圳市瑞呈礼品有限公司」（深圳，企业礼品定制）。网站项目对标云中鹤、元隆雅图。
- 该 Windows 主机：`terminal` 走 git-bash（POSIX 语法），原生程序（git/node/python）不认 `/c/...` 路径，要用 `C:/...`。
- 本机 GitHub CLI（`gh`）未安装；Hermes 自动化浏览器（chromium）中 github.com 为未登录状态；用户的 Edge 浏览器在运行（疑似已登录，但无法直接复用其登录态）。
- GitHub REST API 未认证请求曾遇到共享出口 IP 限流（403 rate limit），stars 等信息用网页 `web_extract` 或浏览器读取更稳。
- 元隆雅图官网（ylyato.com）对自动化浏览器有 WAF 拦截（雷池），需人工 / 换方式获取。
- gh CLI 已下载安装：`%LOCALAPPDATA%\hermes\tools\gh\bin\gh.exe`（v2.63.2），尚未登录；`gh auth login --web` 或 `gh auth login --with-token` 可完成授权后 `gh repo create ruicheng-gift-website --public --source=. --remote=origin --push`。
- GitHub 已授权：gh CLI 登录账号 `RRR123RRRR`（keyring），仓库 https://github.com/RRR123RRRR/ruicheng-gift-website （Public，main）。更新流程：`cd /d/hermes/wangzhan && git add -A && git commit -m ... && git push`。
