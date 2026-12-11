# measure（测量仪器）备注

2026-12-11
- 脚本：scripts/measure/（run.mjs 采集，analyze.mjs 单站分析，summarize.mjs 汇总+审计抽样，mcp_verify.mjs，print_rules.mjs）。口径、正则、列说明见 scripts/measure/README.md。
- 试点 10 站（scripts/measure/pilot_sites.csv）→ raw/_pilot/，汇总在 raw/_pilot/_results/，不进正式 results/。10/10 ok，单站 25–40 s，均值 31.8 s，并发 3 共 2:04。
- 修过的问题：content-visibility:auto 使 AX 树 notRendered（用 CDP inspector 样式表临时覆盖）；Tailwind 工具类误判骨架；logo 链接跳回本页（文字优先 + 最多 3 次尝试）；Tailwind 站点无骨架（fixed/sticky 回退规则）；antd tabs 被当骨架；MCP server 需 --no-sandbox。
- @playwright/mcp 0.0.87 依赖 playwright-core 1.66-alpha，未运行；改用已装 playwright-core 1.63 自带 MCP server 核对：react.dev 快照文本完全一致；element-plus 结构一致，ref 编号因会话内先前快照而错位（24% 相同）。
- useId 正则与 experiments/02-auto-id/useid_formats.md 核对一致；补了库后缀（_r_4__list）。identifierPrefix 未纳入。

2026-12-11（全量）
- 108 站（含 C1）全量测量：并发 3，墙钟 24 分钟，108/108 status=ok（esa.io、filament、ngx-admin 三站是检测器误判，修正后重测）；run3：ok 42 / not_spa 34 / no_nav_link 27 / nav_click_failed 5。
- results/ 已生成：site_metrics.csv（108 行）、by_tech.csv、by_group.csv（增加 expected:<tech> 分组，按 data/sites_dedup_map.csv 处理多重归属）、classifier_audit_sample.csv（200 行）。
- QA 见 logs/measure-qa.md：检测与预期不一致 27/100 项；两站不具代表性（retire.run 是停放域名，mini-diarium.com 是改名通知页）；tanstack.com 没有 React fiber。
- 新增 scripts/measure/qa.py（健全性检查）。
- 04:10 两站替换后重测（C-mantine-core-prod-1→stars.ensemble.moe，C-kobalte-core-prod-2→openbot.run，旧数据在 raw/_replaced/），补了 Mantine 自定义前缀、Kobalte id、自定义 emotion key 的识别，全部重算；不一致 24/100。
- tanstack.com 已实测：运行时是 @tanstack/redact（React 替代运行时），没有 react-dom，不是检测规则漏检（证据见 measure-qa.md）。
