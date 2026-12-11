| 比较 | 对象 | 变化方式 | 变化数 | 站点数 | 站点 |
|---|---|---|---|---|---|
| 刷新 r1↔r2 | id:auto | 随机前缀变、useId 部分不变（如 react-aria<随机数>-） | 106 | 2 | C-react-aria-components-official、C-react-aria-components-prod-1 |
| 刷新 r1↔r2 | id:auto | 其他（随机串 / 计数器 / uuid 等） | 36 | 4 | A-angular-core-official、B-jss-prod-1、C-base-ui-react-prod-1、C-mantine-core-official |
| 刷新 r1↔r2 | id:auto | React useId 序号平移 | 9 | 2 | B-vanilla-extract-css-prod-1、C-react-aria-components-prod-1 |
| 刷新 r1↔r2 | id:auto | React useId 客户端格式 → 服务端格式 | 2 | 1 | B-styled-jsx-official |
| 刷新 r1↔r2 | id:auto | 只在一边有 id | 1 | 1 | B-jss-prod-1 |
| 刷新 r1↔r2 | id:semantic | 其他（随机串 / 计数器 / uuid 等） | 2 | 1 | ADM-filament |
| SPA 往返 r1↔r3 | class-token:hash | 含 React useId 的 class token | 56 | 1 | C-antd-official |
| SPA 往返 r1↔r3 | class-token:semantic | 含 React useId 的 class token | 14 | 1 | B-styled-components-official |
| SPA 往返 r1↔r3 | id:auto | React useId 序号平移 | 98 | 1 | C-react-aria-components-official |
| SPA 往返 r1↔r3 | id:auto | 其他（随机串 / 计数器 / uuid 等） | 53 | 8 | A-angular-core-official、A-solid-js-official、A-tanstack-react-start-official、ADM-ant-design-pro、C-angular-material-prod-1、C-antd-prod-2、C-mantine-core-official、C-mantine-core-prod-1 |
| SPA 往返 r1↔r3 | id:auto | React useId 服务端格式（R）→ 客户端格式（r） | 52 | 7 | A-react-official、B-tailwindcss-official、B-tailwindcss-prod-2、B-vanilla-extract-css-prod-1、C-antd-official、C-mui-material-official、C-radix-ui-react-dialog-prod-2 |
| SPA 往返 r1↔r3 | id:semantic | 其他（随机串 / 计数器 / uuid 等） | 2 | 1 | ADM-filament |

只统计全页可见交互元素中已对齐、且值变化的 id（及 SPA 往返中变化的、内含 React useId 的 class token）。React useId 服务端渲染/水合时用大写 R（如 `_R_lblinpf7apflb_`），纯客户端渲染用小写 r（如 `_r_8_`），格式规则见 scripts/measure/README.md R5。来源：_extract/id_transitions.csv。
