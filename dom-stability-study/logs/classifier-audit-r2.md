# Classifier audit r2 - 独立标注日志

核查由 AI agent 完成，非人类核查。

## 方法
- 只读取 `results/classifier_audit_blind_r2.csv` 的上下文（标签、同元素其他 class、父元素 class、文字、站点 id），未打开分类器脚本、其他 audit 文件、汇总或报告。
- 按项目四类定义逐条人工判断：前缀/已知库名 -> library；含哈希/计数器/随机串 -> hash；单一样式用途的工具类（Tailwind、Bootstrap 工具类/栅格）-> atomic；其余手写角色/内容/状态名 -> semantic。
- 同元素上的其他 class（如 `MuiBox-root css-xxx`、`sc-xxx`、`ant-*`、`vc_row`）用来推断站点所用技术栈。
- 未查看原始页面 HTML，也未联网查询（上下文已足够，未发起外部请求）。

## 模糊地带
1. WordPress 核心块类（`wp-block-*`、`wp-container-core-*-<hash>`）：无哈希的当作 library（low/medium），带哈希的当作 hash。
2. 带自定义前缀的 Mantine/emotion 类（`mktl-Text-root` 为 library，`mktl-1kf1gch` 为 hash）。
3. Primer React 的 CSS-module 类（`prc-Button-...-UySKu`）：有哈希后缀，判 hash，备选 library。
4. Bootstrap 的 `btn-xs`、`link-light`、`container-xl`、`thumbnail` 等：组件 vs 工具类边界不清。
5. Tailwind 标记类 `group`、自定义间距类 `padding-top-20`、栅格偏移 `l-col--offset-md-1`：atomic 与 semantic 边界。
6. 代码高亮/编辑器内部类（Prism `token`/`arrow`、Monaco `sticky-widget`/`overlayWidgets`/`slider-mouseover`）：第三方 library，但名字像语义类。
7. 通用词 `warning`、`center`、`notranslate`、`page-title`：无法从上下文确定是库还是手写。
8. `undefined`（T005）：构建 bug 产生的字面量，标 ambiguous。

## 数量
hash 51 / library 56 / atomic 56 / semantic 36 / ambiguous 1（共 200）。confidence=low 共 19 条（含 ambiguous 1 条）。
