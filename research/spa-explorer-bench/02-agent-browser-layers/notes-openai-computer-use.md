# OpenAI computer use（Responses API 的 computer tool 及 SDK 工具集）

调研日期 2026-12-04。
- 文档：https://developers.openai.com/api/docs/guides/tools-computer-use.md（本地 `~/bench/src/docs/openai-computer-use.md`，下文行号指该文件）。
- 示例仓库：`~/bench/src/openai_openai-cua-sample-app`，commit 6dd34b40（2026-10-18）。

## 热度
- 没有公开的用量数据（未核实），按说明书点名纳入。

## 底层
- 客户端执行，由开发者提供 driver（第 784–786 行 "Your application supplies a driver"）。
- 文档给了三条路径（第 776–780 行）：
  1. `ComputerToolset`：截图加鼠标键盘；
  2. `BrowserToolset`：driver 把选定的操作暴露为 function tools；
  3. 在 OpenAI 托管的浏览器里运行，详见 Agents API 文档（第 780 行，未展开核实）。
- 官方示例 driver 用 **Playwright**：
  - 第 830 行 `import { chromium, type Page } from "playwright"`；
  - 第 869 行 `await this.page.mouse.click(action.x, action.y)`；
  - 第 839–840 行用 `page.screenshot` 截图。
- 另一种 "code execution" 写法给模型一个 `exec_js` 工具，可以直接使用 "Playwright's browser, context, and page objects"（第 22–31 行）。
- 示例仓库 README 第 7 行："one runs JavaScript with Playwright to control a browser; the other runs Python with PyAutoGUI ... OpenAI products use their own runtimes"。
- 第三方托管 driver（第 788–795 行）：Browserbase/Stagehand、Browser Use、Daytona、E2B。

## 页面表示
- computer tool：**截图**。返回类型为 `computer_screenshot`，内容是 PNG 的 data URL（第 612–628 行）。
- BrowserToolset：内容由 driver 定义。官方示例的 `read_page` 返回 `{text: body.innerText, elements: [{ref, role, label}]}`（第 1064–1075 行），元素清单是示例里手写的。

## 定位方式
- computer tool：**坐标**，click 动作带 `action.x`、`action.y`（第 865–869 行）。
- BrowserToolset：driver 定义的 **ref**（示例 `ref: "save"`，第 1072 行）。

## 没有 role 的可点击 div、视口外元素
- computer tool 是截图表示，与 role 无关，只要渲染出来就可见。官方示例的截图是 `page.screenshot({type:"png"})`（第 840 行），默认只截视口（Playwright 默认不是 fullPage），所以视口外元素需要滚动后才能看到。这一条是推断。
- BrowserToolset：取决于 driver，**未核实**。
