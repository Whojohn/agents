| 类 | 若计入的名次 | 包 | npm 月下载 | 排除理由（rankings_all.csv status 列，截断到 160 字） |
|---|---|---|---|---|
| A | 1 | vite | 1,253,851,523 | build tool / dev server, not a UI framework (it is a dependency of nearly every modern toolchain) |
| A | 2 | @vitejs/plugin-react | 617,063,744 | build plugin, not a framework |
| A | 3 | react-router | 349,672,325 | routing library (main-agent decision 2026-12-11: not counted); framework-mode-only package @react-router/dev has just 19.6M downloads (outside top 10 anyway). O |
| A | 5 | react-native | 96,298,372 | native (non-DOM) renderer; DOM locators not applicable |
| B | 1 | postcss | 1,892,837,141 | CSS processing tool (parser/transformer infrastructure used by tailwind/autoprefixer/vite etc.), not a styling approach that app authors choose |
| B | 3 | @tailwindcss/postcss | 258,725,472 | sub-package/plugin of tailwindcss (same repo), not counted twice |
| B | 6 | @emotion/styled | 81,394,180 | sub-package of emotion; counted under @emotion/react |
| B | 6 | @mui/styled-engine | 66,915,594 | internal adapter of MUI |
| B | 8 | sass-embedded | 49,846,903 | alternative distribution of the Sass compiler (sass family); counted under sass |
| B | 9 | @emotion/css | 28,415,037 | sub-package of emotion; counted under @emotion/react |
| B | 9 | @tailwindcss/cli | 19,382,693 | sub-package of tailwindcss, not counted twice |
| C | 3 | @mui/system | 68,969,058 | sub-package of @mui/material (same repo mui/material-ui) |
| C | 3 | radix-ui | 125,498,886 | unified re-export package of the same repo (radix-ui/primitives) as @radix-ui/react-dialog; user chose @radix-ui/react-dialog as the shadcn/ui representative; n |
| C | 3 | shadcn | 79,962,168 | CLI that copies source into the user's project; no runtime component package (its downloads are npx/CLI runs); shadcn/ui is represented by @radix-ui/react-dialo |
| C | 4 | @mui/icons-material | 46,544,432 | icon sub-package of MUI |
| C | 4 | react-native-web | 48,711,863 | React Native compatibility layer for the web, not a UI component library in the sense of this study |
| C | 7 | @ant-design/icons | 27,839,039 | icon sub-package of Ant Design |
| C | 8 | @ant-design/cssinjs | 20,787,138 | internal CSS-in-JS engine of Ant Design |
| C | 8 | @mantine/hooks | 18,491,461 | sub-package of @mantine/core |
| C | 8 | @mui/base | 20,375,136 | deprecated, replaced by @base-ui/react |
| C | 8 | @mui/x-data-grid | 20,416,826 | MUI X add-on, depends on @mui/material |
| C | 10 | @mui/lab | 15,195,825 | sub-package of MUI |

只列「若单独计入，名次会在前 11」的被排除包；名次 = 只把这一个包放回该类已计入的包里按下载量排序（其他被排除的包仍不计）。全部被排除的包及理由见 data/rankings_all.csv（status 以 excluded: 开头）。
