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
| B-styled-jsx-official | official | https://github.com/vercel/styled-jsx | styled-jsx | react;web-components;hotwire/stimulus;css-modules | 缺 styled-jsx |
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
- B-jss-prod-1 (B, react;jss;panda-css;mantine) elements=74 pg_it_visible=11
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
| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = 0.1444/0/0/0.8556; named=1; sk_rules=class:layout;landmark:nav | |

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
| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = 0/0/0.9269/0.0731; named=0.8092; sk_rules=landmark:nav | |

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
| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = 0.7994/0/0.006/0.1946; named=1; sk_rules=fallback:fixed-top-bar | |

### ADM-ngx-admin  (https://demo.akveo.com/ngx-admin/themes)

| 项目 | 原始文件独立计数 | 采集/分析值 | 说明 |
|---|---|---|---|
| body 元素数 | html 900 | dom 光 DOM 900 / 含 shadow 900 / analysis.counts.elements 900 | html 与 DOM 采集相隔约 1 s，且 html 不含 shadow DOM |
| 带 id 元素 | html 1 | dom 光 DOM 1 / 全部 1 / analysis.page.id.elements_with_id 1 | |
| class token 实例 | html 1354 | dom 光 DOM 1354 / 全部 1354 / analysis.page.cls.tokens_inst 1354 | |
| a[href] / button | html 71 / 14 | dom 光 DOM 71 / 14 | |
| aria_ai `[ref=]` 数 | 603 | analysis r1_r2.ai_refs.refs_a 603 | |
| 截图 | 1440×900 | mode=fullpage docH=900 | fullpage 时高应≈docH |
| 技术 | evidence: react_fiber=None vue3_app=None | tech_detected=angular;angular-material;nebular | |
| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = 0.1743/0.175/0.0037/0.647; named=0.908; sk_rules=class:menu;landmark:nav | |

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
