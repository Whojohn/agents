# exp-autoid 过程记录（2026-12-11）
- 先做 useId 版本格式表：每版本独立目录 `npm i react@v react-dom@v esbuild`，打包后 Playwright 读 DOM；SSR 用 node renderToString 后 hydrateRoot。测了 17.0.2、18.2.0、18.3.1、19.0.0/19.0.9、19.1.0/19.1.10、19.2.0/19.2.9、19.3.1(latest)。结果：`:r0:`（18.x/19.0）→ `«r0»`（19.1）→ `_r_0_`（19.2+）。
- 主实验：react-app（vite 8.4.2）+ vue-app；预览端口 5201-5204，dev 5211-5214，完成后已按进程 cwd 关闭。vite preview/dev 同项目多实例需 `--bypass-lock`。
- 踩坑：1) useid 页的菜单用 Esc 关不掉（我的手写菜单），改用点击关闭；2) 在 init 后加了一次卸载再挂载（remount0），所以打开弹层状态的 React id 序号比 init 大；3) Element Plus 弹层内容常驻 popper 容器，R3 里 Pre 的 popper 排在前面导致 path 错位对齐（已在 RESULTS 注明）。4) 首次宽泛 pkill 被拒绝，改为按 pid / cwd 精确关闭。
- 未做/局限：StrictMode、SSR 下各库、antd 5 / 旧版 rc-select、Vue 路由切换；dev 与 prod 数值一致（204 单元格）。
