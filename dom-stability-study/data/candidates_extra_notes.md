# Extra candidates: notes (compiled 2026-12-10)

npm download window for all figures: 2026-11-09..2026-12-08 (api.npmjs.org/downloads/point/last-month/<pkg>). Repos/deprecation from registry.npmjs.org/<pkg>.

## Sources actually read (no publication dates shown on pages; survey year given)
- State of JS 2025 front-end frameworks: https://2025.stateofjs.com/en-US/libraries/front-end-frameworks/ . Legend: React, Vue, Angular, Preact, Svelte, Alpine, Lit, Solid, Qwik, Stencil, HTMX (no usage numbers on page; not stated to be a ranking). Write-ins: Astro 163, Ember 49, Ripple 34, TanStack Start 33, Elm 30, Nuxt 26, Remix 25, Next.js 25.
- State of JS 2025 meta-frameworks: https://2025.stateofjs.com/en-US/libraries/meta-frameworks/ . Chart: Next.js, Nuxt, Gatsby, Remix, Astro, SvelteKit, Docusaurus, SolidStart, Fresh, Analog, Quasar. Write-ins: TanStack Start 235, TanStack Router 41, React Router 29, Meteor 13, Vike 12, Expo 12.
- State of JS 2024 front-end frameworks (used at work): https://2024.stateofjs.com/en-US/libraries/front-end-frameworks/ . React 8548, Vue 3976, Angular 3642, Svelte 1409, Lit 557, Preact 490, Alpine 389, Solid 345, HTMX 316, Stencil 235, Qwik 130. Write-ins: Astro 190, Ember 62.
- State of JS 2024 meta-frameworks (used at work): https://2024.stateofjs.com/en-US/libraries/meta-frameworks/ . Next.js 5147, Nuxt 1883, Astro 1461, SvelteKit 1015, Remix 720, Gatsby 618, Docusaurus 596, Analog 116, SolidStart 116, Fresh 82.
- State of CSS 2025 other tools: https://2025.stateofcss.com/en-US/other-tools/ . CSS frameworks: Tailwind 2041, Bootstrap 1194, None 1061, custom 953, shadcn/ui 766, Ant Design 264, Materialize 244, Bulma 191, Open Props 170, UnoCSS 154. CSS-in-JS: None 2110, CSS Modules 1037, Styled Components 870, Emotion 382, Styled JSX 332, vanilla-extract 98, JSS 88, Panda 62, StyleX 48, Linaria 18. Preprocessors: Sass 2434, PostCSS 1517, Less 376, Lightning CSS 360, Stylus 78.
- State of CSS 2024: https://2024.stateofcss.com/en-US/tools/ . Frameworks: Tailwind 3657, Bootstrap 2623, Ant Design 646, Materialize 614, Bulma 446, Foundation 362, Open Props 286, UnoCSS 272, Semantic UI 260. CSS-in-JS: CSS Modules 2113, Styled Components 2043, Emotion 876, Styled JSX 675, vanilla-extract 235, JSS 210, Panda 146.
- State of React 2025 component libraries: https://2025.stateofreact.com/en-US/libraries/component-libraries/ . MUI still #1 in usage, shadcn/ui close behind; chart also lists Ant Design, Chakra, Headless UI, Radix, React Bootstrap, React Aria, Mantine, Magic UI, HeroUI (no values). Other: Base UI 49, daisyUI 19, Fluent UI 9, Ark UI 9, PrimeReact 8, Ariakit 7, Tamagui 6.
- Web search (secondary, not verified against primary): blog figures PrimeVue ~480k, Element Plus ~350k, Quasar ~190k weekly downloads (Jan 2026, DEV Community); State of CSS 2025 Tailwind 37% vs Bootstrap 21.6% quoted by tailkits.com (not confirmed on the primary page).

## Not fetched / gaps
- State of Vue / State of React usage percentages: pages gave no numbers.
- https://2025.stateofcss.com/en-US/technologies/css-frameworks/ returned 404; the other-tools page was used instead.
- npmtrends comparisons and npm registry keyword search (/-/v1/search) were not used; candidates came from survey lists plus the user's ideas, each checked by downloads API.
- No Chinese-ecosystem survey was found; Chinese libs checked by downloads only (all below the user's lower list items): @arco-design/web-vue 115,135; tdesign-react 119,317; @douyinfe/semi-ui 146,845; @nutui/nutui 40,713; view-ui-plus 20,402; vxe-table 385,893. Not proposed.

## Findings on the user's list
- Renames: @nextui-org/react is deprecated on npm ("use @heroui/react"); 508,726 downloads vs @heroui/react 4,826,130; sum only if you want historic usage. @base-ui-components/react renamed to @base-ui/react. @mui/base deprecated; @mui/styles deprecated.
- element-ui (796,860) is Vue 2 legacy, last release 2023-08-24; bootstrap-vue also legacy (2022-10-26).
- shadcn/ui is not an npm library; the CLI package `shadcn` has 79,682,154 downloads and @radix-ui/react-dialog (427.8M) / radix-ui (124.8M) reflect shadcn scaffolding.
- Dropped-by-size items: layui 31,929; @arco-design/web-react 449,205; tdesign-vue-next 215,071; vant 740,236; naive-ui 946,738; ant-design-vue 1.03M: low downloads but keep if mainstream by Chinese usage.
- Also checked, not proposed: gatsby 1,411,895 (last release 2026-02-10); @qwik.dev/core 65,433, @builder.io/qwik 299,532; solid-start variants; hono 491.6M (backend); react-native 95.7M and expo 75.3M (not DOM); primeng 4,025,252, @nuxt/ui 4,829,334, @kobalte/core 29.5M (suspiciously high, unexplained), @mui/x-data-grid 20.2M, @ant-design/icons 27.5M (icon pkgs, not libraries), @tamagui/core 1.67M, react-native-paper 2.7M, @radix-ui/themes 6,613,657, @tailwindcss/postcss 258,274,162, tailwind-merge 499M (helper, not an approach).

## Download inflation caveats by category
- A: react is also a dependency of everything (react 1.17B). `vue` counts Vue 2+3. `preact` (263M) is pulled by Next.js/Vite tooling, not only direct use. `next` and `react-router` counts include library-mode/legacy usage. `jquery` is pulled by countless legacy packages. `astro`, `nuxt`, `@sveltejs/kit` are mostly direct.
- B: sass/less/postcss/stylus are preprocessors installed by tooling; @emotion/react and styled-jsx (367M, bundled with Next.js) are transitive; Tailwind v4 splits across tailwindcss, @tailwindcss/vite, @tailwindcss/postcss (same installs). CSS Modules has no single package. daisyui is a Tailwind plugin.
- C: @radix-ui/*, radix-ui, @base-ui/react, react-aria-components are headless primitives pulled in by shadcn/MUI/HeroUI/etc.; downloads do not equal direct usage of a visible UI library. antd (23.3M) and @mui/material (64.3M) have more direct installs. Vue libs (element-plus 3.85M, vuetify 6.09M, primevue 4.88M) are small beside React ones.
