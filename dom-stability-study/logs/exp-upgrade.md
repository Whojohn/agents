# exp-upgrade 过程记录（2026-12-11）

1. 读 CONVENTIONS.md；`npm view` 查 dist-tags/versions：antd latest=6.7.3 (5.29.3, 4.24.16)；@mui/material latest=9.6.0，registry 没有 8.x（`@8` 404），故 5.18.0/6.5.0/7.3.11/9.6.0；element-ui 2.15.14（上一个大版本是 Vue1 的 1.4.13，不测）；element-plus 2.14.9（只有 2.x）。
2. `scripts/gen.mjs` 生成 9 个 Vite 项目（React 统一 18.3.1，Vue 2.7.16 / 3.5.13，Vite 5.4.11）。pnpm install + vite build 并行 2。antd 4 首次构建失败：`antd/dist/reset.css` 在 antd 4 不存在，改用 `antd/dist/antd.css`，重建通过。
3. Vue 2 的 `el:'#root'` 会替换挂载节点，导致与 Vue 3 的 DOM 根不一致；改成 `#root > #mount` 后重建 element-ui。
4. 采集脚本首版用 CDP AX 取 role/name，发现 MUI 按钮因 `text-transform:uppercase` 在 CDP 里名称是大写（HOME），与 Playwright getByRole 的口径不一致；改为用 Playwright `locator.ariaSnapshot()` 取 role/name。CSS 类定位器首版仅对目标自身加 nth-child，Tabs/Products 无法唯一，增加整条路径兜底。
5. 加入同版本重新加载对照（新上下文）与 roleDefault（非 exact）类型；element 两个库归为同一组比较（`grp()`）。
6. 最终运行：`node scripts/run_capture.mjs`（约 1–2 分钟，无页面报错），`node scripts/compare.mjs`。预览服务端口 5300–5308，脚本结束后手动 pkill 了残留的子进程；未触碰其他 agent 的 520x 端口进程。
7. 观察到的异常：MUI Menu 打开时 root aria-hidden，expanded 的 ariaSnapshot 只剩弹出菜单；MUI v5 有 13 个 TouchRipple span，v6+ 初始不渲染；antd 4/5 data-menu-id 含随机 uuid。均写入 RESULTS.md。
8. 未执行 git commit。apps/ 含 node_modules（约 570MB）已加 .gitignore。
