# sites-A2 选站日志（A 类：solid-js / astro / svelte / lit / @angular/core）

日期 2026-12-11；seed=20261211；资格检查 `node scripts/check_site.cjs`，每次检查间隔 4 秒；五个技术并行（站点互不相同）。


## solid-js
- 候选来源：GitHub solidjs-community/made-in-solid（Solid 社区官方 "Made in Solid" 作品集，projects.json，git clone 取得；solidjs.com 本身没有 showcase 页）。优先级①（官方社区案例列表）。
- 候选池大小：56（文件 data/candidates/solid-js.csv，顺序文件 solid-js.order.csv）
- 官方站资格检查：https://www.solidjs.com/ ok=true
- 按 draw 顺序检查：
  - draw 1 https://play.krestianstvo.org → status=200 ok=True reasons=[] text_len=2561 links=40 【选中】
  - draw 2 https://chikn.world → status=502 ok=False reasons=['http_502', 'almost_empty_page'] text_len=23 links=0 【剔除】
  - draw 3 https://coinfactory.dk → status=200 ok=True reasons=[] text_len=995 links=12 【选中】

## astro
- 候选来源：https://astro.build/showcase/ （官方 showcase 页，抓取页面中的外链，去掉 Astro 自家 docs/play/shop/astro.new）。优先级①。
- 候选池大小：30（文件 data/candidates/astro.csv，顺序文件 astro.order.csv）
- 官方站资格检查：https://astro.build/ ok=true
- 按 draw 顺序检查：
  - draw 1 https://www.porsche.com → status=200 ok=True reasons=[] text_len=1478 links=8 【选中】
  - draw 2 https://developers.cloudflare.com → status=200 ok=True reasons=[] text_len=9631 links=311 【选中】

## svelte
- 候选来源：优先级① svelte.dev 首页 "used by companies you’ve heard of" 10 家公司 logo（源码 Companies.svelte；只有 logo 无链接，URL 由本 agent 按公司名映射为公司首页，已在 notes 标注）；不足 15，补 优先级③：GitHub search topic:sveltekit 按 star 降序，取 homepage 为产品/应用站点的仓库（排除库、文档、模板、CLI，由本 agent 按描述判断）取 10 个。sveltesociety.dev 与 awesome-svelte 无生产站案例列表，svelte.dev/showcase 已 404。
- 候选池大小：20（文件 data/candidates/svelte.csv，顺序文件 svelte.order.csv）
- 官方站资格检查：https://svelte.dev/ ok=true
- 按 draw 顺序检查：
  - draw 1 https://immich.app → status=200 ok=True reasons=[] text_len=1366 links=46 【选中】
  - draw 2 https://freehire.me → status=200 ok=True reasons=[] text_len=3441 links=122 【选中】

## lit
- 候选来源：优先级① lit.dev 首页 "who is using Lit" 链接（6 个非 GitHub 站点，均为 Lit 系组件库/设计系统站；另 5 个链接指向 GitHub 仓库，不是线上站点，未收）；不足，补 优先级③：GitHub search topic:lit、topic:lit-element 按 star 降序，取 homepage 为产品站点的仓库 9 个（排除库文档/模板）。awesome-lit 以库、设计系统为主，无生产站清单。
- 候选池大小：15（文件 data/candidates/lit.csv，顺序文件 lit.order.csv）
- 官方站资格检查：https://lit.dev/ ok=true
- 按 draw 顺序检查：
  - draw 1 https://shoelace.style → check_site ok=true，但按规则复核为 library_docs_site（组件库文档站）【剔除】
  - draw 2 https://lion.js.org → check_site ok=true，但复核为 library_docs_site【剔除】

## @angular/core
- 候选来源：https://madewithangular.com/ （社区 "Made with Angular" 展示站，源 github madewithangular/madewithangular.github.io 的 sites.json，70 条，2026-12-01 更新）。优先级②；angular.dev 无 showcase 页（/showcase 渲染为 404 壳页）。
- 候选池大小：70（文件 data/candidates/angular_core.csv，顺序文件 angular_core.order.csv）
- 官方站资格检查：https://angular.dev/ ok=true
- 按 draw 顺序检查：
  - draw 1 https://login.solarcity.com/account/SignIn → status=200 ok=False reasons=['login_wall'] text_len=119 links=7 【剔除】
  - draw 2 https://ttp.cbp.dhs.gov → status=200 ok=True reasons=[] text_len=3763 links=76 【选中】
  - draw 3 https://www.gettyimages.com → status=403 ok=False reasons=['http_403', 'challenge_or_captcha'] text_len=692 links=1 【剔除】
  - draw 4 https://developer.db.com → status=200 ok=True reasons=[] text_len=7005 links=27 【选中】

## 复核更新（coordinator 指示）
- lit：按「不是其他库的文档站冒充生产站」复核，draw1 shoelace.style、draw2 lion.js.org 判 library_docs_site 剔除；不改池、不改顺序，继续检查：draw3 www.grampsweb.org ok（text_len=1519, links=23）【选中】；draw4 developer.mozilla.org ok（text_len=4656, links=153）【选中】。池中 auro.alaskaair.com、core.clarity.design、opensource.adobe.com/spectrum-web-components、hilla.dev 同属此类，未被抽到，未检查。
- 其余 4 个技术已选生产站复核：play.krestianstvo.org、coinfactory.dk、www.porsche.com、developers.cloudflare.com（Cloudflare 产品文档，非其他前端库文档）、immich.app、freehire.me、ttp.cbp.dhs.gov、developer.db.com 均合格，无变动。

## 备注与问题
- official 行的 source 与 url 相同（官网）。
- 候选清单已按规范化 URL 去重并字典序排序（URL 去掉末尾 /、查询串、锚点）；跨站同域不同子域（如 cloudflare.com 与 developers.cloudflare.com，netlify.com 与 docs.netlify.com）按不同站点保留。
- 剔除记录：solid-js draw 2 chikn.world 返回 HTTP 502；@angular/core draw 1 login.solarcity.com 登录页（login_wall）、draw 3 www.gettyimages.com 403 反爬（challenge）。未做绕过。
- 脚本通过但页面较薄的站点（astro draw1 www.porsche.com text_len=1478 links=8；lit draw2 lion.js.org text_len=947 links=8）未人工复核剔除，按 check_site 结果收下。
- svelte 的 10 个公司 URL 是 agent 按 logo 名映射的首页（svelte.dev 源码只有 logo）；svelte draw 1 immich.app 是 Immich 项目官网（非应用本身）。
- lit 池大小只有 15，且前部为 Lit 系组件库站点（shoelace.style、lion.js.org），属 lit.dev 官方首页列出的使用者；技术栈以第 3 步运行时检测为准。
- GitHub search 调用共 5 次（awesome-solid、made-in-solid、topic:sveltekit、topic:lit、topic:lit-element），未超每分钟 5 次；其余用 git clone / curl。raw.githubusercontent.com 对部分仓库 404，改用 git clone 成功。
- angular.dev 无 showcase 页；Angular 候选来自社区 madewithangular.com（非官方）。
