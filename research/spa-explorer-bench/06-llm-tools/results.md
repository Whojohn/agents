# 06 LLM 驱动探索工具实测（E 组）

> **LLM = Claude Sonnet via claude -p shim。** 环境里没有 LLM API key，所以所有工具都经本地 shim 转给官方 `claude -p --model sonnet`（claude CLI 2.1.336，`--output-format json` 的 modelUsage 报告模型为 `claude-sonnet-5-5`）。这不是任何一个被测工具的默认模型。shim 的做法、参数和第 1 步探测结果见 [shim.md](shim.md)。
> - 靶子、标准答案和打分：说明书第 1、2 步，`python3 ~/bench/score.py urls.txt ~/bench/gt.json`。
> - **正式成绩只计实际访问过的 URL。** 记录里只是“提到”的链接，以及阶段性结果，都单列为“参考/变体”。
> - 时限：中途主 agent 把每个工具的上限从 40 分钟改为 30 分钟。Explorbot 是在改之前跑完的（40 分钟），表里另给它 30 分钟时点的状态；WALT 和 SkillWeaver 都按 30 分钟跑。
> - 子 agent 没有 Agent 工具，本组由组长一人完成。

> **SkillWeaver 正式运行（第 4 次）提前停下。** 08:41:42 起，claude -p 再次返回 `safeguards flagged … [reasoning_extraction]`：2 分钟内 24 个请求被拒，没有出现停用或用量上限。上一次（第 3 次运行）是先被拒 48 次，接着整个组织的模型被停用。为了避免再被停用，组长在 08:43:55 写了 STOP 文件，工具随即停止。没有等待，也没有重试。

## 1. 实测总表（正式成绩）

| 工具 | 底层 | 安装方式 | 命令 | shim 配置 | 耗时 / 退出码 | 能否自行结束 | LLM 调用次数（HTTP 请求 / claude -p 调用） | 全部 / 菜单 / 嵌套 | missed | URL 抽取字段 | 记录元素和路径用的表示 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Explorbot 0.7.1 `freesail`（LLM = Claude Sonnet via claude -p shim） | CodeceptJS + Playwright（npm 解析为 playwright 1.65.2） | `npm i explorbot@0.7.1`（Node 22.23.5；包声明 engines node>=24，实际能跑） | `npx explorbot freesail --session auth.json`（cwd 里有 explorbot.config.js） | `/v1/responses`；并发 4，单次超时 300 s，最多重试 3 次 | 2400 s（40 min）/ 124（timeout 发 SIGINT 后进程退出） | **否**：到时限仍在首页 dashboard 的测试循环里，freesail 的导航器一次都没被调用 | 599 / 606 | **2/55 · 2/49 · 0/5** | 53 个（除 /dashboard、/permission/page 外全部，见 explorbot/score.json） | run.log 的 `I.amOnPage(...)`、`AI Navigator verifying state at …`、`Researching …`；experience/*.md 的 frontmatter `url:`/`related:`；output/tests、output/plans 的 URL | 状态 = URL（含 hash）+ 标题，生成哈希（state-manager.ts 第 25、203、235–242 行）；元素 = ARIA snapshot（action.ts 第 156 行）+ 研究表的 CSS/XPath/eidx 列（ai/researcher/parser.ts 第 30 行）；路径 = experience 里 `## FLOW` 加 CodeceptJS 代码（`I.click('<xpath/css>')`）（experience-tracker.ts 第 186–219 行） |
| WALT 0.1.0 `discover`（LLM = Claude Sonnet via claude -p shim） | 内置早期 browser_use + patchright 1.64.4（playwright 1.65.3） | `uv pip install -e ./repo`（commit 5b2b216）+ 补装 pillow；PyPI 包 sfr-walt 0.1.0 不能用（见 §3） | `walt discover --url http://127.0.0.1:9530/vue-element-admin/ --output …/walt-tools`（不带 `--auth-file`，原因见 §3） | `/v1/chat/completions`；并发 4，超时 300 s，最多重试 3 次 | 1860 s / 137（1800 s 发 SIGINT，60 s 内没退出，被 SIGKILL） | **否**。phase 1 探索用 17 步自行结束；phase 2 生成工具，到时限还在跑 | 677 / 685（634 次带截图） | **16/55 · 13/49 · 0/5** | 39 个（§3 列出） | run.log 的 `🔗  Navigated to <url>`（controller/service.py 第 85 行；tools/registry/service.py 第 166 行）、`go_to_url` 动作；agent 每步状态消息里的 `Current url: …`（agent/prompts.py 第 109 行，从 shim 请求转储读取） | 探索时元素 = DOM 高亮索引 `[i]<tag attrs>text`（dom/views.py 第 153 行）；候选工具 = 自然语言 JSON `{name, start_url, description, elements[{type,purpose}]}`（prompts/discovery.py 第 494–502 行）；生成的工具 = steps，`navigation` 带 url，`input`/`click` 带 `cssSelector`、`xpath`、`elementTag`、`elementHash`（tools/schema/views.py 第 15–21 行） |
| SkillWeaver `explore`（OSU-NLP-Group/SkillWeaver@f2a63d6，2025-04-14）（LLM = Claude Sonnet via claude -p shim） | 自写的 Playwright 浏览器层（Python，playwright 1.65.3）加可访问性树；LLM 每一步写一段 Python Playwright 代码，由工具执行 | `uv venv`（CPython 3.13.18）+ `uv pip install -r requirements.txt`（README 第 23 行）。README 第 24 行的 `playwright install` 没有执行，改设 `PLAYWRIGHT_BROWSERS_PATH=/root/bench/pwlinks-E`，软链到预装的 Chromium 和 ffmpeg | `python -m skillweaver.explore 127.0.0.1:9530/vue-element-admin/ <out>`（README 第 103 行）。其余参数都是默认（explore.py 第 405–421 行）：iterations 10，agent gpt-4o，API 合成 o3-mini，成功判定 gpt-4o，`test_probability:0.5`，1 个 worker。模型名只传给 shim。另设环境变量 `DOCKER=1`，原因见 §3.3 | `/v1/chat/completions`；**并发 1**，单次超时 150 s，最多重试 3 次，max-flags 30 | 1210 s（20 min 10 s）/ 0（工具在 finally 里 `os._exit(0)`，explore.py 第 529 行，所以退出码总是 0） | **否**：08:43:55 由组长写 STOP 停下，原因是 safeguard 拒绝又出现了。在此之前，iteration 0 因工具自身的 TypeError 结束；iteration 1、2 的请求一直被拒 | 46 / 47（成功 22，被 safeguards 拒绝 24，超时 1 次 150 s） | **3/55 · 2/49 · 0/5** | 52 个（见 skillweaver/score.json），只访问了 /login、/dashboard、/example/create | `out/iter_*/NNN_state_misc.json` 的 `"url"` 字段（environment/state.py 第 59–72 行写出；attempt_task.py 第 118、219 行调用） | 状态 = id、url、title、截图、DOM、AX 树（state.py 第 26–35 行）。动作 = LLM 生成的 `async def act(page)` Python 代码（attempt_task.py 第 50–55 行）；工具强制使用 `get_by_role()` 一类可访问性树定位，CSS 定位会被拒（environment/patches.py 第 148 行）。AX 树序列化在 a11y.py 第 190 行，locator 还原在第 306–307 行。技能 = 知识库里的 Python 函数文件 `*_code.py`（knowledge_base/knowledge_base.py 第 370–371 行），这次运行没有生成 |

## 2. 参考 / 变体（不计正式成绩）

| 行 | 全部 / 菜单 / 嵌套 | 说明 | 文件 |
|---|---|---|---|
| Explorbot：研究报告里**提到**的链接 | 13/55 · 13/49 · 0/5 | output/research/*.md 里出现的 `#/…` 链接，多数是侧栏菜单项。**没有访问过**，只是记录里提到 | explorbot/urls_links_in_research.txt、score_links_in_research.json |
| Explorbot：30 分钟时点 | 2/55 · 2/49 · 0/5（与 40 分钟相同） | 按 output/states 文件名里的毫秒时间戳：/dashboard 首次出现在 0.1 min，/permission/page 在 11.7 min（04:02:44）。到 30 min 时（04:21:03）shim 已收到 476 个请求 | 由 `output/states/*_<epoch-ms>.*` 计算 |
| WALT：只算 phase 1（探索 agent） | 13/55 · 12/49 · 0/5 | 阶段性结果。按 exploration_result.json 的写出时刻（06:44:30）切分：phase 1 有 29 个 HTTP 请求、32 次 claude -p 调用、17 步，agent 自己调用 done 结束 | walt/urls_phase1_explore_only.txt、score_phase1_explore_only.json |

## 3. 各工具细节

### 3.1 Explorbot `freesail`
- **版本**：npm explorbot 0.7.1，`time.modified` 2026-11-30（`npm view explorbot`）。文档对照的仓库是 testomatio/explorbot@5f82b22（2026-12-01）。下文行号都指实际运行的 `node_modules/explorbot/src`（0.7.1）。
- **安装**：`npm i explorbot@0.7.1 --save`，目录 `~/bench/src/E-explorbot/proj`，日志 `~/bench/runs/E/explorbot-npm-install.log`，exit 0。没有执行 `npx playwright install`：设 `PLAYWRIGHT_BROWSERS_PATH=/root/bench/pwlinks`，rev 1255 软链到预装的 chromium-1243（Chrome 158）。
- **配置**（`proj/explorbot.config.js`）：
  - 只设了 `web.url`，以及三个模型角色 `model`、`visionModel`、`agenticModel`，都写成 `'openai/claude-sonnet-via-shim'`。这是包里自带的 `createOpenAI()`，读 `OPENAI_BASE_URL=http://127.0.0.1:18080/v1` 和假 key `OPENAI_API_KEY=sk-fake-not-a-key`，走的是 Responses API。
  - 另设 `ai.config.timeout: 120000`。默认 30000 ms（ai/provider.ts 第 502、574 行），但冒烟运行里单次 claude -p 已经用了 27.8 s。
  - 没有设 decisionModel：openai 的 decisionModel 走 `experimental_decide`（ai/judge-provider.ts），shim 不支持。
  - 视觉没关：共 26 个请求带截图。
- **登录**：`--session auth.json`，这是官方选项（docs/reference/commands.md）。文件是 Playwright storageState，只含 Cookie `Admin-Token=admin-token`。
- **环境**：`env -u ANTHROPIC_BASE_URL`、`EXPLORBOT_TELEMETRY=off`。
- **过程**：
  - research 首页（deep + 截图），然后做了 3 次 planning（dashboard 计划从 12 个测试涨到 22 个，再到 32 个），共 27 个测试成功、4 个失败（run.log 中 `Successful test:` / `Failed test:` 计数）。
  - 有一个测试走顶栏搜索进了 /permission/page（run.log 第 466–484 行），之后对该页做了 research（第 1285 行）。
  - run.log 里没有一行 `Navigating to:`，说明 freesail 循环的 `navigator.freeSail()`（commands/freesail-command.ts 第 72、94 行）一次都没走到。原因是首页的 explore（第 58 行）在不设 `--max-tests` 时没有上限。文档说 freesail 会 “Explore page after page until stopped”（docs/reference/commands.md 第 31、379 行）。
- **结束**：时限 40 min，timeout 发 SIGINT，退出码 124；没有生成 output/reports。
- **shim 统计**（explorbot/shim_summary.json）：
  - 599 个 `/v1/responses` 请求、606 次 claude -p 调用，其中 7 次是输出格式不合格后的重试。
  - 441 个请求带 tools，83 个带 json_schema，26 个带图。
  - 单次耗时中位 2.63 s，p90 4.55 s，最大 30.8 s；请求体中位 77 KB，最大 2.39 MB。
  - 唯一一个 HTTP 500 是 SIGINT 时客户端断开造成的 `BrokenPipeError`（r00599）。
- **URL 抽取**：`python3 ~/bench/scripts/E/extract_urls.py`，读 run.log、experience/、output/tests/、output/plans/。来源对照见 explorbot/url_sources.json。
  - output/states/*.html 是整页 DOM，侧栏 50 个 href 都在里面；output/research 里列的是页面上的链接，都不算“访问过”，只放在 §2。
  - 交叉核对：shim 请求转储里 `URL: …`、`URL is …` 一类字段也只出现 /dashboard 和 /permission/page。

### 3.2 WALT `discover`
- **版本**：PyPI sfr-walt 0.1.0；仓库 SalesforceAIResearch/WALT@5b2b216（2026-06-02）。
- **安装**：
  - `uv venv`（Python 3.13）。
  - torch 用 `--index-url https://download.pytorch.org/whl/cpu` 装 CPU 版（本组的选择，避免下载 CUDA wheel）。
  - 按 README Quick Start 执行 `uv pip install sfr-walt==0.1.0`，exit 0。但 wheel 里缺 `walt/browser_use/custom/js/*.js` 和 `browser_use/dom/buildDomTree.js`：`resources.read_text('walt.browser_use.custom.js','buildDomTree.js')` → `ModuleNotFoundError No module named 'walt.browser_use.custom.js'`。dom_service_zoo.py 第 24 行要读它。
  - 于是按 BENCHMARKS.md 第 16 行的方式 `uv pip install -e ./repo`。
  - 第 1 次运行报错 `ModuleNotFoundError: No module named 'PIL'`（browser_use/custom/utils.py 第 16 行；pyproject 只在 dev extra 里列了 pillow），补装 pillow 13.0.0。日志：`~/bench/runs/E/walt/run_attempt1_noPIL.log`。
- **`--auth-file` 不可用**：第 2 次运行报
  `TypeError: BrowserContextConfig.__init__() got an unexpected keyword argument 'storage_state'`
  原因：tools/discovery/utils.py 第 40–44 行传了 `storage_state`，而 BrowserContextConfig（browser_use/browser/context.py 第 50–136 行）没有这个字段。日志：`run_attempt2_authfile_TypeError.log`。正式运行因此不带 `--auth-file`；登录页表单预填了 admin/111111，agent 自己点了登录。
- **其余参数都是默认**：`--llm gpt-5-mini`（这个名字只传给 shim，实际是 Sonnet）、`--max-processes 16`、要测试。环境：`ANONYMIZED_TELEMETRY=false`、`PLAYWRIGHT_BROWSERS_PATH=/root/bench/pwlinks`。
- **提示词**：URL 里含 "admin"，所以用了 PROPOSE_ADMIN_PROMPT（prompts/discovery.py 第 543–546 行；r00001 请求里含 "discover administrative functionality"）。
- **过程**（正式运行 06:34:17–07:05:17）：
  - phase 1：17 步后 agent 调用 done，得到 16 个候选（walt/exploration_result.json）。
  - phase 2：过滤掉 1 个 `list_roles`，因为描述 "View all admin roles…" 命中 generate.py 第 57 行的 `"admin"`。随后用 16 进程生成 15 个工具，到时限时有 16 个目录、34 个 `*.tool.json` 版本，没打印最终的 “Generated x/y”。
- **shim 统计**（walt/shim_summary.json）：
  - 677 个 `/v1/chat/completions` 请求、685 次 claude -p 调用。
  - 634 个请求带截图（use_vision=True，propose.py），634 个带 tools（function_calling，tool_choice 强制 AgentOutput）。
  - 单次耗时中位 12.0 s，p90 23.2 s；请求体中位 183 KB，最大 5.2 MB。
  - 异常：1 次 claude -p 超时（300 s，r00015）；1 次 CLI 报 `The model's tool call could not be parsed (retry also failed).`；6 次因输出格式重试；3 个 HTTP 500 是 SIGKILL 时的 BrokenPipe。
- **URL 抽取**：run.log 的 `Navigated to` / `go_to_url` 行，加 shim-dumps 里 `Current url:` 行（`extract_urls.py --line-filter "Current url|Navigated to|go_to_url"`）。只用 run.log 是 13/55 · 11/49 · 0/5。
- **missed（39）**：/auth-redirect /401 /documentation/index /guide/index /profile/index /icon/index /components/*（14 个全部）/charts/*（3 个）/nested/*（5 个全部）/table/drag-table /tab/index /error/401 /error/404 /excel/export-selected-excel /excel/export-merge-header /pdf/index /pdf/download /theme/index /clipboard/index /i18n/index。
- **访问到的 16 个**：/404 /dashboard /error-log/log /example/create /example/edit/1 /example/list /excel/export-excel /excel/upload-excel /login /permission/directive /permission/page /permission/role /table/complex-table /table/dynamic-table /table/inline-edit-table /zip/download。

### 3.3 SkillWeaver `explore`
- **版本**：OSU-NLP-Group/SkillWeaver@f2a63d6（2025-04-14），目录 `~/bench/src/E-skillweaver/repo`；安装日志 `~/bench/runs/E/skillweaver-install.log`。
- **为跑起来做的改动**（都没改源码）：
  1. `DOCKER=1`。第 1 次运行报 `Running as root without --no-sandbox is not supported`，因为 environment/browser.py 第 192 行 `chromium_sandbox=True if not os.getenv("DOCKER") else False`，而本机以 root 运行。
  2. 第 2 次运行报 `BrowserContext.new_page: Executable doesn't exist at /root/bench/pwlinks/ffmpeg-1013/ffmpeg-linux`：工具会录屏，需要 ffmpeg。于是新建 `/root/bench/pwlinks-E`，把 chromium、headless_shell 和 ffmpeg 都软链到预装版本。
  3. `OPENAI_BASE_URL` 指向 shim，`OPENAI_API_KEY` 用假值。lm.py 第 189 行用的是 `openai.AsyncOpenAI()`，按 openai SDK 默认，失败后最多再重发 2 次。
- **登录**：非 WebArena 站点走 explore.py 第 507–521 行，`storage_states=[None]`，不能传登录态。登录页的表单是预填好的，第一个任务里 agent 自己点了 Login。
- **过程**（正式运行 08:24:09–08:44:19，`~/bench/runs/E/skillweaver/`）：
  - **iteration 0**：任务是 “Create and publish a new article…”。共 7 步（Step 0–6）：登录；`page.goto("#/example/create")` 失败，因为 goto 不接受只有 hash 的地址；改为点侧栏 Example → Create Article；然后填表。第 6 步选封面图片时，工具写 action JSON 报错 `TypeError: Object of type FileChooser is not JSON serializable`（attempt_task.py 第 209 行；见 out/iter_0/error.txt），这一轮结束。
  - **iteration 1**：任务是筛选 Complex Table。Step 0 之后，08:41:42 起所有请求都被拒：`API Error: Sonnet 5.5's safeguards flagged this message (https://www.anthropic.com/legal/aup). … Details: [reasoning_extraction]`。客户端反复重发同样的请求（r00023–r00037 的 prompt 都是 6525 字符）。
  - **iteration 2**：任务选择请求（schema `proposed_skill`）也被拒（r00038–r00046）。这类请求在 r00001、r00021 时是通过的。
  - 08:43:55 写 STOP，SIGINT 后工具在 08:44:19 退出。API 合成（o3-mini）一次都没触发，没有生成技能文件。
- **shim 统计**（skillweaver/shim_summary.json）：
  - 46 个 `/v1/chat/completions` 请求，全部带 json_schema，其中 37 个带截图；47 次 claude -p 调用。
  - 成功请求的耗时差别很大：中位 4.99 s，p90 70.1 s，最大 282.5 s（单次 claude -p 最长 150 s，超时后重试）。请求体中位 449 KB。
  - 这次没有使用 tools 参数：SkillWeaver 只用 json_schema，CoT 字段 `step_by_step_reasoning` 来自 util/J.py 第 1–14 行。
- **URL 抽取**：`extract_urls.py --name-glob '*_state_misc.json' … out`，得到 3 个路由。
  - 交叉核对 Playwright trace：iter_0、iter_1 的 trace.zip 里 frame-snapshot 的 `frameUrl` 只有 /login、/dashboard、/example/create 和根地址。
  - 如果把 trace 里 DOM 快照中的侧栏 href 也算上，会得到 50 个路由，但那只是页面上出现的链接，不算访问，不计分。


## 4. 作废 / 被中断的运行（不打分）
| 运行 | 时间 | 情况 | 文件 |
|---|---|---|---|
| Explorbot 冒烟 | 03:47 前后约 2 min | 误连到自测 shim，手动停掉 | selftest/shim-calls.jsonl r00014–r00017 |
| WALT 第 3 次 | 04:34:18 起 | phase 1 完成（13 步、15 个候选）。04:45:54 起 claude -p 返回 `You've hit your 5-hour limit · resets 6:30am (UTC)`，共 315 个 502；之后工作进程重启，运行被杀。**被中断** | `~/bench/runs/E/walt_attempt3_interrupted/` |
| SkillWeaver 第 1 次 | 07:05:32 | `Running as root without --no-sandbox is not supported`（browser.py 第 192 行默认 `chromium_sandbox=True`），退出码 0 | `~/bench/runs/E/skillweaver/run_attempt1_sandbox.log` |
| SkillWeaver 第 2 次 | 07:06:30 | `BrowserContext.new_page: Executable doesn't exist at /root/bench/pwlinks/ffmpeg-1013/ffmpeg-linux`（录屏需要 ffmpeg） | `run_attempt2_ffmpeg.log` |
| SkillWeaver 第 3 次 | 07:07:39–07:19:06 | 9 次 claude -p 成功、48 次被拒（`API Error: Sonnet 5.5's safeguards flagged this message … Details: [reasoning_extraction]`）、63 次返回 `403 model: "claude-sonnet-5-5" is suspended for this organization until 2026-12-04T08:14:13Z`。工具 `os._exit(0)`，退出码 0。**被中断** | `~/bench/runs/E/skillweaver_attempt3_suspended/` |

## 5. 副作用核查
- `git -C /home/user/agents log`：开始时 HEAD 是 f70d930（`~/bench/runs/E/agents_head_before.txt`）。之后的提交都是主 agent 自己做的（"Claude bench: …"），组长没有提交。
- `git status`：组长只改动了 `research/spa-explorer-bench/06-llm-tools/` 下的 shim.md、results.md、skillweaver/。explorbot/ 和 shim.md 的第一版已经由主 agent 在 38134c4 中提交，walt/ 在 deaad7b 中提交。
- `~/.claude/projects/` 里只有一个 shim 相关的会话文件 `-root-bench-llm-shim-work/001ea7c6-….jsonl`，是 03:39:38 第一次探测留下的。之后目录的 mtime 一直没变。
- 没有写 memory：组长没有 memory 写入工具，`~/.claude/projects/*/memory` 也不存在。`~/.claude/backups/.claude.json.backup.*` 有新文件，这是每次 claude CLI 运行时自动写的。
- 06-llm-tools 下的文件都小于 1 MB（`find -size +1000k` 没有结果）。大日志、截图、trace 都留在 `~/bench/runs/E/`。
- SkillWeaver 第 6 步生成的代码在本机建了一个临时文件 `/tmp/tmpdx5jzay2/cover.png`（1×1 PNG，用作封面上传），没有删除。
- 浏览器类工具一次只跑 1 个。shim 已停止，没有残留的 claude -p、工具或浏览器进程（`pgrep`）。

