| site_id（检测到 React） | 测量脚本的版本推断（只看整个 id 是否为 useId） | 放宽后的推断（id / class / 引用属性中任意位置的 useId 片段） | 含 useId 的 id 数 | 含 useId 的 class token 数 | 含 useId 的引用属性数 | 例子 |
|---|---|---|---|---|---|---|
| A-next-official | >=19.2 | ≥19.2（`_r_0_`） | 9 | 0 | 7 | radix-_R_6d2qlb_-trigger-oss-products _R_5l2qlb_ theme-switch-system-_R_7tl2qlb_ |
| A-next-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| A-preact-prod-1 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 0 | 0 | 1 | _R_3biqnrb_ |
| A-react-official | 18.x-19.0 | 18.x–19.0（`:r0:`） | 2 | 0 | 2 | :R1sq8q6: :R6sqaq6: |
| A-react-prod-1 | <=16 | ≤16（沿用测量脚本的推断） | 0 | 0 | 0 |  |
| A-tanstack-react-start-prod-1 | 18.x-19.0 | 18.x–19.0（`:r0:`） | 7 | 0 | 7 | :R25l6:-answer-0 :R25l6:-answer-1 :R25l6:-answer-2 |
| A-tanstack-react-start-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| ADM-ant-design-pro | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 0 | 78 | 0 | css-var-_r_0_ css-var-_r_2_ css-var-_r_5_ |
| ADM-react-admin | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| ADM-refine | >=17 (useId format not observed) | 19.1（`«r0»`） | 0 | 0 | 13 | «r2» «r4» «r6» |
| B-emotion-react-official | <=16 | ≤16（沿用测量脚本的推断） | 0 | 0 | 0 |  |
| B-emotion-react-prod-1 | >=19.2 | ≥19.2（`_r_0_`） | 4 | 0 | 4 | _R_19f9db_ _R_36d9f9db_ _R_56d9f9db_ |
| B-jss-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-jss-prod-2 | <=16 | ≤16（沿用测量脚本的推断） | 0 | 0 | 0 |  |
| B-less-prod-2 | >=17 (useId format not observed) | 18.x–19.0（`:r0:`） | 9 | 0 | 8 | radix-:Rmckl6: radix-:R6kkl6:-trigger-Products radix-:R6kkl6:-content-Products |
| B-sass-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-styled-components-official | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 0 | 8 | 0 | sc-_R_1anrdb_-a sc-_R_1anrdb_-ext sc-_R_1finrdb_-div |
| B-styled-components-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-styled-jsx-official | >=19.2 | ≥19.2（`_r_0_`） | 34 | 0 | 27 | _R_nd_ _R_5knd_ _R_9knd_ |
| B-styled-jsx-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-styled-jsx-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| B-stylus-prod-1 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 0 | 0 | 1 | radix-_R_3hlb_ |
| B-tailwindcss-official | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 5 | 0 | 0 | headlessui-menu-button-_R_ualudb_ headlessui-radiogroup-_R_3cludb_ headlessui-radio-_R_3bcludb_ |
| B-tailwindcss-prod-1 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 2 | 0 | 1 | radix-_R_5inpfiv5ubr5ivj9d39fivb_-trigger-radix... radix-_R_2inpfiv5ubr5ivj9d39fivb_ radix-_R_1pp3b3etav5uiv5ubv5ivj9d39fivb_ |
| B-tailwindcss-prod-2 | >=19.2 | ≥19.2（`_r_0_`） | 35 | 0 | 36 | _R_2q6pflb_ _R_4q6pflb_ _R_6q6pflb_ |
| B-vanilla-extract-css-prod-1 | >=19.2 | ≥19.2（`_r_0_`） | 28 | 0 | 0 | base-ui-_R_7j99l35_ base-ui-_R_7l99l35_ base-ui-_R_7n99l35_ |
| C-antd-official | >=19.2 | ≥19.2（`_r_0_`） | 2 | 197 | 0 | css-var-_R_2a_ css-var-_R_afsua_ css-var-_R_3bbqfsua_ |
| C-antd-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-base-ui-react-official | >=19.2 | ≥19.2（`_r_0_`） | 16 | 0 | 7 | _R_cqivb_ _R_cqivbH1_ base-ui-_R_6kltaivbH2_ |
| C-base-ui-react-prod-1 | >=19.2 | ≥19.2（`_r_0_`） | 30 | 0 | 1 | _r_0_ _r_1_ base-ui-_r_2o_ |
| C-base-ui-react-prod-2 | >=19.2 | ≥19.2（`_r_0_`） | 9 | 0 | 5 | base-ui-_R_1elb_ base-ui-_R_2elb_ base-ui-_R_fulb_ |
| C-headlessui-react-official | >=17 (useId format not observed) | 18.x–19.0（`:r0:`） | 1 | 0 | 0 | headlessui-menu-button-:R1sjm: |
| C-headlessui-react-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-headlessui-react-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-mantine-core-official | >=19.2 | ≥19.2（`_r_0_`） | 47 | 20 | 0 | __m__-_R_19nl7m_ __m__-_R_na7l7m_ __m__-_R_9anl7m_ |
| C-mantine-core-prod-1 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-mantine-core-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-mui-material-official | >=19.2 | ≥19.2（`_r_0_`） | 11 | 0 | 11 | _r_5_ half-rating-_R_omqklamql1iqll6_ half-rating-_R_18mqklamql1iqll6_ |
| C-mui-material-prod-2 | >=17 (useId format not observed) | ≥17 但页面上找不到 useId 字符串，无法细分 | 0 | 0 | 0 |  |
| C-radix-ui-react-dialog-official | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 16 | 0 | 14 | radix-_R_92q6luiv5udb_ radix-_R_92q6luiv5udbH2_ radix-_R_92q6luiv5udbH1_ |
| C-radix-ui-react-dialog-prod-1 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 2 | 0 | 1 | radix-_R_ibttb_ radix-_R_ibttbH1_ |
| C-radix-ui-react-dialog-prod-2 | >=19.2 | ≥19.2（`_r_0_`） | 28 | 0 | 2 | base-ui-_R_5uigpfj9lb_ base-ui-_R_9uigpfj9lb_ base-ui-_R_3sgpfj9lb_ |
| C-react-aria-components-official | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 298 | 0 | 85 | react-aria709457783-_r_1_ react-aria709457783-_r_4_ react-aria709457783-_r_7_ |
| C-react-aria-components-prod-1 | 18.x-19.0 | 18.x–19.0（`:r0:`） | 18 | 0 | 3 | react-aria1400901747-:r0: react-aria1400901747-:r2: react-aria1400901747-:r4: |
| C-react-aria-components-prod-2 | >=17 (useId format not observed) | ≥19.2（`_r_0_`） | 5 | 0 | 1 | react-aria-_R_b6daq_ react-aria-_R_badaq_ _R_klhaq_ |

来源：_extract/useid_formats.csv（extract.mjs 扫描 run1 全部元素，含不可见元素）。格式与 React 版本的对应见 scripts/measure/README.md R5（由 react-dom 源码与 experiments/02-auto-id 实测确认）。页面上同时出现多种格式时，可能是页面内嵌了不同版本 React 构建的组件，或者一部分字符串是缓存的旧 HTML，无法据此断定版本。
