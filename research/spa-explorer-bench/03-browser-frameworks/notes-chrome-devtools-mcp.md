# chrome-devtools-mcp（ChromeDevTools/chrome-devtools-mcp）

调研日期 2026-12-04。源码：shallow clone，HEAD `dff6128a7a`（2026-12-03T16:53:41+01:00），位于 ~/bench/src/chrome-devtools-mcp/repo。

已有结论是“基于 puppeteer-core；33 个工具，没有一个是爬取或探索工具”。以下只补充新信息。

## 热度
- GitHub stars 60,371（ungh.cc；deps.dev 为 59,333）
- npm `chrome-devtools-mcp` 月下载量 10,668,567（统计区间 2026-11-03..12-02）

## 维护状态
- 版本 1.15.0（package.json 第 3 行），npm 发布于 2026-12-02T12:57:34Z
- 许可证 Apache-2.0（package.json 第 54 行）
- 依赖 `puppeteer` 26.0.0（package.json 第 84 行），`puppeteer-core` 指向同一版本（第 111 行）

## 工具数量（更新）
- `docs/tool-reference.md` 第 5–79 行列出 13 个类别，合计 63 个工具：10+6+2+3+2+10+14+2+5+2+2+4+1
- 其中部分类别需要 flag 才启用，例如：
  - Network mocks 需要 `--categoryNetworkMocks`（第 733 行）
  - Extensions 需要 `--categoryExtensions`（第 765 行）
- 仍然没有 crawl 或 explore 类工具。工具名清单是用命令从 tool-reference.md 第 1–82 行抽出来的

## 页面表示
- `take_snapshot`：`src/tools/snapshot.ts` 第 17–20 行的描述是 “text snapshot of the target page based on the a11y tree … unique identifier (uid)”
- 实现在 `src/TextSnapshot.ts` 第 124–127 行：`page.pptrPage.accessibility.snapshot({ includeIframes: true, interestingOnly: !verbose })`，即 Puppeteer 的 AX 树；默认 interestingOnly，`verbose` 为真时输出完整树
- uid 格式为 `${snapshotId}_${idCounter}`（第 159 行）

## 定位方式
- 用 uid 定位。`src/tools/input.ts` 第 150–153 行：参数 `uid` 的说明是 “The uid of an element on the page from the page content snapshot”
- 坐标点击 `click_at` 要开 `--experimentalVision=true`（tool-reference.md 第 198 行）
- 本次实测（1.15.0，`--browserUrl` 连接）中 `take_snapshot` 必须传 `pageId`，先调 `list_pages` 才能拿到。不传时返回：“Input validation error: … pageId: Invalid input: expected number, received undefined”

## 感知实测（详见 perception-test.md）
- 侧栏展开后，49 个菜单可见路由里，带 uid 的链接覆盖 48 个（缺 /profile/index，它不在侧栏里）；嵌套菜单 5/5
- Element UI 下拉框展开后，4/4 个选项以无角色的文本节点出现，形如 `uid=3_241 "USA(US)"`
- 对其中一个选项的 uid 调用 `click`，返回 “Successfully clicked on the element”，select 的值随之变为该选项
- 子菜单标题以 `menuitem "… " expandable haspopup="menu"` 节点出现：折叠时 9/9，展开后 11/11
