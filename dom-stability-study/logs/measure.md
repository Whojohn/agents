# measure（测量仪器）备注

2026-12-11
- 脚本：scripts/measure/（run.mjs 采集，analyze.mjs 单站分析，summarize.mjs 汇总+审计抽样，mcp_verify.mjs，print_rules.mjs）。口径、正则、列说明见 scripts/measure/README.md。
- 试点 10 站（scripts/measure/pilot_sites.csv）→ raw/_pilot/，汇总在 raw/_pilot/_results/，不进正式 results/。10/10 ok，单站 25–40 s，均值 31.8 s，并发 3 共 2:04。
- 修过的问题：content-visibility:auto 使 AX 树 notRendered（用 CDP inspector 样式表临时覆盖）；Tailwind 工具类误判骨架；logo 链接跳回本页（文字优先 + 最多 3 次尝试）；Tailwind 站点无骨架（fixed/sticky 回退规则）；antd tabs 被当骨架；MCP server 需 --no-sandbox。
- @playwright/mcp 0.0.87 依赖 playwright-core 1.66-alpha，未运行；改用已装 playwright-core 1.63 自带 MCP server 核对：react.dev 快照文本完全一致；element-plus 结构一致，ref 编号因会话内先前快照而错位（24% 相同）。
- useId 正则与 experiments/02-auto-id/useid_formats.md 核对一致；补了库后缀（_r_4__list）。identifierPrefix 未纳入。
