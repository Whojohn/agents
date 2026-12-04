# 主 agent 决策记录（供终稿组遵循）

1. **口径：变体不计正式成绩，但照实列出。** 正式成绩只取说明书第 3 步的配置 A–E，以及 D 组按工具默认或文档推荐用法跑出的结果。改参数、改源码、额外注入 Cookie 的运行都作为"变体"单独成行，并在备注写明改了什么。
2. **katana D2（-duf，16/55）：** 列出 score.py 的原始结果，但备注"16 条均为静态服务器返回 404 的无 # 路径，只是路由字符串匹配，页面不可直达"。不算配置 D 的正式成绩，D 的正式成绩是 1/55。
3. **crawlergo E3（51/55、49/49、5/5）：** 写入总表，单独一行，标"改源码（删去 javascript.go:136-158）+ 浏览器内注入 Cookie，非官方行为"。crawlergo 的官方成绩是 E 的 1/55。
4. **下拉选项可见性冲突：** C 组实测（展开后 4/4 可见）与已有结论（AX/aria 为 0）冲突。以 05-adjudication/dropdown-visibility.md 的裁决为准；已有结论那句推论要按裁决结果加限定条件，或改正。
5. **子 agent 没有 Agent 工具：** 各组都由组长独立完成，没有分派组员。终稿要如实说明这一点。
6. **LLM 驱动的工具（按用户最新要求修订）：** 环境中虽然没有 LLM API key，但不再一律标"未实跑"。改由 E 组用本地 shim 转发给官方 `claude -p`（Claude Sonnet）作为模型实跑，结果在 06-llm-tools/。E 组实跑过的工具，以 E 组结果为准，覆盖 D 组的"未实跑"标注；表中注明"LLM = Claude Sonnet via claude -p shim"，并说明这不是这些工具的默认模型。
7. **下拉冲突的裁决结论（见 05-adjudication/dropdown-visibility.md）：** 两边的数据都对，差别在状态（收起还是展开）和分母口径（整页 13 个还是单个下拉 4 个）。终稿里把"下游 agent 点不到"改写为带条件的表述：收起时一步枚举或点击选项，AX/aria/cdm 为 0/13；先点开触发器、再重取快照，就能看到并点中（pw aria-ref 10/10，cdm uid 9/10）。同时列出两个例外：远程搜索下拉收起时 DOM 里没有选项，监听器法也是 0；checkbox 选项没有 click 监听，监听器法是 0/3，而 aria 展开后是 3/3。由此得出的方法论：探索器在发现阶段宜用监听器法，下游执行时则按"先展开、再取快照"操作。
8. **Browsertrix `--scopeType page-spa`（D9，51/55）计为正式成绩：** 官方文档 docs/docs/user-guide/crawl-scope.md 第 15 行写明 page-spa “Useful for single-page apps”，属于文档推荐用法。Scrapy 用的是自写的 fingerprinter 类（保留片段），属于改参数和改代码，仍算变体（V4）。
9. **D 组补测口径（04-crawler-candidates/supplement.md）：** Firecrawl 和 Brozzler 的正式成绩取默认参数的首轮结果。带登录态的重跑列为变体：
   - **Firecrawl 51/55（变体）：** 只调官方参数，包括 headers.Cookie、waitFor:3000、crawlEntireDomain、maxDiscoveryDepth=5；源码没改。为绕过 playwright-service 把 IP 主机的 Cookie 域名错算成 `.0.1` 的问题，靶子改用 /etc/hosts 里的别名 spa.example.com 访问。另注：不加 waitFor 时是 1/55。
   - **Brozzler 49/55（变体）：** 官方表单登录无效，改为把 cookie_db 直接写进 RethinkDB 的 site 记录。这 49 个路由只是被“发现”（hashtags 记在同一个 page 上，brozzle_count=1），没有逐个访问；worker 不能自行结束。
   - Wapiti（需要 playwright install firefox，环境禁止）和 Maxun（interpret.ts 第 1361 行去掉 hash）不再重跑，保留首轮结果和源码事实。
