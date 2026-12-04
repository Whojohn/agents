# Claude in Chrome（Anthropic 浏览器扩展）

调研日期 2026-12-04。全部为静态阅读源码或文档，没有实测。

## 版本与获取方式
- 扩展 ID 为 `fcoeoabgfenejglbffodgkkbkcdhcgfn`。CRX 用以下命令下载，落在 `~/bench/src/crx-claude-in-chrome/`：
  `curl -sSL "https://clients2.google.com/service/update2/crx?response=redirect&prodversion=158.0.8127.88&acceptformat=crx2,crx3&x=id%3Dfcoeoabgfenejglbffodgkkbkcdhcgfn%26uc" -o claude.crx`
  返回 200，大小 7,580,609 字节，文件名 `FCOEOABGFENEJGLBFFODGKKBKCDHCGFN_1_0_110_0.crx`。
- manifest.json 中 version 为 `1.0.110`；`git-hash.txt` 为 `9c32821b94426b32e26823ba13c0e83d15dfb81e`。
- 权限包括 `debugger`、`scripting`、`nativeMessaging`、`tabGroups` 等（见 manifest.json 的 permissions）。
- 下文行号均指 prettier 格式化后的文件 `~/bench/src/crx-claude-in-chrome/pretty/accessibility-tree.js`，原文件为 `x/assets/accessibility-tree.js-DnUqc18a.js`。

## 热度
- Chrome Web Store 页面显示 **26,000,000 users**，版本 1.0.110，更新日期 December 4, 2026（2026-12-04 用 `curl` 抓取 https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn 并 grep 得到）。

## 底层：浏览器扩展（自研），通过 chrome.debugger 调 CDP
- **页面读取**：在页面里注入内容脚本 `accessibility-tree.js`（manifest 的 content_scripts 第 3 项），由它定义 `window.__generateAccessibilityTree`。
- **工具调用路径**：service worker 通过 `chrome.scripting` 在页面执行 `window.__generateAccessibilityTree(e,t,n,o,{redactMaskedFields})`。调用点在 `assets/ShortcutExecutionService-BRMP2-1F.js`，可 grep `__generateAccessibilityTree` 找到。
- **输入与截图**：同一文件里有 `this.sendCommand(n,"Input.dispatchMouseEvent",s)`、`chrome.debugger.sendCommand({tabId:e},…)` 和 `"Page.captureScreenshot"`（7 处）。`assets/boot-BSDo4zq4.js` 里另有 `captureVisibleTab`（7 处）。也就是说，点击通过 CDP 发出，截图走 CDP 或 tabs API。
- 没有用到 Playwright、Puppeteer 或 browser-use。

## 模型收到的页面表示
- `read_page` 返回的是**扩展自己遍历 DOM 生成的“accessibility tree”文本**，并不是 Chromium 的 AX 树。
  - 每行格式为 `缩进 + role + "name" + [ref_N] + href/type/placeholder`（第 503–531 行，`function z`）。
  - role 优先取 `role` 属性；没有时按标签映射，例如 a→link、button→button、select→combobox，表外的标签一律为 `generic`（第 26–71 行）。
  - name 依次取 aria-label、placeholder、title、alt、label[for]。button、a、summary 取自身文本；其他元素取自身文本节点，且长度要至少 3 个字符（第 129–199 行）。
- 工具 schema 来自 Claude Code 2.1.336 二进制里的 `strings`（见 notes-claude-code.md）：
  - read_page："Get an accessibility tree representation of elements on the page. By default returns all elements including non-visible ones."
  - filter 可选 `interactive` 或 `all`，默认 all；depth 默认 15；max_chars 默认 50000。
- 截图：`computer` 工具的 `screenshot` 和 `zoom` 动作。
- 另有 `get_page_text`（纯文本）和 `find`（自然语言找元素，最多返回 20 个带 ref 的结果）。

## 元素定位方式
- **ref**：形如 `ref_N`，存放在 `window.__claudeElementMap[ref] = new WeakRef(el)` 中（第 515–517 行）。
  - `form_input` 用 ref。
  - `computer` 的 `ref` 参数说明："Can be used as alternative to `coordinate` for click actions"；`scroll_to` 必须传 ref。
- **坐标**：`computer.left_click` 等动作接收 `coordinate: [x, y]`，单位为视口像素。

## 能否看到“没有 role 的可点击 div”
（源码推断，未实测）
- 结论取决于 filter：
  - **filter=all（默认）**：遍历函数 j() 依次检查四个条件，满足任意一个就收录（第 249–276 行）：
    - D(e)，交互元素判定（第 210–228 行）：标签是 a、button、input、select、textarea、details、summary 之一，或带 `onclick` 属性、`tabindex` 属性、role=button/link、contenteditable=true；
    - W(e)，标题、地标或有 role（第 229–248 行）；
    - S(e) 名字非空。对 div 来说，就是自身文本节点至少 3 个字符（第 190–197 行）；
    - role 不是 generic 也不是 image。
    
    所以一个没有 role、但自身带 ≥3 字符文本的 div 会以 `generic "文本" [ref_N]` 出现，可以用 ref 点击。文本如果在子 span 里，拿到 ref 的是那个 span。
  - **filter=interactive**：只看 D(e)。只用 `addEventListener('click')` 绑定、没有 onclick 属性和 tabindex 的 div **不会出现**。代码完全没有检查 `cursor:pointer` 或事件监听器。
- 截图里只要渲染出来就能看到，可以按坐标点击。

## 能否看到视口外元素
（源码推断）
- filter=all：可见性检查（第 257 行）和视口检查（第 258–269 行）都只在 `"all" !== t.filter` 时执行，所以**视口外元素和不可见元素都会列出**。这与工具描述 "including non-visible ones" 一致。
- filter=interactive：会用 `getBoundingClientRect` 剔除视口外元素（第 258–268 行），同时剔除不可见元素（第 257 行，规则为 display:none、visibility:hidden、opacity 0 或尺寸为 0）。
- 限制：depth 默认 15（第 15 行），深度只在被收录的节点上累加（第 554 行）；最多 10000 个元素（第 501 行）；默认 filter 为 all（第 557 行 `filter: e || "all"`）；输出最多 50000 字符。
- 对说明书靶子的影响（推断，未实测）：折叠的 Element UI 子菜单是 display:none。filter=all 会把它们列出来（不检查可见性）；filter=interactive 不会。但即使列出来，ref 点击能否作用到隐藏元素，未核实。
