# claude -p shim（E 组）

这次被测的 LLM 工具，背后的模型全部是 **Claude Sonnet via claude -p shim**，都不是这些工具的默认模型。
环境里没有任何 LLM API key（00-setup/setup.md，"LLM keys" 一节）。所以由本机官方 `claude` CLI 的无头模式充当模型，再用一个本地 HTTP 服务（shim）把各工具的 API 请求转给它。

## 文件
- 源码：`/root/bench/llm-shim/shim.py`（只依赖 Python 标准库和 jsonschema 4.26.0）
- 启动脚本：`/root/bench/scripts/E/start_shim.sh <run-dir> [port]`
- `claude -p` 的工作目录：`/root/bench/llm-shim/work/`。这是一个空目录，不在 git 仓库里（`git rev-parse` 返回 "not a git repository"）；目录非空时 shim 拒绝启动（shim.py `main()`）。
- 每次运行的日志：`/root/bench/runs/E/<tool>/shim-calls.jsonl`，每个 HTTP 请求记一行，字段有 req_bytes、prompt_chars、n_images、n_tools、schema_mode，以及每次 claude 调用的 elapsed_s、in_tok/out_tok、valid、invalid_reason。请求和回答的全文另存在 `shim-dumps/`，图片的 base64 已截短。
- 汇总脚本：`/root/bench/scripts/E/summarize_shim.py`

## 端点
| 端点 | 支持的内容 |
|---|---|
| `POST /v1/chat/completions` | messages（system/developer/user/assistant/tool/function）、tools + tool_calls、旧式 functions/function_call、tool_choice（auto/required/none/指定函数）、parallel_tool_calls、response_format（text/json_object/json_schema）、image_url（data URL）、stream（SSE，整段一次发出） |
| `POST /v1/responses` | input（message、function_call、function_call_output、input_image）、instructions、function tools、text.format（json_object/json_schema）、stream |
| `POST /v1/messages` | Anthropic Messages：system、text/image/tool_use/tool_result 块、tools/input_schema、tool_choice（auto/any/tool/none）、output_format 或 output_config.format（json_schema）、stream |
| `POST /v1/embeddings` | **不是 LLM**：按词哈希生成 1536 维向量（md5 词袋，见 `hashed_embedding()`）。只是为了让需要 embedding 的工具能跑下去 |
| `GET /v1/models` | 返回固定列表 |

路径不带 `/v1` 前缀、Azure 式的 `/openai/deployments/<x>/chat/completions` 也都接受。请求里的模型名一律忽略，实际都是 `--model sonnet`。

## 一次请求怎么处理（shim.py）
1. **归一化**：`norm_from_openai_chat` / `norm_from_responses` / `norm_from_anthropic` 把请求拆成四部分：客户端 system 文本、对话记录（转成 `<message role=...>` 块，工具调用写成 `<tool_call id name>{json}</tool_call>`）、工具列表、输出要求。
2. **提示词**：`build_system()` 先写一段 shim 前言：你是 API 背后的模型，只产出下一轮 assistant 回复，严格按 OUTPUT FORMAT 输出。前言后面接客户端原样的 system 文本，经 `--system-prompt-file` 传入。`build_prompt()` 生成对话记录和 OUTPUT FORMAT，走 stdin 传入。
   - 有工具时：每个工具的 name、description 和参数 JSON Schema 原文都写进提示词。要求只输出一个 JSON：`{"type":"message","content":...}` 或 `{"type":"tool_calls","tool_calls":[{"name","arguments"}]}`，并按 tool_choice 和 parallel_tool_calls 收紧。
   - 有 json_schema 时：schema 原文写进提示词，要求只输出符合它的 JSON。
3. **调用**（`run_claude()`）：
   ```
   claude -p --model sonnet --output-format json --no-session-persistence --strict-mcp-config \
     --setting-sources "" --disable-slash-commands --safe-mode --permission-mode dontAsk \
     --system-prompt-file <tmp> --tools ""            # 无图片
     --tools Read --allowedTools Read --add-dir /root/bench/llm-shim/img/<req-id>   # 有图片
   ```
   - cwd 为 `work/`。最多 4 个 claude 进程并发（`--concurrency 4`），单次超时 300 s。
   - 图片先写成 `img/<req-id>/img_N.png`，提示词里注明文件路径，只开放 Read 工具去读。请求结束后删除这个目录。
4. **校验**（`interpret()`）：
   - 先抽出 JSON：允许带 ``` 代码块，或从第一个 `{`/`[` 开始 raw_decode。
   - 工具名必须在列表里，参数用 jsonschema 按该工具的 parameters schema 校验；json_schema 输出按 schema 校验。
   - 校验失败时，把错误原因和上次的输出附在提示词后重试，最多 3 次（`--retries 3`）；3 次都失败返回 HTTP 502。
5. **回包**：按原协议组装。chat 回 `tool_calls` 加 `finish_reason=tool_calls`，Responses 回 `function_call` item，Anthropic 回 `tool_use` 块。usage 用 claude 报告的 token 数。

## 安全与副作用约束（实际做法）
- 只调用 `/opt/node22/bin/claude`（2.1.336），不读任何 token 或凭据文件，不直接请求 ANTHROPIC_BASE_URL。shim 把父进程环境原样传给 claude 子进程，不检查也不导出其中的值。
- 被测工具一律用 `env -u ANTHROPIC_BASE_URL` 启动。这样即使某个工具读取 Anthropic 环境变量，也到不了真实端点。OpenAI 类配置都指向 `http://127.0.0.1:18080/v1`，`OPENAI_API_KEY=sk-fake-not-a-key`。
- 关掉的东西：
  - `--tools ""`：无图片时不开放任何工具；有图片时只开放 Read。
  - `--strict-mcp-config` 且不给 `--mcp-config`：不加载 MCP。
  - `--setting-sources ""`：不读 user/project/local 设置。
  - `--safe-mode`：关掉 hooks、CLAUDE.md、skills、插件等。
  - `--disable-slash-commands`、`--no-session-persistence`。
  - `--bare` 没有用：按 `claude --help`，它只接受 ANTHROPIC_API_KEY 或 apiKeyHelper 认证，本环境没有。
- 唯一留下的会话文件是第 1 步探测里第一次 `claude -p "reply with OK" --model sonnet`（按要求原样执行，未加 `--no-session-persistence`），生成了 `~/.claude/projects/-root-bench-llm-shim-work/001ea7c6-….jsonl`（03:39:38）。之后所有调用都带 `--no-session-persistence`，该目录的 mtime 没再变（`ls -la --time-style=full-iso ~/.claude/projects`）。

## 第 1 步可行性探测（原始结果）
| 探测 | 命令/输入 | 结果 | 耗时 |
|---|---|---|---|
| CLI 可用 | `claude -p "reply with OK" --model sonnet`（cwd=work/） | 输出 `OK`，exit 0 | 1.82 s（墙钟） |
| 加隔离参数 + JSON 输出 | 上面那组参数加 `--system-prompt "You are a helpful assistant." --output-format json` | `result":"OK"`，duration_ms 765，modelUsage 键为 `claude-sonnet-5-5` | 1.54 s |
| 自定义 system + stdin | `--system-prompt-file`（只许回答 PINEAPPLE），stdin 输入 "what is 2+2" | `PINEAPPLE` | — |
| chat：tools + tool_choice=required + parallel=false | `/root/bench/scripts/E/selftest_req_tools.json` | `tool_calls=[click_element {"index":3,...}]`，finish_reason=tool_calls | 1.82 s |
| chat：json_schema（strict、pattern、minItems） | `selftest_req_schema.json` | 返回的 JSON 通过校验 | 1.74 s |
| chat：tools + json_schema 同时给 | `selftest_req_both.json` | 调用 get_weather `{"city":"Paris","unit":"c"}` | 2.81 s |
| chat：image_url（登录页截图）+ json_schema | `selftest_req_image.json` | `{"title":"Login Form","has_password_field":true}`；num_turns=2（用了 Read 工具） | 3.59 s |
| Anthropic /v1/messages：tool_choice any | curl | 返回 tool_use get_weather {"city":"Rome"} | 1.83 s |
| Responses：text.format json_schema | curl | output_text `{"color":"teal"}` | 1.73 s |
| chat stream + include_usage | curl | 依次发出 role、content、finish、usage chunk，最后 `[DONE]` | 2.68 s |
| 真实 SDK：Vercel AI SDK 7.1.0 + @ai-sdk/openai 4.0.129 | `/root/bench/scripts/E/aisdk_test.mjs` | Responses 与 chat 两条路径下 `Output.object` 和工具循环都成功（点到 e12 后回答 "done"） | 1.7–7.4 s |

原始响应在 `/root/bench/runs/E/selftest/resp_*.json`，调用日志在 `/root/bench/runs/E/selftest/shim-calls.jsonl`（r00001–r00013）。
注意：r00014–r00017 是第一次启动 Explorbot 时误连到这个自测 shim 留下的记录。那次运行在 2 分钟内就被手动停掉，不计成绩。

## 后来对 shim 的修改（都在 shim.py 里，按时间顺序）
1. **宽松解析强制调用的工具**：`interpret()` 第 448–460 行，在 WALT 第 3 次运行之后加入。起因是 WALT 第 3 次运行的 r00078：tool_choice 强制调用 AgentOutput，模型却直接输出了参数对象，没有包成 `{"type":"tool_calls",…}`，3 次重试都没通过。现在接受两种写法，参数仍要用 jsonschema 校验：
   - `{"name","arguments"}`；
   - 只强制一个工具时，直接给出的参数对象。
2. **出错就停**：`generate()` 第 597–610 行和 `write_stop()` 第 575–581 行，在 SkillWeaver 第 3 次运行之后加入。
   - claude -p 报 `safeguards flagged` 时，该请求不再重试，直接返回 502。
   - 累计被拒次数达到 `--max-flags` 时，在日志目录写一个 `STOP` 文件。
   - claude -p 报 `suspended`、`hit your` 或 `usage limit` 时，立即写 `STOP`，也不重试。
   - `run_skillweaver.sh` 每 5 s 检查一次 STOP；发现后向工具发 SIGINT，20 s 后再发 SIGKILL。
3. **各次运行的 shim 参数**（`start_shim.sh` 由环境变量 `SHIM_CONC`、`SHIM_TIMEOUT`、`SHIM_MAX_FLAGS` 控制）：

| 运行 | 并发 | 单次超时 | 重试 | max-flags |
|---|---|---|---|---|
| Explorbot（03:51） | 4 | 300 s | 3 | —（当时还没有） |
| WALT 第 4 次（06:34） | 4 | 300 s | 3 | —（当时还没有） |
| SkillWeaver 第 4 次（08:24） | **1**（主 agent 要求：同一时刻只跑 1 个 claude -p） | 150 s | 3 | 30 |

## 重新探测（额度重置和停用解除之后）
| 时间 | 探测 | 结果 | 耗时 | 文件 |
|---|---|---|---|---|
| 06:33 | `claude -p "reply with OK" --model sonnet --no-session-persistence` | `OK` | 2.82 s | `/root/bench/runs/E/selftest2/probe1.out` |
| 06:33–06:34 | shim：tools / json_schema / tools+json_schema | 3 个都是 200，输出通过校验 | 1.69 / 1.83 / 2.13 s | `selftest2/resp_*.json`、`shim-calls.jsonl` r00001–r00003 |
| 08:23 | `claude -p "reply with OK" --model sonnet --no-session-persistence` | `OK` | 约 4.3 s | `/root/bench/runs/E/selftest3/probe1.out` |
| 08:24 | shim（并发 1）：tools+json_schema（`selftest_req_both.json`） | 调用 get_weather `{"city":"Paris","unit":"c"}` | 3.04 s | `selftest3/resp_both.json`、`shim-calls.jsonl` r00001 |

selftest2 的 r00004（06:34:02）是一次 HTTP 500，报错 `Invalid base64-encoded string`：请求里的图片 data URL 是截短的。它不属于上表的探测，来源未核实。

## 模型侧拒绝与停用（原文）
- WALT 第 3 次运行，04:45:54 起：`You've hit your 5-hour limit · resets 6:30am (UTC)`，共 315 个请求返回 502。
- SkillWeaver 第 3 次运行，07:07–07:19：
  - 48 次 `API Error: Sonnet 5.5's safeguards flagged this message (https://www.anthropic.com/legal/aup). … Details: [reasoning_extraction]`；
  - 接着 63 次 `403 … model: "claude-sonnet-5-5" is suspended for this organization until 2026-12-04T08:14:13Z`。
  - SkillWeaver 的 `cot_schema()`（skillweaver/util/J.py 第 1–14 行，字段在第 8 行）要求输出 `step_by_step_reasoning`，`skillweaver/` 下的 .py 文件共有 13 处引用这个字段名。这可能和 `[reasoning_extraction]` 有关，但**未核实**。
- SkillWeaver 第 4 次运行（并发 1），08:41:42–08:43:58：24 个请求被拒，报错同上，都是 `[reasoning_extraction]`。这次没有出现停用。被拒的请求按 fail-fast 规则没有在 shim 内重试，但客户端自己反复重发（见 results.md §3.3）。累计还没到 max-flags 30，组长在 08:43:55 手动写了 STOP。
