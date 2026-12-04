# 感知层实测（不用 LLM）：每种页面表示能看到多少元素

日期 2026-12-04。靶子是 http://127.0.0.1:9530/vue-element-admin/，登录方式为设置 Cookie `Admin-Token=admin-token`。

## 脚本与命令
- 主脚本：`~/bench/scripts/C/perception/run.cjs`
- 侧栏与下拉框的 DOM 盘点脚本：`~/bench/scripts/C/explore_dom.cjs`，输出在 `~/bench/scripts/C/explore_dom.out.txt`
- 运行命令：`cd /tmp/claude-0/s/383035916560/scratchpad && node ~/bench/scripts/C/perception/run.cjs > ~/bench/scripts/C/perception/run.log 2>&1`。退出码 0，耗时 20.1 秒（`time` 的 real 值）
- 原始输出：`~/bench/scripts/C/perception/out/`，副本在本目录 `raw/perception/`。其中 result.json 是汇总；pw-*.yml、ab-*.txt、cdm-*.txt 是三种表示的原文

## 环境
- Chrome for Testing 158.0.8127.88，无头模式（/opt/pw-browsers/chromium-1243），视口 1280×800
- Chrome 用 `launchPersistentContext` 启动，并加 `--remote-debugging-port=9333`，四种工具连的是同一个页面

## 被测表示（4 种，全部不需要 LLM）
| 简称 | 方案与版本 | 怎么调用 |
|---|---|---|
| pw | Playwright MCP 的快照 | playwright 1.63.0 的 `page.ariaSnapshot({mode:'ai'})`。这和 MCP backend 的调用一致（playwright-core/src/tools/backend/tab.ts 第 514–516 行），但 @playwright/mcp 0.0.86 实际用的是 1.66.0-alpha，两者版本不同 |
| ab | agent-browser 0.45.0 | 先 `agent-browser --session perc connect 9333`，再 `snapshot -i -u`（只看可交互元素，带 URL） |
| cdm | chrome-devtools-mcp 1.15.0 | 用 MCP SDK 走 stdio 启动真实服务：`--browserUrl http://127.0.0.1:9333 --no-usage-statistics --no-performance-crux`；先 `list_pages`，再 `take_snapshot {pageId}` |
| pa | page-agent 的感知层 | 把 `packages/page-controller/src/dom/dom_tree/index.js`（commit d8dd334）原样注入页面，参数照 `dom/index.ts` 第 77–87 行（viewportExpansion −1），只关闭高亮 |

## 计分口径
- **菜单**：标准答案中菜单可见的路由共 49 条（gt.json 中 hidden=0）。只有当表示里存在一个“带可操作句柄（ref / uid / index）的链接”，并且它的 href 指向该路由时，才算看到
  - pw 和 pa：把 ref / index 还原成 DOM 元素，取它最近的、位于 `.sidebar-container` 内的 `<a>` 的 href
  - ab 和 cdm：从输出文本里解析带 ref / uid 的 link 行中的 url
- **嵌套**：上述 49 条里以 `/nested/` 开头的 5 条
- **子菜单标题**：`.el-submenu__title` 的文字在表示里以带句柄的节点出现
- **下拉选项**：在 `#/table/complex-table` 的筛选栏点开第 2 个 el-select（placeholder 为 “Type”）。DOM 里可见的 `li.el-select-dropdown__item` 共 4 个：China(CN)、USA(US)、Japan(JP)、Eurozone(EU)
  - 补充：explore_dom 的输出显示，这个页面的 DOM 里一共有 13 个 `.el-select-dropdown__item`，但其余 9 个属于其他 select，处于隐藏状态
- **点击验证（D）**：每种工具用自己的句柄点一个**不同的**选项，再读 select 输入框的值。选项各不相同，所以上一个工具留下的值不会被误判为成功

## 结果
### A0：侧栏初始折叠状态（参考）
DOM 中可见的侧栏链接覆盖 10/49 条菜单路由，可见的子菜单标题有 9 个。

| 表示 | 菜单 | 嵌套 | 可见子菜单标题带句柄 | 句柄总数 |
|---|---|---|---|---|
| pw | 10/49 | 0/5 | 9/9 | 206 个 ref |
| ab | 10/49 | 0/5 | 9/9 | — |
| cdm | 10/49 | 0/5 | 9/9 | 122 个 uid |
| pa | 10/49 | 0/5 | 9/9 | 150 个 index |

### A：用脚本展开全部 11 个子菜单之后
展开方法：循环点击 `.el-submenu:not(.is-opened) > .el-submenu__title`，直到没有未展开的子菜单。此时 DOM 中可见的侧栏链接覆盖 48/49，嵌套 5/5。

| 表示 | 菜单 | 嵌套 | 子菜单标题带句柄 | 句柄总数 | 漏掉的 |
|---|---|---|---|---|---|
| pw | 48/49 | 5/5 | 11/11 | 299 个 ref（392 行） | /profile/index |
| ab | 48/49 | 5/5 | 11/11 | 194 行带 ref | /profile/index |
| cdm | 48/49 | 5/5 | 11/11 | 211 个 uid | /profile/index |
| pa | 48/49 | 5/5 | 11/11 | 283 个 index | /profile/index |

- /profile/index 不在侧栏里：explore_dom 列出的 50 个侧栏 `<a>` 中没有它，它在头像下拉菜单里。所以从侧栏出发最多只能拿到 48 条
- 四种表示都不按视口裁剪：展开后侧栏高度超出 800px，超出部分的菜单项照样能看到

### C：下拉框展开后的选项

| 表示 | 带句柄的选项 | 选项在表示中的样子 |
|---|---|---|
| pw | 4/4 | `- listitem [ref=e1197] [cursor=pointer]: China(CN)`（raw/perception/pw-C-dropdown.yml 第 650 行） |
| ab | 4/4 | `- listitem "China(CN)" [level=1, ref=e198] clickable [cursor:pointer]`（ab-C-dropdown.txt 第 444 行） |
| cdm | 4/4 | `uid=3_240 "China(CN)"`（不带角色；cdm-C-dropdown.txt 第 390 行） |
| pa | 4/4 | 每个选项对应 2 个 index（li 和其中的 span），共 438–445 号（raw/perception/pa-C-dropdown.json） |

### D：用各自的句柄点击选项
| 表示 | 目标选项 | 句柄 | 工具返回 | 点击后的 select 值 |
|---|---|---|---|---|
| pw | USA(US) | `aria-ref=e1198` 的 locator.click() | — | USA(US) |
| ab | Japan(JP) | `agent-browser click @e200` | `✓ Done` | Japan(JP) |
| cdm | Eurozone(EU) | MCP `click {uid:"3_243"}` | “Successfully clicked on the element” | Eurozone(EU) |
| pa | China(CN) | 对 index 439 的节点调用 element.click()（不是 page-agent 自己的 clickElement） | — | China(CN) |

## 与已有结论的差异（需要主 agent 决策或核对口径）
- 已有结论说 AX 树和 aria snapshot 对折叠的嵌套菜单、Element UI 下拉选项“都是 0”。本次在**可见**状态下测 Playwright ai 模式快照和 chrome-devtools-mcp 的 AX 快照，结果是两者都能看到，而且都能点中
- 可能的口径差异有两点：
  - 之前统计的可能是“带交互角色的节点”。本次所见，pw 和 ab 把选项输出为 `listitem`，cdm 输出为不带角色的文本节点，三者都不是 `option` 角色
  - 之前的“折叠”可能指父级子菜单还没展开、子项 `display:none` 的状态。这种状态下四种表示和 DOM 可见性都看不到子项，A0 中嵌套为 0/5 就是这个情况
- 本次只测了“点开以后能不能看到并点中”，没有测“折叠时能不能知道它可以展开”。不过 A0 中 9 个可见的子菜单标题在四种表示里都带句柄
- 已有结论中 browser-use 0.13 的 34/49 测的是已被删除的旧引擎。browser-use 1.0 ultrafast 只把 CONTROLS 角色列为控件，listitem 和 generic 不在其中（见 notes-browser-use.md），这一条只读了代码、没有实测

## 未测（限时 40 分钟，到时停止）
- browser-use 1.0 ultrafast `state()`：需要 browser-harness daemon
- Stagehand v4：执行层在扩展里
- Nanobrowser、mcp-chrome：只以扩展形式运行
- Agent TARS 的 DOM 模式（buildDomTree，viewportExpansion 0）、Skyvern domUtils.js：理论上可以脱离 LLM 注入测试，但没来得及
- Midscene、UI-TARS：只靠截图加 VLM，没有可单独调用的 DOM 感知层
