// Class-token and id classifiers. Pure functions; the regexes here are reproduced in README.md.
import { VENDOR_VOCAB } from './vendor_vocab.mjs';
//
// Class categories (precedence order):
//   1. hash      generated / hashed class (CSS Modules, CSS-in-JS, scoped-css hashes, random-looking)
//   2. library   UI-library class (prefix registry, only for libraries detected on the site)
//   3. atomic    utility class (Tailwind/UnoCSS grammar, Bootstrap/Vuetify/Quasar utilities)
//   4. semantic  everything else (hand-written)
// Context `ctx` (per site): { libs:Set<libId>, atomicSite, panda, unocss, prism, mantinePrefix, emotionKeys,
//   techs:Set<detected tech id>, thirdParty:Set<'<id>|<anchor source>'>, families:{suffixes,counters} }

// ---------------------------------------------------------------------------
// 1. hash / generated
// ---------------------------------------------------------------------------
// React useId output formats (verified from react-dom source, see ID_RULES below): 18.x/19.0 ':r0:' ':R1aqH1:',
// 19.1 '«r0»', 19.2+ '_r_0_' '_R_1anrdb_'. Shared by the id rules and by the class rules for ids embedded in class names.
const USEID_COLON = ':(?:r[0-9a-v]+|R[0-9a-v]*(?:H[0-9a-v]+)?):';
const USEID_GUILLEMET = '«(?:r[0-9a-v]+|R[0-9a-v]*(?:H[0-9a-v]+)?)»';
const USEID_UNDERSCORE = '_(?:r_[0-9a-v]+|R_[0-9a-v]*(?:H[0-9a-v]+)?)_';

export const HASH_RULES = [
  // CSS Modules
  ['cssmod-webpack', /^[A-Za-z][\w-]*_[\w-]+__([\w-]{5})$/, m => /[A-Z0-9_-]/.test(m[1])],          // Next.js / CRA: File_local__hash5
  ['cssmod-turbopack', /^[\w-]+-module__[\w-]{5,10}__[\w-]+$/],                                       // Turbopack: file-module__hash__local
  ['cssmod-vite', /^_[A-Za-z][\w-]*_[a-z0-9]{5}_\d+$/],                                               // Vite/postcss-modules default: _local_hash5_line
  ['cssmod-gatsby', /^[\w]+-module--[\w-]+--[\w-]{5}$/],                                               // Gatsby: file-module--local--hash5
  ['cssmod-local_hash4', /^[a-z][a-zA-Z0-9]*_([\w-]{4})$/, m => /[A-Z0-9]/.test(m[1])],               // Docusaurus-style local_hash4 (hash must contain upper/digit)
  ['cssmod-lightningcss', /^([A-Za-z0-9_-]{6})_[\w-]+$/, m => /\d/.test(m[1]) && /[a-z]/i.test(m[1]) || /^[A-Za-z][a-z]*[A-Z]/.test(m[1]) && /[A-Z].*[A-Z]/.test(m[1].slice(1))], // hash6_local
  ['vanilla-extract-debug', /^[\w-]+__[a-z0-9]{6,9}\d$/],
  ['cssmod-triple-underscore', /^[\w-]+___[A-Za-z0-9_-]{5}$/],                                         // css-loader '[name]__[local]___[hash:base64:5]'
  ['hash5-suffix', /^[A-Za-z][\w-]*-([A-Za-z0-9]{5})$/, m => /[a-z]/.test(m[1]) && ((m[1].match(/[A-Z]/g) || []).length >= 2 || (/\d/.test(m[1]) && /[A-Z]/.test(m[1])))], // e.g. Primer 'prc-PageLayout-Divider-JLVqp', '-70eW3'
  ['cssmod-local__hash', /^[A-Za-z][\w-]*__([A-Za-z0-9_-]{5,6})$/, m => /[A-Za-z]/.test(m[1]) && (/\d/.test(m[1]) || /[A-Z].*[A-Z]/.test(m[1]) && /[a-z]/.test(m[1]))], // '[local]__[hash:base64:5/6]', e.g. 'releaseInfo__KL5gjD', 'LinkText__Lw-n5M'
  ['hex-hash-suffix', /[-_]([0-9a-f]{8,})$/, m => (m[1].match(/\d/g) || []).length >= 2 && /[a-f]/.test(m[1])],   // e.g. WordPress 'wp-container-...-is-layout-dd663674'
  ['jss-dev', /^[a-zA-Z][\w-]*-\d+-\d+-\d+$/],                                                       // JSS default generateId '<rule>-<sheet>-<id>-<n>', e.g. 'root-0-2-19'
  // CSS-in-JS
  ['styled-components', /(^|-)sc-([A-Za-z0-9]{5,})(-\d+)?$/, m => /[A-Z0-9]/.test(m[2])],     // hash part is mixed-case or has digits (excludes words like Filament's 'fi-sc-liberated')
  // 'sc-' + a React useId in any of its formats + optional element suffix (B-styled-components-official: run1/2
  // 'sc-_R_1anrdb_-a', run3 'sc-_r_0_-a'); added after audit round 1
  ['styled-components-useid', new RegExp(`(^|-)sc-(${USEID_COLON}|${USEID_GUILLEMET}|${USEID_UNDERSCORE})(-[\\w-]+)?$`)],
  ['emotion/cssinjs', /^css-(dev-only-do-not-override-)?[a-z0-9]{4,}(-[\w-]+)?$/],
  ['antd-cssvar', /^css-var-[\w:«»-]+$/],
  ['antd-style', /^acss-[a-z0-9]{4,}(-[\w-]+)?$/],
  ['jss', /^jss\d+$/],
  ['jss-named', /^(makeStyles|withStyles|Private[A-Z]\w*|Mui[A-Z]\w*|[A-Z][A-Za-z]*)-[A-Za-z]\w*-\d+$/],
  ['styled-jsx', /^jsx-\d+$/],
  ['goober', /^go\d{5,10}$/],                                                                        // goober: 'go' + 32-bit uint hash (src/core/to-hash.js)
  ['stitches', /^c-[A-Za-z0-9]{5,6}(-[A-Za-z0-9]{5,6})?(-[\w-]+)?$/, m => /[A-Z0-9]/.test(m[0].slice(2))],
  ['mantine-hash', /^m_[0-9a-f]{7,8}$/],                                                              // @mantine/core@9.9.1 styles.css: 437 x 8 hex, 34 x 7 hex (leading zero dropped)
  ['emotion-keyed', /^(mantine|chakra|mui|emotion|tss|cx)-[a-z0-9]{5,8}$/, m => /\d/.test(m[0])],
  // scoped-CSS hashes
  ['svelte', /^svelte-[a-z0-9]{4,}$/],
  ['astro', /^astro-[A-Za-z0-9]{8}$/],
  ['angular-anim', /^ng-tns-c\d+-\d+$/],
  ['ember-view-id', /^ember\d+$/],
  // any other class with an embedded React useId ('__m__-_R_19nl7m_', 'css-var-_r_0_' is caught earlier by antd-cssvar)
  ['react-useid-embedded', new RegExp(`(^|[^\\w:])${USEID_COLON}(?![A-Za-z0-9:])|${USEID_GUILLEMET}|(^|[-:«])${USEID_UNDERSCORE}($|[-:»_])`)],
];
const HASH_GRIFFEL = /^[fr][a-z0-9]{5,8}$/;  // Fluent UI v9 (Griffel) atomic hashes; only when fluent detected

export function looksRandom(s) {
  s = s.replace(/^[_-]+/, '');
  if (s.length < 5 || /[^A-Za-z0-9]/.test(s)) return false;
  // digits interleaved between letters (a1b2, x7i8k90) — trailing/leading numbers (item12, 2xl) are fine
  if (/[A-Za-z]\d+[A-Za-z]/.test(s) && (s.match(/\d/g) || []).length >= 2) return true;
  // irregular letter-case flips (kPYgRe); camelCase words flip rarely
  let flips = 0, letters = 0, prev = null;
  for (const ch of s) {
    if (!/[A-Za-z]/.test(ch)) { prev = null; continue; }
    letters++;
    const up = ch >= 'A' && ch <= 'Z';
    if (prev !== null && up !== prev) flips++;
    prev = up;
  }
  return letters >= 5 && flips / letters >= 0.4;
}

export function hashRule(tok, ctx) {
  for (const [name, re, cond] of HASH_RULES) {
    const m = tok.match(re);
    if (m && (!cond || cond(m))) return name;
  }
  if (ctx && ctx.libs && ctx.libs.has('fluent') && HASH_GRIFFEL.test(tok) && /\d/.test(tok)) return 'griffel';
  return null;
}

// ---------------------------------------------------------------------------
// 2. library prefixes. `token`: class regex; `anchors`: component classes required to
//    accept the prefix on a site (de-false-positive). Detection itself in tech.mjs.
// ---------------------------------------------------------------------------
export const LIBS = [
  { id: 'antd', label: 'Ant Design / ant-design-vue', token: /^(ant-[a-z][\w-]*|anticon(-[\w-]+)?)$/, anchors: /^ant-(btn|layout|menu|row|col|space|typography|input|select|table|card|tabs|dropdown|form|app|flex|pro-[\w-]+|image|avatar|badge|tag|divider|breadcrumb|pagination|modal|drawer|tooltip|popover|switch|checkbox|radio|list|collapse|steps|result|spin|alert|segmented|float-btn|anchor|affix|cascader|picker|tree|upload|descriptions|statistic|empty)$/, minTokens: 5 },
  { id: 'element', label: 'Element Plus / Element UI', token: /^(el-[a-z][\w-]*|is-[a-z][\w-]*)$/, anchors: /^el-(button|menu|menu-item|sub-menu|submenu|container|input|select|table|form|dialog|scrollbar|popper|icon|link|row|col|card|tabs|dropdown|header|aside|main|breadcrumb|tooltip|switch|pagination|tag|divider|backtop|avatar|badge|collapse|tree|upload|checkbox|radio|date-editor|loading-mask|space|text|segmented|affix|anchor)$/, minTokens: 3, isPrefixOnlyWithEl: true },
  { id: 'mui', label: 'MUI (Material UI / Joy / Base)', token: /^(Mui[A-Z]\w*-[\w-]+|Mui-[a-zA-Z]+|Private[A-Z]\w*-[\w-]+|Joy[A-Z]\w*-[\w-]+|Joy-[a-zA-Z]+|base-[A-Z]\w*-[\w-]+|Base[A-Z]\w*-[\w-]+)$/, anchors: /^(Mui|Joy)[A-Z]\w*-root$/, minTokens: 3 },
  { id: 'chakra', label: 'Chakra UI', token: /^chakra-[a-z][\w-]*$/, anchors: /^chakra-[a-z][\w-]*$/, minTokens: 3 },
  { id: 'vuetify', label: 'Vuetify', token: /^v-[a-z][\w-]*$/, anchors: /^v-(application|app|btn|app-bar|navigation-drawer|main|list|list-item|card|toolbar|container|sheet|icon|layout|row|col|chip|tabs|menu|overlay|field|text-field|theme--light|theme--dark|locale--is-ltr)$/, minTokens: 5, minAnchors: 2 },
  { id: 'naive', label: 'Naive UI', token: /^n-[a-z][\w-]*$/, anchors: /^n-(config-provider|button|layout|layout-sider|menu|menu-item|input|select|data-table|card|space|icon|scrollbar|base-icon|tabs|dropdown|popover|grid|gi|form|form-item|switch|tag|breadcrumb|message-container)$/, minTokens: 5, minAnchors: 2 },
  { id: 'prime', label: 'PrimeReact / PrimeVue / PrimeNG', token: /^(p-[a-z]{2,}[\w-]*|pi|pi-[\w-]+)$/, anchors: /^p-(component|button|menubar|menu|panelmenu|datatable|inputtext|dropdown|select|card|toolbar|sidebar|drawer|tabview|tabs|dialog|link|ink)$/, minTokens: 3, requireAnchor: 'p-component' },
  { id: 'quasar', label: 'Quasar', token: /^q-[a-z][\w-]*$/, anchors: /^q-(layout|btn|page|page-container|item|drawer|toolbar|card|header|footer|list|icon|tabs|tab|field|input|scrollarea|focus-helper|ripple|avatar)$/, minTokens: 5, minAnchors: 2 },
  { id: 'tdesign', label: 'TDesign', token: /^t-[a-z][\w-]*$/, anchors: /^t-(button|layout|menu|head-menu|default-menu|input|select|table|dialog|card|tabs|space|icon|link|menu__item|submenu|aside|header|content|row|col|popup|tag|divider|form|form__item|loading)$/, minTokens: 5, minAnchors: 2, cssVar: 'td' },
  { id: 'arco', label: 'Arco Design', token: /^arco-[a-z][\w-]*$/, anchors: /^arco-[a-z][\w-]*$/, minTokens: 3 },
  { id: 'vant', label: 'Vant', token: /^van-[a-z][\w-]*$/, anchors: /^van-(button|cell|tabbar|nav-bar|icon|popup|field|tabs|tab|grid|image|swipe|search|list|loading|hairline[\w-]*)$/, minTokens: 3 },
  { id: 'layui', label: 'Layui', token: /^layui-[a-z][\w-]*$/, anchors: /^layui-[a-z][\w-]*$/, minTokens: 3 },
  { id: 'semi', label: 'Semi Design', token: /^semi-[a-z][\w-]*$/, anchors: /^semi-[a-z][\w-]*$/, minTokens: 3 },
  { id: 'iview', label: 'iView / View UI', token: /^ivu-[a-z][\w-]*$/, anchors: /^ivu-[a-z][\w-]*$/, minTokens: 3 },
  { id: 'nutui', label: 'NutUI', token: /^nut-[a-z][\w-]*$/, anchors: /^nut-[a-z][\w-]*$/, minTokens: 3 },
  { id: 'mantine', label: 'Mantine', token: /^mantine-([A-Z][\w-]*|[a-z][a-z-]+)$/, anchors: /^mantine-[A-Z]\w*-root$/, minTokens: 3 },
  { id: 'radix-themes', label: 'Radix Themes', token: /^(rt-[\w-]+|radix-themes)$/, anchors: /^radix-themes$/, minTokens: 3 },
  { id: 'fluent', label: 'Fluent UI', token: /^(fui-[A-Z][\w-]*|ms-[A-Z][\w-]*)$/, anchors: /^(fui-[A-Z]\w*|ms-Fabric|ms-Button)$/, minTokens: 3 },
  { id: 'blueprint', label: 'Blueprint', token: /^bp[3-6]-[\w-]+$/, anchors: /^bp[3-6]-[\w-]+$/, minTokens: 3 },
  { id: 'carbon', label: 'Carbon', token: /^(cds--|bx--)[\w-]+$/, anchors: /^(cds--|bx--)[\w-]+$/, minTokens: 3 },
  { id: 'spectrum', label: 'Adobe Spectrum', token: /^spectrum-[\w-]+$/, anchors: /^spectrum-[\w-]+$/, minTokens: 3 },
  { id: 'angular-material', label: 'Angular Material / CDK / MDC', token: /^(mat-[\w-]+|mdc-[\w-]+|cdk-[\w-]+|mat-mdc-[\w-]+)$/, anchors: /^(mat-[\w-]+|mdc-[\w-]+)$/, minTokens: 5 },
  { id: 'kendo', label: 'Kendo UI', token: /^k-[a-z][\w-]*$/, anchors: /^k-(widget|button|grid|menu|panelbar|drawer|input|dropdown|window|toolbar|tabstrip)$/, minTokens: 5, minAnchors: 2 },
  { id: 'daisyui', label: 'daisyUI', token: /^(btn|btn-[a-z]+|navbar|navbar-(start|center|end)|menu|menu-[a-z]+|dropdown|dropdown-content|card|card-body|card-title|drawer|drawer-[a-z]+|badge|badge-[a-z]+|join|join-item|swap|tab|tabs|tabs-[a-z]+|footer|hero|hero-content|stat|stats|alert|modal|modal-box|collapse|collapse-[a-z]+|divider|avatar|loading|loading-[a-z]+)$/, anchors: null, minTokens: 0, requireSignal: 'daisyui' },
  { id: 'bootstrap', label: 'Bootstrap', token: null /* vocabulary below */, anchors: null, minTokens: 0, requireSignal: 'bootstrap' },
  // framework-emitted state classes
  { id: 'angular', label: 'Angular framework classes', token: /^(ng-(star-inserted|animating|trigger[\w-]*|untouched|touched|pristine|dirty|valid|invalid|pending|submitted|scope|binding|isolate-scope|hide|show|enter|leave)|cdk-[\w-]+)$/, anchors: null, minTokens: 0, requireSignal: 'angular-any' },
  { id: 'vue-router', label: 'Vue Router link classes', token: /^router-link-(exact-)?active$/, anchors: null, minTokens: 0, requireSignal: 'vue-any' },
  { id: 'stencil', label: 'Stencil hydrated class', token: /^hydrated$/, anchors: null, minTokens: 0, requireSignal: 'webcomponents' },
  // icon fonts / icon sets
  { id: 'icons:fontawesome', label: 'Font Awesome', token: /^(fa|fas|far|fab|fal|fad|fat|fa-[\w-]+)$/, anchors: /^(fa|fas|far|fab|fa-solid|fa-regular|fa-brands|fa-light)$/, minTokens: 2 },
  { id: 'icons:bootstrap-icons', label: 'Bootstrap Icons', token: /^(bi|bi-[\w-]+)$/, anchors: /^bi$/, minTokens: 2 },
  { id: 'icons:material', label: 'Material Icons/Symbols', token: /^(material-icons[\w-]*|material-symbols-[\w-]+)$/, anchors: /^material-(icons|symbols)[\w-]*$/, minTokens: 1 },
  { id: 'icons:mdi', label: 'Material Design Icons', token: /^(mdi|mdi-[\w-]+)$/, anchors: /^mdi$/, minTokens: 2 },
  { id: 'icons:iconfont', label: 'iconfont.cn', token: /^(iconfont|icon-[\w-]+)$/, anchors: /^iconfont$/, minTokens: 2 },
  { id: 'icons:lucide', label: 'Lucide', token: /^(lucide|lucide-[\w-]+)$/, anchors: /^lucide$/, minTokens: 2 },
  { id: 'icons:remix', label: 'Remix Icon', token: /^ri-[\w-]+-(line|fill)$/, anchors: /^ri-[\w-]+-(line|fill)$/, minTokens: 2 },
  { id: 'icons:glyphicon', label: 'Glyphicons', token: /^(glyphicon|glyphicon-[\w-]+)$/, anchors: /^glyphicon$/, minTokens: 2 },
  { id: 'icons:tabler', label: 'Tabler Icons', token: /^(ti|ti-[\w-]+|tabler-icon|tabler-icon-[\w-]+)$/, anchors: /^(ti|tabler-icon)$/, minTokens: 2 },
  { id: 'icons:boxicons', label: 'Boxicons', token: /^(bx|bxs|bxl|bx-[\w-]+|bxs-[\w-]+|bxl-[\w-]+)$/, anchors: /^(bx|bxs|bxl)$/, minTokens: 2 },
  { id: 'icons:iconify', label: 'Iconify', token: /^(iconify|iconify--[\w-]+)$/, anchors: /^iconify$/, minTokens: 1 },
  // added after classifier audit round 1 (README changelog): sources = class strings in the npm packages
  { id: 'icons:octicons', label: 'GitHub Octicons (@primer/octicons index.js: `octicon octicon-${key}`)', token: /^(octicon|octicon-[\w-]+)$/, anchors: /^octicon$/, minTokens: 2 },
  { id: 'icons:eva', label: 'Eva Icons (eva-icons style/eva-icons.css: .eva, .eva-*)', token: /^(eva|eva-[\w-]+)$/, anchors: /^eva$/, minTokens: 3 },
];
export const LIB_BY_ID = Object.fromEntries(LIBS.map(l => [l.id, l]));

// Bootstrap vocabulary (unprefixed). Components / content classes -> library; grid, helpers and utilities -> atomic
// (README convention; Bootstrap docs group them as Layout/Helpers/Utilities). Grid + helpers were moved out of this
// regex after classifier audit round 1 (col-md-10 / sr-only were library); they now live in BS_GRID / BS_HELPER (R3).
export const BOOTSTRAP_LIB = /^(btn|btn-[\w-]+|btn-group[\w-]*|btn-toolbar|navbar|navbar-[\w-]+|nav|nav-(link|item|tabs|pills|fill|justified|underline|scroller)|dropdown|dropdown-[\w-]+|dropup|dropend|dropstart|card|card-[\w-]+|form-[\w-]+|input-group[\w-]*|invalid-feedback|valid-feedback|invalid-tooltip|valid-tooltip|is-valid|is-invalid|was-validated|modal|modal-[\w-]+|fade|show|collapse|collapsing|collapsed|alert|alert-[\w-]+|badge|badge-[\w-]+|breadcrumb|breadcrumb-[\w-]+|list-group|list-group-[\w-]+|list-unstyled|list-inline|list-inline-item|pagination|pagination-[\w-]+|page-item|page-link|progress|progress-[\w-]+|spinner-(border|grow)(-sm)?|toast|toast-[\w-]+|tooltip|tooltip-[\w-]+|popover|popover-[\w-]+|carousel|carousel-[\w-]+|accordion|accordion-[\w-]+|offcanvas|offcanvas-[\w-]+|placeholder|placeholder-[\w-]+|table|table-[\w-]+|img-fluid|img-thumbnail|figure|figure-[\w-]+|lead|display-[1-6]|h[1-6]|small|mark|initialism|blockquote|blockquote-[\w-]+|close|btn-close[\w-]*|jumbotron[\w-]*|custom-[\w-]+|form-group|media|media-body|nav-justified|tab-content|tab-pane|active-indicator|navbar-toggler-icon)$/;

// Bootstrap detection (tech.mjs) keeps counting the full pre-audit vocabulary (components + grid + helpers), so that
// moving grid/helpers to atomic does not change which sites are detected as Bootstrap.
export const BOOTSTRAP_DETECT_VOCAB = /^(btn|btn-[\w-]+|btn-group[\w-]*|btn-toolbar|navbar|navbar-[\w-]+|nav|nav-(link|item|tabs|pills|fill|justified|underline|scroller)|dropdown|dropdown-[\w-]+|dropup|dropend|dropstart|card|card-[\w-]+|container|container-(fluid|sm|md|lg|xl|xxl)|row|row-cols-[\w-]+|col|col-[\w-]+|g-[0-5]|g[xy]-[0-5]|g-(sm|md|lg|xl|xxl)-[0-5]|offset-[\w-]+|form-[\w-]+|input-group[\w-]*|invalid-feedback|valid-feedback|invalid-tooltip|valid-tooltip|is-valid|is-invalid|was-validated|modal|modal-[\w-]+|fade|show|collapse|collapsing|collapsed|alert|alert-[\w-]+|badge|badge-[\w-]+|breadcrumb|breadcrumb-[\w-]+|list-group|list-group-[\w-]+|list-unstyled|list-inline|list-inline-item|pagination|pagination-[\w-]+|page-item|page-link|progress|progress-[\w-]+|spinner-(border|grow)(-sm)?|toast|toast-[\w-]+|tooltip|tooltip-[\w-]+|popover|popover-[\w-]+|carousel|carousel-[\w-]+|accordion|accordion-[\w-]+|offcanvas|offcanvas-[\w-]+|placeholder|placeholder-[\w-]+|table|table-[\w-]+|img-fluid|img-thumbnail|figure|figure-[\w-]+|lead|display-[1-6]|h[1-6]|small|mark|initialism|blockquote|blockquote-[\w-]+|close|btn-close[\w-]*|jumbotron[\w-]*|custom-[\w-]+|form-group|media|media-body|embed-responsive[\w-]*|ratio|ratio-[\w-]+|nav-justified|tab-content|tab-pane|active-indicator|navbar-toggler-icon|stretched-link|vstack|hstack|clearfix|visually-hidden(-focusable)?|sr-only(-focusable)?|focus-ring|icon-link[\w-]*)$/;

// ---------------------------------------------------------------------------
// 2b. third-party components / plugins / widgets / CMS output (library). Added after classifier audit round 1.
//    `token`: class regex. Gate: none (the prefix itself is a brand name), `anchor` (the site must contain at least
//    one token matching it, for prefixes that are short or are plain words), or `tech` (a detected technology).
//    `src`: where the class names were checked -- an npm package file (npm pack, versions as of 2026-12-11) or,
//    for vendor scripts that are not on npm, the measured DOM (site_id: root container).
// ---------------------------------------------------------------------------
export const THIRD_PARTY = [
  // search / consent / marketing widgets
  { id: 'docsearch', label: 'Algolia DocSearch', token: /^DocSearch(-[\w-]+)?$/, src: '@docsearch/css@5.2.0 dist/style.* (.DocSearch-Button-Container)' },
  { id: 'osano', label: 'Osano consent manager', token: /^osano-cm-[\w-]+$/, src: '实测 DOM：B-emotion-react-prod-1 body > div.osano-cm-window' },
  { id: 'onetrust', label: 'OneTrust cookie consent', token: /^(onetrust-[\w-]+|optanon-[\w-]+)$/, src: '实测 DOM：5 个站点的 OneTrust SDK（onetrust-pc-dark-filter 等）' },
  { id: 'onetrust', label: 'OneTrust cookie consent (ot-*)', token: /^ot-[\w-]+$/, anchor: /^(onetrust-[\w-]+|optanon-[\w-]+)$/, src: '同上；ot- 太短，须本站同时有 onetrust-/optanon- 类' },
  { id: 'cookieyes', label: 'CookieYes', token: /^cky-[\w-]+$/, src: '实测 DOM：B-bootstrap-prod-1 body > div.cky-overlay / .cky-consent-container' },
  { id: 'cookieconsent', label: 'Osano cookieconsent (open source)', token: /^cc-[\w-]+$/, anchor: /^cc-(window|revoke|banner)$/, src: 'cookieconsent@3.1.1 src/cookieconsent.js (class="cc-window ...")' },
  { id: 'iubenda', label: 'iubenda', token: /^iubenda-[\w-]+$/, src: '实测 DOM：B-less-prod-2 a.iubenda-cs-uspr-link（iubenda 约定的钩子类）' },
  { id: 'hubspot', label: 'HubSpot forms / banner', token: /^hbspt-[\w-]+$/, src: '实测 DOM：B-styled-components-prod-1 div#first-news-free-signup-form.hbspt-form' },
  { id: 'hubspot', label: 'HubSpot forms (hs-*)', token: /^hs-[\w-]+$/, anchor: /^(hbspt-[\w-]+|hs-form)$/, src: '同上；hs- 太短，须本站同时有 hbspt-*/hs-form' },
  { id: 'marketo', label: 'Marketo Forms 2.0', token: /^mkto[A-Z][\w-]*$/, src: '实测 DOM：C-mui-material-prod-1 form#mktoForm_1206.mktoForm' },
  { id: 'recaptcha', label: 'Google reCAPTCHA', token: /^(g-recaptcha[\w-]*|grecaptcha-[\w-]+)$/, src: '实测 DOM：A-vue-prod-2 div.g-recaptcha（reCAPTCHA v2 文档约定的容器类）' },
  { id: 'carbon-ads', label: 'Carbon Ads', token: /^carbon-[\w-]+$/, anchor: /^carbon-poweredby$/, src: '实测 DOM：B-bootstrap-official div#carbonads > … .carbon-poweredby（carbon- 也可能是手写词，须有 carbon-poweredby）' },
  { id: 'atwho', label: 'At.js', token: /^atwho-[\w-]+$/, src: 'at.js@1.5.4 dist/js/jquery.atwho.js (<div class="atwho-container">)' },
  // carousels / sliders / lightboxes / players
  { id: 'swiper', label: 'Swiper', token: /^swiper(-[\w-]+)?$/, src: 'swiper@14.5.0 swiper-bundle.css (.swiper-button-prev)' },
  { id: 'slick', label: 'slick carousel', token: /^slick-[\w-]+$/, anchor: /^slick-(slider|track|list|slide)$/, src: 'slick-carousel@2.0.0 slick/slick.css (.slick-slide)' },
  { id: 'owl', label: 'Owl Carousel', token: /^owl-[\w-]+$/, anchor: /^owl-(carousel|stage|stage-outer|item)$/, src: 'owl.carousel@2.3.4 dist/assets/owl.carousel.css (.owl-carousel)' },
  { id: 'splide', label: 'Splide', token: /^splide(__[\w-]+|--[\w-]+)?$/, src: '@splidejs/splide@4.1.4 dist/css/splide.min.css (.splide__track)' },
  { id: 'glide', label: 'Glide.js', token: /^glide(__[\w-]+|--[\w-]+)?$/, anchor: /^glide__(track|slides)$/, src: '@glidejs/glide@3.7.1 dist/css/glide.core.css (.glide__slides)；单横线的 glide-xxx 不是 Glide.js' },
  { id: 'lightbox2', label: 'Lightbox2', token: /^(lightbox|lightboxOverlay|lb-[\w-]+)$/, anchor: /^lightboxOverlay$/, src: 'lightbox2@2.12.0 dist/css/lightbox.css (.lightboxOverlay, .lb-*)' },
  { id: 'plyr', label: 'Plyr', token: /^plyr(__[\w-]+|--[\w-]+)?$/, src: 'plyr@3.8.5 src/sass (.plyr__controls)' },
  { id: 'flowplayer', label: 'Flowplayer', token: /^(flowplayer|fp-[\w-]+)$/, anchor: /^flowplayer$/, src: 'flowplayer@7.2.7 dist/flowplayer.min.js (".fp-duration")' },
  { id: 'aos', label: 'AOS (animate on scroll)', token: /^aos-(init|animate)$/, src: 'aos@2.3.4 src/sass/_core.scss (.aos-animate)' },
  { id: 'lazyload', label: 'lazysizes / lazyload 插件', token: /^(lazyload|lazyloading|lazyloaded)$/, src: 'lazysizes@5.3.2 lazysizes.min.js (lazyClass:"lazyload", loadedClass:"lazyloaded")' },
  { id: 'wpbakery', label: 'WPBakery Page Builder (js_composer)', token: /^(vc_[\w-]+|wpb_[\w-]+|wpb-[\w-]+)$/, anchor: /^(wpb_wrapper|vc_row)$/, src: '实测 DOM：B-styled-components-prod-1 div.vc_row > div.wpb_wrapper（非 npm 插件）' },
  // charts / maps / tooltips / form plugins
  { id: 'apexcharts', label: 'ApexCharts', token: /^apexcharts[\w-]*$/, src: 'apexcharts@8.10.0 src/modules/tooltip (.apexcharts-tooltip-arrow)' },
  { id: 'highcharts', label: 'Highcharts', token: /^highcharts-[\w-]+$/, src: 'highcharts@13.1.1 (highcharts-tooltip)' },
  { id: 'mapbox-gl', label: 'Mapbox GL JS', token: /^mapboxgl-[\w-]+$/, src: 'mapbox-gl@3.37.0 dist/mapbox-gl.css (.mapboxgl-ctrl-top-left)' },
  { id: 'maplibre-gl', label: 'MapLibre GL JS', token: /^maplibregl-[\w-]+$/, src: 'maplibre-gl@6.22.0 (.maplibregl-ctrl-top-left)' },
  { id: 'leaflet', label: 'Leaflet', token: /^leaflet-[\w-]+$/, anchor: /^leaflet-(container|pane|control-container)$/, src: 'leaflet@1.9.4 dist/leaflet.css (.leaflet-control-zoom)' },
  { id: 'jsvectormap', label: 'jsVectorMap', token: /^jvm-[\w-]+$/, anchor: /^jvm-(container|tooltip|zoom-btn)$/, src: 'jsvectormap@1.7.0 src/scss/jsvectormap.scss (.jvm-zoomin)' },
  { id: 'select2', label: 'Select2', token: /^select2(-[\w-]+)?$/, src: 'select2@4.2.0 src/scss/core.scss (.select2-container)' },
  { id: 'flatpickr', label: 'flatpickr', token: /^flatpickr(-[\w-]+)?$/, src: 'flatpickr@4.6.13 dist/flatpickr.css (.flatpickr-calendar)' },
  { id: 'tippy', label: 'Tippy.js', token: /^tippy-[\w-]+$/, src: 'tippy.js@6.3.7 dist/*.css (.tippy-box)' },
  { id: 'overlayscrollbars', label: 'OverlayScrollbars', token: /^os-(scrollbar|theme|size-observer|trinsic-observer|viewport|padding|content|environment|host)([\w-]*)$/, src: 'overlayscrollbars@2.17.1 styles/overlayscrollbars.css (.os-scrollbar-handle, .os-theme-light)' },
  { id: 'pace', label: 'PACE progress bar', token: /^pace(-[\w-]+)?$/, anchor: /^pace-(progress|activity)$/, src: 'pace-js@1.3.1 pace-theme-default.css (.pace-progress)' },
  { id: 'react-tabs', label: 'react-tabs', token: /^react-tabs(__[\w-]+)?(--[\w-]+)?$/, src: 'react-tabs@6.1.3 esm/components/TabPanel.js (DEFAULT_CLASS="react-tabs__tab-panel")' },
  { id: 'rc-components', label: 'react-component (rc-*, antd 底层)', token: /^rc-[a-z][\w-]*$/, anchor: /^ant-[a-z][\w-]*$/, src: 'rc-footer@0.6.8 assets/index.css (.rc-footer)；须本站有 ant- 类' },
  // editors / code highlighting
  { id: 'codemirror', label: 'CodeMirror 6', token: /^cm-[\w-]+$/, anchor: /^cm-(editor|content|line|scroller|gutters)$/, src: '@codemirror/view@6.44.3 dist/index.js (".cm-content")' },
  { id: 'codemirror5', label: 'CodeMirror 5', token: /^CodeMirror(-[\w-]+)?$/, src: 'codemirror@5.65.21 src/display/Display.js ("CodeMirror-lines")' },
  { id: 'monaco', label: 'Monaco editor', token: /^monaco-[\w-]+$/, src: '实测 DOM：C-react-aria-components-prod-1 body.monaco-enable-motion、.monaco-editor（monaco 其余无前缀类未收录）' },
  { id: 'prosemirror', label: 'ProseMirror / Tiptap', token: /^(ProseMirror(-[\w-]+)?|tiptap)$/, src: "prosemirror-view@1.44.3 src/input.ts (\"ProseMirror-focused\")；@tiptap/core@3.35.2 src/Editor.ts (className = 'tiptap')" },
  { id: 'sandpack', label: 'Sandpack (CodeSandbox)', token: /^sp-[\w-]+$/, anchor: /^sp-(wrapper|layout|stack|code-editor|cm|preview-container)$/, src: '@codesandbox/sandpack-react@2.20.0 dist/index.mjs (THEME_PREFIX = "sp")' },
  { id: 'highlight.js', label: 'highlight.js', token: /^hljs(-[\w-]+)?$/, src: 'highlight.js@11.12.0 styles/*.css (.hljs-keyword)' },
  { id: 'shiki', label: 'Shiki', token: /^shiki$/, src: '@shikijs/core@4.6.1 dist/index.mjs (class: `shiki ${themeName}`)' },
  { id: 'prism', label: 'Prism line-numbers 插件', token: /^line-numbers-rows$/, src: 'prismjs@1.30.0 plugins/line-numbers (.line-numbers-rows)；Prism 的 token 类见元素级规则' },
  // admin frameworks with a class prefix
  { id: 'filament', label: 'Filament (CSS hook classes)', token: /^fi-[\w-]+$/, tech: 'filament', src: 'Filament 文档 packages/support/docs/05-style-customization.md: "All hook classes are prefixed with `fi-`"' },
  { id: 'nebular', label: 'Nebular (nb- 前缀类)', token: /^nb-[\w-]+$/, tech: 'nebular', src: '@nebular/theme@17.0.0 fesm2022/nebular-theme.mjs' },
];
// WordPress core classes (wp-block-*, is-style-*, has-*-color ...) are NOT in the table: the round-1 auditor labelled
// WordPress-generated readable classes semantic (is-style-post-grid-4, has-post-thumbnail; logs/classifier-audit.md
// item 5 calls the boundary open), so they keep their previous classification until that boundary is decided.
// ECharts is not in the table: echarts@6.1.0 sets no default class on its DOM (only the `_echarts_instance_` attribute
// and a user-supplied tooltip className). Font Awesome / Bootstrap Icons / Lucide / Material Icons / iconfont /
// Tabler icons / Octicons / Eva are in LIBS (icons:*). Tabler flags (flag, flag-country-*) come from the Tabler vocabulary.

// frameworks whose classes are unprefixed words: vocabulary = their published CSS (lib/vendor_vocab.mjs, generated)
export { VENDOR_VOCAB, VENDOR_VOCAB_SOURCE } from './vendor_vocab.mjs';
// Nebular puts these modifier classes on component hosts (nb-* elements, or elements carrying >=2 Nebular modifiers
// such as `<button nbButton class="appearance-outline size-medium status-basic">`)
export const NEBULAR_HOST_MARK = /^(appearance|status|shape|size)-[a-z]+$/;
// Prism wraps each token in <span class="token <type> [alias]">; on such an element every lowercase word is Prism's
export const PRISM_TYPE = /^[a-z][a-z-]*$/;

// ---------------------------------------------------------------------------
// 3. atomic / utility classes
// ---------------------------------------------------------------------------
const TW_COLOR = '(?:slate|gray|grey|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|mauve|olive|mist|taupe)-(?:50|[1-9]00|950)(?:\\/\\d+)?|white|black|transparent|current|inherit';
const TW_NUM = '\\d+(?:\\.\\d+)?|\\d+\\/\\d+|px|full|screen|auto|min|max|fit|none|svh|lvh|dvh|svw|lvw|dvw|prose|0\\.5|1\\.5|2\\.5|3\\.5';
const TW_SIZE = '3xs|2xs|xs|sm|md|lg|xl|[2-9]xl|base';
const TW_ARB = '\\[.+\\]|\\(--[\\w-]+\\)';
const TW_SPACING_PREFIX = '-?(?:m|mx|my|mt|mr|mb|ml|ms|me|p|px|py|pt|pr|pb|pl|ps|pe|gap|gap-x|gap-y|space-x|space-y|w|h|min-w|min-h|max-w|max-h|size|inset|inset-x|inset-y|top|right|bottom|left|start|end|translate-x|translate-y|z|order|basis|indent|scroll-m[trblxyse]?|scroll-p[trblxyse]?|columns|leading|tracking|rotate|scale|scale-x|scale-y|skew-x|skew-y|opacity|duration|delay|line-clamp|grid-cols|grid-rows|col-span|row-span|col-start|col-end|row-start|row-end|border|border-[trblxyse]|rounded|rounded-[trblse]{1,2}|ring|ring-offset|outline|outline-offset|divide-x|divide-y|underline-offset|decoration|stroke|blur|brightness|contrast|grayscale|hue-rotate|invert|saturate|sepia|backdrop-blur|backdrop-brightness|backdrop-opacity|drop-shadow|shadow|text|font|bg|from|via|to|fill|accent|caret|placeholder|aspect|flex|grow|shrink|auto-cols|auto-rows|origin|perspective)';
const TW_STRONG = new RegExp(`^(?:${TW_SPACING_PREFIX})-(?:${TW_NUM}|${TW_SIZE}|${TW_COLOR}|${TW_ARB})$`);
const TW_KEYWORDS = new Set(('flex inline-flex grid inline-grid block inline-block inline hidden contents flow-root table table-row table-cell list-item relative absolute fixed sticky static isolate truncate italic not-italic underline overline line-through no-underline uppercase lowercase capitalize normal-case visible invisible collapse grow shrink grow-0 shrink-0 sr-only not-sr-only antialiased subpixel-antialiased rounded border shadow outline ring transition transform filter blur backdrop-filter group peer prose ordinal slashed-zero tabular-nums lining-nums proportional-nums oldstyle-nums diagonal-fractions stacked-fractions break-words break-all break-keep break-normal resize resize-none appearance-none outline-none shadow-none ring-0 border-0 border-solid border-dashed border-dotted border-none container mx-auto').split(' '));
const TW_PREFIX_KEYWORD = /^(items-(start|end|center|baseline|stretch)|justify-(start|end|center|between|around|evenly|stretch|normal)|justify-items-\w+|justify-self-\w+|content-(start|end|center|between|around|evenly|stretch|baseline|normal|none)|self-(auto|start|end|center|stretch|baseline)|place-(content|items|self)-\w+|text-(left|center|right|justify|start|end|ellipsis|clip|wrap|nowrap|balance|pretty)|font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black|sans|serif|mono)|overflow(-[xy])?-(auto|hidden|clip|visible|scroll)|overscroll(-[xy])?-(auto|contain|none)|cursor-(auto|default|pointer|wait|text|move|help|not-allowed|none|grab|grabbing|col-resize|row-resize|zoom-in|zoom-out)|whitespace-(normal|nowrap|pre|pre-line|pre-wrap|break-spaces)|object-(contain|cover|fill|none|scale-down|center|top|bottom|left|right)|leading-(none|tight|snug|normal|relaxed|loose)|tracking-(tighter|tight|normal|wide|wider|widest)|shadow-(sm|md|lg|xl|2xl|inner|none|xs)|rounded(-[trblse]{1,2})?-(none|sm|md|lg|xl|2xl|3xl|4xl|full|xs)|transition-(all|colors|opacity|shadow|transform|none)|ease-(linear|in|out|in-out)|animate-(spin|ping|pulse|bounce|none)|flex-(row|col|row-reverse|col-reverse|wrap|nowrap|wrap-reverse|1|auto|initial|none)|list-(none|disc|decimal|inside|outside)|select-(none|text|all|auto)|pointer-events-(none|auto)|align-(baseline|top|middle|bottom|text-top|text-bottom|sub|super)|table-(auto|fixed)|origin-(center|top|top-right|right|bottom-right|bottom|bottom-left|left|top-left)|aspect-(square|video|auto)|will-change-\w+|touch-\w+|snap-\w+|mix-blend-\w+|bg-(cover|contain|center|no-repeat|repeat|fixed|local|scroll|clip-\w+|gradient-to-\w+|linear-to-\w+|none|origin-\w+|top|bottom|left|right)|decoration-(solid|double|dotted|dashed|wavy|clone|slice)|box-(border|content)|float-(left|right|none|start|end)|clear-(left|right|both|none)|break-(before|after|inside)-\w+|sr-only|outline-(dashed|dotted|double|none|hidden)|ring-inset|text-(xs|sm|base|lg|xl|[2-9]xl))$/;
const TW_VARIANT = /^(?:[!@\w.\-[\]&>*~+=()'"#%,/]+:)+[^:]+$/;   // md:flex, hover:bg-x, data-[state=open]:bg-x, [&>svg]:size-4
const ARB_PROP = /^\[[a-z-]+:.+\]$/;                                 // [mask-type:luminance]

const BS_UTIL = /^(d(-(sm|md|lg|xl|xxl|print))?-(none|inline|inline-block|block|grid|inline-grid|table|table-row|table-cell|flex|inline-flex)|[mp][trblxyse]?(-(sm|md|lg|xl|xxl))?-(n?[0-5]|auto)|[mp][atrblsexy]?(-(sm|md|lg|xl|xxl))?-(n?\d{1,2}|auto)|(justify-content|align-items|align-self|align-content)(-(sm|md|lg|xl|xxl))?-(start|end|center|between|around|evenly|baseline|stretch)|flex(-(sm|md|lg|xl|xxl))?-(row|column|row-reverse|column-reverse|wrap|nowrap|wrap-reverse|fill|grow-[01]|shrink-[01])|fw-(bold|bolder|semibold|medium|normal|light|lighter)|fs-[1-6]|fst-(italic|normal)|lh-(1|sm|base|lg)|text-(start|end|center|left|right|wrap|nowrap|truncate|break|lowercase|uppercase|capitalize|decoration-[\w-]+|opacity-\d+)|text-(sm|md|lg|xl|xxl)-(start|center|end|left|right)|[wh]-(25|50|75|100|auto)|m[wh]-100|v[wh]-100|min-v[wh]-100|gap-[0-5]|row-gap-[0-5]|column-gap-[0-5]|rounded(-[0-5]|-circle|-pill|-top|-end|-bottom|-start)*|shadow(-sm|-lg|-none)?|position-(static|relative|absolute|fixed|sticky)|(top|bottom|start|end)-(0|50|100)|translate-middle(-[xy])?|overflow-(auto|hidden|visible|scroll)|overflow-[xy]-(auto|hidden|visible|scroll)|float(-(sm|md|lg|xl|xxl))?-(start|end|none|left|right)|order(-(sm|md|lg|xl|xxl))?-([0-5]|first|last)|opacity-(0|25|50|75|100)|border(-(top|end|bottom|start))?(-0)?|border-[1-5]|user-select-(all|auto|none)|pe-(none|auto)|z-(0|1|2|3|n1)|object-fit-[\w-]+|align-(baseline|top|middle|bottom|text-bottom|text-top)|font-monospace|text-bg-[\w-]+|link-[\w-]+|bg-gradient|bg-opacity-\d+|text-opacity-\d+|text-truncate|text-muted|text-reset|font-weight-(bold|bolder|normal|light|lighter)|font-italic|elevation-\d+|text-(h[1-6]|subtitle-[12]|body-[12]|button|caption|overline|medium-emphasis|high-emphasis|disabled)|justify-space-(between|around|evenly)|align-center|justify-center|q-(pa|pt|pb|pl|pr|px|py|ma|mt|mb|ml|mr|mx|my)-(none|xs|sm|md|lg|xl|auto)|q-gutter-[\w-]+)$/;
// weak: utility-prefix + arbitrary theme word (bg-primary, text-muted-foreground); atomic only on atomic sites
const WEAK_UTIL = /^-?(bg|text|border|ring|ring-offset|outline|fill|stroke|from|via|to|divide|decoration|accent|caret|placeholder|shadow|font|rounded|leading|tracking|z|w|h|min-w|max-w|min-h|max-h|size|gap|p[xytrblse]?|m[xytrblse]?|inset|top|left|right|bottom|animate|duration|ease|delay|opacity|translate-[xy]|rotate|scale|grid-cols|col-span|aspect|columns|line-clamp|blur|backdrop-blur|drop-shadow|order)-[a-z0-9][\w.\/-]*$/;
const PANDA = /^[a-z]+(_[a-z]+)?_[\w.%-]+$/; // d_flex, px_4, bg_red.500 (Panda CSS); only on sites with panda signal
// --- added after classifier audit round 1 (see README changelog) ---
// any `prefix-[arbitrary]` / `prefix-(--var)` with an optional `/modifier` (Tailwind v3/v4 + UnoCSS arbitrary values;
// brackets in a class name need CSS escaping, so hand-written classes practically never contain them).
// e.g. will-change-[transform,opacity], ease-[cubic-bezier(0.2,0,0,1)], col-[span_14_/_span_14], bg-[#14b8a6]/10
const TW_ARB_ANY = /^-?[a-z][a-z0-9]*(?:-[a-z0-9]+)*-(?:\[\S+\]|\(--[\w-]+\))(?:\/(?:\d+(?:\.\d+)?|\[\S+\]|\(--[\w-]+\)))?$/;
// `<utility>/<modifier>`: opacity / line-height modifier on a token that is atomic without it (text-3xl/[1.1], bg-white/20)
const TW_MODIFIER = /^(.+?)\/(\d+(?:\.\d+)?|\[[^\]\s]+\]|\(--[\w-]+\))$/;
const TW_GRADIENT_POS = /^(from|via|to)-\d+(\.\d+)?%$/;                 // Tailwind v4 gradient stop position: to-30%
const TW_NAMED_GROUP = /^((group|peer)\/[\w-]+|@container(\/[\w-]+)?)$/; // group/item, peer/x, @container, @container/main
// Bootstrap grid. Strict grammar -> atomic on every site; plain words (row/col/container/g-*) only where Bootstrap is detected.
const BS_GRID = /^(col-(xs|sm|md|lg|xl|xxl)(-(\d{1,2}|auto))?|col-(\d{1,2}|auto)|col-(xs|sm|md|lg|xl)-(offset|push|pull)-\d{1,2}|offset-((xs|sm|md|lg|xl|xxl)-)?\d{1,2}|row-cols-((sm|md|lg|xl|xxl)-)?(\d|auto))$/;
// Bootstrap 3-5 layout words + helpers (docs: Layout / Helpers); only where Bootstrap is detected
const BS_HELPER = /^(container|container-(fluid|sm|md|lg|xl|xxl)|row|col|g-[0-5]|g[xy]-[0-5]|g[xy]?-(sm|md|lg|xl|xxl)-[0-5]|clearfix|visually-hidden(-focusable)?|sr-only(-focusable)?|stretched-link|vstack|hstack|vr|ratio|ratio-[\w-]+|embed-responsive[\w-]*|focus-ring(-[\w-]+)?|icon-link[\w-]*|fixed-(top|bottom)|sticky-((sm|md|lg|xl|xxl)-)?(top|bottom)|hidden-(xs|sm|md|lg|print)|visible-(xs|sm|md|lg|print)(-[\w-]+)?|pull-(left|right)|center-block|text-hide)$/;
// UnoCSS preset-mini spacing without the dash (rules.mjs: /^pa?()-?(.+)$/, /^m-?([rltbse])(?:-?(.+))?$/ ...): p2, mt4, mx1; only on UnoCSS sites
const UNO_SHORT = /^-?[mp](a|[xytrblse])?\d+(\.\d+)?$/;

// split a token at top-level ':' (not inside [] or ()) -> variant parts + base. Bracket-aware so that
// '[&::-webkit-details-marker]:hidden' and '[.group[data-selected]:has(+[data-selected])_&]:block' are seen as variants.
function splitVariants(tok) {
  const parts = []; let depth = 0, cur = '';
  for (const ch of tok) {
    if (ch === '[' || ch === '(') depth++;
    else if ((ch === ']' || ch === ')') && depth > 0) depth--;
    if (ch === ':' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  parts.push(cur);
  return parts;
}
function isVariantToken(tok) {
  if (/^https?:/.test(tok)) return false;
  if (TW_VARIANT.test(tok)) return true;
  if (!tok.includes(':')) return false;
  const parts = splitVariants(tok);
  return parts.length >= 2 && parts.every(p => p.length > 0) && parts.slice(0, -1).every(p => /^[!@\w.\-[\]&>*~+=()'"#%,/:^$|]+$/.test(p));
}

export function atomicRule(tok, ctx) {
  if (isVariantToken(tok)) return 'variant';
  let t = tok.replace(/^!/, '').replace(/!$/, '');
  if (ARB_PROP.test(t)) return 'arbitrary-prop';
  if (TW_KEYWORDS.has(t)) return t === 'container' || t === 'group' || t === 'peer' || t === 'table' || t === 'hidden' || t === 'block' || t === 'inline' || t === 'collapse' || t === 'border' || t === 'rounded' || t === 'shadow' ? (ctx && ctx.atomicSite ? 'tw-keyword' : null) : 'tw-keyword';
  if (TW_STRONG.test(t)) return 'tw-value';
  if (TW_PREFIX_KEYWORD.test(t)) return 'tw-prefix-keyword';
  if (TW_ARB_ANY.test(t)) return 'tw-arbitrary';
  if (TW_GRADIENT_POS.test(t)) return 'tw-value';
  if (TW_NAMED_GROUP.test(t)) return 'tw-named-group';
  if (BS_UTIL.test(t)) return 'bs/vuetify/quasar-util';
  if (BS_GRID.test(t)) return 'bs-grid';
  if (ctx && ctx.libs && ctx.libs.has('bootstrap') && BS_HELPER.test(t)) return 'bs-grid/helper';
  if (ctx && ctx.unocss && UNO_SHORT.test(t)) return 'unocss-short';
  if (ctx && ctx.panda && PANDA.test(t)) return 'panda';
  if (ctx && ctx.atomicSite && WEAK_UTIL.test(t)) return 'weak-util';
  const mm = TW_MODIFIER.exec(t);
  if (mm && !mm[1].includes('/') && atomicRule(mm[1], ctx)) return 'tw-modifier';
  return null;
}

// tokens that count toward the Tailwind-style share used for detection (Bootstrap-only utils excluded)
export function isTailwindish(tok) {
  if (TW_VARIANT.test(tok)) return true;   // kept as in the pre-audit version so Tailwind detection is unchanged
  const t = tok.replace(/^!/, '').replace(/!$/, '');
  if (ARB_PROP.test(t)) return true;
  if (/^(flex|grid|hidden|relative|absolute|truncate|antialiased|sr-only|items-\w+|justify-(between|center|start|end|around|evenly))$/.test(t)) return true;
  if (TW_STRONG.test(t) || TW_PREFIX_KEYWORD.test(t)) return !BS_UTIL.test(t);
  return false;
}

// ---------------------------------------------------------------------------
// classifier
// ---------------------------------------------------------------------------
// element-level context: other tokens on the same element (used for Element's `is-*` states)
export const SC_COMPONENT = /(^|-)sc-(?=[A-Za-z0-9]*[A-Z0-9])[A-Za-z0-9]{5,}(-\d+)?$/;
// styled-components puts two classes on an element: the componentId ('sc-abc12' / 'Name-sc-abc12-0', matched by
// HASH_RULES) and a generated alphabetic name from generateAlphabeticName ('dwoKmg', 'hgrDW'). The generated name is
// only recognisable next to a componentId: letters only, 4-8 chars, an uppercase letter after the first character.
export function scGenerated(tok, elTokens) {
  return !!elTokens && /^[a-zA-Z]{4,8}$/.test(tok) && /[A-Z]/.test(tok.slice(1)) && elTokens.some(x => x !== tok && SC_COMPONENT.test(x));
}
// element-level context flags (other classes / tag of the same element). annotate() puts elementSig() in its cache key.
export function elementSig(elTokens, tag) {
  if (!elTokens) return '';
  let f = '';
  if (elTokens.some(x => x.startsWith('el-'))) f += 'e';                                  // Element Plus `is-*` states
  if ((tag && tag.startsWith('nb-')) || elTokens.filter(x => NEBULAR_HOST_MARK.test(x)).length >= 2) f += 'n'; // Nebular host
  if (elTokens.includes('token')) f += 'p';                                                // Prism token span
  return f;
}

// --- site-level "same-shape family" rules for short generated names (added after classifier audit round 1) ---
// Evaluated on the tech run's tokens that would otherwise end as semantic; applied to every run of the site.
// (1) shared-suffix family: >=20 distinct short tokens end in the same 2-3 digit string and >=50% of the stems are
//     opaque (<=3 chars, or an uppercase/digit after the 1st char, or a leading '_'/'-'). Source: React Spectrum
//     style macro (@react-spectrum/s2@1.9.0 style/style-macro.ts) appends POSTFIX = version.replace(/[0.]/g,'') = '19'
//     to every class (property code + value code + '19': 'oh19', 'Tj19', 'UB1JKEb19').
// (2) counter family: >=10 distinct `<1-3 letters><2+ digits>` tokens with the same letters, >=50% of the numbers
//     having n+1 in the set. Source: JSS createGenerateId (jss@10.10.0 src/utils/createGenerateId.js) with minify:
//     `${prefix || 'c'}${moduleId}${jssId}${ruleCounter}` -> 'c021', 'c0235'.
// Measured on all 108 sites before adoption: (1) fires only on C-react-aria-components-official ('19'),
// (2) only on B-jss-official ('c'); no other site has >=8 tokens sharing a digit suffix.
export const FAMILY = { shape: /^[-_A-Za-z0-9]{2,24}$/, minSuffix: 20, minCounter: 10, counter: /^([A-Za-z]{1,3})(\d{2,})$/ };
const opaqueStem = st => st.length <= 3 || /[A-Z0-9]/.test(st.slice(1)) || /^[-_]/.test(st);
export function siteFamilies(recs, ctx) {
  const cand = new Set();
  for (const r of recs) {
    if (!r.c) continue;
    const toks = r.c.split(' ');
    for (const t of toks) if (FAMILY.shape.test(t) && classifyToken(t, ctx, toks, r.t)[0] === 'semantic') cand.add(t);
  }
  const suffixes = [], counters = [];
  const covered = new Set();
  for (const k of [3, 2]) {
    const g = new Map();
    for (const t of cand) {
      if (covered.has(t) || t.length <= k) continue;
      const suf = t.slice(-k);
      if (!/^\d+$/.test(suf)) continue;
      if (!g.has(suf)) g.set(suf, []);
      g.get(suf).push(t);
    }
    for (const [suf, ts] of g) {
      if (ts.length < FAMILY.minSuffix) continue;
      if (ts.filter(t => opaqueStem(t.slice(0, -k))).length / ts.length < 0.5) continue;
      suffixes.push(suf); ts.forEach(t => covered.add(t));
    }
  }
  const byPre = new Map();
  for (const t of cand) { const m = FAMILY.counter.exec(t); if (m) { if (!byPre.has(m[1])) byPre.set(m[1], new Set()); byPre.get(m[1]).add(parseInt(m[2], 10)); } }
  for (const [pre, nums] of byPre) {
    if (nums.size < FAMILY.minCounter) continue;
    if ([...nums].filter(n => nums.has(n + 1)).length / nums.size >= 0.5) counters.push(pre);
  }
  return { suffixes, counters };
}
function familyRule(tok, fam) {
  if (!fam || !FAMILY.shape.test(tok)) return null;
  for (const suf of fam.suffixes) if (tok.length > suf.length && tok.endsWith(suf) && opaqueStem(tok.slice(0, -suf.length))) return 'family-shared-suffix';
  const m = FAMILY.counter.exec(tok);
  if (m && fam.counters.includes(m[1])) return 'family-counter';
  return null;
}

export function classifyToken(tok, ctx, elTokens, tag) {
  const h = hashRule(tok, ctx);
  if (h) return ['hash', h];
  if (scGenerated(tok, elTokens)) return ['hash', 'styled-components-generated'];
  if (ctx && ctx.emotionKeys && ctx.emotionKeys.length) {  // custom emotion cache key: '<key>-<base36 hash>'
    const i = tok.indexOf('-'), rest = tok.slice(i + 1);
    if (i > 0 && ctx.emotionKeys.includes(tok.slice(0, i)) && /^[a-z0-9]{4,8}$/.test(rest) && /\d/.test(rest)) return ['hash', 'emotion-keyed'];
  }
  if (ctx && ctx.mantinePrefix && tok.startsWith(ctx.mantinePrefix + '-') && /^[A-Z]/.test(tok.slice(ctx.mantinePrefix.length + 1))) return ['library', 'mantine'];
  if (ctx) {
    // third-party components / plugins / widgets (THIRD_PARTY)
    for (const e of THIRD_PARTY) {
      if (!e.token.test(tok)) continue;
      if (e.anchor && !(ctx.thirdParty && ctx.thirdParty.has(e.id + '|' + e.anchor.source))) continue;
      if (e.tech && !(ctx.techs && ctx.techs.has(e.tech))) continue;
      const segs = tok.split(/[-_]+/);   // generated instance ids on a vendor prefix stay hash ('apexchartss7hj6lvy')
      if (looksRandom(tok) || (segs.length > 1 && looksRandom(segs[segs.length - 1]))) return ['hash', 'lib-prefixed-random'];
      return ['library', e.id];
    }
    const sig = elementSig(elTokens, tag);
    if (sig.includes('n') && ctx.techs && ctx.techs.has('nebular') && VENDOR_VOCAB.nebular.has(tok)) return ['library', 'nebular'];
    if (sig.includes('p') && ctx.prism && (tok === 'token' || PRISM_TYPE.test(tok))) return ['library', 'prism'];
    for (const id of ctx.libs) {
      if (id === 'bootstrap') { if (BOOTSTRAP_LIB.test(tok)) return ['library', 'bootstrap']; continue; }
      const L = LIB_BY_ID[id];
      if (!L || !L.token || !L.token.test(tok)) continue;
      // short-prefix libs: a strict-grammar utility (p-4, q-pa-md) stays atomic
      if ((id === 'prime' || id === 'tdesign' || id === 'naive' || id === 'vuetify' || id === 'quasar' || id === 'kendo') && atomicRule(tok, ctx)) break;
      if (id === 'element' && tok.startsWith('is-') && !(elTokens && elTokens.some(x => x.startsWith('el-')))) continue;
      // a library-prefixed token that ends in a random-looking segment is generated
      const segs = tok.split(/[-_]+/);
      if (segs.length > 1 && looksRandom(segs[segs.length - 1])) return ['hash', 'lib-prefixed-random'];
      return ['library', id];
    }
  }
  const a = atomicRule(tok, ctx);
  if (a) return ['atomic', a];
  // unprefixed vocabulary of a detected CSS framework (after atomic, so its utilities stay atomic)
  if (ctx && ctx.techs) for (const v of ['adminlte', 'tabler']) if (ctx.techs.has(v) && VENDOR_VOCAB[v].has(tok)) return ['library', v];
  if (looksRandom(tok)) return ['hash', 'random-looking'];
  const segs = tok.split(/[-_]+/).filter(Boolean);
  if (segs.length > 1 && segs.some(s => s.length >= 6 && looksRandom(s))) return ['hash', 'random-segment'];
  const f = ctx && familyRule(tok, ctx.families);
  if (f) return ['hash', f];
  return ['semantic', 'other'];
}

// ---------------------------------------------------------------------------
// id classifier
// ---------------------------------------------------------------------------
// React useId formats verified from react-dom source (npm pack) and cross-checked with experiments/02-auto-id/useid_formats.md:
// 18.x & 19.0 ':r0:' / ':R1aq:' / ':R1aqH1:';
// 19.1.x '«r0»' / '«R..»'; 19.2+ '_r_0_' / '_R_..._'. Libraries embed them (radix-:r1:, mantine-r1, css-var-r1).
export const ID_RULES = [
  // library prefixes first: these libraries wrap React/Vue useId (e.g. 'radix-_r_1_', 'base-ui-_r_2_', 'reka-v-3'),
  // so the prefix names the generator more precisely than the embedded useId
  ['radix', /^radix-/],
  ['headlessui', /^headlessui-/],
  ['react-aria', /^react-aria\d*-/],
  ['base-ui', /^base-ui-/],
  ['reka/radix-vue', /^(reka|radix-vue)-/],
  // exact React formats (identifierPrefix assumed empty); may be embedded with '-' / '_' / ':' delimiters
  ['react-useid-colon(18-19.0)', /(^|[^\w:]|\b):(r[0-9a-v]+|R[0-9a-v]*(H[0-9a-v]+)?):(?![A-Za-z0-9:])/],
  ['react-useid-guillemet(19.1)', /«(r[0-9a-v]+|R[0-9a-v]*(H[0-9a-v]+)?)»/],
  ['react-useid-underscore(19.2+)', /(^|[-:«])_(r_[0-9a-v]+|R_[0-9a-v]*(H[0-9a-v]+)?)_($|[-:»_])/],
  ['mui', /^mui-.*\d/],
  ['mantine', /^mantine-([rR][0-9a-v]+|[a-z0-9]{6,})($|-)/],
  ['rc', /^rc[_-].*\d/],
  ['el-id', /^el-id-\d+-\d+/],
  ['vue-useid(3.5)', /(^|[-_])v-\d+(-\d+)*($|[-_])/],
  ['primevue/primereact', /^p[rv]_id_\d+/],
  ['bootstrap-vue', /^__BVID__\d+/],
  ['angular-material/cdk', /^(mat|cdk|mat-mdc)-[\w-]*\d+$/],
  ['ember', /^ember\d+$/],
  ['solid-uniqueid', /(^|[-_])cl-\d+($|[-_])/],                 // Solid createUniqueId() client ids (Kobalte: 'textfield-cl-3')
  ['uuid', /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i],
  ['long-hex', /(^|[^0-9a-f])[0-9a-f]{12,}($|[^0-9a-f])/i],
  ['4+digits', /\d{4,}/],
];
// --- random id segments (added after audit round 1: ADM-filament 'fi-dropdown-trigger-lpnxp03k',
// 'global-search-1dp1BKZqglHN7KgJQRKQ-input'; A-lit-prod-2 'uid_9t1igq0afll') ---
// (a) one segment (split on - _ . :) of >=8 letters+digits that contains a digit and has no word structure:
//     digits between letters with >=2 digits, or irregular case flips (looksRandom). Pure-letter camelCase ids
//     ('goToTSABtn', 'LblFirstName') have no digit and stay semantic.
export function randomIdSegment(seg) {
  if (seg.length < 8 || !/^[A-Za-z0-9]+$/.test(seg) || !/\d/.test(seg) || !/[A-Za-z]/.test(seg)) return false;
  return looksRandom(seg);
}
// (b) site-level family: >=3 distinct ids that share a fixed part (template >=3 chars besides the '*') and differ only
//     in one >=6-char letters+digits segment (not word+counter) whose varying part
//     (after removing the segments' common prefix/suffix) averages >=4 chars: 'uid_cvziho1kodb', 'uid_lwarhv4mow',
//     'uid_7jlygakvcj8'. A counter ('panel1a-header', 'panel2a-header') varies in one char and stays semantic.
const ID_TPL_SEG = /[A-Za-z0-9]+/g;
export function idTemplate(id) {
  let last = null;
  // a word + counter ('popFaqHeading0', '2col') is not a random segment
  for (const m of id.matchAll(ID_TPL_SEG)) if (m[0].length >= 6 && /\d/.test(m[0]) && /[A-Za-z]/.test(m[0]) && !/^([A-Za-z]+\d{1,4}|\d{1,4}[A-Za-z]+)$/.test(m[0])) last = m;
  if (!last) return null;
  const tpl = id.slice(0, last.index) + '*' + id.slice(last.index + last[0].length);
  return tpl.length >= 4 ? [tpl, last[0]] : null;   // the family must share a fixed part ('uid_*'), not just '*'
}
export function siteIdFamilies(recs) {
  const by = new Map();
  for (const r of recs) {
    if (!r.id) continue;
    const c = classifyId(r.id);
    if (c[0] === 'auto' && c[1] !== 'random-segment(>=8)') continue;
    const t = idTemplate(r.id); if (!t) continue;
    if (!by.has(t[0])) by.set(t[0], new Set());
    by.get(t[0]).add(t[1]);
  }
  const out = [];
  for (const [tpl, segs] of by) {
    if (segs.size < 3) continue;
    const a = [...segs];
    let pre = 0; while (a.every(x => x.length > pre && x[pre] === a[0][pre])) pre++;
    let suf = 0; while (a.every(x => x.length - pre > suf && x[x.length - 1 - suf] === a[0][a[0].length - 1 - suf])) suf++;
    if (a.reduce((n, x) => n + x.length - pre - suf, 0) / a.length >= 4) out.push(tpl);
  }
  return out.sort();
}
export function classifyId(id, ctx) {
  if (!id) return null;
  for (const [name, re] of ID_RULES) if (re.test(id)) return ['auto', name];
  if (id.split(/[-_.:]+/).some(randomIdSegment)) return ['auto', 'random-segment(>=8)'];
  if (ctx && ctx.families && ctx.families.idTemplates) { const t = idTemplate(id); if (t && ctx.families.idTemplates.includes(t[0])) return ['auto', 'random-family']; }
  if (/[-_]\d{1,3}$/.test(id)) return ['semantic', 'counter-suffix'];
  return ['semantic', 'other'];
}
