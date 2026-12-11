# sites-B2 选站日志（less / bootstrap / stylus / @vanilla-extract/css / jss）

日期 2026-12-11，seed 20261211。官网检查均 ok=true（getbootstrap.com、lesscss.org、stylus-lang.com、vanilla-extract.style、cssinjs.org；cssinjs.org 重定向到 `?v=v10.10.1`）。

## 候选来源说明

- bootstrap：Bootstrap Expo（https://expo.getbootstrap.com/ 第 1–7 页，官方 showcase），共 70 个站点，池=70。
- less / stylus / @vanilla-extract/css / jss：这些项目没有官方 showcase/who's-using 页（已查官网与 README）；BuiltWith/Wappalyzer 页面不提供可用列表（BuiltWith 各技术页返回同一页，StackShare 429）。故用兜底来源③：`gh api -X GET search/code` 搜 package.json（less-loader / stylus-loader / @vanilla-extract/css / react-jss，均加 "homepage" 变体，各 3 页×100 条，vanilla-extract 另加 2 页），下载 package.json 原文，要求依赖含目标包且 homepage 为 http(s) 线上地址。jss 的依赖集合含 jss、react-jss、@material-ui/core（MUI v4 底层为 JSS）。
- 机械过滤（不涉及人工挑选）：丢弃 homepage 为 github.com / *.github.io / *.gitlab.io / codesandbox / npmjs / localhost / 非法 URL 的项，同域名去重。
- 偏差：repos API 不可用，无法取 star，故候选未按 star 排序，只是代码搜索返回的命中；候选多为小型项目，真正的「生产站」比例偏低，抽样仍严格按 seeded 顺序。
- 池大小：bootstrap 70、less 28、stylus 19、@vanilla-extract/css 42、jss 40。

## 资格检查

工具返回 502/ERR_TUNNEL_CONNECTION_FAILED 的站（curl 经代理也是 502）记为不可达。口径补充：组件库/UI 库/其他库的文档站一律 library_docs_site。原始检查输出在 logs/checks/<tech>.jsonl。

### bootstrap

| draw | url | eligible | reject_reason |
|---|---|---|---|
| 1 | https://www.washington.edu | yes |  |
| 2 | https://www.taskade.com | no | 人工复核：脚本判 ok，但页面渲染为 "Something Went Wrong / technical difficulties" 错误页（text_len=205, links=1, title 空），主要界面不可见 |
| 3 | https://www.winshipwealth.com | no | http_404 |
| 4 | https://www.racefurniture.com.au | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://www.racefurniture.com.au/ |
| 5 | https://blocsapp.com | yes |  |

其余 draw 未检查（已收满 2 个）。

### less

| draw | url | eligible | reject_reason |
|---|---|---|---|
| 1 | https://geoffzhu.cn/vue-xlsx-table | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://geoffzhu.cn/vue-xlsx-table |
| 2 | https://vue.zuoyan.space | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://vue.zuoyan.space/ |
| 3 | https://framework7.io/vue | no | library_docs_site (Framework7 Vue 组件库文档站；脚本判 ok，人工复核) |
| 4 | https://commons.wikimedia.org/wiki/User:Jack_who_built_the_house/Convenient_Discussions | no | http_429 |
| 5 | https://gethue.com | yes |  |
| 6 | https://www.elastic.co/products/kibana | yes |  |

其余 draw 未检查（已收满 2 个）。

### stylus

| draw | url | eligible | reject_reason |
|---|---|---|---|
| 1 | https://antrumengineering.com | no | 人工复核：脚本判 ok，但页面为主机商 Suspended Site 停放页（suspendedpage.cgi） |
| 2 | https://google.com | no | 人工复核：脚本判 ok，但该仓库(pelletiermaxime/MaxMiner) homepage 字段仅是占位 google.com，并非该项目的线上站点（non_project_site） |
| 3 | https://quilljs.com | no | library_docs_site (Quill 富文本编辑器库的官网/文档站；脚本判 ok，人工复核) |
| 4 | https://june000.gitee.io/lemon-im | no | http_404;almost_empty_page |
| 5 | https://quasar.dev | no | library_docs_site (Quasar UI 框架文档站；脚本判 ok，人工复核) |
| 6 | https://vuep.run | no | library_docs_site (vuep.run 为 Vue 组件库 vuep 的文档/演示站；人工复核) |
| 7 | https://www.ironick.com.au | no | http_502;almost_empty_page |
| 8 | https://pelletjs.com | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://pelletjs.com/ |
| 9 | https://morioh.com/p/2a1c9c34024b | no | 人工复核：脚本判 ok，但重定向到根域并显示博彩垃圾内容(Best Fast Payout Casinos)，域名已被挪用，不是原站点 |
| 10 | https://laue.js.org | no | library_docs_site (Laue 图表组件库文档站；人工复核) |
| 11 | https://iamreetesh.com/lextrix | yes |  |
| 12 | https://ambianic.ai | yes |  |

其余 draw 未检查（已收满 2 个）。

### @vanilla-extract/css

| draw | url | eligible | reject_reason |
|---|---|---|---|
| 1 | https://lobehub.com | yes |  |
| 2 | https://form0.dev | no | library_docs_site (form0 开源表单库生态站点，仓库 paqu-io/form0-react 的库官网；人工复核) |
| 3 | https://apps.psychollama.io | yes |  |

其余 draw 未检查（已收满 2 个）。

### jss

| draw | url | eligible | reject_reason |
|---|---|---|---|
| 1 | https://arkhamjs.io | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://arkhamjs.io/ |
| 2 | https://elevate-ui.com | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://elevate-ui.com/ |
| 3 | https://konjure.org | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://konjure.org/ |
| 4 | https://moviecast.io | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://moviecast.io/ |
| 5 | https://www.deeppanchal.com | no | almost_empty_page |
| 6 | https://urbanheat.app | yes |  |
| 7 | https://akirautio.com | no | almost_empty_page |
| 8 | https://dnxt.app | no | load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://dnxt.app/ |
| 9 | https://deepintr.js.org | yes |  |

其余 draw 未检查（已收满 2 个）。

## 备注
- bootstrap draw 2 taskade.com：脚本判 ok（text_len=205），人工复核页面为错误页，剔除。
- stylus draw 11 iamreetesh.com/lextrix 是个人站上的编辑器项目页（非 UI 组件库文档站），按规则保留，但边缘；第 3 步若不合适可替换为后续 draw。
- stylus 最终只有 19 个候选，是 homepage 过滤后能找到的全部。
- less/stylus 是预处理器，编译后运行时看不出，照实选站。
- jss 为边界组（rank=11）。
- check_site 对 jss draw 5、7 判 almost_empty_page（SPA 渲染极少文本），未覆盖。
