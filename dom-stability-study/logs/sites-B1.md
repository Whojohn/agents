# sites-B1 选站日志（类别 B：tailwindcss / styled-jsx / sass / @emotion/react / goober / styled-components）
日期 2026-12-11；种子 20261211；检查用 `node scripts/check_site.cjs`，每站间隔 5 秒；官网均已检查 ok。

## 候选来源与池构建说明
- tailwindcss：tailwindcss.com/showcase（页面外链，去掉 tailwindui.com 模板站、go.clerk.com/go.resend.com 跟踪跳转、同站重复）。
- styled-components：styled-components.com/showcase（28 个站，不含页脚 Vercel）。
- @emotion/react：emotion.sh/docs/community「Examples In the Wild」13 个 + emotion 仓库 README「In the Wild」11 个新增（共24，已去重）。
- styled-jsx：无独立官网/showcase；Next.js 官方 showcase（nextjs.org/showcase）7 个客户站 + GitHub `topic:styled-jsx` 有 homepage 的仓库（规则过滤后 13 个）。styled-jsx 是否实际使用未验证。
- sass：sass-lang.com 无 showcase；用 GitHub `topic:sass` 与 `topic:scss` 按 star 排序前100，取有 homepage 的仓库，经描述关键词规则（排除库/框架/模板/主题/工具/文档类，规则见 /tmp 下 build_gh.py 思路：template|starter|framework|librar|theme|plugin|admin|dashboard|demo|clone|docs 等）过滤，去重后 14 个（池 <15，照实记录）。原始搜索 JSON：data/raw_api/search/B1_gh_*.json。
- goober：无 showcase；GitHub `topic:goober` + 搜索 "goober css-in-js"，同样规则过滤，仅 7 个（池 <15，照实记录）。更宽泛的 "goober in:readme" 因 goober 一词歧义（梗词）噪声过大，未采用。
- 过滤规则只看仓库名/描述/homepage 域名（排除 github.com、npm、扩展商店、storybook 等），不看技术栈检测结果。
- 口径补充（协调者）：组件库/设计系统/UI 库文档站一律 library_docs_site 不合格；本组已按此复核，仅 tailwindcss 的 react.email 命中。

## tailwindcss
- 候选池大小：46
- draw 1 https://nationalparks.org：不合格 http_403;challenge_or_captcha；status=403 text_len=265 links=2
- draw 2 https://v0.app：合格；status=200 text_len=2056 links=304
- draw 3 https://react.email：不合格 library_docs_site（react.email 是 React Email 库官网/文档；人工复核；脚本 ok=true）；status=200 text_len=11893 links=24
- draw 4 https://www.tryprofound.com：合格
- 选中 prod-1: draw 2 https://v0.app
- 选中 prod-2: draw 4 https://www.tryprofound.com

## styled-jsx
- 候选池大小：20
- draw 1 https://legacy.youchu.io：合格；status=200 text_len=151 links=6
- draw 2 https://jessereo.com：合格；status=200 text_len=1063 links=13
- 选中 prod-1: draw 1 https://legacy.youchu.io
- 选中 prod-2: draw 2 https://jessereo.com

## sass
- 候选池大小：14
- draw 1 https://short-d.com：不合格 load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://short-d.com/
- draw 2 https://ssh-music.vercel.app：不合格 almost_empty_page；status=200 text_len=46 links=0
- draw 3 https://im.aermin.top/group_chat/ddbffd80-3663-11e9-a580-d119b23ef62e：不合格 http_502;almost_empty_page；status=502 text_len=23 links=0
- draw 4 https://bemuse.ninja：合格；status=200 text_len=903 links=8
- draw 5 https://moosync.app：合格；status=200 text_len=1090 links=19
- 选中 prod-1: draw 4 https://bemuse.ninja
- 选中 prod-2: draw 5 https://moosync.app

## @emotion/react
- 候选池大小：24
- draw 1 https://render.com：合格；status=200 text_len=5764 links=121
- draw 2 https://strelkamag.com：不合格 load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://strelkamag.com/
- draw 3 https://www.rookout.com：合格（最终 URL https://www.dynatrace.com/solutions/observability-for-developers/）；status=200 text_len=4141 links=24
- 选中 prod-1: draw 1 https://render.com
- 选中 prod-2: draw 3 https://www.rookout.com

## goober
- 候选池大小：7
- draw 1 https://www.mit.edu/~puzzle：合格（最终 URL https://puzzles.mit.edu/）；status=200 text_len=2563 links=36
- draw 2 https://cicumikuji.codeful.dev：合格；status=200 text_len=147 links=1
- 选中 prod-1: draw 1 https://www.mit.edu/~puzzle
- 选中 prod-2: draw 2 https://cicumikuji.codeful.dev

## styled-components
- 候选池大小：28
- draw 1 https://patreon.com：不合格 http_403;challenge_or_captcha；status=403 text_len=263 links=2
- draw 2 https://www.firstnews.co.uk：合格；status=200 text_len=10018 links=69
- draw 3 https://www.northropgrumman.com：合格；status=200 text_len=1926 links=49
- 选中 prod-1: draw 2 https://www.firstnews.co.uk
- 选中 prod-2: draw 3 https://www.northropgrumman.com
## 问题汇总
- sass、goober、styled-jsx 的生产站来自 GitHub topic 个人/小型项目，规模和代表性弱于 showcase 来源；goober 池仅 7；sass 池 14。
- 部分被选站极简：cicumikuji.codeful.dev（text_len=147, links=1）、legacy.youchu.io（text_len=151, links=6），脚本判合格，未人工剔除。
- 重定向：rookout.com -> dynatrace.com；mit.edu/~puzzle -> puzzles.mit.edu。
- tailwindcss draw 5 (wander.com) 已检查 ok，但因已收满2个，order.csv 标注 not needed。
- 被剔除原因：patreon/nationalparks.org 为 Cloudflare 403 挑战；strelkamag.com、short-d.com 代理隧道连接失败（ERR_TUNNEL_CONNECTION_FAILED）；ssh-music.vercel.app 页面几乎为空；im.aermin.top 502。
