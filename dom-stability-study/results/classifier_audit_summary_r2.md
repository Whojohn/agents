# 分类器核查结果（盲审 r2）

方法：每个分类器类别用固定种子 20261211 从全部 108 个页面的 class token 中随机抽 50 个（scripts/measure/summarize.mjs --audit）。
main agent 去掉了分类器标签、换了 id、用种子 `20261211|audit-blind` 打乱行序，生成 classifier_audit_blind.csv。
核查员是独立的 AI agent（不是人类），看不到分类器规则和结果，只用类别定义与原始页面判断（见 logs/classifier-audit.md）。
因为是按分类器类别分层抽样，下表每类的「一致率」相当于该类别的**精确率**（被分到这一类的 token 中，核查员同意的比例），不是召回率。

| 分类器类别 | n | 一致 | 一致率 | 排除 low 置信度后 一致/n | 核查员给的标签分布 |
|---|---|---|---|---|---|
| hash | 50 | 50 | 100% | 50/50 (100%) | hash 50 |
| library | 50 | 49 | 98% | 46/46 (100%) | library 49, semantic 1 |
| atomic | 50 | 50 | 100% | 50/50 (100%) | atomic 50 |
| semantic | 50 | 35 | 70% | 29/35 (83%) | semantic 35, library 7, atomic 6, ambiguous 1, hash 1 |
| **合计** | 200 | 184 | 92% | 175/181 (97%) | |

## 不一致的 token

| blind_id | token | 站点 | 分类器 | 分类器规则 | 核查员 | 置信度 | 核查员理由 |
|---|---|---|---|---|---|---|---|
| T005 | `undefined` | B-styled-jsx-official | semantic | other | ambiguous | low | literal 'undefined' from CSS-module/build bug; neither semantic nor clear hash |
| T013 | `wp-block-navigation-submenu__toggle` | C-mui-material-prod-1 | semantic | other | library | low | WordPress core block class; treated as third-party framework; alt semantic |
| T014 | `padding-top-20` | B-styled-components-prod-1 | semantic | other | atomic | medium | custom theme utility (padding-top-20); single-purpose |
| T030 | `padding-64-mob` | A-next-prod-2 | semantic | other | atomic | low | custom single-purpose spacing utility; alt semantic |
| T032 | `sticky-widget` | C-react-aria-components-prod-1 | semantic | other | library | low | Monaco editor sticky-scroll widget (parent overlayWidgets/overflow-guard); alt semantic |
| T038 | `container-xl` | B-styled-jsx-official | semantic | other | atomic | medium | Bootstrap/Primer container-xl layout helper; grid-like so atomic per convention; alt library |
| T078 | `overlayWidgets` | C-react-aria-components-prod-1 | semantic | other | library | high |  |
| T107 | `lbxbdq7j` | B-vanilla-extract-css-prod-1 | semantic | other | hash | high |  |
| T154 | `transform-gpu` | A-react-official | semantic | other | atomic | high |  |
| T155 | `fgColor-default` | B-styled-jsx-official | semantic | other | atomic | low | Primer utility (colour) class; alt library |
| T163 | `card-options` | ADM-gentelella | library | bootstrap | semantic | low | gentelella/template class; alt library |
| T166 | `thumbnail` | B-less-prod-2 | semantic | other | library | low | Bootstrap 3 thumbnail component; alt semantic |
| T172 | `wp-block-search__button-outside` | A-vue-prod-1 | semantic | other | library | low | WordPress core block class; alt semantic |
| T173 | `slider-mouseover` | C-react-aria-components-prod-1 | semantic | other | library | low | Monaco editor internal class; alt semantic |
| T177 | `save-preference-btn-handler` | A-next-prod-1 | semantic | other | library | high |  |
| T195 | `l-col--offset-md-1` | B-emotion-react-prod-2 | semantic | other | atomic | low | grid offset helper in custom l- layout system; alt semantic |
