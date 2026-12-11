# 选站日志 C2（antd / @mantine/core / @headlessui/vue / reka-ui / @angular/material）

日期 2026-12-11，种子 20261211。资格检查：`node scripts/check_site.cjs`，同技术内站点间隔 4 秒。官网均检查通过（ok=true，HTTP 200）。

说明：`load_error ERR_TUNNEL_CONNECTION_FAILED` 表示本环境的代理拒绝连接该主机（curl 亦为 000），不是站点本身判定，记为 unreachable_via_agent_proxy 并跳过，不绕过。headlessui.com 官网同时是 React 与 Vue 版文档（框架切换），@headlessui/react 与 @headlessui/vue 共用此域名。
协调员补充口径：组件库/设计系统文档站一律 library_docs_site 不合格；reka-ui 的 draw 1（ui3.nuxt.dev，Nuxt UI 文档）据此剔除，其余已选站不属此类。

## antd
- 候选来源：ant.design/docs/resources 与 awesome-ant-design（Applications 仅 3 个 GitHub 仓库）均无线上案例列表；改用 GitHub 搜索 topic:antd / topic:ant-design topic:react 按 star 排序，取仓库 homepage 字段为线上产品站的。事先排除：库文档站、admin 模板 demo、*.github.io。
- 候选池大小：22（data/candidates/antd.csv，顺序文件 antd.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://www.fashop.cn: eligible=yes, status=200, text_len=463
  - draw 2 https://sqlfather.yupi.icu: eligible=yes, status=200, text_len=280
  - draw 3 https://tonzhon.whamon.com: eligible=no, status=None, text_len=0, unreachable_via_agent_proxy: ERR_TUNNEL_CONNECTION_FAILED (curl also HTTP 000 for some); not reachable from this environment
  - draw 4 https://www.panyunyi.cn: eligible=no, status=502, text_len=23, http_502;almost_empty_page
- 选中：draw 1 https://www.fashop.cn、draw 2 https://sqlfather.yupi.icu

## @mantine/core
- 候选来源：mantine.dev 无 showcase 页；用 GitHub 搜索 topic:mantine 按 star 排序，取 homepage 为线上产品站的（排除库文档、模板、github.io）。
- 候选池大小：21（data/candidates/mantine_core.csv，顺序文件 mantine_core.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://retire.run: eligible=no, status=200, text_len=181, parked_domain（第3步测量后复核发现；check_site.cjs 误判 ok）
  - draw 2 https://arcada.nicoleta.cc: eligible=yes, status=200, text_len=137
  - draw 3 https://stars.ensemble.moe: eligible=yes, status=200, text_len=1999（替换 draw1；渲染文本人工复核为真实站点 MakoTools）
  - draw 4 https://progeny.odin-matthias.de: eligible=yes, status=200, text_len=1706, not_taken: checked in batch, 2 already selected
- 选中：draw 2 https://arcada.nicoleta.cc、draw 3 https://stars.ensemble.moe（原 draw 1 retire.run 因停放域名替换）

## @headlessui/vue
- 候选来源：headlessui.com 无 showcase；GitHub dependents 页 403；用 GitHub 搜索 topic:headlessui + vue/vue3/vuejs/nuxt 与 "@headlessui/vue" in:readme，取 homepage 为线上站的。池质量偏低（多为个人项目），照实记录。
- 候选池大小：20（data/candidates/headlessui_vue.csv，顺序文件 headlessui_vue.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://itinereasy.vercel.app: eligible=no, status=404, text_len=179, http_404
  - draw 2 https://debuglab.vercel.app: eligible=no, status=200, text_len=245, login_wall
  - draw 3 https://incandescent-semifreddo-2bce95.netlify.app: eligible=no, status=404, text_len=256, http_404
  - draw 4 https://aogcommunity.org: eligible=no, status=None, text_len=0, unreachable_via_agent_proxy: ERR_TUNNEL_CONNECTION_FAILED (curl also HTTP 000 for some); not reachable from this environment
  - draw 5 https://epicgames-hd21.netlify.app: eligible=yes, status=200, text_len=4742
  - draw 6 https://board.hazadus.ru: eligible=no, status=None, text_len=0, unreachable_via_agent_proxy: ERR_TUNNEL_CONNECTION_FAILED (curl also HTTP 000 for some); not reachable from this environment
  - draw 7 https://theheavyshop.vercel.app: eligible=yes, status=200, text_len=1558
  - draw 8 https://vue-github-finder-sigma.vercel.app: eligible=yes, status=200, text_len=929, not_taken: checked in batch, 2 already selected
- 选中：draw 5 https://epicgames-hd21.netlify.app、draw 7 https://theheavyshop.vercel.app

## reka-ui
- 候选来源：官方 showcase https://reka-ui.com/showcase 的全部外链站点（20 个；knovum 为 GitHub 仓库不计入）。
- 候选池大小：20（data/candidates/reka-ui.csv，顺序文件 reka-ui.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://ui3.nuxt.dev: eligible=no, status=200, text_len=2855, library_docs_site (Nuxt UI docs; other library's docs site, per coordinator rule)
  - draw 2 https://javascriptquiz.com: eligible=yes, status=200, text_len=1044
  - draw 3 https://articlebanner.com: eligible=yes, status=200, text_len=3286
  - draw 4 https://map.nimiq.com: eligible=no, status=None, text_len=0, unreachable_via_agent_proxy: ERR_TUNNEL_CONNECTION_FAILED (curl also HTTP 000 for some); not reachable from this environment
- 选中：draw 2 https://javascriptquiz.com、draw 3 https://articlebanner.com

## @angular/material
- 候选来源：无官方 showcase；用 GitHub 搜索 topic:angular-material（2 页）按 star 排序，取 homepage 为线上产品站的（排除库文档、starter 模板、github.io）。边界组 rank=11。
- 候选池大小：20（data/candidates/angular_material.csv，顺序文件 angular_material.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://currencyexchange.work: eligible=yes, status=200, text_len=113
  - draw 2 https://next.slackmap.com: eligible=no, status=None, text_len=0, unreachable_via_agent_proxy: ERR_TUNNEL_CONNECTION_FAILED (curl also HTTP 000 for some); not reachable from this environment
  - draw 3 https://hamidihamza.com/angular-forum: eligible=yes, status=200, text_len=5359
  - draw 4 https://dockip.herokuapp.com: eligible=no, status=404, text_len=0, http_404;almost_empty_page
- 选中：draw 1 https://currencyexchange.work、draw 3 https://hamidihamza.com/angular-forum

## 备注
- 未使用的 draw 在 order.csv 中 eligible 留空；少数在批量检查中多查了几个（标 not_taken），不影响选中结果（按 draw 顺序取前 2 个合格）。
- 生产站候选是否真用了该技术未做核验，按约定留给第 3 步运行时检测。
