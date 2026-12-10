# 报告用数字表（由 scripts/report_tables.py 从 results/*.csv 自动生成，勿手改）

## T0 样本与采集状态
| group | ok | skipped/failed | not-run | rows |
|---|---|---|---|---|
| official | 28 | 1 | 1 | 30 |
| production | 45 | 21 | 4 | 70 |
| admin | 10 | 0 | 0 | 10 |

跳过/失败原因（不绕过，原样记录）：
| slug | url | status |
|---|---|---|
| off-docs-solidjs-com | https://docs.solidjs.com/ | skipped: near-empty page (textLen 0) |
| off-github-com--vercel-styled-jsx | https://github.com/vercel/styled-jsx#readme | not-run |
| p-claude-ai | https://claude.ai/ | skipped: http 403; block text: just a moment |
| p-housing-com | https://housing.com/ | skipped: http 406 |
| p-wizzair-com | https://wizzair.com/ | skipped: http 405 |
| p-staples-com | https://staples.com/ | skipped: http 403; block text: access denied |
| p-sealedair-com | https://sealedair.com/ | skipped: http 403; block text: just a moment |
| p-hackathon-1-0-projects-vercel-app | https://hackathon-1-0-projects.vercel.app/ | skipped: http 402 |
| p-delta-com | https://www.delta.com/ | skipped: http 444; block text: access denied |
| p-solana-com | https://solana.com/ | skipped: http 429 |
| p-nytimes-com | https://www.nytimes.com | skipped: http 403; captcha iframe: https://geo.captcha-delivery.com/captcha/?initialCid=AHrlqAAAAAMAhlzB3dAFb7wAoE9 |
| p-jdcdesignstudio-com | http://www.jdcdesignstudio.com/ | skipped: http 503 |
| p-zillow-com | https://www.zillow.com/ | skipped: http 403; challenge element |
| p-fanspo-com | https://fanspo.com/ | skipped: http 403; block text: just a moment |
| p-govx-com | https://www.govx.com/ | skipped: near-empty page (textLen 0) |
| p-listado-mercadolibre-com-co | https://listado.mercadolibre.com.co/ | skipped: http 403 |
| p-telemost-360-yandex-ru | https://telemost.360.yandex.ru/ | skipped: near-empty page (textLen 8) |
| p-en-oceanbase-com--docs | https://en.oceanbase.com/docs/ | skipped: http 429 |
| p-gamma-app | https://gamma.app/ | skipped: http 403; block text: just a moment |
| p-bluehive-com | https://www.bluehive.com/ | skipped: captcha iframe: https://www.google.com/recaptcha/api2/aframe |
| p-americanexpress-com | https://americanexpress.com/ | skipped: near-empty page (textLen 0) |
| p-openai-com | https://openai.com/ | skipped: http 403; block text: just a moment |
| p-ibm-ent-box-com | https://ibm.ent.box.com/ | skipped: login wall |
| p-leesa-com | https://leesa.com/ | not-run |
| p-scotiabank-com | https://scotiabank.com/ | not-run |
| p-zapier-com--l-home | https://zapier.com/l/home | not-run |
| p-elevenlabs-io | https://elevenlabs.io/ | not-run |

每个技术实际测到的站点数（按抽样时的预期技术 tech 列；ok 才计）：
| cat | tech | 官网 ok | 生产站 ok | 合计 |
|---|---|---|---|---|
| A | @angular/core | 1 | 2 | 3 |
| A | astro | 1 | 2 | 3 |
| A | jquery | 1 | 1 | 2 |
| A | lit | 1 | 2 | 3 |
| A | next | 1 | 2 | 3 |
| A | preact | 1 | 1 | 2 |
| A | react | 1 | 2 | 3 |
| A | solid-js | 0 | 1 | 1 |
| A | svelte | 1 | 2 | 3 |
| A | vue | 1 | 2 | 3 |
| B | @emotion/react | 1 | 2 | 3 |
| B | @pandacss/dev | 1 | 2 | 3 |
| B | @stylexjs/stylex | 1 | 0 | 1 |
| B | @vanilla-extract/css | 1 | 0 | 1 |
| B | bootstrap | 1 | 2 | 3 |
| B | less | 1 | 0 | 1 |
| B | sass | 1 | 0 | 1 |
| B | styled-components | 1 | 2 | 3 |
| B | styled-jsx | 0 | 1 | 1 |
| B | tailwindcss | 1 | 2 | 3 |
| C | @angular/material | 1 | 2 | 3 |
| C | @chakra-ui/react | 1 | 2 | 3 |
| C | @headlessui/react | 1 | 2 | 3 |
| C | @mantine/core | 1 | 2 | 3 |
| C | @mui/material | 1 | 2 | 3 |
| C | @radix-ui/react-dialog | 1 | 2 | 3 |
| C | antd | 1 | 2 | 3 |
| C | react-aria-components | 1 | 1 | 2 |
| C | react-bootstrap | 1 | 0 | 1 |
| C | vuetify | 1 | 2 | 3 |

## T1 运行时检测 vs 预期技术
| expected_match | n |
|---|---|
| n/a | 3 |
| no | 15 |
| yes | 65 |

不一致的站点：
| slug | 预期 | 检测到 framework | meta | css | ui | 结果 |
|---|---|---|---|---|---|---|
| p-selly-gg | preact |  |  |  |  | no(missing Preact) |
| p-tipe-io | vue | React | Next.js | styled-components+emotion+styled-jsx |  | no(missing Vue) |
| p-jobs-netflix-com | styled-jsx | React | Next.js |  |  | no(missing styled-jsx) |
| p-scottieandrussell-co-uk | bootstrap |  |  |  |  | no(missing Bootstrap) |
| p-auditzap-io | @radix-ui/react-dialog | React | Next.js | Tailwind |  | no(missing Radix) |
| p-xquik-com | @radix-ui/react-dialog | React | Next.js | Tailwind | shadcn(data-slot) | no(missing Radix) |
| p-hackerone-com | @headlessui/react | jQuery |  | Tailwind |  | no(missing Headless UI) |
| p-showmebus-com | @headlessui/react | React |  | Tailwind |  | no(missing Headless UI) |
| p-tech-antfin-com | antd | React |  |  |  | no(missing antd) |
| p-adp-com | jquery | React | Next.js | Tailwind+Bootstrap | react-bootstrap?+Radix+shadcn(data-slot) | no(missing jQuery) |
| p-taskade-com | bootstrap | React | Next.js | Tailwind+styled-components+CSS Modules |  | no(missing Bootstrap) |
| p-sanity-io--studio | @pandacss/dev | React+Lit | Astro | Tailwind+CSS Modules |  | no(missing Panda) |
| p-codementor-io | @mui/material | React | Next.js | styled-components+styled-jsx |  | no(missing MUI) |
| p-bethesda-net | @mui/material | Preact(widget)+Alpine |  | Tailwind |  | no(missing MUI) |
| p-data-aliyun-com--product-sc | antd | React |  | Tailwind+styled-components |  | no(missing antd) |

## T2 class token 构成（按 token 出现次数；每站一个百分比，下表给各站中位数（最小–最大，n=站数））

**整页**（中位数）

| 组 | 哈希/生成 | 库前缀 | 原子/工具类 | 语义/其他 |
|---|---|---|---|---|
| 全部 | 0.1（0–100，n=83） | 0.0（0–77，n=83） | 1.0（0–97，n=83） | 34.1（0–100，n=83） |
| 官网/文档 | 0.1（0–97，n=28） | 0.0（0–71，n=28） | 0.2（0–97，n=28） | 40.9（3–100，n=28） |
| 生产站 | 2.1（0–100，n=45） | 0.0（0–77，n=45） | 3.4（0–95，n=45） | 29.8（0–100，n=45） |
| 后台模板 | 0.0（0–36，n=10） | 51.0（0–68，n=10） | 0.2（0–79，n=10） | 36.1（1–82，n=10） |
| 非后台(官网+生产) | 0.8（0–100，n=73） | 0.0（0–77，n=73） | 1.0（0–97，n=73） | 32.0（0–100，n=73） |

**整页**（合并所有站的 token 后的占比，%）

| 组 | 哈希/生成 | 库前缀 | 原子/工具类 | 语义/其他 | token 总数 |
|---|---|---|---|---|---|
| 全部 | 11.4 | 11.0 | 47.2 | 30.5 | 196644 |
| 官网/文档 | 13.0 | 9.1 | 43.0 | 35.0 | 66653 |
| 生产站 | 10.6 | 7.5 | 53.7 | 28.2 | 113129 |
| 后台模板 | 10.2 | 41.4 | 20.4 | 28.0 | 16862 |
| 非后台(官网+生产) | 11.5 | 8.1 | 49.7 | 30.7 | 179782 |

**骨架区**（中位数）

| 组 | 哈希/生成 | 库前缀 | 原子/工具类 | 语义/其他 |
|---|---|---|---|---|
| 全部 | 0.0（0–100，n=79） | 0.0（0–87，n=79） | 0.4（0–100，n=79） | 24.2（0–100，n=79） |
| 官网/文档 | 0.1（0–96，n=28） | 0.0（0–84，n=28） | 0.0（0–100，n=28） | 19.9（0–100，n=28） |
| 生产站 | 0.0（0–100，n=41） | 0.0（0–80，n=41） | 2.4（0–98，n=41） | 26.6（0–100，n=41） |
| 后台模板 | 0.0（0–34，n=10） | 62.1（0–87，n=10） | 0.0（0–86，n=10） | 19.4（2–80，n=10） |
| 非后台(官网+生产) | 0.0（0–100，n=69） | 0.0（0–84，n=69） | 0.6（0–100，n=69） | 26.1（0–100，n=69） |

**骨架区**（合并所有站的 token 后的占比，%）

| 组 | 哈希/生成 | 库前缀 | 原子/工具类 | 语义/其他 | token 总数 |
|---|---|---|---|---|---|
| 全部 | 11.6 | 12.4 | 47.8 | 28.2 | 60218 |
| 官网/文档 | 19.3 | 8.9 | 50.4 | 21.4 | 21005 |
| 生产站 | 7.3 | 10.0 | 48.9 | 33.8 | 33323 |
| 后台模板 | 8.4 | 38.9 | 31.7 | 21.0 | 5890 |
| 非后台(官网+生产) | 11.9 | 9.5 | 49.5 | 29.0 | 54328 |

每站整页 class 中占比最高的类别（站数）：semantic 33，atomic 22，library 16，generated 12（n=83）
整页某类占比 ≥50% 的站数：generated 11，library 10，atomic 21，semantic 28（n=83）

## T3 按检测到的技术分组：整页 class 构成中位数（只列 n≥2 的组）
| 类型 | 技术 | n站 | 整页 生成% | 库% | 原子% | 语义% | 骨架 生成% | id 自动% | 交互 testid% | 交互 有名称% |
|---|---|---|---|---|---|---|---|---|---|---|
| framework | React | 48 | 17.22 | 0.0 | 0.4 | 17.02 | 13.82 | 19.09 | 0.0 | 95.03 |
| framework | Lit | 8 | 0.39 | 7.17 | 1.3 | 67.62 | 0.42 | 9.06 | 0.0 | 92.96 |
| framework | Angular | 7 | 0.0 | 20.15 | 1.91 | 62.88 | 0.0 | 18.18 | 0.0 | 95.12 |
| framework | jQuery | 7 | 0.0 | 14.04 | 16.1 | 48.62 | 0.0 | 0.0 | 0.0 | 99.93 |
| framework | Preact(widget) | 6 | 1.06 | 0.0 | 0.52 | 41.13 | 0.66 | 0.0 | 0.0 | 100.0 |
| framework | Vue3 | 6 | 0.07 | 20.75 | 17.66 | 40.53 | 0.1 | 16.49 | 0.0 | 89.95 |
| framework | (none detected) | 5 | 0.0 | 17.85 | 5.59 | 81.99 | 0.0 | 0.53 | 0.0 | 93.75 |
| framework | Vue2 | 4 | 0.0 | 53.01 | 0.12 | 46.88 | 0.0 | 5.4 | 0.0 | 75.23 |
| framework | Svelte | 3 | 20.75 | 0.0 | 1.54 | 47.29 | 23.42 | 0.0 | 0.0 | 100.0 |
| meta | Next.js | 28 | 13.14 | 0.0 | 0.89 | 16.45 | 10.97 | 24.47 | 0.0 | 96.45 |
| meta | Astro | 6 | 23.21 | 0.0 | 28.12 | 20.2 | 14.23 | 8.0 | 0.0 | 98.54 |
| meta | Docusaurus | 2 | 7.75 | 10.65 | 0.65 | 80.94 | 0.48 | 0.0 | 0.0 | 81.97 |
| meta | SvelteKit | 2 | 33.31 | 0.0 | 19.97 | 46.72 | 39.08 | 5.36 | 0.0 | 100.0 |
| css | Tailwind | 24 | 0.01 | 0.0 | 79.31 | 16.32 | 0.0 | 24.47 | 0.0 | 98.0 |
| css | emotion | 14 | 38.0 | 33.86 | 0.0 | 11.3 | 44.3 | 21.66 | 0.0 | 85.62 |
| css | Bootstrap | 11 | 0.0 | 19.71 | 1.91 | 36.84 | 0.0 | 0.0 | 0.0 | 95.52 |
| css | styled-components | 10 | 42.73 | 0.0 | 0.0 | 36.93 | 33.79 | 2.44 | 0.0 | 80.09 |
| css | atomic(utility-heavy) | 9 | 0.1 | 34.45 | 33.3 | 31.29 | 0.0 | 16.98 | 0.0 | 95.65 |
| css | CSS Modules | 5 | 8.65 | 0.0 | 0.28 | 19.82 | 44.8 | 0.0 | 0.0 | 96.22 |
| css | Panda | 5 | 31.97 | 36.73 | 0.08 | 29.81 | 38.32 | 66.67 | 0.0 | 92.31 |
| css | styled-jsx | 3 | 49.93 | 0.0 | 0.0 | 8.17 | 54.55 | 0.0 | 0.0 | 77.14 |
| ui | shadcn(data-slot) | 6 | 0.0 | 0.0 | 91.02 | 8.59 | 0.0 | 54.98 | 0.0 | 100.0 |
| ui | Angular Material | 5 | 0.0 | 20.15 | 0.0 | 62.88 | 0.0 | 60.0 | 0.0 | 90.8 |
| ui | Radix | 5 | 0.01 | 0.0 | 79.22 | 9.28 | 0.0 | 41.14 | 0.0 | 98.18 |
| ui | Chakra | 4 | 56.34 | 36.08 | 0.14 | 8.65 | 58.33 | 35.09 | 0.0 | 85.62 |
| ui | MUI | 4 | 32.7 | 45.27 | 0.0 | 21.0 | 42.81 | 31.82 | 0.0 | 82.51 |
| ui | Mantine | 4 | 36.0 | 40.16 | 0.04 | 23.83 | 41.89 | 46.25 | 0.0 | 86.09 |
| ui | react-bootstrap? | 4 | 3.58 | 2.13 | 0.17 | 50.5 | 29.16 | 2.56 | 0.0 | 90.61 |
| ui | Headless UI | 3 | 0.0 | 0.0 | 82.49 | 17.51 | 0.0 | 25.0 | 0.0 | 97.49 |
| ui | Vuetify | 3 | 0.0 | 26.92 | 17.77 | 41.13 | 0.0 | 22.45 | 0.0 | 84.25 |
| ui | antd | 3 | 19.83 | 48.34 | 0.11 | 31.73 | 29.72 | 16.28 | 0.0 | 80.0 |
| ui | element-ui | 3 | 0.0 | 54.87 | 0.0 | 45.13 | 0.0 | 4.92 | 0.0 | 72.41 |
| ui | Ark/Zag(data-scope/part) | 2 | 28.54 | 14.38 | 29.99 | 27.09 | 29.48 | 46.85 | 0.0 | 92.77 |
| ui | React Aria | 2 | 16.41 | 0.0 | 39.4 | 44.19 | 22.46 | 50.84 | 0.98 | 94.62 |

## T4 id 构成
| 组 | 元素带 id % | id 中 自动生成% | 计数型% | 语义% | 骨架 id 自动% |
|---|---|---|---|---|---|
| 全部 | 3.6（0–19，n=83） | 5.9（0–97，n=83） | 0.0（0–96，n=83） | 80.0（3–100，n=83） | 4.1（0–100，n=57） |
| 官网/文档 | 3.3（1–18，n=28） | 8.1（0–97，n=28） | 0.0（0–96，n=28） | 74.7（3–100，n=28） | 0.0（0–100，n=25） |
| 生产站 | 3.6（0–19，n=45） | 10.7（0–97，n=45） | 0.0（0–27，n=45） | 82.6（3–100，n=45） | 4.1（0–100，n=25） |
| 后台模板 | 3.3（0–10，n=10） | 5.4（0–89，n=10） | 0.0（0–9，n=10） | 93.8（11–100，n=10） | 37.5（0–100，n=7） |
| 非后台(官网+生产) | 3.6（0–19，n=73） | 10.7（0–97，n=73） | 0.0（0–96，n=73） | 80.0（3–100，n=73） | 2.0（0–100，n=50） |

合并全部站点的 id：auto 33.5%，counter 12.4%，semantic 54.1%（id 总数 4776，n=83 站）

各站 top_id_rules 合计（命中次数，只计每站前若干条）：ends-with-small-number 592，4+digits 364，react-useId 345，react-aria 304，uuid 248，hash-segment 131，angular-material-n 108，rc-n 29，radix 22，vuetify-n 15，el-id 14，headlessui 8，long-hex 7，mui-n 4

## T5 刷新（run1 vs run2，新 context 整页重载）：合并全部站点的变化率

**r1r2**

| 区域 | 种类 | 类别 | n | 变化 | 变化% |
|---|---|---|---|---|---|
| sk | class_token | generated | 6928 | 49 | 0.71 |
| sk | class_token | library | 4798 | 0 | 0.0 |
| sk | class_token | atomic | 28740 | 0 | 0.0 |
| sk | class_token | semantic | 19365 | 109 | 0.56 |
| sk | id | auto | 388 | 10 | 2.58 |
| sk | id | counter | 90 | 4 | 4.44 |
| sk | id | semantic | 447 | 0 | 0.0 |
| sk | element_attr | id | 925 | 14 | 1.51 |
| sk | element_attr | class | 16969 | 44 | 0.26 |
| sk | element_attr | aria | 2749 | 13 | 0.47 |
| sk | element_attr | aria_idref | 416 | 12 | 2.88 |
| sk | element_attr | aria_other | 2454 | 1 | 0.04 |
| sk | element_attr | data_v | 695 | 0 | 0.0 |
| sk | element_attr | testid | 796 | 2 | 0.25 |
| sk | element_attr | name | 11611 | 1 | 0.01 |
| page | class_token | generated | 21896 | 307 | 1.4 |
| page | class_token | library | 13436 | 153 | 1.14 |
| page | class_token | atomic | 92623 | 724 | 0.78 |
| page | class_token | semantic | 65764 | 553 | 0.84 |
| page | id | auto | 1591 | 482 | 30.3 |
| page | id | counter | 593 | 6 | 1.01 |
| page | id | semantic | 2572 | 114 | 4.43 |
| page | element_attr | id | 4756 | 602 | 12.66 |
| page | element_attr | class | 60220 | 628 | 1.04 |
| page | element_attr | aria | 8028 | 224 | 2.79 |
| page | element_attr | aria_idref | 947 | 135 | 14.26 |
| page | element_attr | aria_other | 7495 | 91 | 1.21 |
| page | element_attr | data_v | 1904 | 0 | 0.0 |
| page | element_attr | testid | 1755 | 7 | 0.4 |
| page | element_attr | name | 17522 | 11 | 0.06 |

**r1r3**（只含 run3 判定为 SPA 的站）

| 区域 | 种类 | 类别 | n | 变化 | 变化% |
|---|---|---|---|---|---|
| sk | class_token | generated | 3789 | 85 | 2.24 |
| sk | class_token | library | 4237 | 41 | 0.97 |
| sk | class_token | atomic | 20046 | 0 | 0.0 |
| sk | class_token | semantic | 7055 | 8 | 0.11 |
| sk | id | auto | 211 | 199 | 94.31 |
| sk | id | counter | 9 | 4 | 44.44 |
| sk | id | semantic | 115 | 6 | 5.22 |
| sk | element_attr | id | 335 | 209 | 62.39 |
| sk | element_attr | class | 8675 | 123 | 1.42 |
| sk | element_attr | aria | 1585 | 79 | 4.98 |
| sk | element_attr | aria_idref | 102 | 57 | 55.88 |
| sk | element_attr | aria_other | 1558 | 22 | 1.41 |
| sk | element_attr | data_v | 470 | 0 | 0.0 |
| sk | element_attr | testid | 150 | 0 | 0.0 |
| sk | element_attr | name | 5600 | 16 | 0.29 |
| page | class_token | generated | 10615 | 517 | 4.87 |
| page | class_token | library | 10753 | 445 | 4.14 |
| page | class_token | atomic | 65093 | 724 | 1.11 |
| page | class_token | semantic | 27799 | 247 | 0.89 |
| page | id | auto | 877 | 714 | 81.41 |
| page | id | counter | 84 | 46 | 54.76 |
| page | id | semantic | 1085 | 122 | 11.24 |
| page | element_attr | id | 2046 | 882 | 43.11 |
| page | element_attr | class | 30917 | 849 | 2.75 |
| page | element_attr | aria | 4635 | 346 | 7.46 |
| page | element_attr | aria_idref | 385 | 204 | 52.99 |
| page | element_attr | aria_other | 4505 | 145 | 3.22 |
| page | element_attr | data_v | 673 | 0 | 0.0 |
| page | element_attr | testid | 415 | 6 | 1.45 |
| page | element_attr | name | 7995 | 31 | 0.39 |

## T6 刷新：逐站看「至少有 1 处变化」的站数（分母 = 该站该信号 n>0）

**r1r2**

| 信号 | 有该信号的站 | 有变化的站 | 变化最多的站（变化%） |
|---|---|---|---|
| 骨架 id | 57 | 8 | off-mantine-dev 100%; admin-vue-admin-template 100%; p-toddle-com-au 50%; off-react-spectrum-adobe-com--react-aria-components-html 50% |
| 骨架 class | 79 | 1 | p-agoda-com 52% |
| 骨架 aria-* | 73 | 6 | p-auro-alaskaair-com 33%; p-agoda-com 12%; admin-vue-element-admin 9%; admin-vue-admin-template 7% |
| 骨架 aria idref | 40 | 5 | p-auro-alaskaair-com 100%; admin-vue-element-admin 100%; admin-vue-admin-template 100%; off-docs-astro-build 80% |
| 骨架 data-v | 8 | 0 |  |
| 骨架 testid | 9 | 1 | p-agoda-com 29% |
| 骨架 可访问名称 | 79 | 1 | p-data-aliyun-com--product-sc 1% |
| 骨架 生成类 token | 38 | 1 | p-agoda-com 72% |
| 骨架 库前缀 token | 29 | 0 |  |
| 骨架 原子 token | 43 | 0 |  |
| 骨架 语义 token | 75 | 1 | p-agoda-com 33% |
| 整页 id | 83 | 19 | off-react-spectrum-adobe-com--react-aria-components-html 95%; admin-vue-manage-system 82%; p-avery-com 52%; p-toddle-com-au 50% |
| 整页 class | 83 | 15 | p-avery-com 18%; admin-react-admin 14%; p-agoda-com 11%; p-data-aliyun-com--product-sc 10% |
| 整页 aria | 81 | 20 | p-agoda-com 26%; off-react-spectrum-adobe-com--react-aria-components-html 22%; p-avery-com 19%; p-go-resend-com--tailwind 19% |
| 整页 名称 | 83 | 3 | p-superset-apache-org 5%; p-avery-com 1%; p-data-aliyun-com--product-sc 0% |

**r1r3**

| 信号 | 有该信号的站 | 有变化的站 | 变化最多的站（变化%） |
|---|---|---|---|
| 骨架 id | 32 | 19 | p-go-resend-com--tailwind 100%; p-adp-com 100%; off-react-spectrum-adobe-com--react-aria-components-html 100%; off-react-dev 100% |
| 骨架 class | 44 | 7 | off-material-angular-dev 39%; p-plotly-com 20%; off-ant-design--docs-react-introduce 19%; p-toddle-com-au 11% |
| 骨架 aria-* | 42 | 15 | p-plotly-com 48%; p-auro-alaskaair-com 33%; off-ant-design--docs-react-introduce 26%; off-nextjs-org--docs 17% |
| 骨架 aria idref | 23 | 14 | p-auro-alaskaair-com 100%; off-panda-css-com--docs 100%; off-nextjs-org--docs 100%; off-mui-com--material-ui 100% |
| 骨架 data-v | 4 | 0 |  |
| 骨架 testid | 3 | 0 |  |
| 骨架 可访问名称 | 44 | 4 | off-docs-astro-build 6%; p-adp-com 4%; off-panda-css-com--docs 1%; p-showmebus-com 0% |
| 骨架 生成类 token | 24 | 3 | off-ant-design--docs-react-introduce 26%; p-plotly-com 20%; p-toddle-com-au 9% |
| 骨架 库前缀 token | 20 | 2 | off-material-angular-dev 28%; p-plotly-com 3% |
| 骨架 原子 token | 21 | 0 |  |
| 骨架 语义 token | 40 | 1 | p-plotly-com 14% |
| 整页 id | 44 | 23 | off-react-spectrum-adobe-com--react-aria-components-html 97%; p-fonts-google-com 91%; off-mantine-dev 84%; admin-ant-design-pro 78% |
| 整页 class | 44 | 16 | admin-react-admin 36%; off-material-angular-dev 24%; p-plotly-com 12%; off-chakra-ui-com--docs-get-started-installation 9% |
| 整页 aria | 43 | 23 | p-plotly-com 31%; off-react-spectrum-adobe-com--react-aria-components-html 26%; p-go-resend-com--tailwind 21%; admin-shadcn-admin 15% |
| 整页 名称 | 44 | 6 | p-superset-apache-org 7%; off-docs-astro-build 5%; p-adp-com 3%; p-coderabbit-ai 1% |

## T7 ariaSnapshot 与 MCP ref 稳定性
| 组 | r1r2 body 相似度 | r1r2 骨架 相似度 | r1r2 MCP ref 相同% | r1r3 骨架 相似度(SPA) | r1r3 MCP ref 相同%(SPA) |
|---|---|---|---|---|---|
| 全部 | 1.0（0–1，n=83） | 1.0（1–1，n=83） | 100.0（1–100，n=83） | 1.0（0–1，n=44） | 12.9（0–100，n=44） |
| 官网/文档 | 1.0（1–1，n=28） | 1.0（1–1，n=28） | 100.0（63–100，n=28） | 1.0（0–1，n=20） | 9.0（0–100，n=20） |
| 生产站 | 1.0（1–1，n=45） | 1.0（1–1，n=45） | 100.0（1–100，n=45） | 1.0（1–1，n=18） | 10.2（0–100，n=18） |
| 后台模板 | 1.0（0–1，n=10） | 1.0（1–1，n=10） | 100.0（26–100，n=10） | 1.0（1–1，n=6） | 36.1（13–96，n=6） |
| 非后台(官网+生产) | 1.0（1–1，n=73） | 1.0（1–1，n=73） | 100.0（1–100，n=73） | 1.0（0–1，n=38） | 9.0（0–100，n=38） |

r1r2：骨架 ariaSnapshot 完全相同 77/83 站；body ariaSnapshot 完全相同 59/83 站；MCP ref 全部相同 71/83 站。
MCP ref 相同% 最低的站（r1r2）：p-data-aliyun-com--product-sc 1.23；p-agoda-com 3.12；p-sanity-io--studio 9.81；p-go-resend-com--tailwind 17.41；p-avery-com 19.58；admin-react-admin 26.46；admin-ngx-admin 36.64；off-getbootstrap-com--docs 62.87；off-vuetifyjs-com 70.65；admin-vue-element-admin 98.4

run3 状态：{'True': 44, 'False': 23, '(no run3)': 16}；SPA 站 n=44
| SPA 站 | 点击的链接 | 返回方式 | 回到原 URL | 骨架未对齐% | 骨架 id 变% | 骨架 class 变% | 骨架 aria 变% | MCP ref 同% |
|---|---|---|---|---|---|---|---|---|
| admin-vue-element-admin | Documentation | click-nav-link | True | 0.0 | 37.5 | 0.0 | 8.89 | 95.74 |
| admin-ant-design-pro | Welcome | history.back | True | 15.68 | 83.33 | 0.51 | 8.33 | 27.99 |
| admin-react-admin | Orders | history.back | True | 0.45 | 0.0 | 0.0 | 0.0 | 12.53 |
| admin-ngx-admin | E-commerce | history.back | True | 0.0 |  | 0.0 | 0.0 | 36.64 |
| admin-vue-admin-template | Form | click-nav-link | True | 0.0 | 100.0 | 0.0 | 7.14 | 83.87 |
| admin-shadcn-admin | Tasks | click-nav-link | True | 0.0 | 37.5 | 0.0 | 2.63 | 35.54 |
| off-react-dev | v19.3 | click-nav-link | True | 0.78 | 100.0 | 0.0 | 0.0 | 13.35 |
| off-nextjs-org--docs |  | click-nav-link | True | 0.0 | 95.12 | 0.0 | 17.14 | 31.85 |
| off-preactjs-com--guide-v10-getting-started | PREACT | history.back | True | 0.0 |  | 0.0 | 0.0 | 8.98 |
| off-vuejs-org--guide-introduction-html | Vue.js | back-error: page.click: Timeout 10000ms exceeded. | True | 0.19 | 0.0 | 0.0 | 0.0 | 5.45 |
| off-docs-astro-build | Tutorial | none-needed(url unchanged) | True | 0.0 | 36.36 | 0.0 | 8.33 | 83.48 |
| off-svelte-dev--docs | Svelte | click-nav-link | True | 0.0 |  | 0.0 | 0.0 | 40.43 |
| off-angular-dev--overview | Angular homepage | history.back | True | 0.0 | 0.0 | 0.0 | 0.0 | 20.98 |
| off-tailwindcss-com--docs | Editor setup | history.back | True | 0.0 |  | 0.0 | 0.0 | 80.95 |
| off-styled-components-com--docs | styled-components | click-nav-link | True | 0.0 | 0.0 | 0.0 | 0.0 | 15.64 |
| off-stylexjs-com--docs-learn |  | click-nav-link | True | 0.0 | 0.0 | 0.0 | 0.0 | 0.42 |
| off-panda-css-com--docs | Panda CSS home | click-nav-link | True | 0.0 | 100.0 | 0.0 | 5.56 | 1.55 |
| off-radix-ui-com | Vision | history.back | True | 0.0 | 0.0 | 0.0 | 0.0 | 100.0 |
| off-mui-com--material-ui | Go to the homepage | history.back | True | 0.0 | 100.0 | 0.0 | 7.69 | 2.05 |
| off-react-spectrum-adobe-com--react-aria-components-html | Docs | click-nav-link | True | 0.0 | 100.0 | 0.0 | 0.0 | 0.15 |
| off-ant-design--docs-react-introduce | Ant Design | click-nav-link | True | 0.0 | 20.0 | 18.78 | 26.32 | 9.11 |
| off-mantine-dev | Colors generator | click-nav-link | True | 0.0 | 100.0 | 0.0 | 0.0 | 0.84 |
| off-material-angular-dev | Components | back-error: page.click: Timeout 10000ms exceeded. | True | 0.55 | 0.0 | 38.89 | 0.0 | 15.32 |
| off-chakra-ui-com--docs-get-started-installation | Chakra UI, Back to homepage | click-nav-link | True | 0.0 | 45.0 | 0.0 | 0.0 | 2.21 |
| off-react-bootstrap-github-io | React Bootstrap | history.back | True | 0.0 | 0.0 | 0.0 | 0.0 | 0.34 |
| off-vuetifyjs-com |  | history.back | False | 0.0 | 36.0 | 0.0 | 3.6 | 0.0 |
| p-starter-hive-vercel-app | Contributors | click-nav-link | True | 0.0 | 0.0 | 0.0 | 0.0 | 55.56 |
| p-toddle-com-au | Subsidy Calculator | click-nav-link | True | 0.0 | 50.0 | 11.11 | 0.0 | 1.38 |
| p-tipe-io | Tipe raises $2.1m seed round t | click-nav-link | True | 0.0 | 0.0 | 0.0 |  | 0.0 |
| p-ambient-rvx-web-app | Playground | click-nav-link | True | 0.0 |  | 0.0 | 0.0 | 8.88 |
| p-thebridge-dev | IDENTITY & AUTH | click-nav-link | True | 0.0 |  | 0.0 | 0.0 | 24.37 |
| p-auro-alaskaair-com | Design philosophy | history.back | True | 0.0 | 0.0 | 0.0 | 33.33 | 8.05 |
| p-coderabbit-ai | Customers | click-nav-link | True | 0.0 | 0.0 | 0.0 | 3.16 | 11.46 |
| p-go-resend-com--tailwind | Resend | none-needed(url unchanged) | False | 0.0 | 100.0 | 2.7 | 4.55 | 0.1 |
| p-superset-apache-org | Users | click-nav-link | True | 0.0 |  | 0.0 | 0.0 | 1.8 |
| p-redbullmusicacademy-com | About | click-nav-link | True | 0.0 |  | 0.0 | 0.0 | 0.0 |
| p-auditzap-io | Free tools | click-nav-link | True | 0.0 |  | 0.0 | 0.0 | 2.51 |
| p-showmebus-com | ShowMeBus | history.back | True | 0.0 | 0.0 | 0.0 | 0.0 | 30.23 |
| p-valla-app | Newsletter | history.back | True | 0.0 |  | 0.0 |  | 100.0 |
| p-fonts-google-com | language
Noto | click-nav-link | True | 0.34 | 96.3 | 0.0 | 6.35 | 15.21 |
| p-vizz-fm | How It Works | click-nav-link | True | 0.0 |  | 0.0 | 0.0 | 83.66 |
| p-moonorganizer-com--calendar | MY BIORHYTHMS | none-needed(url unchanged) | True | 0.0 |  | 1.64 | 0.0 | 100.0 |
| p-adp-com | Why ADP | click-nav-link | True | 3.29 | 100.0 | 0.0 | 0.0 | 4.92 |
| p-plotly-com | Examples | click-nav-link | True | 2.91 | 50.0 | 19.93 | 47.62 | 24.76 |

## T8 交互元素可定位性（可见交互元素；中位数（范围，n=站数））
| 指标 | 官网/文档 | 生产站 | 后台模板 | 非后台 |
|---|---|---|---|---|
| 交互元素数 | 111.0（20–1452，n=28） | 72.0（2–421，n=45） | 74.5（9–115，n=10） | 84.0（2–1452，n=73） |
| 有 data-testid 类属性% | 0.0（0–0，n=28） | 0.0（0–82，n=45） | 0.0（0–0，n=10） | 0.0（0–82，n=73） |
| 有任意 test 属性% | 0.0（0–0，n=28） | 0.0（0–82，n=45） | 0.0（0–0，n=10） | 0.0（0–82，n=73） |
| 有可访问名称% | 98.9（55–100，n=28） | 95.1（4–100，n=45） | 92.0（22–100，n=10） | 97.1（4–100，n=73） |
| 名称来自文本% | 92.6（19–100，n=28） | 89.4（24–100，n=45） | 92.7（57–100，n=10） | 91.4（19–100，n=73） |
| 名称来自 aria-label% | 6.7（0–58，n=28） | 6.1（0–73，n=45） | 6.4（0–43，n=10） | 6.2（0–73，n=73） |
| 来自 labelledby% | 0.0（0–23，n=28） | 0.0（0–5，n=45） | 0.0（0–3，n=10） | 0.0（0–23，n=73） |
| 来自 title% | 0.0（0–3，n=28） | 0.0（0–3，n=45） | 0.0（0–3，n=10） | 0.0（0–3，n=73） |
| 按钮/链接无名称% | 0.0（0–42，n=28） | 2.9（0–96，n=45） | 0.0（0–50，n=10） | 0.1（0–96，n=73） |
| 伪按钮(仅 cursor:pointer)% | 0.0（0–1，n=28） | 0.0（0–20，n=45） | 4.5（0–44，n=10） | 0.0（0–20，n=73） |
| role 为 generic/无% | 0.4（0–39，n=28） | 0.3（0–96，n=45） | 5.3（0–44，n=10） | 0.3（0–96，n=73） |
| 有 id% | 0.6（0–49，n=28） | 3.5（0–47，n=45） | 1.7（0–33，n=10） | 2.4（0–49，n=73） |
| 有非自动 id% | 0.0（0–13，n=28） | 1.6（0–17，n=45） | 0.0（0–11，n=10） | 0.0（0–17，n=73） |
| 至少 1 个非哈希 class% | 73.0（0–100，n=28） | 78.0（0–100，n=45） | 95.5（72–100，n=10） | 78.0（0–100，n=73） |
| 链接有 href% | 100.0（83–100，n=28） | 100.0（60–100，n=44） | 87.5（26–100，n=9） | 100.0（60–100，n=72） |

骨架区内：
| 指标(骨架) | 官网/文档 | 生产站 | 后台模板 | 非后台 |
|---|---|---|---|---|
| 交互元素数 | 52.5（3–198，n=28） | 13.0（0–384，n=45） | 33.0（3–67，n=10） | 20.0（0–384，n=73） |
| 有 data-testid 类属性% | 0.0（0–0，n=28） | 0.0（0–89，n=41） | 0.0（0–0，n=10） | 0.0（0–89，n=69） |
| 有任意 test 属性% | 0.0（0–0，n=28） | 0.0（0–89，n=41） | 0.0（0–0，n=10） | 0.0（0–89，n=69） |
| 有可访问名称% | 100.0（70–100，n=28） | 100.0（0–100，n=41） | 96.5（33–100，n=10） | 100.0（0–100，n=69） |
| 名称来自文本% | 85.6（0–100，n=28） | 92.9（0–100，n=39） | 94.2（52–100，n=10） | 92.0（0–100，n=67） |
| 名称来自 aria-label% | 11.0（0–100，n=28） | 1.1（0–100，n=39） | 5.0（0–48，n=10） | 6.8（0–100，n=67） |
| 来自 labelledby% | 0.0（0–11，n=28） | 0.0（0–14，n=39） | 0.0（0–0，n=10） | 0.0（0–14，n=67） |
| 来自 title% | 0.0（0–2，n=28） | 0.0（0–6，n=39） | 0.0（0–0，n=10） | 0.0（0–6，n=67） |
| 按钮/链接无名称% | 0.0（0–18，n=28） | 0.0（0–100，n=41） | 0.0（0–12，n=9） | 0.0（0–100，n=69） |
| 伪按钮(仅 cursor:pointer)% | 0.0（0–1，n=28） | 0.0（0–33，n=41） | 0.0（0–8，n=10） | 0.0（0–33，n=69） |
| role 为 generic/无% | 0.0（0–18，n=28） | 0.0（0–100，n=41） | 0.0（0–10，n=10） | 0.0（0–100，n=69） |
| 有 id% | 0.0（0–33，n=28） | 0.0（0–43，n=41） | 0.0（0–33，n=10） | 0.0（0–43，n=69） |
| 有非自动 id% | 0.0（0–21，n=28） | 0.0（0–17，n=41） | 0.0（0–33，n=10） | 0.0（0–21，n=69） |
| 至少 1 个非哈希 class% | 70.1（1–100，n=28） | 100.0（0–100，n=41） | 96.8（73–100，n=10） | 94.4（0–100，n=69） |
| 链接有 href% | 100.0（65–100，n=28） | 100.0（45–100，n=41） | 80.0（27–100，n=9） | 100.0（45–100，n=69） |

后台模板逐站：
| 模板 | 框架 | UI 库 | 交互n | testid% | 有名称% | 按钮/链接无名称% | 伪按钮% | generic% | 非自动id% | 非哈希class% | 链接href% | r1r2 骨架id变% | r1r2 ref同% |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| vue-element-admin | Vue2 | element-ui | 57 | 0.0 | 70.18 | 10.0 | 24.56 | 26.32 | 5.26 | 80.7 | 94.12 | 37.5 | 98.4 |
| adminlte | jQuery | AdminLTE-like | 74 | 0.0 | 93.24 | 0.0 | 2.7 | 2.7 | 0.0 | 89.19 | 25.93 |  | 100.0 |
| tabler |  | Tabler | 115 | 0.0 | 95.65 | 0.0 | 0.0 | 4.35 | 3.48 | 97.39 | 34.33 | 0.0 | 100.0 |
| ant-design-pro | React | antd | 75 | 0.0 | 80.0 | 0.0 | 12.0 | 22.67 | 0.0 | 72.0 | 100.0 | 0.0 | 98.43 |
| react-admin | React | MUI | 103 | 0.0 | 100.0 | 0.0 | 0.0 | 0.0 | 0.0 | 96.12 | 100.0 | 0.0 | 26.46 |
| ngx-admin | Angular+Lit | Angular Material+Nebular | 87 | 0.0 | 90.8 | 5.95 | 0.0 | 3.45 | 0.0 | 96.55 | 73.24 |  | 36.64 |
| gentelella |  |  | 79 | 0.0 | 87.34 | 0.0 | 12.66 | 12.66 | 0.0 | 94.94 | 100.0 |  | 100.0 |
| vue-template | Vue2 | element-ui | 16 | 0.0 | 93.75 | 0.0 | 6.25 | 6.25 | 0.0 | 81.25 | 87.5 | 100.0 | 100.0 |
| vue-manage-system | Vue3 | element-plus | 9 | 0.0 | 22.22 | 50.0 | 44.44 | 44.44 | 11.11 | 100.0 |  | 0.0 | 100.0 |
| shadcn-admin | React | Radix+shadcn(data-slot) | 31 | 0.0 | 93.55 | 0.0 | 0.0 | 0.0 | 0.0 | 100.0 | 75.0 | 0.0 | 100.0 |

交互元素 testid 覆盖为 0 的站：76/83；≥50% 的站：2/83

## T9 排名（data/rankings.csv）

**A 框架/元框架**（下载窗口 2026-11-09..2026-12-08）

| # | 包 | 月下载 | 仓库 | star | 最新版 | 来源 | 入选 |
|---|---|---|---|---|---|---|---|
| 1 | react | 1171.5M | react/react | 252541 | 19.3.1 | 用户列表 | 前10 |
| 2 | next | 398.7M | vercel/next.js | 144063 | 16.5.1 | 用户列表 | 前10 |
| 3 | preact | 262.8M | preactjs/preact | 39048 | 11.3.0 | 用户列表 | 前10 |
| 4 | vue | 115.5M | vuejs/core | 55312 | 3.5.47 | 用户列表 | 前10 |
| 5 | jquery | 75.9M | jquery/jquery | 60064 | 4.1.0 | 用户列表 | 前10 |
| 6 | solid-js | 55.3M | solidjs/solid | 37130 | 2.0.5 | 用户列表 | 前10 |
| 7 | astro | 54.3M | withastro/astro | 64675 | 7.4.14 | 用户列表 | 前10 |
| 8 | svelte | 44.8M | sveltejs/svelte | 90358 | 5.60.2 | 用户列表 | 前10 |
| 9 | lit | 44.5M | lit/lit | 21923 | 3.3.3 | 用户列表 | 前10 |
| 10 | @angular/core | 37.1M | angular/angular | 101760 | 22.3.3 | 用户列表 | 前10 |
| 11 | @sveltejs/kit | 21.8M | sveltejs/kit | 20940 | 3.5.2 | 用户列表 | — |
| 12 | nuxt | 15.5M | nuxt/nuxt | 61215 | 4.7.1 | 用户列表 | — |

**B CSS 方案**（下载窗口 2026-11-09..2026-12-08）

| # | 包 | 月下载 | 仓库 | star | 最新版 | 来源 | 入选 |
|---|---|---|---|---|---|---|---|
| 1 | tailwindcss | 806.8M | tailwindlabs/tailwindcss | 99240 | 4.3.5 | 用户列表 | 前10 |
| 2 | styled-jsx | 367.4M | vercel/styled-jsx | 7768 | 5.1.7 | 用户列表 | 前10 |
| 3 | sass | 191.6M | sass/dart-sass | 4243 | 1.109.0 | 用户列表 | 前10 |
| 4 | @emotion/react | 125.1M | emotion-js/emotion | 18047 | 11.14.0 | 用户列表 | 前10 |
| 5 | styled-components | 64.1M | styled-components/styled-components | 41044 | 6.7.0 | 用户列表 | 前10 |
| 6 | less | 63.1M | less/less.js | 17002 | 4.9.1 | 用户列表 | 前10 |
| 7 | bootstrap | 35.3M | twbs/bootstrap | 175175 | 5.3.9 | 用户列表 | 前10 |
| 8 | @vanilla-extract/css | 15.0M | vanilla-extract-css/vanilla-extract | 10460 | 1.21.3 | 用户列表 | 前10 |
| 9 | @stylexjs/stylex | 11.6M | meta/stylex | 10560 | 0.19.2 | 补充 | 前10 |
| 10 | @pandacss/dev | 3.8M | chakra-ui/panda | 6271 | 2.6.0 | 用户列表 | 前10 |
| 11 | unocss | 3.7M | unocss/unocss | 19000 | 66.14.0 | 用户列表 | — |

**C UI 组件库**（下载窗口 2026-11-09..2026-12-08）

| # | 包 | 月下载 | 仓库 | star | 最新版 | 来源 | 入选 |
|---|---|---|---|---|---|---|---|
| 1 | @radix-ui/react-dialog | 427.8M | radix-ui/primitives | 19834 | 1.3.4 | 用户列表 | 前10 |
| 2 | @mui/material | 64.3M | mui/material-ui | 99472 | 9.6.0 | 用户列表 | 前10 |
| 3 | @headlessui/react | 43.2M | tailwindlabs/headlessui | 28859 | 2.2.10 | 用户列表 | 前10 |
| 4 | react-aria-components | 38.8M | adobe/react-spectrum | 16119 | 1.23.0 | 补充 | 前10 |
| 5 | antd | 23.3M | ant-design/ant-design | 100536 | 6.7.3 | 用户列表 | 前10 |
| 6 | @mantine/core | 16.7M | mantinedev/mantine | 32093 | 9.9.0 | 用户列表 | 前10 |
| 7 | @angular/material | 14.3M | angular/components | 25049 | 22.3.2 | 补充 | 前10 |
| 8 | @chakra-ui/react | 10.0M | chakra-ui/chakra-ui | 40791 | 3.38.0 | 用户列表 | 前10 |
| 9 | react-bootstrap | 7.4M | react-bootstrap/react-bootstrap | 22613 | 2.10.10 | 用户列表 | 前10 |
| 10 | vuetify | 6.1M | vuetifyjs/vuetify | 41063 | 4.4.0 | 用户列表 | 前10 |
| 11 | primevue | 4.9M | primefaces/primevue | 14454 | 5.0.6 | 用户列表 | — |
| 12 | @heroui/react | 4.8M | heroui-inc/heroui | 31390 | 3.2.9 | 用户列表 | — |

未参与排名的候选（理由见 note）：

| cat | 包 | 月下载 | 理由 |
|---|---|---|---|
| A | react-router | 347.0M | 排除R2：主要是路由库（库模式与框架模式下载量无法区分）；State of JS 2025 meta-frameworks 中仅为 write-in(29) |
| A | @tanstack/react-start | 65.8M | 排除R3：State of JS 2025 仅为 write-in(235)，非主列表；且月下载量 2026-03→06 从 2.6M 涨到 78.5M（约30倍），疑似依赖/脚手 |
| A | vitepress | 8.5M | 排除R3：未出现在任何调查主列表 |
| A | @remix-run/react | 4.0M | 排除R1：Remix 已并入 react-router（旧包名） |
| A | ember-source | 1.7M | 排除R3：State of JS 2024/2025 仅为 write-in |
| B | postcss | 1880.5M | 排除R2：CSS 转换框架，几乎所有构建链间接安装，不是可在 DOM 上体现的样式写法（若计入将排第1） |
| B | @tailwindcss/vite | 304.3M | 排除R1：与 tailwindcss 同一项目（v4 的 Vite 插件），不可重复计数 |
| B | @emotion/styled | 80.7M | 排除R1：与 @emotion/react 同一项目 |
| B | sass-embedded | 49.3M | 排除R1：与 sass 同一项目 |
| B | stylus | 15.7M | 排除R4：最后一次发布 2024-10-20，超过12个月 |
| B | jss | 12.7M | 排除R4：最后一次发布 2023-02-09；下载主要来自旧版 MUI v4 |
| C | @base-ui/react | 136.5M | 排除R3：State of React 2025 仅为 write-in(49)；月下载量 2025-12→2026-11 从 0.3M 涨到 127.6M |
| C | radix-ui | 124.8M | 排除R1：与 @radix-ui/react-dialog 同属 radix-ui/primitives（单包形式），按用户指定用 react-dialog 代表 |
| C | @adobe/react-spectrum | 9.4M | 排除R3：未出现在调查主列表 |
| C | @ariakit/react | 9.3M | 排除R3：State of React 2025 仅为 write-in(7)；被 @wordpress/components 依赖 |
| C | @ark-ui/react | 6.4M | 排除R3：State of React 2025 仅为 write-in(9)；是 @chakra-ui/react v3 的依赖（registry 已核实） |
| C | daisyui | 6.4M | 排除R3：State of React 2025 仅为 write-in(19)；Tailwind 插件 |
| C | @fluentui/react-components | 2.8M | 排除R3：State of React 2025 仅为 write-in(9) |
