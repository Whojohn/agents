# ADMIN 样本组日志（2026-12-11）

## 搜索（GitHub search/repositories, sort=stars, per_page=50, 最多2页；脚本 scripts/admin/collect.py，约每 7 秒 1 次请求）
topic:admin-template(863) / topic:admin-dashboard(7955) / topic:admin-panel(4045) / topic:vue-admin(320) / topic:react-admin(401) / topic:dashboard-templates(783) / `admin template in:name,description`(22574) / `admin in:name stars:>5000`(39) / `element admin in:name,description`(5617) / `antd admin in:name,description`(2040) / `layui admin in:name,description`(479) / topic:admin-ui(424) / topic:admin(4990) / `topic:dashboard stars:>3000`(115) / `admin dashboard template ... stars:>2000`(20) / `vue admin in:name stars:>3000`(20) / `react admin template ... stars:>2000`(8) / `bootstrap admin template ... stars:>2000`(8) / `后台管理 in:name,description stars:>2000`(51) / topic:admin-theme(78)。
去重后 1011 个仓库；star 抓取时间 2026-12-11T02:54Z。
`data/candidates/ADMIN.csv` 收录 star>=2500 的 227 个；其中人工判定为"后台/管理界面模板或同类框架/全栈后台系统"的 100 个构成排名池(candidate_pool_size=100，notes 里 pool_rank)，其余标 excluded(监控/BI/低代码/电商系统/CMS/库/应用等)。star<2500 的未入表(搜索结果里仅有的少量项也未验证)。
注意：搜索最多取每查询前 100 条，高 star 但不在这些查询前 100 的仓库可能漏掉，是已知局限。

## 验证方法
curl(-L, UA=Mozilla) + Playwright headless Chromium(scripts/admin/probe.js: 打开、等 4s、统计 nav/菜单/密码框/验证码元素、截图；有 pre_steps 则执行后再检测)。每个 demo 加载 2–4 次(含查看登录表单的 inputs.js/dbg.js)，站点间隔数秒；只读，未提交业务表单，未注册账号。
所有入选站点的 pre_steps(含无 pre_steps 的)均实测进入主界面。

## 入选(10)  pool 排名 / star
1 vue-element-admin 90061 (pre_steps: 点登录，预填 admin/111111)
2 AdminLTE 45722 (无登录；用 v4 demo，v3 也可用)
3 tabler 42232 (无登录)
5 ant-design-pro 39023 (无登录，preview.pro.ant.design)
8 filament 32699 (框架；登录页预填公开 demo 账号，pre_steps 点登录)
9 react-admin 27019 (框架；Hint demo/demo，pre_steps 填写+登录)
10 ngx-admin 25658 (demo 为主题选择页，pre_steps 点 Light 主题卡；注意直链 /pages/dashboard 服务端返回 404 后被 SPA 重定向)
13 gentelella 21596 (无登录，preview.colorlib.com；该主机非 GitHub，属第三方预览站)
15 vue-admin-template 20330 (与 vue-element-admin 同作者同系列；预填 admin/111111)
17 vue-manage-system 19563 (无登录)
附注：vue-element-admin / vue-admin-template 页面含 Carbon 广告脚本，动态内容可能影响 DOM 稳定性测量。

## 剔除（排名高于第10个入选者的）
- 4 ruoyi-vue-pro 40928：全栈 Java 后端系统；README demo 域名实测跳到博客，无可用 admin 界面。
- 6 refine 36131：框架，README 无独立 demo 链接，未实测。
- 7 vue-vben-admin 33928：登录页有滑块验证码，剔除(未绕过)。
- 11 gin-vue-admin 25168：图片验证码。
- 12 eladmin 21879：图片验证码。
- 14 vue-pure-admin 20793：登录有验证码输入框。
- 16 yudao-cloud 19884：同 ruoyi-vue-pro 系列，未单独测，随其结论。
- 未进池(非模板)：mall(85k，电商系统，非模板)、netdata/grafana/metabase/strapi/appsmith/redash/nocobase 等(监控/BI/CMS/低代码平台本体)。
- 18+ (vue-admin-better 等)：已凑满10个，未验证(ADMIN.csv 标 not_tested)。

## 用户举例
- Ant Design Pro：池内第5，入选。
- vue-element-admin：第1，入选。
- vue-vben-admin：第7，未入选(滑块验证码)。
- AdminLTE：第2，入选。
- layui 系：最高为 layuimini(4209 star)，池内第59，未验证未入选(排名在10名之外)。官方 layuiAdmin 不是公开 GitHub 开源仓库(搜到的是同名拷贝，star<1000)。
- 另：vue-admin-template(同作者系列)排15，入选。

## 备注/局限
- 排名池由我按 README/描述人工判定，边界(框架类 filament/react-admin/refine 算入，服务端框架如 rails_admin/activeadmin 也算入但排名靠后)有主观性。
- ngx-admin 的 pre_steps 是"选主题"而非登录，使用 selector nb-card:nth-of-type(3)。
- 最后一轮没有对全部10站再整体复跑(避免超过每站加载次数上限)，用的是逐站实测结果。
