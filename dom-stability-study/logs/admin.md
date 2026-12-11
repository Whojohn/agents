# ADMIN 样本组日志（2026-12-11）

## 搜索（GitHub search/repositories, sort=stars, per_page=50, 最多2页；脚本 scripts/admin/collect.py，约每 7 秒 1 次请求）
topic:admin-template(863) / topic:admin-dashboard(7955) / topic:admin-panel(4045) / topic:vue-admin(320) / topic:react-admin(401) / topic:dashboard-templates(783) / `admin template in:name,description`(22574) / `admin in:name stars:>5000`(39) / `element admin in:name,description`(5617) / `antd admin in:name,description`(2040) / `layui admin in:name,description`(479) / topic:admin-ui(424) / topic:admin(4990) / `topic:dashboard stars:>3000`(115) / `admin dashboard template ... stars:>2000`(20) / `vue admin in:name stars:>3000`(20) / `react admin template ... stars:>2000`(8) / `bootstrap admin template ... stars:>2000`(8) / `后台管理 in:name,description stars:>2000`(51) / topic:admin-theme(78)。
去重后 1011 个仓库；star 抓取时间 2026-12-11T02:54Z。
`data/candidates/ADMIN.csv` 收录 star>=2500 的 227 个；其中人工判定为"后台/管理界面模板或同类框架/全栈后台系统"的 100 个构成排名池(candidate_pool_size=100，notes 里 pool_rank)，其余标 excluded(监控/BI/低代码/电商系统/CMS/库/应用等)。star<2500 的未入表(搜索结果里仅有的少量项也未验证)。
注意：搜索最多取每查询前 100 条，高 star 但不在这些查询前 100 的仓库可能漏掉，是已知局限。

## 验证方法
curl(-L, UA=Mozilla) + Playwright headless Chromium(scripts/admin/probe.js: 打开、等 4s、统计 nav/菜单/密码框/验证码元素、截图；有 pre_steps 则执行后再检测)。每个 demo 加载 2–4 次(含查看登录表单的 inputs.js/dbg.js)，站点间隔数秒；只读，未提交业务表单，未注册账号。
所有入选站点的 pre_steps(含无 pre_steps 的)均实测进入主界面。

## 入选(10，补测后更新：refine 入选，vue-manage-system 挤出)  pool 排名 / star
1 vue-element-admin 90061 (pre_steps: 点登录，预填 admin/111111)
2 AdminLTE 45722 (无登录；用 v4 demo，v3 也可用)
3 tabler 42232 (无登录)
5 ant-design-pro 39023 (无登录，preview.pro.ant.design)
6 refine 36131 (补测后纳入；官方示例 https://example.admin.refine.dev/ ，Finefoods 应用，无需登录直接进 Dashboard；页内 Google Maps 报 BillingNotEnabled，不影响导航)
8 filament 32699 (框架；登录页预填公开 demo 账号，pre_steps 点登录)
9 react-admin 27019 (框架；Hint demo/demo，pre_steps 填写+登录)
10 ngx-admin 25658 (demo 为主题选择页，pre_steps 点 Light 主题卡；注意直链 /pages/dashboard 服务端返回 404 后被 SPA 重定向)
13 gentelella 21596 (无登录，preview.colorlib.com；该主机非 GitHub，属第三方预览站)
15 vue-admin-template 20330 (与 vue-element-admin 同作者同系列；预填 admin/111111)
附注：vue-element-admin / vue-admin-template 页面含 Carbon 广告脚本，动态内容可能影响 DOM 稳定性测量。

## 剔除（排名高于第10个入选者的）
- 4 ruoyi-vue-pro 40928：全栈 Java 系统；初版误测旧域名，复核用 README 的 dashboard-vue3.yudao.iocoder.cn：预填 admin/admin123，但点登录后要求扫码关注公众号取验证，需真实账号，剔除。
- (已更正) refine 初版被误剔，补测后可用，已入选。
- 7 vue-vben-admin 33928：登录页有滑块验证码，剔除(未绕过)。
- 11 gin-vue-admin 25168：图片验证码。
- 12 eladmin 21879：图片验证码。
- 14 vue-pure-admin 20793：登录有验证码输入框。
- 16 yudao-cloud 19884：补测，README demo 为 dashboard-vue3 / dashboard-vben / dashboard .yudao.iocoder.cn；vue3 版同上需扫码验证，dashboard 版需账号密码或短信验证码且无预填，均剔除。
- 未进池(非模板)：mall(85k，电商系统，非模板)、netdata/grafana/metabase/strapi/appsmith/redash/nocobase 等(监控/BI/CMS/低代码平台本体)。
- 17 vue-manage-system 19563：demo 可用(无需登录)，但补测 refine 后落在前10之外，未入选(ADMIN.csv 状态 ok_not_selected)。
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

## 口径(补充)
「框架自带的官方 demo 算 admin 模板」：react-admin、filament、refine 都按此口径进入池并按 star 参与排名；只要官方提供公开示例应用且可不绕过验证码进入主界面即合格。服务端框架(rails_admin、activeadmin 等)同口径入池但排名靠后。

## 整体复跑(scripts/admin/replay.js，每站一次，站间隔4s，2026-12-11)
全部 10 站执行 url + pre_steps 后均进入主界面(无密码框、有导航/菜单)：vue-element-admin→#/dashboard，adminlte，tabler，ant-design-pro→/dashboard/analysis，refine→Dashboard，filament→/，ngx-admin→/pages/dashboard?theme=default，gentelella，vue-admin-template→#/dashboard 均 PASS。
react-admin 脚本启发式(nav 选择器)判 FAIL，但实际 URL 为 #/，页面文本含 Dashboard/Sales/Orders/Catalog 等侧边菜单，人工判定 PASS(MUI 抽屉无 nav 标签)。
