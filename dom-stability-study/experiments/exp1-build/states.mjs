// Source edits that define each build state of Experiment 1.
// Edit primitives (applied to a pristine copy of src/ for every state):
//   {file, find, replace}  – literal replacement; `find` must occur exactly once
//   {write, content}       – create a new file
//   {move: [from, to]}     – move/rename a file
//
// States:
//   B0   original
//   B0p  ("B0'") identical source rebuilt (determinism control)
//   B1   style change in an UNRELATED component (footer background colour)
//   B2   style change in the NAV component itself (top-nav header background colour)
//   B3a  a NEW styled component file is added and imported/rendered BEFORE the top nav (outside the regions)
//   B3b  the top-nav component file is moved/renamed (src/.../TopNav.* -> src/layout/SiteHeader.*), function renamed

const reactBanner = {
  'css-modules': [
    { write: 'src/NewBanner.module.css', content: '.banner { padding: 6px 24px; background: #fef3c7; font-size: 13px; }\n' },
    { write: 'src/NewBanner.jsx', content: "import s from './NewBanner.module.css';\nexport default function NewBanner() { return <div className={s.banner}>Maintenance tonight</div>; }\n" },
  ],
  'styled-components': [
    { write: 'src/NewBanner.jsx', content: "import styled from 'styled-components';\nconst Banner = styled.div`padding: 6px 24px; background: #fef3c7; font-size: 13px;`;\nexport default function NewBanner() { return <Banner>Maintenance tonight</Banner>; }\n" },
  ],
  emotion: [
    { write: 'src/NewBanner.jsx', content: "import { css } from '@emotion/react';\nconst banner = css`padding: 6px 24px; background: #fef3c7; font-size: 13px;`;\nexport default function NewBanner() { return <div css={banner}>Maintenance tonight</div>; }\n" },
  ],
  tailwind: [
    { write: 'src/NewBanner.jsx', content: "export default function NewBanner() { return <div className=\"px-6 py-1.5 bg-amber-100 text-[13px]\">Maintenance tonight</div>; }\n" },
  ],
};
const reactBannerWire = [
  { file: 'src/App.jsx', find: "import TopNav from './TopNav.jsx';", replace: "import NewBanner from './NewBanner.jsx';\nimport TopNav from './TopNav.jsx';" },
  { file: 'src/App.jsx', find: '{/*BANNER*/}', replace: '<NewBanner />' },
];
const reactMove = (withCss) => [
  { move: ['src/TopNav.jsx', 'src/layout/SiteHeader.jsx'] },
  ...(withCss ? [{ move: ['src/TopNav.module.css', 'src/layout/SiteHeader.module.css'] }, { file: 'src/layout/SiteHeader.jsx', find: "'./TopNav.module.css'", replace: "'./SiteHeader.module.css'" }] : []),
  { file: 'src/layout/SiteHeader.jsx', find: 'function TopNav()', replace: 'function SiteHeader()' },
  { file: 'src/App.jsx', find: "import TopNav from './TopNav.jsx';", replace: "import TopNav from './layout/SiteHeader.jsx';" },
];

export const SCHEMES = {
  'css-modules': {
    B1: [{ file: 'src/Footer.module.css', find: 'background: #f3f4f6', replace: 'background: #e5e7eb' }],
    B2: [{ file: 'src/TopNav.module.css', find: 'background: #1f2937', replace: 'background: #111827' }],
    B3a: [...reactBanner['css-modules'], ...reactBannerWire],
    B3b: reactMove(true),
  },
  'styled-components': {
    B1: [{ file: 'src/Footer.jsx', find: 'background: #f3f4f6', replace: 'background: #e5e7eb' }],
    B2: [{ file: 'src/TopNav.jsx', find: 'background: #1f2937', replace: 'background: #111827' }],
    B3a: [...reactBanner['styled-components'], ...reactBannerWire],
    B3b: reactMove(false),
  },
  // same sources and edits as styled-components, but built with babel-plugin-styled-components
  get 'styled-components-babel'() { return this['styled-components']; },
  emotion: {
    B1: [{ file: 'src/Footer.jsx', find: 'background: #f3f4f6', replace: 'background: #e5e7eb' }],
    B2: [{ file: 'src/TopNav.jsx', find: 'background: #1f2937', replace: 'background: #111827' }],
    B3a: [...reactBanner.emotion, ...reactBannerWire],
    B3b: reactMove(false),
  },
  'vue-scoped': {
    B1: [{ file: 'src/components/AppFooter.vue', find: 'background: #f3f4f6', replace: 'background: #e5e7eb' }],
    B2: [{ file: 'src/components/TopNav.vue', find: 'background: #1f2937', replace: 'background: #111827' }],
    B3a: [
      { write: 'src/components/NewBanner.vue', content: '<template>\n  <div class="banner">Maintenance tonight</div>\n</template>\n\n<style scoped>\n.banner { padding: 6px 24px; background: #fef3c7; font-size: 13px; }\n</style>\n' },
      { file: 'src/App.vue', find: "import TopNav from './components/TopNav.vue';", replace: "import NewBanner from './components/NewBanner.vue';\nimport TopNav from './components/TopNav.vue';" },
      { file: 'src/App.vue', find: '<!--BANNER-->', replace: '<NewBanner />' },
    ],
    B3b: [
      { move: ['src/components/TopNav.vue', 'src/layout/SiteHeader.vue'] },
      { file: 'src/App.vue', find: "import TopNav from './components/TopNav.vue';", replace: "import TopNav from './layout/SiteHeader.vue';" },
    ],
  },
  // Tailwind: the "style change" necessarily IS a class-list change (utility class swap).
  tailwind: {
    B1: [{ file: 'src/Footer.jsx', find: 'bg-gray-100', replace: 'bg-gray-200' }],
    B2: [{ file: 'src/TopNav.jsx', find: 'bg-gray-800', replace: 'bg-gray-900' }],
    B3a: [...reactBanner.tailwind, ...reactBannerWire],
    B3b: reactMove(false),
  },
};

export const STATES = ['B0', 'B0p', 'B1', 'B2', 'B3a', 'B3b'];
