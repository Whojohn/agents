# omp

调研日期 2026-12-04。

## 1. “omp”指哪个项目：有歧义，候选如下
| 候选 | 是什么 | 与 “omp” 的关系 | 来源 |
|---|---|---|---|
| **can1357/oh-my-pi（Oh My Pi）** | 终端 coding agent。由 Stencil Labs 开发，fork 自 Mario Zechner 的 Pi（badlogic/pi-mono） | CLI 命令就叫 `omp`，官网 omp.sh，根 package.json 的 `"name": "omp"` | 仓库 README（commit 95ebe3e6）；https://docs.ollama.com/integrations/oh-my-pi ；https://www.runoob.com/vibe-coding/omp-usage.html （第三方） |
| open-horizon-labs/oh-omp | 另一个 fork（fork 自 badlogic/pi-mono） | 名字里带 omp | WebSearch 结果 https://github.com/open-horizon-labs/oh-omp ；ecosyste.ms 显示 15 star，最后 push 2026-10-15 |
| Oh My Posh（JanDeDobbeleer/oh-my-posh） | shell 提示符主题引擎，不是 agent | 主题文件后缀 `.omp.json`；PyPI 包 pompomp 的描述用 "OMP" 指代它 | https://learn.microsoft.com/windows/terminal/tutorials/custom-prompt-setup ；https://pypi.org/project/pompomp/ ；ecosyste.ms 显示 23,815 star |

- **结论**：在“主流 agent”这个语境下，`omp` 指 **oh-my-pi**。它的 CLI 命令就是 `omp`，而且自带浏览器工具。Oh My Posh 不是 agent，可以排除。下文都针对 oh-my-pi。

## 2. oh-my-pi
- 源码：`~/bench/src/can1357_oh-my-pi`，commit 95ebe3e61da61c2d6e1bfaee8e95f604db5312f0（2026-12-04）。catalog 版本为 19.4.3，见根 `package.json`。下文路径相对于 `packages/coding-agent/`。

### 热度
- GitHub `can1357/oh-my-pi` 有 40,155 star（ecosyste.ms，同步时间 2026-11-29），许可证 MIT。
- npm `@oh-my-pi/pi-coding-agent` 周下载量 353,967（2026-11-26 至 12-02）。

### 底层：Puppeteer（puppeteer-core，带补丁），支持多种后端
- 根 `package.json` 第 52 行 `"puppeteer-core": "25.18.1"`，第 194 行有补丁 `patches/puppeteer-core@25.18.1.patch`；`packages/coding-agent/package.json` 第 595 行引用了 puppeteer-core。
- 浏览器的选择逻辑写在 `src/prompts/tools/browser.md` 第 123–138 行，没有指定 `app` 时依次尝试：
  1. 通过 relay 扩展连接用户自己的 Chrome；
  2. `browser.cdpUrl`；
  3. Tern；
  4. cmux；
  5. omp 自己的浏览器：装了 WebKit（ABKit）就用 headless WebKit，否则用托管的 Chromium。
- ABKit 的构建只有 darwin-arm64 和 windows-x64 两种（`src/tools/browser/webkit/install.ts` 第 55 行注释）。据此推断 Linux 上走 Chromium 加 puppeteer（**未实测**）。
- 调用方式：模型在 Eval（JS 或 Python）里写代码调用 `browser.open()` 和 `tab.*`（browser.md 第 1–10 行）。

### 页面表示（多种，默认推荐 observe）
- browser.md 第 231 行："Default to `tab.observe()`; use screenshots for visual confirmation."。
- **observe()（Chromium 后端）**：基于 Puppeteer 的 AX 树，只保留交互节点，每个节点带数字 id。
  - `src/tools/browser/tab-worker.ts` 第 4046 行起是 `#collectObservation`，第 4073–4076 行调用 `page.accessibility.snapshot({ interestingOnly, root })`。
  - 第 1877–1880 行只保留 `includeAll || isInteractiveNode(node)` 的节点。
  - `isInteractiveNode`（第 608–617 行）的判断：role 在 `INTERACTIVE_AX_ROLES` 中（第 345–363 行：button、link、textbox、combobox、listbox、option、checkbox、radio、switch、tab、menuitem*、slider、spinbutton、searchbox、treeitem），或者带有 checked、pressed、selected、expanded、focused 状态。
- **observe()（WebKit/Tern 后端）**：页面内 DOM 遍历，自己计算 role，交互判定的规则相同（`src/tools/browser/tern/page-kit.ts` 第 587–620 行）。
- **ariaSnapshot()**：打包了 Playwright v1.61 注入脚本里的 ARIA 快照（`src/tools/browser/aria/aria-snapshot.ts` 第 9–11 行；bundle 文件头写着 "@generated ... from Playwright v1.61.0"），节点带 `eN` ref。
- 截图：`screenshot({fullPage?, annotate?})`（browser.md 第 22 行）。

### 定位方式
- `tab.id(n)`：取 observe 返回的 id；`tab.ref("e5")`：取 ariaSnapshot 返回的 ref（browser.md 第 41 行；browser-core.md 第 31 行）。
- 选择器：CSS，以及 Puppeteer 的 `aria/`、`text/`、`xpath/`、`pierce/`、`label/`、`role/<role>[name=…]` 等（browser.md 第 44 行）。
- 坐标：`clickAt(x, y)`，坐标以最近一次截图为准（browser.md 第 23、68–70 行）。
- `act(intent)`：由模型（judge）从候选元素中挑选再执行。候选包括**关闭状态菜单里隐藏的菜单项**：会先 hover 或点击上级菜单再操作（browser.md 第 76 行；`src/tools/browser/menu-path.ts` 第 62–66 行 `pageMenuScan` 的注释说明："every hidden menu item of the document ... that a visible menu item reveals"）。这一点与说明书里“折叠的嵌套菜单”问题直接相关，但**未实测**。

### 没有 role 的可点击 div
（源码推断）
- observe 默认只列 `INTERACTIVE_AX_ROLES` 中的 role 或带状态的节点（tab-worker.ts 第 345–363、608–617 行）。只绑了监听器的 div 是 generic，**默认不出现**。
- `includeAll: true` 会列出所有 AX 节点（第 1877–1880 行，且此时 interestingOnly 为 false）。
- WebKit 后端加 includeAll 时，没有 name 的 generic 也不列（page-kit.ts 第 617–619 行）。
- `pageMenuScan` 的触发器选择器是 `a[href], button, [role=menuitem], [aria-haspopup], [aria-expanded] …`（menu-path.ts 第 74–75 行），也不覆盖没有 role 的 div。

### 视口外元素
- observe 的 `viewportOnly` 默认为 false（tab-worker.ts 第 4056 行），只有它为 true 时才用 `isIntersectingViewport` 过滤（第 1885–1888 行），所以**默认包含视口外元素**。
- browser.md 第 53 行："`viewportOnly`: on-screen elements only"。
