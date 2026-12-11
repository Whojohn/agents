# measure QA：全量测量数据健全性检查

2026-12-11，measure（测量仪器）agent。输入 `data/sites.csv`（合并 C1 后共 108 个唯一页面），输出 `raw/<site_id>/`、`results/*.csv`。
第 1–5 节由 `python3 -I scripts/measure/qa.py .` 生成（结果原样贴入）；第 0、6 节为人工记录。

## 0. 运行经过

- 03:31 用第一版 91 站的 sites.csv 开跑。约 2 分钟后停掉：采集端要补 TanStack Router（`window.__TSR_ROUTER__`）、goober（`style#_goober`）、Reka UI（`data-reka-*`）三个运行时标记。已采的 14 个站目录全部删除，日志改存为 `logs/measure-run.aborted-v9.log`。
- 03:35:34–03:59:33 用合并 C1 后的 108 站 sites.csv 全量重跑（in-page 采集器 v10，并发 3），**108 站总耗时 24 分钟**；status.json 的 `duration_s` 均值 39.0 s（20–151 s；替换两站后为 39.7 s），其中 3 个 run 的固定间隔共 10 s。C1 的 17 个新增站已在这一轮里，不需要另行补跑。
- 3 个非 ok 站经人工查看截图后确认是**我的检测器误判**，改完规则后用 `--only` 重测，三站均变为 ok：
  - A-vue-prod-2（esa.io）：原判 blocked `captcha_iframe`。实际是 invisible reCAPTCHA 预载的 `api2/bframe` 挑战框，藏在 `visibility:hidden; top:-10000px` 的容器里，页面正常显示。修正：captcha iframe 必须真正显示出来（`checkVisibility` 为真且在文档范围内）才算拦截。
  - ADM-filament：原判 blocked `cloudflare_challenge`。实际是 Cloudflare 往普通页面注入的被动脚本 `/cdn-cgi/challenge-platform/scripts/jsd/main.js`，加上登录页文字很少，凑成了误判。修正：只认挑战页标记 `_cf_chl_opt`、`cf-chl-*`、`/challenge-platform/h/`。
  - ADM-ngx-admin：原判 failed `http_404`。实际是 GitHub Pages 式 SPA 回退，文档返回 404，但页面完整渲染出 dashboard。修正：404 且执行 pre_steps 后采集到的页面正文 ≥500 字、标题不含 404 字样时照常测量，记 `spa_fallback_404=true`，`http_status` 仍为 404。
  - 这三处只改了“是否拦截/失败”的判定，采集逻辑本身没动。其余 105 站在任何一版判定下都是 ok，无需重测。
- `--resume --retry-failed`：没有 failed/timeout 站（START sites=0）。**没有真正被拦的站。**
- QA 过程中发现并修正了以下**离线分析**问题。都只改分析代码，最后用 `summarize.mjs --reanalyze` 对全部 108 站统一重算：
  1. React ≤16（`__reactInternalInstance$`）的覆盖率漏计，导致 binari.dev 的 React 被记成 minor。
  2. AI 快照里被 YAML 单引号包住的行（名字里含 `: `）没有解析，少算了 ref；antd 页面 1723 个 ref 漏了 5 个。
  3. Lit 改为以 shadow root 内元素占比作覆盖率：ngx-admin、refine、render.com、GitHub 只加载了 Lit 库、页面上没有 Lit 组件，现在记为 minor。
  4. styled-components 生成的类名（如 `dwoKmg`）原来算 semantic，现改为 hash；componentId 规则另外排除了 Filament 的 `fi-sc-*`，此前它让 filament 被误检出 styled-components。
  5. 新增 hash 规则：`___hash5`（css-loader）、`-hash5` 混合大小写后缀（Primer）、8 位以上 hex 后缀（WordPress `wp-container-…`）、JSS `name-0-2-19`、`local__hash5/6`。
  6. id 规则里库前缀（radix/headlessui/react-aria/base-ui/reka）移到 React useId 之前。
  7. 新增技术检测：Base UI（`base-ui-` id）、Kobalte（`data-kb-*`）、Nebular（`nb-*` 标签）、goober、TanStack Router、Reka UI。
  规则细节见 `scripts/measure/README.md`。
- **两站替换**（选站 agent 按 draw 顺序替换，site_id 不变）：
  - C-mantine-core-prod-1：retire.run（停放域名）→ https://stars.ensemble.moe（draw 3）。
  - C-kobalte-core-prod-2：mini-diarium.com（改名通知页）→ https://openbot.run（draw 10）。
  - 旧数据移到 `raw/_replaced/<site_id>/` 留档。summarize.mjs 和 analyze.mjs --all 都按 `!d.startsWith('_')` 过滤，已确认不会读到它；qa.py 只按 data/sites.csv 的 site_id 取数。
  - 04:10:37–04:11:40 用 `--only` 重测这两站，均为 ok（run3 均为 ok）。
  - 新站暴露了两处检测缺口，已修复后对全部 108 站 `--reanalyze` 重算：
    1. Mantine v5/v6 自定义 `classNamesPrefix`：stars.ensemble.moe 的类是 `mktl-Text-root`，emotion key 也是 `mktl`。修复后同前缀下命中 ≥3 个 Mantine 组件名即判 Mantine，该前缀类归 library；自定义 emotion key 的 `<key>-<hash>` 归 hash。
    2. Kobalte 只有少数组件带 `data-kb-*`：新增 Solid 页面上 Kobalte 式 id（`contextmenu-<Solid id>-trigger` 等）的弱判定。重算后 C-kobalte-core-prod-1（chat.ruina.team，39 个此类 id）也从“缺 kobalte”变为一致。A-solid-js-official 也检出 kobalte（有 4 个 `data-kb-*`，属强证据）。
  - 结果：检测与预期不一致从 27 项降为 24 项；减少的 3 项是两个替换站和 C-kobalte-core-prod-1。

- **分类器第 1 轮盲审之后的规则修改**（12-11 下午）：按核查结果和报告 agent 指出的两处误判改了 class/id 分类规则（详见 `scripts/measure/README.md` §11 变更记录），`analyze.mjs --all raw` 与 `summarize.mjs --reanalyze` 对 108 站重算（只重算，没有重新采集）。第 1、2、3、4、5 节已按重算后的数据刷新；前后对比见第 7 节。第 1 轮样本 `results/classifier_audit_sample.csv` 未改动（sha256 前后相同 `77ba3483…4288`），第 2 轮样本另存为 `results/classifier_audit_sample_r2.csv`。

## 1. status 分布

| status | 站点数 |
|---|---|
| ok | 108 |
| 合计 | 108 |


run3_status 分布: nav_click_failed=5, no_nav_link=25, not_spa=34, ok=44

## 2. 三次 run 是否齐全

口径：run1、run2 必须 ok 且 8 个文件齐全；run3 只有 run3_status=ok 时才采集文件（其余状态按设计只记 meta.json），所以 run3 只检查 ok 的那部分。

run1+run2 齐全: 108 / 108 站；run3_status=ok 且文件齐全: 44 站；run3_status=ok 但缺文件: 0


no_nav_link 25 站中，没识别出骨架（因而没有候选区域）的 7 站：A-jquery-prod-2, B-goober-prod-2, B-jss-prod-1, B-sass-prod-1, B-vanilla-extract-css-official, B-vanilla-extract-css-prod-2, C-radix-ui-react-dialog-prod-1；其余 18 站有骨架但骨架里没有合格的同源导航链接（只有锚点/外链/当前页/登录类链接）。

nav_click_failed: A-astro-prod-1, A-next-prod-2, A-tanstack-react-start-prod-2, B-styled-components-prod-1, B-styled-jsx-prod-2（3 个候选链接点击均超时，多为遮罩/折叠菜单挡住，按规则不去点同意按钮）

## 3. 运行时检测 vs expected_tech

判定：expected_tech 映射成检测器的技术 id（见下方脚本映射），只看主检测结果 tech_detected；只在 tech_minor（覆盖率<5%）出现记为“仅次要”。Sass/Less/Stylus 运行时不可检测，不参与判定。

一致 76 项；不一致 24 项；不可检测（Sass/Less/Stylus）9 项；无检测数据 0 站（-）

| site_id | role | url | expected_tech | tech_detected | 说明 |
|---|---|---|---|---|---|
| A-react-prod-2 | production | https://www.glidesrc.com | react | astro | 缺 react |
| A-next-prod-2 | production | https://www.magicleap.com | next | jquery | 缺 nextjs |
| A-preact-prod-1 | production | https://www.bluehive.com | preact | react;nextjs;tailwind;icons:lucide | 缺 preact |
| A-preact-prod-2 | production | https://next.smashingmagazine.com | preact | (无) | 缺 preact |
| A-vue-prod-1 | production | https://video.vice.com | vue | preact;generator:wordpress | 缺 vue3/vue2 |
| A-vue-prod-2 | production | https://esa.io | vue | jquery;bootstrap;icons:fontawesome | 缺 vue3/vue2 |
| A-jquery-prod-1 | production | https://minhaj-313.github.io/minhajfoods.github.io | jquery | bootstrap;icons:fontawesome;icons:bootstrap-icons | 缺 jquery |
| A-tanstack-react-start-prod-2 | production | https://ventraip.com.au/website-builder | @tanstack/react-start | react;web-components;nextjs;styled-jsx;icons:tabler | 缺 tanstack-router |
| A-lit-prod-1 | production | https://www.grampsweb.org | lit | svelte;web-components;astro;generator:astro | 缺 lit |
| B-styled-jsx-official | official | https://github.com/vercel/styled-jsx | styled-jsx | react;web-components;hotwire/stimulus;css-modules;icons:octicons | 缺 styled-jsx |
| B-styled-jsx-prod-1 | production | https://legacy.youchu.io | styled-jsx | react;styled-components;emotion;mui | 缺 styled-jsx |
| B-styled-jsx-prod-2 | production | https://jessereo.com | styled-jsx | react;nextjs;css-modules;styled-components | 缺 styled-jsx |
| B-emotion-react-prod-1 | production | https://render.com | @emotion/react | react;nextjs;tailwind | 缺 emotion |
| B-emotion-react-prod-2 | production | https://www.rookout.com | @emotion/react | vue2;nuxt | 缺 emotion |
| B-styled-components-prod-1 | production | https://www.firstnews.co.uk | styled-components | jquery;generator:wordpress;goober | 缺 styled-components |
| B-vanilla-extract-css-official | official | https://vanilla-extract.style | @vanilla-extract/css | web-components;astro | 缺 vanilla-extract |
| B-vanilla-extract-css-prod-1 | production | https://lobehub.com | @vanilla-extract/css | react;remix/react-router;emotion;icons:lucide;base-ui | 缺 vanilla-extract |
| B-vanilla-extract-css-prod-2 | production | https://apps.psychollama.io | @vanilla-extract/css | solid | 缺 vanilla-extract |
| C-radix-ui-react-dialog-prod-2 | production | https://chanhdai.com | @radix-ui/react-dialog | react;nextjs;tailwind;icons:lucide;base-ui | 缺 radix-primitives |
| C-mui-material-prod-1 | production | https://www.comet.com/site | @mui/material | preact;generator:wordpress | 缺 mui |
| C-mui-material-prod-2 | production | https://www.codementor.io | @mui/material | react;nextjs;styled-components;styled-jsx | 缺 mui |
| C-antd-prod-1 | production | https://www.fashop.cn | antd | vue2 | 缺 antd |
| C-reka-ui-prod-1 | production | https://javascriptquiz.com | reka-ui | vue3;astro;tailwind | 缺 reka-ui |
| C-reka-ui-prod-2 | production | https://articlebanner.com | reka-ui | vue3;icons:lucide | 缺 reka-ui |

## 4. 骨架识别

有骨架 101 站（其中 fallback 规则 5 站）；未识别出骨架 7 站：

- A-jquery-prod-2 (A, jquery) elements=89 pg_it_visible=4
- B-goober-prod-2 (B, preact;goober) elements=17 pg_it_visible=5
- B-jss-prod-1 (B, react;jss;mantine) elements=74 pg_it_visible=11
- B-sass-prod-1 (B, react;emotion) elements=62 pg_it_visible=9
- B-vanilla-extract-css-official (B, web-components;astro) elements=979 pg_it_visible=59
- B-vanilla-extract-css-prod-2 (B, solid) elements=80 pg_it_visible=8
- C-radix-ui-react-dialog-prod-1 (C, react;nextjs;tailwind;icons:lucide;icons:tabler;radix-primitives;shadcn/ui) elements=182 pg_it_visible=20

骨架占交互元素 ≥0.8 的站点（可能把内容区算进骨架，需留意）: A-svelte-official=0.90, A-vue-prod-1=0.97, A-vue-prod-2=0.87, ADM-vue-admin-template=0.81, ADM-vue-element-admin=0.88, C-mui-material-prod-1=0.96, C-reka-ui-prod-2=0.80

元素数 <100 的页面（可能不具代表性，见第 6 节人工查看）: B-goober-prod-2(17), B-sass-prod-1(62), B-jss-prod-1(74), B-vanilla-extract-css-prod-2(80), A-react-prod-1(83), A-jquery-prod-2(89), C-angular-material-prod-1(93), C-antd-prod-1(99)

## 5. 原始文件抽查（run1）

抽样：random.Random(20261211).sample(status=ok 站点, 4) → B-styled-components-official, A-react-official, A-next-prod-1, ADM-ngx-admin

独立重算：用 Python html.parser 解析 page.html 的 body（与采集口径一致：不计 script/style/noscript/template/link/meta/title/base，跳过 svg 内部），与 dom.json.gz 的光 DOM 记录（sd=0）和 analysis.json 对比；aria_ai.yml 的 `[ref=` 数与 analysis 的 refs_a 对比；截图读 JPEG 头的宽高。

### B-styled-components-official  (https://styled-components.com)

| 项目 | 原始文件独立计数 | 采集/分析值 | 说明 |
|---|---|---|---|
| body 元素数 | html 1219 | dom 光 DOM 1219 / 含 shadow 1220 / analysis.counts.elements 1220 | html 与 DOM 采集相隔约 1 s，且 html 不含 shadow DOM |
| 带 id 元素 | html 4 | dom 光 DOM 4 / 全部 5 / analysis.page.id.elements_with_id 5 | |
| class token 实例 | html 4238 | dom 光 DOM 4238 / 全部 4238 / analysis.page.cls.tokens_inst 4238 | |
| a[href] / button | html 35 / 10 | dom 光 DOM 35 / 10 | |
| aria_ai `[ref=]` 数 | 229 | analysis r1_r2.ai_refs.refs_a 229 | |
| 截图 | 1440×900 | mode=fullpage docH=900 | fullpage 时高应≈docH |
| 技术 | evidence: react_fiber=1209 vue3_app=None | tech_detected=react;nextjs;styled-components | |
| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = 0.1463/0.8143/0/0.0394; named=1; sk_rules=class:layout;landmark:nav | |

### A-react-official  (https://react.dev)

| 项目 | 原始文件独立计数 | 采集/分析值 | 说明 |
|---|---|---|---|
| body 元素数 | html 1278 | dom 光 DOM 1278 / 含 shadow 1278 / analysis.counts.elements 1278 | html 与 DOM 采集相隔约 1 s，且 html 不含 shadow DOM |
| 带 id 元素 | html 4 | dom 光 DOM 4 / 全部 4 / analysis.page.id.elements_with_id 4 | |
| class token 实例 | html 6283 | dom 光 DOM 6283 / 全部 6283 / analysis.page.cls.tokens_inst 6283 | |
| a[href] / button | html 99 / 34 | dom 光 DOM 99 / 34 | |
| aria_ai `[ref=]` 数 | 444 | analysis r1_r2.ai_refs.refs_a 444 | |
| 截图 | 1440×900 | mode=viewport(doc_h>8000) docH=8883 | fullpage 时高应≈docH |
| 技术 | evidence: react_fiber=1275 vue3_app=None | tech_detected=react;nextjs;tailwind | |
| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = 0/0.0668/0.9269/0.0062; named=0.8092; sk_rules=landmark:nav | |

### A-next-prod-1  (https://jobs.netflix.com)

| 项目 | 原始文件独立计数 | 采集/分析值 | 说明 |
|---|---|---|---|
| body 元素数 | html 671 | dom 光 DOM 671 / 含 shadow 672 / analysis.counts.elements 672 | html 与 DOM 采集相隔约 1 s，且 html 不含 shadow DOM |
| 带 id 元素 | html 44 | dom 光 DOM 44 / 全部 45 / analysis.page.id.elements_with_id 45 | |
| class token 实例 | html 668 | dom 光 DOM 668 / 全部 668 / analysis.page.cls.tokens_inst 668 | |
| a[href] / button | html 65 / 27 | dom 光 DOM 65 / 27 | |
| aria_ai `[ref=]` 数 | 81 | analysis r1_r2.ai_refs.refs_a 81 | |
| 截图 | 1440×900 | mode=viewport(doc_h>8000) docH=22215 | fullpage 时高应≈docH |
| 技术 | evidence: react_fiber=528 vue3_app=None | tech_detected=react;nextjs;css-modules | |
| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = 0.7994/0.1707/0.006/0.024; named=1; sk_rules=fallback:fixed-top-bar | |

### ADM-ngx-admin  (https://demo.akveo.com/ngx-admin/themes)

| 项目 | 原始文件独立计数 | 采集/分析值 | 说明 |
|---|---|---|---|
| body 元素数 | html 900 | dom 光 DOM 900 / 含 shadow 900 / analysis.counts.elements 900 | html 与 DOM 采集相隔约 1 s，且 html 不含 shadow DOM |
| 带 id 元素 | html 1 | dom 光 DOM 1 / 全部 1 / analysis.page.id.elements_with_id 1 | |
| class token 实例 | html 1354 | dom 光 DOM 1354 / 全部 1354 / analysis.page.cls.tokens_inst 1354 | |
| a[href] / button | html 71 / 14 | dom 光 DOM 71 / 14 | |
| aria_ai `[ref=]` 数 | 603 | analysis r1_r2.ai_refs.refs_a 603 | |
| 截图 | 1440×900 | mode=fullpage docH=900 | fullpage 时高应≈docH |
| 技术 | evidence: react_fiber=None vue3_app=None | tech_detected=angular;angular-material;icons:eva;nebular | |
| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = 0.1743/0.373/0.0103/0.4424; named=0.908; sk_rules=class:menu;landmark:nav | |

aria.yml 行级 diff 抽查：上面 4 个站的 run1/run2 `aria.yml`，用 Python 精确 LCS 重算 changed_line_ratio。ngx-admin 为 0.094488（381/381 行，LCS 345，72 处编辑），与 analysis.json 中 Myers diff 的 0.0944882 一致；其余 3 站均为 0，也一致。
以上 4 站在“元素数 / 带 id 元素 / class token 实例 / a[href] / button / ref 数”上，光 DOM 部分与 page.html 独立解析结果完全相等。dom 记录比 html 多出的 1 个元素和 1 个 id 来自开放 shadow DOM，page.html 不含 shadow DOM。

## 6. 人工查看与可疑数据（照实记录，均未剔除）

截图人工查看：A-vue-prod-2、ADM-filament、ADM-ngx-admin（即上面三个误判站，截图都显示正常页面）、C-mantine-core-prod-1、C-kobalte-core-prod-2、B-goober-prod-2、B-styled-components-official、A-next-prod-1。

- **不具代表性的页面（已处理）**：retire.run（停放域名）和 mini-diarium.com（改名通知页）已由选站 agent 替换，见第 0 节；旧数据在 `raw/_replaced/`。B-goober-prod-2 只有 17 个元素，但确实是一个小应用（Preact + goober），不算异常。
- **tanstack.com（A-tanstack-react-start-official）没有 React fiber：已实测确认，页面不是 react-dom 渲染的，不是检测规则漏检。**
  - 实测方法：Playwright 打开 https://tanstack.com/start/latest。用 addInitScript 预装一个假的 `__REACT_DEVTOOLS_GLOBAL_HOOK__`，记录所有 `inject` 和 `onCommitFiberRoot` 调用。networkidle 后扫一次；滚动、悬停、再等 12 s 后再扫一次。扫描范围是 document、html、body 及全部 1330 个元素和文本节点，包括 Object.keys、不可枚举属性和 Symbol 属性。同时抓取页面加载的全部 49 个 JS 文件，查找特征字符串。
  - 对照组：同一脚本跑 react.dev，结果为 `__reactFiber$` 1928 个、`__reactProps$` 1681 个、document 上的 `__reactContainer$`；hook 收到 react-dom 19.0.0 的 inject 和 18 次 commit；bundle 中有 `__reactFiber$`、`hydrateRoot`、`react.dev/errors`。说明探针本身有效。
  - tanstack.com 的结果：
    - 两次扫描都没有任何 `__reactFiber$`、`__reactProps$`、`__reactContainer$`、`_reactRootContainer`，也没有 Symbol 或不可枚举的自有属性。
    - DevTools hook 收到 0 次 inject、0 次 commit。
    - 49 个 JS 文件里都没有 `react-dom`、`__reactFiber$`、`__reactContainer$`、`hydrateRoot`、`createRoot`、`react.dev/errors`。唯一的 “Minified React error” 出现在 Sentry 的报错解析代码里。
    - 元素上只有 `__handlers`（126 个），由打包里一个自带的事件绑定函数写入（`e.__handlers||=Object.create(null)`）。
    - `tanstack-query` chunk 中有 `Symbol.for("@tanstack/redact.ReactSharedInternals")`。npm 上 `@tanstack/redact` 0.3.1 的描述是 “An alternative runtime for React apps, with a smaller footprint and synchronous rendering”。主 bundle 里导出的 react-dom 兼容对象（`flushSync`、`createPortal`、`version:"19.2.3"`，还带 react-dom 没有的 `browser` 键）就是它提供的。
  - 结论：tanstack.com 用 React API 编写，但运行时是 TanStack Redact，不是 react-dom，所以没有 fiber。检测规则不需要修改，也不需要重算，受影响站点数为 0。之前“octane”的推测作废：octane 在 bundle 中只出现在文档数据的框架列表里。
  - 现有采集器不收集 Redact 的运行时标记（`globalThis[Symbol.for("@tanstack/redact.ReactSharedInternals")]`、元素 `__handlers`），因此该站 tech_detected 只有 `tanstack-router`、`tailwind`。其他站是否也用 Redact，现有数据无法判断。
- **run1↔run2 AI 快照 ref 一致率 <0.9 的 6 站**：A-astro-prod-1 0.48、ADM-react-admin 0.27、B-jss-prod-1 0.22、B-tailwindcss-prod-2 0.08、C-kobalte-core-prod-2（替换后的 openbot.run）0.41、C-reka-ui-prod-1 0.39。
  - 抽查 B-tailwindcss-prod-2：节点对齐率 1.00，aria 行变化只有 0.005，但页面前部一个轮播文字（ChatGPT/Muse）多插入 2 个节点，后面所有 `eN` 编号整体平移。
  - 这是 ref 按出现顺序编号的真实性质，不是采集错误。
  - ADM-react-admin 的 aria 行变化 0.73：推测 demo 每次加载生成不同的假数据。
- **run3**（替换后）：ok 44、not_spa 34、no_nav_link 25、nav_click_failed 5。
  - no_nav_link 中有 7 站是因为没识别出骨架；按设计，run3 只在骨架里选链接。
  - r1↔r3 指标只来自 44 个站：A 13、B 10、C 14、ADMIN 7。
- **networkidle 30 s 内没达到**（run1）：A-preact-prod-1、A-solid-js-prod-1、A-svelte-official、ADM-gentelella、C-base-ui-react-prod-1。这些站持续轮询，照常在超时后采集。
- 骨架占交互元素 ≥0.8 的 7 站（第 4 节）：两个 vue-element-admin 类后台本来就以侧栏菜单为主，比例高合理。A-vue-prod-1、C-mui-material-prod-1（都是 WordPress 站）为 0.96–0.97，可能把整页导航型内容算进了骨架，需留意。
- **检测与预期不一致 24 项**（共 100 项可判定，不含 Sass/Less/Stylus 的 9 项）。按原因粗分如下，**均为推测**，未逐站核实：
  - 官网本身不用该技术：B-styled-jsx-official 实际是 GitHub 仓库页；B-vanilla-extract-css-official 的站点由 Astro 构建。
  - 检测器能力所限：vanilla-extract 生产环境类名只是短哈希，无运行时标记（3 项）；Reka UI 只有部分组件带 `data-reka-*` 或 `reka-` id（2 项）。
  - 其余是运行时证据显示站点（至少该页面）并未使用该技术。例如 video.vice.com 为 WordPress + Preact，www.comet.com/site 为 WordPress，fashop.cn 是 Vue 2 而非 antd。站点可能已改版。
- classifier_audit_sample.csv 粗看仍有个别误分，例如 `menu__item2` 这类 BEM 带数字的 token 会被 `cssmod-local__hash` 判成 hash，`lbbxqymp` 这类无数字随机串仍落在 semantic。准确率以人工标注为准。

## 7. 第 1 轮核查后的规则修改：修改前后对比

修改前 = 改规则之前保存的 `results/site_metrics.csv`（04:13 版）；修改后 = 现在的 `results/site_metrics.csv`。同样 108 站、同样的原始数据，只重算。全页面（pg，run1）token 实例总数 251,328、骨架（sk）39,592，前后相同。表中是各站实例数直接相加（不是各站比例的中位数）。规则修改清单见 `scripts/measure/README.md` §11。

### 7.1 class token 实例数

全局（108 站）：

| 类别 | pg 修改前 | 占比 | pg 修改后 | 占比 | 变化 | sk 修改前 | 占比 | sk 修改后 | 占比 | 变化 |
|---|---|---|---|---|---|---|---|---|---|---|
| hash | 19,569 | 7.8% | 20,192 | 8.0% | +623 | 3,856 | 9.7% | 4,378 | 11.1% | +522 |
| library | 28,874 | 11.5% | 43,354 | 17.2% | +14,480 | 4,475 | 11.3% | 6,220 | 15.7% | +1,745 |
| atomic | 148,673 | 59.2% | 151,649 | 60.3% | +2,976 | 19,634 | 49.6% | 20,070 | 50.7% | +436 |
| semantic | 54,212 | 21.6% | 36,133 | 14.4% | −18,079 | 11,627 | 29.4% | 8,924 | 22.5% | −2,703 |

ADMIN 组（10 站；pg 总数 20,219，sk 总数 5,482）：

| 类别 | pg 修改前 | 占比 | pg 修改后 | 占比 | 变化 | sk 修改前 | 占比 | sk 修改后 | 占比 | 变化 |
|---|---|---|---|---|---|---|---|---|---|---|
| hash | 2,314 | 11.4% | 2,314 | 11.4% | 0 | 444 | 8.1% | 444 | 8.1% | 0 |
| library | 8,094 | 40.0% | 9,420 | 46.6% | +1,326 | 2,495 | 45.5% | 3,060 | 55.8% | +565 |
| atomic | 6,429 | 31.8% | 6,894 | 34.1% | +465 | 1,133 | 20.7% | 1,251 | 22.8% | +118 |
| semantic | 3,382 | 16.7% | 1,591 | 7.9% | −1,791 | 1,410 | 25.7% | 727 | 13.3% | −683 |

### 7.2 变化来自哪些规则（pg，run1）

按 (站点, token) 汇总前后分类后统计。和 7.1 最多差 2 个实例，原因是元素级规则会让同一个 token 在不同元素上分到不同类，这里按 token 只记一种。

| 修改项 | 从 | 到 | 全局实例数 | 其中 ADMIN |
|---|---|---|---|---|
| a5 Prism token（元素级） | semantic | library | 10518 | 0 |
| a1 第三方前缀表（不含 Nebular） | semantic | library | 3471 | 917 |
| c1–c3 Tailwind 任意值/修饰/命名组/variant | semantic | atomic | 1949 | 0 |
| d1/d2 Bootstrap 栅格/helper → atomic | library | atomic | 968 | 449 |
| a2 图标库 Octicons/Eva | semantic | library | 696 | 94 |
| a3 AdminLTE/Tabler 词表 | semantic | library | 638 | 638 |
| b3 同形态短哈希族 | semantic | hash | 565 | 0 |
| a1/a4 Nebular（nb- 前缀 + 宿主修饰类） | semantic | library | 125 | 125 |
| d1/d2 Bootstrap 栅格/helper → atomic | semantic | atomic | 56 | 15 |
| c4 UnoCSS 无横线间距 | semantic | atomic | 52 | 0 |
| b1 Mantine 哈希 7 位 | atomic | hash | 50 | 0 |
| e1 class 内嵌 React useId | hash | hash | 20 | 0 |
| e1 class 内嵌 React useId | semantic | hash | 8 | 0 |
| a1/a4 Nebular（nb- 前缀 + 宿主修饰类） | atomic | library | 5 | 5 |
| d4 d-print-* | semantic | atomic | 4 | 4 |
| d1 非 Bootstrap 的 col-*（离开旧词表） | library | semantic | 3 | 2 |
| 其他 hash->hash:lib-prefixed-random | hash | hash | 1 | 1 |

- **Prism 一项占了 semantic 减少量的 58%（10,518 / 18,079）**，全部来自 8 个带代码示例的文档站：B-styled-components-official 3,442、C-radix-ui-react-dialog-official 1,838、C-mui-material-official 1,653、A-preact-official 1,190、B-emotion-react-official 1,101、C-mui-material-prod-1 800、B-jss-official 476、C-antd-prod-1 18。按 a 条「第三方插件生成的类归 library」，它们归 library（`<span class="token keyword">` 由 Prism 运行时生成）。如果不同意这样归，去掉 a5 后全局 pg 为 library 13.1%、semantic 18.6%（其余不变）。这一项不影响 ADMIN 组。
- ADMIN 组的变化来自 a1（Filament `fi-*`、ApexCharts、OverlayScrollbars、jsVectorMap、Leaflet、PACE、Carbon Ads 等，917）、a3 AdminLTE/Tabler 词表（638）、a4 Nebular（130）、a2 Eva 图标（94），以及 d Bootstrap 栅格转 atomic（449）。
- 只出现一次的 3 个 `col-*`（`col-s-12`、`col-8-4`）不在 Bootstrap 的 CSS 里，离开旧的 `col-[\w-]+` 词表后归 semantic。

### 7.3 id 分类

| 范围 | 带 id 元素 | 语义 id 修改前 | 修改后 | 变化 |
|---|---|---|---|---|
| 全局 pg | 3,601 | 1,913 | 1,880 | −33 |
| 全局 sk | 733 | 372 | 356 | −16 |
| ADMIN pg | 128 | 102 | 93 | −9 |
| ADMIN sk | 34 | 28 | 20 | −8 |

（语义 id = `{pg,sk}_id_with_id − {pg,sk}_id_auto`。）

- 变化的 5 个站（pg 语义 id 数，修改前 → 修改后）：
  - ADM-filament 16 → 8（sk 13 → 5）：Livewire 随机串 `global-search-1dp1BKZqglHN7KgJQRKQ-*`、md5 前 8 位 `fi-sidebar-group-items-hr-fd4c638d`、base36 `fi-dropdown-trigger-lpnxp03k`；
  - A-lit-prod-2 18 → 10（sk 17 → 9）：`uid_9t1igq0afll` 等 8 个，其中 3 个只有 1 个数字（`uid_lwarhv4mow`），由站点级 `uid_*` 族规则判出；
  - B-less-prod-2 54 → 42：react-tabs 的 `panel:R3mma6nl6:0` / `tab:R3mma6nl6:1`（内嵌 React 18 useId，但后面跟了序号，原 useId 正则不匹配）；
  - A-astro-prod-1 24 → 20：`4ZqVWQ8vDWWCBwbgiO52Hc` 等 22 位随机 id；
  - ADM-tabler 51 → 50：ApexCharts 图表 id `apexchartss7hj6lvy`。
- 报告 agent 提到的稳定性列：ADM-filament 的 `st12_pgi_id_semantic_change_rate` 原为 1，现在可见交互元素的成对 id 全是 auto，该列为空，`st12_pgi_id_auto_change_rate` 为 1；`st12_sk_id_semantic_change_rate` 0.3846 → 0；A-lit-prod-2 的 `st12_sk_id_semantic_change_rate` 0.4706 → 0。也就是说，这两站原来「语义 id 不稳定」全部来自被误判的随机 id。
- 遗漏检查：对修改后所有站点仍判为语义的 id，筛出含 ≥6 位「字母+数字」段，或含 ≥12 位且有大写的段的 id，逐个看过。剩下的都是驼峰单词（`goToTSABtn`、`ckyPreferenceCenter`）、单词加序号（`slick-slide00`、`popFaqHeading0`、`panel1a-header`、`footerHeading3`）或 `universal_pixel_35b8xeh`（随机段只有 7 位，run1/run2 相同，是像素配置 id，不是每次加载变化的）。没有发现同类漏网。
- class 侧：B-styled-components-official 的 `sc-_R_1anrdb_-a` / `-ext` / `sc-_R_1finrdb_-div` / `-button`（run1/run2）和 `sc-_r_0_-a`、`sc-_r_1_-div`（run3）现在都归 hash:styled-components-useid；`:r0:`、`«r0»`、`_r_0_` 三种格式都已用样例测过。C-mantine-core-official 的 `__m__-_R_19nl7m_` 等 19 个原来已是 hash（random-segment），现在记为 react-useid-embedded。

### 7.4 技术检测的变化

| 站点 | 修改前 | 修改后 |
|---|---|---|
| ADM-adminlte | bootstrap;icons:bootstrap-icons | +adminlte |
| ADM-tabler | bootstrap | +tabler |
| ADM-filament | alpine;livewire;tailwind | +filament |
| ADM-ngx-admin | angular;angular-material;nebular | +icons:eva |
| B-styled-jsx-official | react;web-components;hotwire/stimulus;css-modules | +icons:octicons |
| B-jss-prod-1 | react;jss;panda-css;mantine | −panda-css（误检，来自 Mantine `m_<hex>`） |
| C-mantine-core-official | react;nextjs;css-modules;emotion;panda-css;mantine | −panda-css（同上） |

只拆 Bootstrap 词表时，实测有 4 个站（ADM-gentelella、B-less-official、B-less-prod-1、B-stylus-prod-2）会丢失 Bootstrap 检测，所以检测仍用旧词表（README §11 d3）；最终没有站点丢失 Bootstrap。检测与预期不一致仍是 24/100 项（第 3 节）。

### 7.5 核查样本

- 第 1 轮 `results/classifier_audit_sample.csv` 没有覆盖：sha256 前后都是 `77ba348342a52b9d43a3eb790d1f8e134ba1d9ce7fc0328f4c0e45f48eab4288`。summarize 现在遇到已存在的输出文件会直接退出（不带 `--audit-out` 跑 `--audit` 时实测退出码 2，并且没有写任何文件）。
- 第 2 轮 `results/classifier_audit_sample_r2.csv` 在全部修改（含 id 与 `sc-` useId 两项）和重算完成之后才抽取：种子 `20261211|audit-round2`，每类 50 个，共 200 行，列与第 1 轮完全相同，human_label 为空。
  - 抽样前从总体中剔除了第 1 轮的全部 token 字符串（第 1 轮 200 行里 `block` 出现两次，所以是 199 个，不分站点），剔除后的总体：hash 3,574、library 4,239、atomic 13,310、semantic 6,191 个 (site, token) 对。
  - 复查：两轮的 token 交集为 0，(site, token) 交集为 0。样本来自 76 个站点。
- 新规则在第 1 轮 200 行上的一致数为 174 → 196。但这些规则就是看着这 200 行改的，所以**这个数不能当准确率**，准确率以第 2 轮为准。新规则反而与第 1 轮标注不一致的有 3 个，都是 low 置信：`container`（标 library，按「栅格算 atomic」现归 atomic）、`hs-form-field` 和 `hs-banner-optimization-animation`（标 semantic，现归 library:hubspot）。
