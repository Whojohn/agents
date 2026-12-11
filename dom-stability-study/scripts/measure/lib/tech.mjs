// Runtime technology detection. Input: evidence.json (in-page counters) + element records.
// Thresholds are documented in README.md (section "技术栈检测").
import { LIBS, BOOTSTRAP_DETECT_VOCAB, THIRD_PARTY, hashRule, classifyId, isTailwindish } from './classify.mjs';

export const MINOR_COVERAGE = 0.05;
export const TW_THRESH = { strongVars: 5, shareWithVars: 0.05, shareNoVars: 0.30, minTokens: 30 };

// Filament layout hook classes (Blade views of filament/filament); >=2 distinct + >=10 fi- tokens -> filament
const FILAMENT_ANCHOR = /^fi-(body|layout|main|main-ctn|sidebar|sidebar-nav|topbar|simple-layout|simple-main|page|page-header|header|section|btn|ta|fo-field-wrp|dropdown|modal|icon|badge|link|wi|wi-widget)$/;

function varCount(ev, prefix) {
  const e = (ev.css_var_prefixes || []).find(([p]) => p === prefix);
  return e ? e[1] : 0;
}

// token-level statistics needed for detection (instances over the full page)
export function tokenStats(recs) {
  const st = { total: 0, tailwindish: 0, libTokens: {}, libAnchors: {}, hashRule: {}, bsLib: 0, bsUnique: new Set(), uniqueTokens: new Set(), svelte: 0, panda: 0, hydrated: 0, ngScope: 0, tpAnchors: new Set(), prismTokens: 0, fiTokens: 0, fiAnchors: new Set() };
  for (const L of LIBS) { st.libTokens[L.id] = 0; st.libAnchors[L.id] = new Set(); }
  for (const r of recs) {
    if (!r.c) continue;
    for (const tok of r.c.split(' ')) {
      st.total++;
      st.uniqueTokens.add(tok);
      if (isTailwindish(tok)) st.tailwindish++;
      for (const L of LIBS) {
        if (L.token && L.token.test(tok)) {
          st.libTokens[L.id]++;
          if (L.anchors && L.anchors.test(tok)) st.libAnchors[L.id].add(tok);
        }
      }
      if (BOOTSTRAP_DETECT_VOCAB.test(tok)) { st.bsLib++; st.bsUnique.add(tok); }
      const hr = hashRule(tok, null); if (hr) st.hashRule[hr] = (st.hashRule[hr] || 0) + 1;
      // panda-shaped tokens; hash-rule tokens (Mantine 'm_870c4af') excluded since classifier audit round 1
      if (!hr && /^[a-z]+(_[a-z]+)?_[\w.%-]+$/.test(tok) && /^(d|p[xytrbl]?|m[xytrbl]?|c|bg|w|h|gap|fs|fw|ai|jc|flex|pos|z|rounded|bdr|op|ov|ta|lh)_/.test(tok)) st.panda++;
      for (const e of THIRD_PARTY) if (e.anchor && e.anchor.test(tok)) st.tpAnchors.add(e.id + '|' + e.anchor.source);
      if (tok === 'token') st.prismTokens++;
      if (tok.startsWith('fi-')) { st.fiTokens++; if (FILAMENT_ANCHOR.test(tok)) st.fiAnchors.add(tok); }
      if (tok === 'hydrated') st.hydrated++;
      if (tok === 'ng-scope' || tok === 'ng-binding') st.ngScope++;
    }
  }
  return st;
}

export function idStats(recs) {
  const m = {};
  for (const r of recs) { if (!r.id) continue; const c = classifyId(r.id); if (c && c[0] === 'auto') m[c[1]] = (m[c[1]] || 0) + 1; }
  return m;
}

const KOBALTE_ID = /^(contextmenu|dropdownmenu|menubar|menu|dialog|alertdialog|popover|tooltip|hovercard|select|combobox|listbox|textfield|numberfield|otpfield|checkbox|checkboxgroup|switch|radiogroup|tabs|accordion|collapsible|slider|toast|pagination|progress|meter|steps|skeleton|statistic|colorpicker|colorfield|colorchannelfield|colorarea|colorwheel|colorslider|colorswatch|colorswatchpicker|navigationmenu)-(cl-\d+|[0-9A-Za-z]{8,})(-[a-z][a-z-]*)?$/;
const MANTINE_COMPONENTS = new Set(('Text Group Title Paper Badge UnstyledButton Card Divider Stack NavLink Button ActionIcon Anchor Container Grid Col SimpleGrid Flex Box Image Avatar Tabs Tab Menu Modal Drawer Popover Tooltip TextInput Input InputWrapper Select MultiSelect Checkbox Switch Radio Loader Skeleton AppShell Navbar Header Footer Aside Burger ScrollArea Accordion Alert Notification Kbd Code Center Indicator Chip SegmentedControl Pagination Table ThemeIcon Overlay Highlight Spoiler Timeline Stepper Progress RingProgress Slider ColorSwatch Breadcrumbs Blockquote List Mark BackgroundImage Collapse CloseButton Dialog HoverCard Rating Pill Combobox Fieldset Textarea NumberInput PasswordInput Autocomplete FileInput Affix AspectRatio LoadingOverlay Spotlight').split(' '));

export function detectTech(ev, recs) {
  const T = [];
  const add = (id, category, evidence, extra = {}) => T.push({ id, category, evidence, ...extra });
  const ts = tokenStats(recs);
  const ids = idStats(recs);
  const has = id => T.some(t => t.id === id || t.id.startsWith(id + ':'));
  const gen = (ev.meta_generator || []).join(' | ');

  // ---------------- frameworks ----------------
  const reactN = (ev.react_fiber_nodes || 0) + (ev.react_container_roots || 0) + (ev.react_legacy_instance_nodes || 0) + (ev.react_legacy_roots || 0);
  if (reactN > 0) {
    const fmt = Object.entries(ids).filter(([k]) => k.startsWith('react-useid')).map(([k, v]) => `${k}=${v}`);
    add('react', 'framework', { fiber_nodes: ev.react_fiber_nodes || 0, container_roots: ev.react_container_roots || 0, legacy_instance_nodes: ev.react_legacy_instance_nodes || 0, useid_formats: fmt },
      { version_hint: ev.react_legacy_instance_nodes ? '<=16' : (fmt.find(f => f.includes('19.2+')) ? '>=19.2' : fmt.find(f => f.includes('19.1')) ? '19.1' : fmt.find(f => f.includes('18-19.0')) ? '18.x-19.0' : '>=17 (useId format not observed)') });
  }
  if ((ev.preact_roots || 0) + (ev.preact8_nodes || 0) > 0 || (ev.preact_listener_nodes || 0) >= 3 || ev.g_preact) add('preact', 'framework', { roots: ev.preact_roots || 0, listener_nodes: ev.preact_listener_nodes || 0, preact8: ev.preact8_nodes || 0, global: ev.g_preact });
  if (ev.vue3_app_roots > 0) add('vue3', 'framework', { app_roots: ev.vue3_app_roots, data_v_nodes: ev.attr_data_v_nodes || 0 }, { version: ev.vue3_version || null });
  if (ev.vue2_nodes > 0) add('vue2', 'framework', { vue_nodes: ev.vue2_nodes, data_v_nodes: ev.attr_data_v_nodes || 0 }, { version: ev.vue2_version || null });
  if (!has('vue3') && !has('vue2') && ((ev.attr_data_v_nodes || 0) >= 5 || ev.g_vue)) add('vue:unknown-version', 'framework', { data_v_nodes: ev.attr_data_v_nodes || 0, global: ev.g_vue || null });
  if (ev.ng_version_nodes > 0 || (ev.attr_ngcontent || 0) >= 5 || (ev.angular_context_nodes || 0) > 0) add('angular', 'framework', { ng_version_nodes: ev.ng_version_nodes || 0, ngcontent_attrs: ev.attr_ngcontent || 0, context_nodes: ev.angular_context_nodes || 0 }, { version: ev.ng_version || null });
  if (ev.g_angularjs || (ev.attr_angularjs || 0) > 0 || ts.ngScope >= 3) add('angularjs', 'framework', { global: ev.g_angularjs, attrs: ev.attr_angularjs || 0, ng_scope_classes: ts.ngScope }, { version: ev.g_angularjs || null });
  if ((ts.hashRule.svelte || 0) >= 3 || (ev.svelte_meta_nodes || 0) > 0 || (ev.svelte_head || 0) > 0) add('svelte', 'framework', { svelte_class_tokens: ts.hashRule.svelte || 0, data_svelte_h: ev.svelte_head || 0 });
  if ((ev.g_sveltekit || 0) > 0 || (ev.res_sveltekit || 0) > 0 || (ev.attr_data_sveltekit || 0) > 0) add('sveltekit', 'meta-framework', { globals: ev.g_sveltekit || 0, immutable_resources: ev.res_sveltekit || 0, data_sveltekit_attrs: ev.attr_data_sveltekit || 0 });
  if (ev.g_solid_hy || (ev.attr_data_hk || 0) >= 5 || (ev.solid_delegated_nodes || 0) >= 3) add('solid', 'framework', { _$HY: ev.g_solid_hy, data_hk: ev.attr_data_hk || 0, delegated_nodes: ev.solid_delegated_nodes || 0 });
  const lit = ev.g_lit || {};
  if (lit.litElementVersions || lit.litHtmlVersions || lit.reactiveElementVersions) add('lit', 'framework', { ...lit });
  if (ev.shadowRoots === undefined) { /* filled by caller */ }
  if ((ev.custom_element_defined || 0) >= 3 || (ev._shadow_roots || 0) >= 3) add('web-components', 'framework', { defined_custom_elements: ev.custom_element_defined || 0, open_shadow_roots: ev._shadow_roots || 0 });
  if (ts.hydrated >= 3 && (ev.custom_element_tags || 0) >= 3) add('stencil', 'framework', { hydrated_class: ts.hydrated });
  if ((ev.astro_island_tags || 0) > 0 || (ev.attr_data_astro_cid || 0) > 0 || (ev.res_astro || 0) > 0 || (ts.hashRule.astro || 0) > 0 || /astro/i.test(gen)) add('astro', 'meta-framework', { islands: ev.astro_island_tags || 0, data_astro_cid: ev.attr_data_astro_cid || 0, res_astro: ev.res_astro || 0, generator: gen || null });
  if ((ev.res_next || 0) > 0 || ev.g_next_data || ev.g_next_f || (ev.id___next || 0) > 0) {
    const router = (ev.g_next_f || (ev.res_next_app || 0) > 0) ? 'app' : (ev.g_next_data || ev.script_next_data) ? 'pages' : 'unknown';
    add('nextjs', 'meta-framework', { res_next: ev.res_next || 0, __NEXT_DATA__: !!ev.g_next_data, __next_f: !!ev.g_next_f, id___next: ev.id___next || 0 }, { router, version: ev.g_next_version || null });
  }
  // TanStack Router sets self.__TSR_ROUTER__ on the client (router-core router.js); Start's $_TSR bootstrap is deleted after hydration,
  // so Start vs. plain Router cannot be told apart reliably.
  if (ev.g_tsr_router || ev.g_tsr) add('tanstack-router', 'meta-framework', { __TSR_ROUTER__: !!ev.g_tsr_router, $_TSR: !!ev.g_tsr }, { note: 'TanStack Start 与单独 Router 无法区分' });
  if ((ev.res_nuxt || 0) > 0 || ev.g_nuxt || (ev.script_nuxt_data || 0) > 0) add('nuxt', 'meta-framework', { res_nuxt: ev.res_nuxt || 0, global: ev.g_nuxt, nuxt_data_script: ev.script_nuxt_data || 0 }, { major_hint: (ev.script_nuxt_data || has('vue3')) ? '3+' : has('vue2') ? '2' : null });
  if (ev.g_gatsby || (ev.id___gatsby || 0) > 0) add('gatsby', 'meta-framework', { global: ev.g_gatsby, root: ev.id___gatsby || 0 });
  if (ev.g_remix) add('remix/react-router', 'meta-framework', { global: true });
  if ((ev.attr_qwik || 0) > 0) add('qwik', 'framework', { attrs: ev.attr_qwik });
  if (ev.g_ember || (ev.ember_nodes || 0) > 0 || (ts.hashRule['ember-view-id'] || 0) > 0) add('ember', 'framework', { version: ev.g_ember || null });
  if (ev.g_alpine || (ev.attr_alpine || 0) >= 2) add('alpine', 'framework', { global: ev.g_alpine, attrs: ev.attr_alpine || 0 }, { version: typeof ev.g_alpine === 'string' ? ev.g_alpine : null });
  if (ev.g_htmx || (ev.attr_hx || 0) >= 2) add('htmx', 'framework', { global: ev.g_htmx, attrs: ev.attr_hx || 0 }, { version: typeof ev.g_htmx === 'string' ? ev.g_htmx : null });
  if (ev.g_stimulus || (ev.attr_data_controller || 0) >= 3) add('hotwire/stimulus', 'framework', { global: ev.g_stimulus, data_controller: ev.attr_data_controller || 0 });
  if (ev.g_livewire || (ev.attr_livewire || 0) >= 2) add('livewire', 'framework', { attrs: ev.attr_livewire || 0 });
  const jq = ev.g_jquery || ev.g_dollar_jquery;
  if (jq) add('jquery', 'library', { version: jq }, { version: jq });
  if (gen) { const m = gen.match(/(Docusaurus|VitePress|VuePress|Hugo|Hexo|Jekyll|WordPress|Gatsby|Astro|Next\.js|Nuxt|Eleventy|Starlight|mkdocs|Sphinx|Drupal|Joomla|Ghost|Wix|Squarespace|Webflow|Framer)/i); if (m) add('generator:' + m[1].toLowerCase(), 'generator', { meta_generator: gen }); }

  // ---- coverage: share of the page's elements rendered by the framework (widgets such as DocSearch-in-Preact are 'minor') ----
  const allEls = ev.body_elements_all || recs.length || 1;
  const cov = { react: ((ev.react_fiber_nodes || 0) + (ev.react_legacy_instance_nodes || 0)) / Math.max(recs.length, 1),  // React <=16 tags nodes with __reactInternalInstance$
 preact: (ev.preact_root_elements || 0) / allEls, vue3: (ev.vue3_root_elements || 0) / allEls, vue2: (ev.vue2_root_elements || 0) / allEls, angular: (ev.ng_root_elements || 0) / allEls,
    // Lit is detected from its global version arrays (library loaded); Lit components render into open shadow roots,
    // so the share of elements inside shadow roots is used as its coverage proxy (loaded-but-unused widgets -> minor)
    lit: recs.filter(r => r.sd > 0).length / Math.max(recs.length, 1) };
  for (const t of T) {
    if (cov[t.id] === undefined) continue;
    t.coverage = +Math.min(1, cov[t.id]).toFixed(3);
    if (t.coverage < MINOR_COVERAGE && !(t.id === 'vue2' && !ev.vue2_root_elements)) t.minor = true;
  }

  // ---------------- styling ----------------
  const twVars = varCount(ev, 'tw');
  const twShare = ts.total ? ts.tailwindish / ts.total : 0;
  const twVarOk = twVars >= TW_THRESH.strongVars || (ev.sheet_markers && ev.sheet_markers['--tw-'] >= 20) || (ev.res_tailwind_cdn || 0) > 0;
  if (ts.tailwindish >= TW_THRESH.minTokens && ((twVarOk && twShare >= TW_THRESH.shareWithVars) || twShare >= TW_THRESH.shareNoVars)) add('tailwind', 'styling', { tw_css_vars: twVars, tw_sheet_markers: ev.sheet_markers ? ev.sheet_markers['--tw-'] : null, tailwindish_tokens: ts.tailwindish, tailwindish_share: +twShare.toFixed(3) });
  const unVars = varCount(ev, 'un');
  if (unVars >= 5 || (ev.style_unocss || 0) > 0 || (ev.sheet_markers && ev.sheet_markers['--un-'] >= 20)) add('unocss', 'styling', { un_css_vars: unVars, style_tags: ev.style_unocss || 0, tailwindish_share: +twShare.toFixed(3) });
  const cssmod = Object.entries(ts.hashRule).filter(([k]) => k.startsWith('cssmod-')).reduce((a, [k, v]) => (a[k] = v, a), {});
  const cssmodN = Object.values(cssmod).reduce((a, b) => a + b, 0);
  if (cssmodN >= 3) add('css-modules', 'styling', cssmod);
  if ((ev.style_data_styled || 0) > 0 || (ts.hashRule['styled-components'] || 0) >= 3) add('styled-components', 'styling', { style_tags: ev.style_data_styled || 0, sc_tokens: ts.hashRule['styled-components'] || 0 }, { version: ev.styled_components_version || null });
  if ((ev.style_data_emotion || 0) > 0) add('emotion', 'styling', { style_tags: ev.style_data_emotion, keys: ev.emotion_keys || [], css_tokens: ts.hashRule['emotion/cssinjs'] || 0 });
  if ((ev.style_data_css_hash || 0) + (ev.style_data_token_hash || 0) > 0) add('antd-cssinjs', 'styling', { css_hash_styles: ev.style_data_css_hash || 0, token_hash_styles: ev.style_data_token_hash || 0, rc_order: ev.style_data_rc_order || 0 });
  if ((ev.style_goober || 0) > 0 || (ts.hashRule.goober || 0) >= 3) add('goober', 'styling', { style_tags: ev.style_goober || 0, tokens: ts.hashRule.goober || 0 });
  if ((ev.style_data_jss || 0) > 0 || (ts.hashRule.jss || 0) + (ts.hashRule['jss-named'] || 0) >= 3) add('jss', 'styling', { style_tags: ev.style_data_jss || 0, tokens: (ts.hashRule.jss || 0) + (ts.hashRule['jss-named'] || 0) });
  if ((ts.hashRule['styled-jsx'] || 0) >= 3 || (ev.style_jsx || 0) > 0) add('styled-jsx', 'styling', { tokens: ts.hashRule['styled-jsx'] || 0, style_tags: ev.style_jsx || 0 });
  if ((ts.hashRule.stitches || 0) >= 3 || (ev.style_stitches || 0) > 0) add('stitches', 'styling', { tokens: ts.hashRule.stitches || 0 });
  if ((ev.style_griffel || 0) > 0) add('griffel', 'styling', { style_tags: ev.style_griffel });
  if ((ts.hashRule['vanilla-extract-debug'] || 0) >= 3) add('vanilla-extract', 'styling', { debug_tokens: ts.hashRule['vanilla-extract-debug'] }, { confidence: 'weak(推测)' });
  if (ts.panda >= 10) add('panda-css', 'styling', { panda_tokens: ts.panda }, { confidence: 'weak(推测)' });
  add('sass/less/stylus', 'styling', {}, { status: 'undetectable' });

  // ---------------- UI libraries (class-prefix registry with anchors) ----------------
  const fw = has('react') || has('preact') ? 'react' : has('vue3') || has('vue2') || has('vue') ? 'vue' : has('angular') ? 'angular' : null;
  const bsVars = varCount(ev, 'bs');
  const bsCombos = (() => {
    const u = ts.bsUnique; let g = 0;
    if (u.has('row') && [...u].some(t => /^col(-|$)/.test(t))) g++;
    if (u.has('btn') && [...u].some(t => /^btn-/.test(t))) g++;
    if (u.has('navbar') && [...u].some(t => /^(navbar-(nav|brand|expand[\w-]*|toggler)|nav-link)$/.test(t))) g++;
    if (u.has('card') && u.has('card-body')) g++;
    if (u.has('form-control') || u.has('form-label') || u.has('form-group')) g++;
    if (u.has('dropdown-menu') && u.has('dropdown-item')) g++;
    return g;
  })();
  const bsSignal = ev.g_bootstrap || ev.g_bootstrap_jq || bsVars >= 5 || (bsCombos >= 2 && (varCount(ev, 'breakpoint') > 0 || (ev.res_bootstrap || 0) > 0)) || bsCombos >= 3;
  for (const L of LIBS) {
    if (L.id === 'bootstrap') {
      if (bsSignal) {
        const version = typeof ev.g_bootstrap === 'string' && ev.g_bootstrap !== 'present' ? ev.g_bootstrap : ev.g_bootstrap_jq || (bsVars >= 5 ? '5.x(css vars)' : varCount(ev, 'breakpoint') ? '4.x(css vars)' : null);
        add('bootstrap', 'ui', { global: ev.g_bootstrap || null, jquery_plugin_version: ev.g_bootstrap_jq || null, bs_css_vars: bsVars, class_combo_groups: bsCombos, vocab_tokens: ts.bsLib }, { version });
      }
      continue;
    }
    if (L.requireSignal) continue; // handled below
    const n = ts.libTokens[L.id], anc = ts.libAnchors[L.id].size;
    if (n < L.minTokens || anc < (L.minAnchors || 1)) continue;
    if (L.requireAnchor && !ts.libAnchors[L.id].has(L.requireAnchor)) continue;
    const e = { tokens: n, distinct_anchors: anc, anchors: [...ts.libAnchors[L.id]].slice(0, 8) };
    let id = L.id; const extra = {};
    if (L.id === 'tdesign') { e.td_css_vars = varCount(ev, 'td'); if (!e.td_css_vars && anc < 3) continue; }
    if (L.id === 'naive') { e.n_inline_vars = ev['inline_var--n-'] || 0; if (!ts.libAnchors.naive.has('n-config-provider') && e.n_inline_vars < 3) continue; }
    if (L.id === 'element') {
      e.el_css_vars = varCount(ev, 'el');
      if (e.el_css_vars > 0 || has('vue3')) id = 'element-plus'; else if (has('vue2')) id = 'element-ui'; else id = 'element:unknown';
    }
    if (L.id === 'antd') { id = fw === 'vue' ? 'ant-design-vue' : 'antd'; extra.version_hint = (ev.style_data_css_hash || ev.style_data_token_hash || ts.hashRule['emotion/cssinjs']) ? '>=5 (css-in-js)' : '<=4 (static css)'; }
    if (L.id === 'prime') id = fw === 'react' ? 'primereact' : fw === 'vue' ? 'primevue' : fw === 'angular' ? 'primeng' : 'prime:unknown';
    if (L.id === 'vuetify') extra.version_hint = has('vue3') ? '3.x' : has('vue2') ? '2.x' : null;
    if (L.id === 'mui') extra.styling_hint = has('emotion') ? 'emotion (v5+)' : has('jss') ? 'jss (v4)' : null;
    if (L.id.startsWith('icons:')) add(L.id, 'icons', e); else add(id, 'ui', e, extra);
  }
  if (!has('mantine') && (varCount(ev, 'mantine') >= 5 || (ev.attr_mantine_scheme || 0) > 0)) add('mantine', 'ui', { mantine_css_vars: varCount(ev, 'mantine'), color_scheme_attr: ev.attr_mantine_scheme || 0 });
  if (!has('mantine')) {  // Mantine v5/v6 with a custom theme.classNamesPrefix: static names '<prefix>-<Component>-<part>' (e.g. 'mktl-Text-root')
    const byPrefix = {};
    for (const r of recs) if (r.c) for (const t of r.c.split(' ')) {
      const m = /^([a-z][a-z0-9]{1,15})-([A-Z][A-Za-z]+)-[a-z][A-Za-z]*$/.exec(t);
      if (m && m[1] !== 'mantine' && MANTINE_COMPONENTS.has(m[2])) (byPrefix[m[1]] ||= new Set()).add(m[2]);
    }
    const best = Object.entries(byPrefix).sort((a, b) => b[1].size - a[1].size)[0];
    if (best && best[1].size >= 3) add('mantine', 'ui', { custom_prefix: best[0], components: [...best[1]].slice(0, 20) });
  }
  if (!has('chakra') && varCount(ev, 'chakra') >= 5) add('chakra', 'ui', { chakra_css_vars: varCount(ev, 'chakra') });
  const heroVars = varCount(ev, 'heroui') + varCount(ev, 'nextui');
  const heroNames = (ev.react_component_names || []).filter(([n]) => /^(HeroUI|NextUI)\./.test(n)).length;
  if (heroVars >= 3 || heroNames > 0) add('heroui/nextui', 'ui', { css_vars: heroVars, component_displaynames: heroNames });
  const radixIds = ids.radix || 0;
  if ((ev.attr_data_radix || 0) > 0 || radixIds > 0) add('radix-primitives', 'ui', { data_radix_attrs: ev.attr_data_radix || 0, radix_ids: radixIds });
  if ((ev.attr_data_headlessui || 0) > 0 || (ids.headlessui || 0) > 0) add('headlessui', 'ui', { attrs: ev.attr_data_headlessui || 0, ids: ids.headlessui || 0 });
  if ((ids['base-ui'] || 0) > 0) add('base-ui', 'ui', { ids: ids['base-ui'] });
  { // offline scans of the element records (no in-page counter for these)
    let kb = 0, nb = 0;
    for (const r of recs) { if (r.a) for (const n in r.a) if (n.startsWith('data-kb-')) kb++; if (r.t && r.t.startsWith('nb-')) nb++; }
    // Kobalte ids: '<component>-<Solid createUniqueId()>[-part]' (kobalte dist: `contextmenu-${createUniqueId()}` ...);
    // only counted on Solid pages; the unique id is 'cl-<n>' (client) or a hydration key with digits
    let kbIds = 0;
    if (has('solid')) for (const r of recs) if (r.id && KOBALTE_ID.test(r.id) && /\d/.test(r.id)) kbIds++;
    if (kb > 0 || kbIds > 0) add('kobalte', 'ui', { data_kb_attrs: kb, component_ids: kbIds }, kb > 0 ? {} : { confidence: 'weak(推测: Solid + Kobalte 式 id)' });
    if (nb >= 3) add('nebular', 'ui', { nb_tags: nb });
  }
  if ((ev.attr_data_reka || 0) > 0 || (ids['reka/radix-vue'] || 0) > 0) add('reka-ui', 'ui', { data_reka_attrs: ev.attr_data_reka || 0, ids: ids['reka/radix-vue'] || 0 });
  if ((ev.attr_data_rac || 0) > 0 || (ids['react-aria'] || 0) > 0) add('react-aria', 'ui', { attrs: ev.attr_data_rac || 0, ids: ids['react-aria'] || 0 });
  if ((ev.attr_data_scope_part || 0) >= 4) add('ark/zag', 'ui', { data_scope_part: ev.attr_data_scope_part }, { confidence: 'weak(推测)' });
  if (has('radix-primitives') && has('tailwind') && (ev.attr_data_slot || 0) >= 3 && !has('heroui/nextui')) add('shadcn/ui', 'ui', { data_slot: ev.attr_data_slot }, { confidence: 'weak(推测: radix+tailwind+data-slot)' });
  if (has('bootstrap') && has('react') && !ev.g_bootstrap) {
    const rbNames = (ev.react_component_names || []).filter(([n]) => /^(Navbar|NavDropdown|NavLink|NavbarBrand|NavbarCollapse|NavbarToggle|Offcanvas|OffcanvasBody|DropdownToggle|DropdownMenu|DropdownItem|ListGroupItem|FormControl|FormGroup|FormLabel|InputGroup|ToggleButton|Accordion\w*|CardBody|CardHeader|ModalHeader|ModalBody)$/.test(n)).length;
    if (rbNames > 0) add('react-bootstrap', 'ui', { component_displaynames: rbNames });
  }
  // daisyUI: Tailwind + daisy theme variables + component vocabulary
  if (has('tailwind') && !has('bootstrap')) {
    const daisyVars = (varCount(ev, 'rounded') && varCount(ev, 'animation')) || (varCount(ev, 'radius') && varCount(ev, 'color') && varCount(ev, 'depth'));
    if (daisyVars && ts.libTokens.daisyui >= 3) add('daisyui', 'ui', { vocab_tokens: ts.libTokens.daisyui }, { confidence: 'weak(推测)' });
  }
  // CSS / admin frameworks whose classes feed the vendor vocabulary rules (added after classifier audit round 1)
  const lteAttr = (ev.html_attrs || []).some(a => /^data-lte-/.test(a));
  if (varCount(ev, 'lte') >= 5 || lteAttr) add('adminlte', 'ui', { lte_css_vars: varCount(ev, 'lte'), data_lte_attr: lteAttr });
  if (varCount(ev, 'tblr') >= 20) add('tabler', 'ui', { tblr_css_vars: varCount(ev, 'tblr') });
  if (ts.fiTokens >= 10 && ts.fiAnchors.size >= 2) add('filament', 'ui', { fi_tokens: ts.fiTokens, anchors: [...ts.fiAnchors].slice(0, 10) });
  // framework-state class signals
  const signals = new Set();
  if (ts.prismTokens >= 3) signals.add('prism');
  if (has('angular') || has('angularjs')) signals.add('angular-any');
  if (has('vue3') || has('vue2') || has('vue')) signals.add('vue-any');
  if (has('web-components') || has('stencil') || has('lit')) signals.add('webcomponents');
  return { techs: T, tokenTotals: { total: ts.total, unique: ts.uniqueTokens.size, tailwindish: ts.tailwindish }, signals: [...signals], thirdParty: [...ts.tpAnchors].sort() };
}

// classification context derived from detection
export function classCtx(det) {
  const libs = new Set();
  const ids = det.techs.map(t => t.id);
  const map = { antd: 'antd', 'ant-design-vue': 'antd', 'element-plus': 'element', 'element-ui': 'element', 'element:unknown': 'element', primereact: 'prime', primevue: 'prime', primeng: 'prime', 'prime:unknown': 'prime' };
  for (const id of ids) {
    if (map[id]) libs.add(map[id]);
    else if (LIBS.some(L => L.id === id)) libs.add(id);
  }
  for (const s of det.signals) {
    if (s === 'angular-any') libs.add('angular');
    if (s === 'vue-any') libs.add('vue-router');
    if (s === 'webcomponents') libs.add('stencil');
  }
  const atomicSite = ids.some(i => ['tailwind', 'unocss', 'bootstrap', 'vuetify', 'quasar', 'panda-css'].includes(i));
  const mt = det.techs.find(t => t.id === 'mantine' && t.evidence && t.evidence.custom_prefix);
  const em = det.techs.find(t => t.id === 'emotion');
  // custom emotion cache keys ('mktl' -> 'mktl-h9iq4m'); default/known keys are covered by HASH_RULES
  const emotionKeys = ((em && em.evidence && em.evidence.keys) || []).filter(k => k && !/^(css|css-global|mantine|chakra|mui|emotion|tss|cx)$/.test(k));
  return { libs, atomicSite, panda: ids.includes('panda-css'), mantinePrefix: mt ? mt.evidence.custom_prefix : null, emotionKeys,
    techs: new Set(ids), thirdParty: new Set(det.thirdParty || []), unocss: ids.includes('unocss'), prism: (det.signals || []).includes('prism'),
    families: det.families || null };   // set by analyze.mjs (siteFamilies) after a first classCtx() pass
}
