# scripts/ · 辅助脚本（预留）

当前为空。后续可放：

- `sync_layout.mjs` —— 从局部模板同步 8 个页面的头部 / 页脚（见 `docs/06_开发与协作规范.md`）
- `check_overflow.mjs` —— 多宽度横向溢出检查（需 puppeteer，可选）
- `deploy.sh` —— 静态托管上传脚本（腾讯云 COS / 阿里云 OSS）

规则：脚本不参与网站运行，`site/` 必须保持零依赖可直接打开。
