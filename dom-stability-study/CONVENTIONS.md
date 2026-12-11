# 协作约定（所有子 agent 必读）

工作根目录：`/home/user/agents/dom-stability-study/`（下文路径都相对它）
数据抓取基准日期：2026-12-11（npm last-month 窗口以 API 返回的 start/end 为准）
全局随机种子：`SEED = 20261211`

## 目录
```
data/rankings.csv            第1步排名（rankings agent）
data/rankings_all.csv        全部候选（含落选项）
data/candidates/<tech>.csv   第2步每个技术的候选生产站清单（含来源URL）
data/sites_A.csv / sites_B.csv / sites_C.csv / sites_admin.csv  各组选站结果
data/sites.csv               合并后的总站点表（由 main agent 合并）
scripts/measure/             第3步统一测量脚本（唯一一套，所有站点用它跑）
raw/<site_id>/run{1,2,3}/    第3步原始采集
results/site_metrics.csv     每站一行
results/by_tech.csv          按技术汇总
experiments/01-build/ 02-auto-id/ 03-upgrade/   第4步
results/experiments.md       第4步结果汇总
report.md                    第5步报告
logs/                        各 agent 的运行日志/备注（<agent>.md）
```

## sites_*.csv 列（UTF-8，带表头，逗号分隔，需要时用引号）
`site_id,url,group,expected_tech,role,source,sampling,candidate_pool_size,pre_steps,notes`
- site_id：小写短横线，全局唯一，形如 `A-react-official`, `A-react-prod-1`, `C-antd-prod-2`, `ADM-vue-element-admin`
- group：A / B / C / ADMIN
- expected_tech：npm 包名（ADMIN 组写模板声称的技术栈，如 `vue+element-plus`）
- role：official / production / admin
- source：候选来源页面 URL（showcase / awesome 列表 / 官方案例），official 写官网
- sampling：`official` / `seeded-random(seed=20261211,key=<tech>,draw=<n>)` / `top-stars(rank=<n>)`
- candidate_pool_size：候选池大小（official 留空）
- pre_steps：只有 ADMIN 组可用，JSON。用于 demo 自带公开账号的情况，例如
  `{"type":"click","selector":"button[type=submit]","note":"账号已预填 admin/111111"}` 或
  `{"type":"fill_and_click","fills":[["#username","admin"],["#password","123456"]],"selector":"button.login"}`。
  没有就留空。禁止注册账号。
- notes：任何异常说明

## 抽样规则（第2步，所有选站 agent 一致）
1. 每个技术的候选清单保存到 `data/candidates/<tech>.csv`，列 `url,name,source_url,notes`；URL 规范化（https、去掉末尾 /、去掉查询串和锚点），去重，按规范化 URL 字典序排序。
2. `rng = random.Random(f"20261211|{tech}")`；`order = list(range(len(cands))); rng.shuffle(order)`。
3. 按 order 依次检查资格：HTTP 可达（非 4xx/5xx）、不是登录墙、不是验证码/反爬页、主要界面不登录可见、不是官网本身。合格就收下，直到收满 2 个。不合格的记录原因（写进 candidates csv 的 notes 列或 logs/）。
4. 抽样脚本已就绪：`python3 -I scripts/sample_sites.py --tech <npm包名> --candidates data/candidates/<file>.csv`，它会生成 `<file>.order.csv`（列 draw,url,...,eligible,reject_reason）。按 draw 顺序检查资格，把 eligible / reject_reason 填回 order.csv。不要另起一套抽样逻辑。
5. 跨技术重复的站点照常保留；合并时由 main agent 去重测量。

## 实验采集 JSON（第4步，各实验共用格式）
每次渲染的采集结果保存为 JSON：
```json
{"experiment":"01-build","variant":"react-cssmodules","mode":"prod","build":"B1","region":"nav",
 "captured_at":"ISO时间","url":"http://localhost:xxxx/",
 "elements":[{"path":"body>div#root>nav>ul>li:nth-child(1)>a","tag":"a","id":"...","classes":["..."],
              "attrs":{"data-v-7a3b":"", "aria-current":"page"},"text":"Home"}]}
```
- path 用不含 class 的结构路径（tag + :nth-child），便于对齐；同时保留全部属性。
- 对比时按 path 对齐，统计 id、class token、data-v-*、aria-* 的变化数量与变化率。

## 资格检查脚本（第2步，所有选站 agent 一致）
`node scripts/check_site.cjs <url> [<url>...]`：每个 URL 输出一行 JSON（status、final_url、title、challenge、login_wall、text_len、links、reasons、ok）。
ok=true 才算合格；ok=false 的把 reasons 写进 order.csv 的 reject_reason。脚本判错的（例如明显是正常页面却被判 almost_empty_page），可以人工复核并在 reject_reason/notes 写明「人工复核：…」。
**不要按技术栈检测结果筛选站点**（技术栈以第3步运行时检测为准，不一致的照实记录，不剔除）。

## 第1步最终口径（main agent 决定，2026-12-11）
- A：@tanstack/react-start 是全栈元框架（TanStack Router 才是路由库），计入，排第 6；react-router 不计（其 framework 模式的专用包 @react-router/dev 月下载 19.6M，也进不了前 10）。
- 每类第 11 名作为「边界组」也抽样（不算前 10，单独标注）：A=@angular/core，B=jss，C=@angular/material。原因：边界附近的名次受口径影响大（上一条就把 Angular 挤出前 10），加一名让结论对口径不敏感，同时保留企业后台常见的 Angular。

## 第1步最终口径（main agent 决定，2026-12-11）
- A 前 10：react, next, preact, vue, jquery, @tanstack/react-start（计入元框架）, solid-js, astro, svelte, lit；@angular/core 为第 11（边界组）。
- react-router 不计（framework 模式专用包 @react-router/dev 仅 19,647,518/月，进不了前 10）。
- 每类第 11 名为边界组，在 rankings.csv 中 rank=11、notes 以 boundary 开头：A=@angular/core，B=jss，C=@angular/material。
- C 类口径：按下载量计入 headless 库；详见 logs/rankings.md。

## Git 与第三方凭据（main agent 负责提交）
抓取的第三方页面里可能嵌着对方的 API token（例如 2026-12-11 发现 A-preact-prod-1 的 HTML 里有 Mapbox access token，被 GitHub push protection 拦下）。
每次提交前运行 `scripts/git_guard.sh`：用 `scripts/secret_scan.py` 扫 raw/（包括 .gz 解压后的内容），命中的文件写进 `raw/.gitignore`，只留在本地，不推送；文件内容本身不改，指标计算不受影响。
