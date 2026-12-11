# 第 2 步选站日志：C 组（UI 组件库）part 1（2026-12-11）

适用技术：@radix-ui/react-dialog、@base-ui/react、@mui/material、@headlessui/react、react-aria-components、@kobalte/core。
产出：data/candidates/<tech>.csv + .order.csv、data/sites_C1.csv。抽样脚本 scripts/sample_sites.py（seed 20261211）；资格 scripts/check_site.cjs，间隔 4 s。

## 候选池构建规则
- 官方 showcase：只有 MUI 有（mui.com/material-ui/discover-more/showcase/，15 站全部入池，含登录页 pro.housecallpro.com）。Radix、Base UI、Headless UI、React Aria、Kobalte 官网均无 showcase / who's using 页（已抓取首页/文档页确认）。
- Radix（代表 shadcn/ui）：awesome 列表 birobirobiro/awesome-shadcn-ui README 的 "Websites and Portfolios"、"Platforms" 两节中所有线上站点链接（github.com 仓库链接排除），同一网站去重，池 29。
- 其余四个库（优先级③）：GitHub 仓库搜索（search/repositories，按 star 排序，共约 12 次查询）→ 读取仓库根 package.json（raw.githubusercontent，main/master）确认依赖该包（@base-ui/react 或旧名 @base-ui-components/react；@headlessui/react；react-aria-components；@kobalte/core）→ 取 homepage 字段为线上网站的仓库（排除 github.com、npmjs.com、codesandbox、浏览器商店/VS Code 市场页）。池：headlessui 120、base-ui 52、react-aria 31、kobalte 21。依赖的 api.github.com/dependents 页面返回 403，未使用。
- 按协调者补充口径：不预先剔除组件库文档站/模板，保持池与顺序不变，抽到后按 library_docs_site 在资格检查阶段剔除。
- 局限：只扫根 package.json，monorepo 子目录依赖的项目未覆盖；搜索词为关键词，非穷尽。

## 结果（draw 顺序，y=合格 n=剔除）
### @radix-ui/react-dialog（池 29，source: awesome-shadcn-ui）
1 birobirobiro.dev y；2 vercel-status-tracker.vercel.app n login_wall；3 chanhdai.com y。入选 draw 1、3。（4-6 为额外预检：chat.brodin.dev ok、mailmop.com ok、win11.oimmi.com login_wall/almost_empty，未使用）
官网：https://www.radix-ui.com/primitives（Radix Primitives 文档站，代表 Radix 与 shadcn/ui）。
### @base-ui/react（池 52）
1 fluidfunctionalism.com n library_docs_site（组件库文档站，人工复核）；2 neobrutalui.live n library_docs_site；3 cove.mugnavo.com n template_demo（TanStack Start 模板演示）；4 vanguard-os-ui.vercel.app n library_docs_site；5 bm.md y；6 base-themes.bangwu.me n library_docs_site；7 audiocn.dev n library_docs_site；8 marcospaulov.vercel.app y（个人作品集）。入选 5、8。
官网：https://base-ui.com
### @mui/material（池 15，source: MUI 官方 showcase）
1 fanspo.com n http_403 + Cloudflare challenge；2 comet.com/site y；3 codementor.io y。入选 2、3。官网：https://mui.com/material-ui/
### @headlessui/react（池 120）
1 nextjs-tailwindcss-boilerplate-teal.vercel.app n http_404；2 hotel-booking-ui-2.vercel.app n http_402 Deployment Paused；3 usepaperclip.vercel.app n almost_empty_page；4 shoopa.vercel.app y；5 kiwiprice.xyz y。入选 4、5。（6 为额外预检 http_404，未使用）官网：https://headlessui.com
### react-aria-components（池 31）
1 juanca.github.io/react-aria-components n library_docs_site；2 ui.twiceware.cloud n library_docs_site；3 react-app-rifandani.vercel.app n http_404；4 stratikui.com n load_error（ERR_TUNNEL_CONNECTION_FAILED，代理未放行/不可达，未绕过）；5 harbor-ui.vercel.app n http_404；6 template.vhsdev.workers.dev n almost_empty_page（模板）；7 login-v2-nu.vercel.app n login_wall；8 weepwood.github.io/boardui-next n library_docs_site；9 github-lite.pages.dev n login_wall（GitHub 登录页）；10 vladyslav005.github.io y（Lambda 类型检查器，个人工具站）；11 boardui.com n library_docs_site；12 untitledui.com/react n library_docs_site；13 vantu-ui.vercel.app n library_docs_site；14 pro-ui.pages.dev n library_docs_site；15 pjborowiecki.com y。入选 10、15。（16 oui.mw10013.workers.dev 已预检为库文档，未使用）
官网：https://react-aria.adobe.com（首页指向的新文档站；旧 react-spectrum.adobe.com/react-aria 仍可访问）。
### @kobalte/core（池 21）
1 chat.ruina.team (ChatYX) y；2 solid-app-rifandani.vercel.app n http_404；3 featherdoc.dev n login_wall；4 stormgateworld.com n load_error（ERR_TUNNEL_CONNECTION_FAILED）；5 solid-ui-neobrutalism.vercel.app n library_docs_site；6 mini-diarium.com n rename_notice_page（第3步测量后复核发现：仅为改名通知页，原判 y 作废）；7 hyphatech.github.io/solidtype n library_docs_site；8 shadcn-admin-solid.pages.dev n template_demo；9 drive.cattolabs.com n http_502/almost_empty_page；10 openbot.run y（人工查看为真实产品落地页）。入选 1、10（prod-2 由 draw6 替换为 draw10）。官网：https://kobalte.dev（重定向到 /docs/core/overview/introduction）。

## 注意
- 资格脚本 text_len 偏小的入选站（birobirobiro.dev 957、shoopa.vercel.app 440、vladyslav005.github.io 171）为脚本判 ok 的小站，页面本身内容少；第 3 步以运行时检测为准。
- 站点是否真的使用对应库未筛选（按约定）。
- GitHub 搜索 API 调用约 12 次，分散在多分钟内。
