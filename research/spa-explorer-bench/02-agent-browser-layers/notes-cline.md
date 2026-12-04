# Cline（以及已归档的 Roo Code）

调研日期 2026-12-04。
- Cline 源码：`~/bench/src/cline_cline`，commit fa6a3452b84b64cf6b04c59aebdb42f1386c540a（2026-12-01），CHANGELOG 最新版本为 4.1.28。
- Roo Code 源码：`~/bench/src/RooCodeInc_Roo-Code`，commit b867ec91（2026-05-15）。

## 热度
- GitHub `cline/cline` 有 71,969 star（ecosyste.ms，同步时间 2026-11-28），许可证 apache-2.0。
- npm `cline`（CLI）周下载量 70,152（2026-11-26 至 12-02）。
- Roo Code：ecosyste.ms 显示 `RooCodeInc/Roo-Code` 已经 `archived=True`，24,231 star，最后 push 时间 2026-05-15。因此不列入主表。

## 底层：puppeteer-core（历史上的 browser_action 工具）
- `apps/vscode/package.json` 第 537–538 行依赖 `puppeteer-chromium-resolver ^23.0.0` 和 `puppeteer-core ^23.4.0`。
- `apps/vscode/src/services/browser/BrowserSession.ts`：
  - 第 441–446 行用 `page.screenshot` 截图（webp 或 png）；
  - 第 528–541 行 `click(coordinate)` 把 `"x,y"` 拆开后调用 `page.mouse.click(x, y)`。
- CHANGELOG：
  - 第 2838 行："Cline now uses Anthropic's new "Computer Use" feature to launch a browser, click, type, and scroll"；
  - 第 2491 行：可以通过 remote debugging 连接本地 Chrome；
  - 第 2423 行：任何支持图像的模型都能用浏览器。
- **当前版本是否还向模型暴露 browser_action：未核实。** `apps/vscode/src/shared/tools.ts` 第 18 行还保留着 `BROWSER = "browser_action"`。但用 grep 在 apps 和 sdk 下找 `ClineDefaultTool.BROWSER`、`browserSession.click` 的调用点，结果为空。现存的引用只有设置相关的 controller（`core/controller/browser/*`）。看起来工具链已经迁移到 `sdk/`，旧工具的去留需要实际运行确认。

## 页面表示
- 截图（BrowserSession.ts 第 441–446 行）。

## 定位方式
- 坐标（BrowserSession.ts 第 528–541 行）。

## 没有 role 的可点击 div、视口外元素
- 截图表示与 role 无关，元素渲染出来即可见。
- `page.screenshot` 的 options 只有 `encoding: "base64"`，没有 fullPage（第 430–445 行），推断只截视口，视口外元素需要先滚动。这一条是推断。
