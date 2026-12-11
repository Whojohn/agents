| 类别（全页，token 实例） | n 站 | 站点中位数 | 合计 | 中位数（Prism 算语义） | 合计（Prism 算语义） | 分子最大的站（占该类全部实例） | 去掉 1 个站对合计影响最大 |
|---|---|---|---|---|---|---|---|
| 哈希/生成 | 108 | 0.1% | 8% | 0.1% | 8% | B-vanilla-extract-css-prod-1 4,957（24.5%） | 去掉 B-vanilla-extract-css-prod-1 → 6.3% |
| 组件库前缀 | 108 | 6.4% | 17.2% | 3.9% | 13.1% | C-angular-material-prod-2 8,833（20.4%） | 去掉 C-angular-material-prod-2 → 14.3% |
| 原子类 | 108 | 1.8% | 60.3% | 1.8% | 60.3% | A-preact-prod-1 16,393（10.8%） | 去掉 A-preact-prod-1 → 57.8% |
| 语义/其他 | 108 | 10.3% | 14.4% | 25.5% | 18.6% | B-styled-components-prod-1 4,635（12.8%） | 去掉 B-styled-components-prod-1 → 12.8% |

Prism 语法高亮类（`token keyword` 等，规则 a5，归 library:prism）出现在 8 个站，共 10,518 个实例：B-styled-components-official 3,442、C-radix-ui-react-dialog-official 1,838、C-mui-material-official 1,653、A-preact-official 1,190、B-emotion-react-official 1,101、C-mui-material-prod-1 800、B-jss-official 476、C-antd-prod-1 18。「Prism 算语义」= 把这些实例从 library 挪回 semantic（规则修改前的归法），hash、atomic 不受影响。来源：raw/<site>/analysis.json → runs.run1.page.cls.subrules、results/site_metrics.csv。
