# 分类器核查结果（盲审 r1）

方法：每个分类器类别用固定种子 20261211 从全部 108 个页面的 class token 中随机抽 50 个（scripts/measure/summarize.mjs --audit）。
main agent 去掉了分类器标签、换了 id、用种子 `20261211|audit-blind` 打乱行序，生成 classifier_audit_blind.csv。
核查员是独立的 AI agent（不是人类），看不到分类器规则和结果，只用类别定义与原始页面判断（见 logs/classifier-audit.md）。
因为是按分类器类别分层抽样，下表每类的「一致率」相当于该类别的**精确率**（被分到这一类的 token 中，核查员同意的比例），不是召回率。

| 分类器类别 | n | 一致 | 一致率 | 排除 low 置信度后 一致/n | 核查员给的标签分布 |
|---|---|---|---|---|---|
| hash | 50 | 50 | 100% | 49/49 (100%) | hash 50 |
| library | 50 | 48 | 96% | 38/40 (95%) | library 48, atomic 2 |
| atomic | 50 | 48 | 96% | 48/49 (98%) | atomic 48, hash 1, library 1 |
| semantic | 50 | 28 | 56% | 22/32 (69%) | semantic 28, library 16, atomic 3, hash 3 |
| **合计** | 200 | 174 | 87% | 157/170 (92%) | |

## 不一致的 token

| blind_id | token | 站点 | 分类器 | 分类器规则 | 核查员 | 置信度 | 核查员理由 |
|---|---|---|---|---|---|---|---|
| T001 | `p2` | A-solid-js-prod-1 | semantic | other | atomic | low | p2: could be a UnoCSS/Windi padding utility (p-2 without dash) or a handwritten name; page CSS not inline. Alt semantic |
| T014 | `DocSearch-Button-Container` | B-less-official | semantic | other | library | medium | Algolia DocSearch widget class (third-party library, not a UI kit) |
| T020 | `osano-cm-info-dialog-header` | B-emotion-react-prod-1 | semantic | other | library | low | Osano consent-manager widget BEM class; third-party widget, alt semantic |
| T030 | `col-md-10` | B-less-prod-2 | library | bootstrap | atomic | medium | Bootstrap grid column class; per convention treated as atomic utility |
| T037 | `size-medium` | ADM-ngx-admin | semantic | other | library | low | Nebular (nb-) component modifier without prefix; alt semantic |
| T038 | `fi-account-widget-main` | ADM-filament | semantic | other | library | high |  |
| T047 | `m_870c4af` | B-jss-prod-1 | atomic | panda | hash | high |  |
| T051 | `mapboxgl-ctrl-top-left` | A-preact-prod-1 | semantic | other | library | high |  |
| T059 | `c0235` | B-jss-official | semantic | other | hash | medium | JSS counter class c0235 |
| T077 | `ot-plus-minus` | B-emotion-react-prod-2 | semantic | other | library | low | OneTrust cookie widget (ot-) class; third-party widget, alt semantic |
| T083 | `atwho-container` | A-vue-prod-2 | semantic | other | library | low | At.js plugin class; third-party widget, alt semantic |
| T084 | `oh19` | C-react-aria-components-official | semantic | other | hash | high |  |
| T086 | `mktoButtonRow` | C-mui-material-prod-1 | semantic | other | library | low | Marketo form generated class; third-party, alt semantic |
| T088 | `will-change-[transform,opacity]` | B-tailwindcss-official | semantic | other | atomic | high |  |
| T089 | `sr-only` | B-less-official | library | bootstrap | atomic | high |  |
| T094 | `swiper-button-prev` | C-headlessui-vue-prod-1 | semantic | other | library | medium | Swiper library class |
| T103 | `octicon-git-branch` | B-styled-jsx-official | semantic | other | library | low | GitHub Octicons icon class; alt semantic |
| T107 | `fp-duration` | B-styled-components-prod-1 | semantic | other | library | low | fp- prefix probably Flowplayer widget; alt semantic |
| T108 | `sm:rt-r-px-7` | C-radix-ui-react-dialog-official | atomic | variant | library | low | Radix Themes rt-r-* responsive utility class: library prefix but single-purpose utility. Alt atomic |
| T121 | `DocSearch-Search-Icon` | C-kobalte-core-official | semantic | other | library | medium | Algolia DocSearch widget class |
| T130 | `m1` | A-solid-js-prod-1 | semantic | other | atomic | low | m1 sits among Tailwind utilities; may be UnoCSS margin m1, or handwritten. Alt semantic |
| T131 | `apexcharts-tooltip-arrow` | ADM-tabler | semantic | other | library | medium | ApexCharts library class |
| T141 | `flag-country-gb` | ADM-tabler | semantic | other | library | low | Tabler flags CSS class; alt semantic |
| T151 | `icon-end` | ADM-ngx-admin | semantic | other | library | low | Nebular button modifier; alt semantic |
| T168 | `sidebar-menu` | ADM-adminlte | semantic | other | library | low | AdminLTE framework class; alt semantic |
| T169 | `Tj19` | C-react-aria-components-official | semantic | other | hash | high |  |
