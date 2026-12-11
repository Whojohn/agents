# exp-build（实验 01-build）过程记录

agent：构建稳定性实验子 agent · 日期 2026-12-11（UTC）· 目录 `experiments/01-build/` · 未做任何 git commit

## 时间线
| 时间(UTC) | 事项 |
|---|---|
| 02:50 | 读 CONVENTIONS.md。用 `npm view` 查 latest：vite 8.4.2、react 19.3.1、vue 3.5.47、@vitejs/plugin-react 6.3.1、@vitejs/plugin-vue 6.1.1、styled-components 6.7.0、@emotion/react 11.14.0、@emotion/styled 11.14.1、tailwindcss 与 @tailwindcss/vite 4.3.5、svelte 5.60.2、@sveltejs/vite-plugin-svelte 7.3.3，并核对 dist-tags（均为 latest，没有用 beta）。 |
| 02:52–02:54 | 建 pnpm workspace（`pnpm-workspace.yaml`，`.npmrc` 设 save-exact），写 5 个主方案。`pnpm install` 用时 1.7 s。5 个方案试构建都在 100–150 ms 左右完成。 |
| 02:55–02:58 | 写 `apply-state` / `capture` / `run-experiment`，跑第一轮 prod+dev（**预备轮**）。 |
| 02:58–03:02 | 写 `compare.mjs`，读各工具源码并复算公式（见 RESULTS §6）。 |
| 03:02–03:05 | 加入加分方案（CSS Modules 自定义 pattern、Lightning CSS、Svelte）和对照（B0cwd、B0reloc）。 |
| 03:05–03:07 | 第一次跑 live-HMR，发现补丁脚本带来的假象（见问题 2），修正后重跑。 |
| 03:08–03:09 | 发现导航区没有 id，id 一栏全是「—」。于是给 8 个方案统一加了静态 `id="main-nav"`、`id="side-nav"` 和 `data-testid="sidemenu"` 作为对照信号，删除预备轮的全部 captures/diffs/run-logs，以及过期的 `.pristine` 快照。 |
| 03:09–03:14 | **第 2 轮**：8 个方案跑完 prod、dev、controls、hmr。 |
| 03:14 | 给 8 个方案都加上 B3 补丁，把第 2 轮 captures 备份到会话临时目录。 |
| 03:14–03:18 | **第 3 轮**：8 个方案重跑 prod、dev（含 B3）。用 `cross-run-check.mjs` 比对第 2、3 轮：102/102 一致。 |
| 03:19–03:21 | `verify-hash-formulas.mjs` 复算标识。Lightning CSS 的哈希用 JS 重写了 SipHash-1-3；generic-names 用 `npm pack` 拉取同版本上游包（generic-names@4.0.0、loader-utils@3.3.1，与 vite 内联的版本一致）放到会话临时目录复算。最终 45/45 一致。 |
| 03:22 | 加分方案 `vue-scoped-filepath`（`componentIdGenerator:'filepath'`），跑 prod、dev、controls。 |
| 03:23– | 生成 pivot，写 RESULTS.md。 |

## 遇到的问题与处理
1. **Vite 8 没有独立的 postcss-modules 包**：postcss-modules、generic-names、loader-utils、string-hash 都内联在 `vite/dist/node/chunks/build.js` 里。改为直接读内联源码，并在 bundle 注释中核对了版本号（postcss-modules@9.1.4、generic-names@4.0.0、loader-utils@3.3.1）。styled-components 的 dist 是压缩过的，改读 `.map` 里的 `sourcesContent`（原始 TS 源码）。lightningcss 的 npm 包只有二进制，从 GitHub 读了 tag `v1.33.0` 的 `src/css_modules.rs`，该 tag 下根 package.json 的 version 为 1.33.0。
2. **live-HMR 的假象（预备轮，原始数据未保留）**：最初的 `apply-state` 每次都会把所有涉及的文件从 `.pristine` 复制回去，即使内容没变。HMR 下打 B1 时，TopNav.jsx 也被写了一次（内容相同），Vite watcher 因此重新执行了它。styled-components 方案在「B1」中出现 TopNav 26/52 token 变化，componentId 例如 `sc-bdnzsD→sc-dlMBFN`。这说明 HMR 下**哪怕只是保存一次未改动的文件**，styled 的 componentId 也会重新分配。这个观察只在当时的控制台和对比输出里看到过，数据已被覆盖，所以 RESULTS 里没有把它当作正式数据。处理：`apply-state` 改为只写入内容确实不同的文件，补丁也基于 pristine 计算。重跑后 HMR B1 为 0，B2 才出现 TopNav 26/26 的变化，符合计数器公式。
3. **加 id 之后 Vue prod 的 data-v 变了**：预备轮 TopNav 是 `data-v-4813afd3`，加了 `id="main-nav"` 之后是 `data-v-e91dbdd0`。两者都与 `sha256('src/TopNav.vue' + 源码)` 复算一致，说明模板改动同样进入 prod 的 scope id。后来用 B3（只在 script 里加注释）正式测量了这一点。
4. **`rm -rf $B/$name` 被安全检查拦截**：目标目录当时并不存在，删掉该 rm 后改用 `mkdir -p`。之后的删除都用字面绝对路径，只删我自己生成的 `captures/`、`diffs/`、`run-logs/`、`variants/*/dist`、`variants/*/.pristine`。
5. **误用 /tmp 一次**：把 `run-experiment.mjs` 中 B0reloc 拷贝目录的默认值改成 `os.tmpdir()` 之后，`vue-scoped-filepath` 的 controls 在 `/tmp/exp01-reloc/` 下建了临时拷贝。脚本用完会删除，我又手动删掉了空目录。之前其他方案的 B0reloc 都在会话临时目录下完成。脚本现在支持用 `EXP01_RELOC_DIR` 指定位置。
6. **主 agent 的 WIP 提交**：03:05 的提交 `bb2a9ec`（不是我做的）包含了我当时还在进行中的文件（预备轮的 captures、diffs、`.pristine` 等）。之后这些文件被我删除或重新生成，`git status` 会显示为修改或删除，属正常。`dist/` 和 `*.log` 被仓库根 .gitignore 忽略。
7. **端口与进程**：只用了 5100–5117（variant i 的 dev 用 5100+2i，preview 用 5101+2i）。启动前检查端口是否空闲，被占用就拒绝启动，不会杀别人的进程。服务以独立进程组启动，结束时按进程组 SIGTERM 关闭。每轮结束后 `pgrep -af 01-build` 都为空。观察到其他 agent 的 preview 进程在 52xx/53xx 端口，没有触碰。
8. **资源**：所有任务串行执行，同一时间最多有 1 个构建或 dev server 加 1 个 Chromium。单次构建约 0.1–0.2 s，每个状态（构建、起服务、采集、关服务）约 2 s。

## 结果文件
- `experiments/01-build/RESULTS.md`：方法、版本、汇总表、示例、原因分析、结论
- `experiments/01-build/diffs/summary.md`、`pivot.md`、`<variant>.md`、`hash-formula-verification.md`、`cross-run-determinism.json`
- `experiments/01-build/captures/`：132 份采集，每份都有 JSON、HTML、ariaSnapshot
