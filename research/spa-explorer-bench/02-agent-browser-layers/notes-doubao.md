# 豆包（字节跳动，闭源；含豆包电脑版“工作任务”操作电脑/浏览器、豆包 AI 浏览器、浏览器插件）

调研日期 2026-12-04。没有做任何实测。**豆包自己的 agent 浏览器层没有官方技术说明，底层、表示、定位基本都是未核实。** 下面分开写能确认的和只有关联证据的。

## 热度
- Chrome Web Store "豆包,浏览器 AI 助手"（id dbjibobgilijgolhjdcbdebjhejelffo）：搜索摘要显示约 10 万用户、4.1 分（132 个评分）。我两次 WebFetch 该页面均因重定向过多失败，**数字未直接核实**，日期未知。
- 豆包整体用户数：没有取到官方数字，**未核实**。
- 豆包电脑版"工作任务"能力的上线与升级报道：凤凰网科技 2026-08-21（https://tech.ifeng.com/c/8vlFqYJqoVO ，WebFetch，二手）；新浪财经/雷峰网 2026-10-28（https://t.cj.sina.com.cn/articles/view/2118746300/7e4980bc02001r9ae ，WebFetch，二手）。

## 豆包“工作任务/操作电脑”（二手报道）
- 凤凰网（2026-08-21）：在 Windows 上运行于隔离的虚拟桌面；三个阶段“感知屏幕、规划动作、执行鼠标键盘输入”；感知靠 "GUI semantic parsing" 而非 MCP/API/插件；**没有说用不用截图，没有说用不用浏览器扩展**；Mac 版目前支持浏览器内 GUI 操作；未写模型名。
- 新浪（2026-10-28）：授权后豆包可“自动查看电脑屏幕”并模拟鼠标键盘；本次升级提升点击精度；文章没写底层。
- 结论：这是**操作系统层（屏幕 + 模拟键鼠）**的路径，不是 DOM/AX 树路径；但“屏幕”具体是截图还是 GUI 解析，**未核实**。

## 豆包浏览器插件（扩展包实测静态分析）
- CRX 1.38.0（`~/bench/src/crx-doubao/x/`）。manifest 权限：storage、cookies、tabs、webRequest、sidePanel、scripting、contextMenus、declarativeNetRequest*、webNavigation。**没有 `debugger` 权限**，background.js 中 `chrome.debugger` 出现次数为 0（grep -c）。
- 因此插件本身不是靠 CDP 驱动页面的 agent；它是总结/翻译/写作助手。是否另有 agent 通道 **未核实**。

## 豆包 AI 浏览器
- 第三方下载站称 PC 版 v2.0.28 起有“AI 浏览器”，基于 Chrome 内核（辅证，来源是 WebSearch 摘要，版本号在各站互相不一致，**未核实**）。agent 控制方式没有任何资料。

## 关联证据（不是豆包产品本身的证明）
- 火山方舟官方模型 doubao-1.5-ui-tars：首次发布 2025-04-17，最后更新 2025-08-26，定位 "原生面向 GUI 的 Agent 模型"；固定 system prompt 里动作空间是 `click(point=...)`、`left_double(point=...)` 等，输出为 Thought + Action（来源：https://docs.volcengine.com/docs/82379/1536429 ，**我的 WebFetch 只拿到截断页面，这些细节来自 WebSearch 摘要**，未直接核实）。说明字节的 GUI 模型走“截图输入、坐标输出”。
- 开源 bytedance/UI-TARS-desktop（`~/bench/src/ui-tars-desktop/repo`，commit 3ac2cb8d，2026-10-09，ecosyste.ms 39,597 star，同步日期 2026-12-04 查询）：
  - `multimodal/gui-agent/operator-browser/src/browser-operator.ts` 第 160–181 行 `page.screenshot`（仅视口），第 322–324 行 `page.mouse.click(x, y)`；包依赖 `@agent-infra/puppeteer-enhance`（package.json 第 39 行）。即**Puppeteer + 截图 + 坐标**。
  - 同仓库 `packages/agent-infra/browser-use/` 依赖 puppeteer-core 24.7.2（package.json 第 34 行）。
  - **UI-TARS-desktop 与豆包 App 是否同一实现：未核实。** 只有第三方文章称 UI-TARS 是豆包相关能力的支撑。

## 汇总
- 底层：豆包 App：**未核实**（OS 层虚拟桌面 + 键鼠模拟，二手）；开源同门 UI-TARS-desktop 为 Puppeteer。
- 页面表示：豆包 App **未核实**；doubao-1.5-ui-tars 和 UI-TARS-desktop 为截图。
- 定位：豆包 App **未核实**；UI-TARS 系为坐标。
