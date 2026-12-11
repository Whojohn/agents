# 分类器核查（盲审）

**核查由 AI agent 完成，非人类核查。**

## 方法
- 对 `results/classifier_audit_blind.csv` 的 200 个 token 独立打标签。只依据项目的四类定义、行内上下文（同元素其他 class、父元素 class、标签、文字、站点名）以及对常见库前缀的已有知识判断。
- 未打开 `scripts/measure/`、`classifier_audit_sample.csv`、`site_metrics.csv`、`by_*.csv`，因此没有看过分类器规则或结论。
- 原始页面只查过 `raw/A-solid-js-prod-1/run1/page.html`，想确认 `p2`、`m1` 是什么；页面里没有内联 CSS 能说明，这两个都标 low。其余全凭上下文判断。
- 没有联网查询外部资料。前缀归属（ant-、Mui-、mantine-、el-、mat-mdc-、fi-=Filament、rt-=Radix Themes、DocSearch=Algolia、swiper-、apexcharts-、lucide-、octicon-、bi-、fa-、ot-=OneTrust、mkto=Marketo、hs-=HubSpot 等）是凭记忆判断，有些是推测，已在 note 里标出。
- 约定：Bootstrap 组件类（form-select、carousel-control-prev、dropdown-menu-end）标 library；工具类（justify-content-center、col-md-10）标 atomic。

## 标签数量（共 200）
| label | 数量 |
|---|---|
| library | 65 |
| hash | 54 |
| atomic | 53 |
| semantic | 28 |
| ambiguous | 0 |

置信度：high 142，medium 28，low 30（library 21、semantic 6、atomic 2、hash 1）。low 的行都在 note 里写了理由和备选类别。

## 定义里的模糊地带
1. **图标类**（`lucide-*`、`fa-*`、`octicon-*`、`bi`、`flag-country-*`）：它们不是 UI 组件库的类，却带库前缀，是单一用途的名字。我统一标 library 并给 low，备选是 atomic 或 semantic。
2. **第三方小组件的类**（DocSearch、Osano、OneTrust、Marketo、HubSpot、Swiper、ApexCharts、mapboxgl）：属于库定义的类，但不是「UI 组件库」。有些我标 library（medium），有些标 library 或 semantic（low）。边界没有定义。
3. **库前缀加哈希**（`prc-*-<hash>`、`mktl-*`（自定义前缀的 Mantine）、`mantine-vos779`、`acss-*`、antd 的 `css-var-_R_*`）：既像 library 又像 hash。我按「类名里有随机段就算 hash」处理，但 `prc-AvatarStack-AvatarStack-vkIK2` 标 low。
4. **状态和修饰类**（`Mui-expanded`、`has-post-thumbnail`、`is-style-*`、`openSidebar`）：定义没说状态类跟着所属库还是算 semantic。我让带库前缀的跟着库，没有前缀的算 semantic。
5. **WordPress 生成的类**（`wp-container-core-group-is-layout-<hash>` 标 hash；`is-style-slim-arrow--54` 标 semantic，low）：混合了生成和手写。
6. **无前缀的小众库或框架类**（Nebular 的 `size-medium`、`icon-end`，Tabler/AdminLTE 的 `sidebar-menu`、`navbar-side`，Bootstrap 的 `container`）：无法从名字区分手写和库类，我只能靠站点上下文猜。
7. **类 Tailwind 的自定义类**（`animate-hero-rise`、`md:paragraph-large-desktop`、`card-shadow`、`p-b-m-2`、`p2`、`m1`）：Tailwind 的扩展、自定义原子类和手写类难分。
8. **Radix Themes 的 `rt-r-*` 工具类**：库前缀加单一样式用途，library 和 atomic 都说得通（`rt-r-px-7` 标 library，low）。
9. **JSS / Angular 的计数器类**（`c0235`、`jss109`、`ng-tns-c53-17`）：是运行时生成的，我标 hash；但它们没有「哈希」，只是计数器，定义里列了 `jss12` 这类，所以按定义归 hash。
