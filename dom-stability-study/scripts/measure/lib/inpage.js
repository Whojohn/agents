// Browser-side code. Installed into the page as window.__dsm via page.evaluate(INPAGE_SRC).
// It never mutates the DOM (only window properties), so HTML / aria snapshots are unaffected.
// Everything inside __dsmInstall must be self-contained (it is serialized with Function#toString).

function __dsmInstall(skeletonCore) {
  const VERSION = 10;
  if (window.__dsm && window.__dsm.v === VERSION) return 'present';

  const STD_SEL = 'a[href], button, input:not([type="hidden" i]), select, textarea, [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="checkbox"], [tabindex]:not([tabindex="-1"])';
  const INTERACTIVE_ROLES = new Set(['button', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'checkbox', 'radio', 'switch', 'option', 'treeitem', 'combobox', 'textbox', 'searchbox', 'slider', 'spinbutton']);
  const SKIP = new Set(['script', 'style', 'noscript', 'template', 'link', 'meta', 'head', 'title', 'base']);
  const MAX_ELEMENTS = 80000;
  const ATTR_VAL_MAX = 120;
  const TEXT_MAX = 200;

  const norm = (s, max) => { s = (s || '').replace(/\s+/g, ' ').trim(); return max && s.length > max ? s.slice(0, max) : s; };
  const composedParent = el => el.parentElement || (el.parentNode && el.parentNode.host) || null;

  function visibleOf(el, r) {
    if (!r || r.width <= 0 || r.height <= 0) return false;
    if (el.checkVisibility) return el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
    const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none';
  }

  // =====================================================================
  // Main walk: composed tree (open shadow roots pierced), iframes not entered.
  // =====================================================================
  function walk() {
    const els = [], recs = [], parts = [];
    let shadowRoots = 0, iframes = 0, svgSkipped = 0, truncated = false, closedShadowHint = 0;
    const docEl = document.documentElement;
    const sx = window.scrollX, sy = window.scrollY;

    function visit(el, pIdx, sd, insideStd, insideFake, parentPointer) {
      if (els.length >= MAX_ELEMENTS) { truncated = true; return -1; }
      const tag = el.localName;
      const idx = els.length;
      els.push(el);
      const rec = { t: tag, p: pIdx, sd };
      recs.push(rec); parts.push([]);
      if (pIdx >= 0) parts[pIdx].push(idx);
      const id = el.getAttribute('id'); if (id !== null) rec.id = id;
      const cls = el.getAttribute('class'); if (cls && cls.trim()) rec.c = cls.trim().replace(/\s+/g, ' ');
      const attrs = {}; const other = [];
      for (const a of el.attributes) {
        const n = a.name;
        if (n === 'id' || n === 'class') continue;
        if (n === 'style') { const m = a.value.match(/--[a-zA-Z0-9]+-/g); if (m) attrs.__styleVars = [...new Set(m)].join(' '); continue; }
        if (n === 'value' || n === 'd' || n === 'points' || n === 'srcset' || n === 'sizes') continue;
        if (n.startsWith('aria-') || n.startsWith('data-') || n === 'role' || n === 'href' || n === 'type' || n === 'name' || n === 'title' || n === 'alt' || n === 'placeholder' || n === 'tabindex' || n === 'for' || n === 'target' || n === 'download' || n === 'rel' || n === 'ng-version' || n === 'src' || n === 'lang' || n === 'slot' || n === 'is') {
          attrs[n] = a.value.length > ATTR_VAL_MAX ? a.value.slice(0, ATTR_VAL_MAX) : a.value;
        } else other.push(n);
      }
      if (Object.keys(attrs).length) rec.a = attrs;
      if (other.length) rec.o = other;
      if (tag === 'a' && el.href) rec.h = typeof el.href === 'string' ? el.href : (el.href.baseVal || '');
      const r = el.getBoundingClientRect();
      const vis = visibleOf(el, r);
      rec.v = vis ? 1 : 0;
      if (vis) rec.b = [Math.round(r.left + sx), Math.round(r.top + sy), Math.round(r.width), Math.round(r.height)];
      let pointer = false;
      if (vis) { try { const cs = getComputedStyle(el); pointer = cs.cursor === 'pointer'; if (cs.position === 'fixed') rec.ps = 'f'; else if (cs.position === 'sticky') rec.ps = 's'; } catch (e) {} }
      // interactive classification
      let isStd = false;
      try { isStd = el.matches(STD_SEL); } catch (e) {}
      const roleAttr = (el.getAttribute('role') || '').trim().toLowerCase().split(/\s+/)[0];
      let isFake = false;
      if (!isStd && (tag === 'div' || tag === 'span') && vis && pointer && !parentPointer && !insideStd && !insideFake && !INTERACTIVE_ROLES.has(roleAttr)) isFake = true;
      if (isStd) rec.it = 's'; else if (isFake) rec.it = 'f';
      if (pointer) rec.cp = 1;
      if (insideStd) rec.is = 1;

      if (tag === 'iframe' || tag === 'frame') { iframes++; return idx; }
      if (tag === 'svg' || el.namespaceURI === 'http://www.w3.org/2000/svg') {
        svgSkipped += el.getElementsByTagName('*').length;
        return idx;
      }
      const nextStd = insideStd || isStd, nextFake = insideFake || isFake;
      for (const ch of el.childNodes) {
        if (ch.nodeType === 3) { const v = ch.nodeValue; if (v && v.trim()) parts[idx].push(v); }
        else if (ch.nodeType === 1) {
          if (SKIP.has(ch.localName)) continue;
          visit(ch, idx, sd, nextStd, nextFake, pointer);
        }
      }
      if (el.shadowRoot) {
        shadowRoots++;
        rec.sr = 1;
        for (const ch of el.shadowRoot.childNodes) {
          if (ch.nodeType === 3) { const v = ch.nodeValue; if (v && v.trim()) parts[idx].push(v); }
          else if (ch.nodeType === 1) {
            if (SKIP.has(ch.localName)) continue;
            visit(ch, idx, sd + 1, nextStd, nextFake, pointer);
          }
        }
      } else if (tag.includes('-') && customElements.get(tag) && !el.firstElementChild && !el.textContent.trim()) {
        closedShadowHint++; // defined custom element with no light content and no open shadow root (maybe closed shadow)
      }
      return idx;
    }
    visit(document.body, -1, 0, false, false, false);

    // texts bottom-up (children have larger indices in pre-order)
    const texts = new Array(recs.length);
    for (let i = recs.length - 1; i >= 0; i--) {
      let s = '';
      for (const p of parts[i]) {
        s += ' ' + (typeof p === 'number' ? (texts[p] || '') : p);
        if (s.length > TEXT_MAX * 3) break;
      }
      texts[i] = norm(s, TEXT_MAX);
    }
    for (let i = 0; i < recs.length; i++) if (texts[i]) recs[i].x = texts[i];
    // subtree visible-interactive counts
    const ic = new Array(recs.length).fill(0);
    for (let i = recs.length - 1; i >= 0; i--) {
      if (recs[i].it && recs[i].v) ic[i] += 1;
      if (recs[i].p >= 0) ic[recs[i].p] += ic[i];
    }
    const docW = Math.max(docEl.scrollWidth, docEl.clientWidth, 1), docH = Math.max(docEl.scrollHeight, docEl.clientHeight, 1);
    return { els, recs, ic, shadowRoots, iframes, svgSkipped, truncated, closedShadowHint, docW, docH };
  }

  // Skeleton detection: shared pure function (lib/skeleton.js), injected as an argument.
  function skeleton(W) { return skeletonCore(W.recs, W.docW, W.docH); }

  // =====================================================================
  // Tech evidence
  // =====================================================================
  function evidence(W) {
    const { els, recs } = W;
    const ev = {};
    const inc = (k, n = 1) => { ev[k] = (ev[k] || 0) + n; };
    const fiberNames = {}, vue2Names = {}, vue3Names = {};
    let fiberSampled = 0;
    const dataVHashes = new Set();
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      let keys;
      try { keys = Object.keys(el); } catch (e) { keys = []; }
      for (const k of keys) {
        if (k.startsWith('__reactFiber$')) {
          inc('react_fiber_nodes');
          if (fiberSampled < 3000) {
            fiberSampled++;
            try {
              let f = el[k], d = 0;
              while (f && d < 20 && (typeof f.type === 'string' || f.type == null)) { f = f.return; d++; }
              if (f && f.type) {
                const t = f.type;
                const nm = t.displayName || t.name || (t.render && (t.render.displayName || t.render.name)) || (t.type && (t.type.displayName || t.type.name)) || '';
                if (nm && nm.length >= 3) fiberNames[nm] = (fiberNames[nm] || 0) + 1;
              }
            } catch (e) {}
          }
        } else if (k.startsWith('__reactInternalInstance$')) inc('react_legacy_instance_nodes');
        else if (k.startsWith('__reactContainer$')) inc('react_container_roots');
        else if (k === '_reactRootContainer') inc('react_legacy_roots');
        else if (k === '__vue_app__') {
          inc('vue3_app_roots');
          inc('vue3_root_elements', el.getElementsByTagName('*').length + 1);
          try {
            const app = el.__vue_app__;
            ev.vue3_version = app.version;
            ev.vue3_global_props = Object.keys(app.config.globalProperties || {}).slice(0, 60);
            ev.vue3_global_components = Object.keys((app._context && app._context.components) || {}).slice(0, 200);
          } catch (e) {}
        } else if (k === '__vue__') {
          inc('vue2_nodes');
          try {
            const vm = el.__vue__;
            if (!ev.vue2_version) {
              const rootEl = vm.$root && vm.$root.$el;
              ev.vue2_root_elements = rootEl && rootEl.getElementsByTagName ? rootEl.getElementsByTagName('*').length + 1 : 0;
              const C = vm.$root && vm.$root.constructor;
              ev.vue2_version = (C && (C.version || (C.super && C.super.version))) || (window.Vue && window.Vue.version) || null;
              const comps = (C && C.options && C.options.components) || (C && C.super && C.super.options && C.super.options.components) || {};
              ev.vue2_global_components = Object.keys(comps).slice(0, 200);
              ev.vue2_root_props = Object.keys(vm.$root || {}).filter(x => x.startsWith('$') && !x.startsWith('$_')).slice(0, 60);
            }
            const nm = vm.$options && (vm.$options.name || vm.$options._componentTag);
            if (nm) vue2Names[nm] = (vue2Names[nm] || 0) + 1;
          } catch (e) {}
        } else if (k === '__vueParentComponent') {
          inc('vue3_component_nodes');
          try { const t = el.__vueParentComponent.type; const nm = t && (t.name || t.__name); if (nm) vue3Names[nm] = (vue3Names[nm] || 0) + 1; } catch (e) {}
        } else if (k === '__vnode') inc('vue3_vnode_nodes');
        else if (k === '_vnode') inc('vue3_container_vnode');
        else if (k === '__k') { try { const v = el.__k; if (v && typeof v === 'object' && ('__e' in v || '__k' in v || 'type' in v)) { inc('preact_roots'); inc('preact_root_elements', el.getElementsByTagName('*').length + 1); } } catch (e) {} }
        else if (k === 'l') { try { const v = el.l; if (v && typeof v === 'object' && Object.keys(v).some(x => /^[a-z]+(true|false)$/i.test(x))) inc('preact_listener_nodes'); } catch (e) {} }
        else if (k.startsWith('__preactattr_')) inc('preact8_nodes');
        else if (k.startsWith('$$')) inc('solid_delegated_nodes');
        else if (k === '__svelte_meta') inc('svelte_meta_nodes');
        else if (k.startsWith('__ngContext__')) inc('angular_context_nodes');
        else if (k.startsWith('__zone_symbol__')) inc('zone_symbol_nodes');
        else if (k === '_x_dataStack') inc('alpine_data_nodes');
        else if (k === 'htmx-internal-data') inc('htmx_internal_nodes');
        else if (k.startsWith('jQuery') && /^jQuery\d+$/.test(k)) inc('jquery_expando_nodes');
        else if (k === '__lit' || k.startsWith('_$lit')) inc('lit_nodes');
        else if (k.startsWith('__ember') || k === '__EMBER_VIEW__') inc('ember_nodes');
      }
      const r = recs[i];
      if (r.a) {
        for (const n in r.a) {
          if (n.startsWith('data-v-')) { inc('attr_data_v_nodes'); dataVHashes.add(n); }
          else if (n.startsWith('data-radix-')) inc('attr_data_radix');
          else if (n.startsWith('data-reka-')) inc('attr_data_reka');
          else if (n === 'data-headlessui-state' || n.startsWith('data-headlessui')) inc('attr_data_headlessui');
          else if (n === 'data-rac' || n.startsWith('data-react-aria')) inc('attr_data_rac');
          else if (n === 'data-slot') inc('attr_data_slot');
          else if (n === 'data-scope' || n === 'data-part') inc('attr_data_scope_part');
          else if (n.startsWith('data-astro-cid-') || n === 'data-astro-source-file') inc('attr_data_astro_cid');
          else if (n.startsWith('data-sveltekit-')) inc('attr_data_sveltekit');
          else if (n === 'data-hk') inc('attr_data_hk');
          else if (n.startsWith('data-hx-')) inc('attr_hx');
          else if (n === 'data-controller') inc('attr_data_controller');
          else if (n === 'data-reactroot') inc('attr_data_reactroot');
          else if (n === 'data-reactid') inc('attr_data_reactid');
          else if (n === 'data-testid' || n === 'data-test' || n === 'data-cy' || n === 'data-qa') inc('attr_testid_any');
          else if (n === 'data-mantine-color-scheme') inc('attr_mantine_scheme');
          else if (n === 'data-theme') inc('attr_data_theme');
          else if (n === 'ng-version') { inc('ng_version_nodes'); ev.ng_version = r.a[n]; inc('ng_root_elements', els[i].getElementsByTagName('*').length + 1); }
          else if (n === '__styleVars') { for (const v of r.a[n].split(' ')) inc('inline_var' + v); }
        }
      }
      if (r.o) {
        for (const n of r.o) {
          if (n.startsWith('_ngcontent-') || n.startsWith('_nghost-')) inc('attr_ngcontent');
          else if (n.startsWith('ng-reflect-')) inc('attr_ng_reflect');
          else if (n === 'ng-app' || n === 'ng-controller' || n === 'ng-click' || n === 'ng-model' || n === 'ng-repeat' || n === 'ng-if' || n === 'ng-show') inc('attr_angularjs');
          else if (n.startsWith('hx-')) inc('attr_hx');
          else if (n === 'x-data' || n === 'x-init' || n === 'x-show' || n === 'x-cloak' || n.startsWith('x-on:') || n.startsWith('x-bind:')) inc('attr_alpine');
          else if (n.startsWith('wire:')) inc('attr_livewire');
          else if (n === 'q:container' || n === 'q:key' || n === 'q:id') inc('attr_qwik');
          else if (n === 'v-cloak') inc('attr_v_cloak');
          else if (n === 'astro-island' || n === 'component-url' || n === 'renderer-url') inc('attr_astro_island');
        }
      }
      if (r.t === 'astro-island' || r.t === 'astro-slot') inc('astro_island_tags');
      if (r.t.includes('-')) {
        inc('custom_element_tags');
        try { if (customElements.get(r.t)) inc('custom_element_defined'); } catch (e) {}
        const pre = r.t.split('-')[0];
        ev['ce_prefix_' + pre] = (ev['ce_prefix_' + pre] || 0) + 1;
      }
    }
    ev.data_v_hashes = dataVHashes.size;
    ev.body_elements_all = document.body.getElementsByTagName('*').length + 1;
    const top = (m, n) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n);
    ev.react_component_names = top(fiberNames, 60);
    ev.vue2_component_names = top(vue2Names, 60);
    ev.vue3_component_names = top(vue3Names, 60);
    // drop very rare custom element prefixes (keep top 15)
    const ce = Object.keys(ev).filter(k => k.startsWith('ce_prefix_')).sort((a, b) => ev[b] - ev[a]);
    for (const k of ce.slice(15)) delete ev[k];

    // ---- head / style tags ----
    const q = s => { try { return document.querySelectorAll(s).length; } catch (e) { return -1; } };
    ev.style_data_styled = q('style[data-styled]');
    const scv = document.querySelector('style[data-styled-version]'); if (scv) ev.styled_components_version = scv.getAttribute('data-styled-version');
    ev.style_data_emotion = q('style[data-emotion]');
    ev.emotion_keys = [...new Set([...document.querySelectorAll('style[data-emotion]')].map(s => (s.getAttribute('data-emotion') || '').split(' ')[0]))].slice(0, 10);
    ev.style_data_css_hash = q('style[data-css-hash]');
    ev.style_data_rc_order = q('style[data-rc-order]');
    ev.style_data_token_hash = q('style[data-token-hash]');
    ev.style_data_jss = q('style[data-jss]');
    ev.style_jsx = q('style[id^="__jsx-"]');
    ev.style_griffel = q('style[data-make-styles-bucket]');
    ev.style_unocss = q('style[data-unocss-runtime-layer], style[data-unocss]');
    ev.style_stitches = q('style#stitches, style[data-stitches]');
    ev.style_vite_dev = q('style[data-vite-dev-id]');
    ev.style_mantine = q('style[data-mantine-styles]');
    ev.style_goober = q('style#_goober');
    ev.style_chakra = q('style[data-chakra]');
    ev.style_total = q('style');
    ev.svelte_head = q('[data-svelte-h], [data-svelte]');
    ev.next_route_announcer = q('next-route-announcer');
    ev.id___next = q('#__next');
    ev.id___nuxt = q('#__nuxt, #__layout');
    ev.id___gatsby = q('#___gatsby');
    ev.script_next_data = q('script#__NEXT_DATA__');
    ev.script_nuxt_data = q('script#__NUXT_DATA__');
    ev.script_module = q('script[type="module"]');
    ev.link_modulepreload = q('link[rel="modulepreload"]');
    ev.meta_generator = [...document.querySelectorAll('meta[name="generator" i]')].map(m => m.getAttribute('content')).filter(Boolean).slice(0, 5);
    ev.html_attrs = [...document.documentElement.attributes].map(a => a.name).slice(0, 30);
    ev.body_attrs = [...document.body.attributes].map(a => a.name).slice(0, 30);

    // ---- globals ----
    const g = window;
    const safe = f => { try { return f(); } catch (e) { return undefined; } };
    ev.g_next_data = !!g.__NEXT_DATA__;
    ev.g_next_f = Array.isArray(safe(() => g.__next_f)) || !!safe(() => g.__next_f);
    ev.g_next_version = safe(() => g.next && g.next.version) || null;
    ev.g_next_appdir = safe(() => g.next && g.next.appDir) || null;
    ev.g_nuxt = !!(g.__NUXT__ || g.$nuxt || g.useNuxtApp);
    ev.g_nuxt_version = safe(() => g.$nuxt && g.$nuxt.$root && g.$nuxt.$root.constructor && g.$nuxt.$root.constructor.version) || null;
    ev.g_gatsby = !!(g.___gatsby || g.___loader);
    ev.g_remix = !!(g.__remixContext || g.__reactRouterContext || g.__remixRouter);
    ev.g_jquery = safe(() => g.jQuery && g.jQuery.fn && g.jQuery.fn.jquery) || null;
    ev.g_dollar_jquery = safe(() => g.$ && g.$.fn && g.$.fn.jquery) || null;
    ev.g_bootstrap = safe(() => g.bootstrap ? ((g.bootstrap.Tooltip && g.bootstrap.Tooltip.VERSION) || (g.bootstrap.Modal && g.bootstrap.Modal.VERSION) || 'present') : null) || null;
    ev.g_bootstrap_jq = safe(() => { const jq = g.jQuery || g.$; const fn = jq && jq.fn; if (!fn) return null; for (const p of ['tooltip', 'modal', 'collapse', 'dropdown', 'tab']) { if (fn[p] && fn[p].Constructor && fn[p].Constructor.VERSION) return fn[p].Constructor.VERSION; } return null; }) || null;
    ev.g_alpine = safe(() => g.Alpine ? (g.Alpine.version || 'present') : null) || null;
    ev.g_htmx = safe(() => g.htmx ? (g.htmx.version || 'present') : null) || null;
    ev.g_stimulus = !!(g.Stimulus || g.Turbo);
    ev.g_livewire = !!g.Livewire;
    ev.g_angularjs = safe(() => g.angular && g.angular.version && g.angular.version.full) || null;
    ev.g_ng = !!g.ng;
    ev.g_ng_roots = safe(() => typeof g.getAllAngularRootElements === 'function') || false;
    ev.g_ember = safe(() => g.Ember && g.Ember.VERSION) || null;
    ev.g_vue = safe(() => g.Vue && (g.Vue.version || 'present')) || null;
    ev.g_VUE_flag = !!g.__VUE__;
    ev.g_preact = !!(g.preact || g.__PREACT_DEVTOOLS__);
    ev.g_solid_hy = !!g._$HY;
    ev.g_tsr_router = !!safe(() => g.__TSR_ROUTER__);
    ev.g_tsr = !!safe(() => g.$_TSR);
    ev.g_svelte = !!g.__svelte;
    ev.g_sveltekit = Object.keys(g).filter(k => k.startsWith('__sveltekit')).length;
    ev.g_lit = {
      litElementVersions: safe(() => g.litElementVersions) || null,
      litHtmlVersions: safe(() => g.litHtmlVersions) || null,
      reactiveElementVersions: safe(() => g.reactiveElementVersions) || null,
    };
    ev.g_stencil = !!(g.Stencil || safe(() => document.querySelector('[s-id], .hydrated')));
    ev.g_ui_globals = ['ELEMENT', 'ElementPlus', 'antd', 'Vuetify', 'Quasar', 'naive', 'PrimeVue', 'primevue', 'ArcoVue', 'TDesign', 'vant', 'layui', 'MaterialUI', 'MUI', 'Chakra', 'React', 'ReactDOM', 'Vue', 'angular', 'Svelte', 'Mantine', 'semi', 'iview', 'ViewUI'].filter(k => safe(() => g[k] !== undefined));
    ev.g_webpack_chunks = Object.keys(g).filter(k => k.startsWith('webpackChunk') || k === 'webpackJsonp').slice(0, 5);
    ev.g_vite_preload = !!safe(() => g.__vite__mapDeps || g.__VITE_PRELOAD__ || g.__vite_plugin_react_preamble_installed__);

    // ---- resources ----
    const urls = new Set();
    for (const s of document.querySelectorAll('script[src]')) urls.add(s.src);
    for (const l of document.querySelectorAll('link[href]')) urls.add(l.href);
    try { for (const e of performance.getEntriesByType('resource')) urls.add(e.name); } catch (e) {}
    const markers = { '/_next/': 'res_next', '/_nuxt/': 'res_nuxt', '/_astro/': 'res_astro', '/_app/immutable/': 'res_sveltekit', '/@vite/': 'res_vite_dev', '/assets/index-': 'res_vite_index', '/static/js/main.': 'res_cra_main', 'cdn.tailwindcss.com': 'res_tailwind_cdn', '@tailwindcss/browser': 'res_tailwind_cdn', '/build/_shared/': 'res_remix', 'gatsby': 'res_gatsby', 'jquery': 'res_jquery', 'bootstrap': 'res_bootstrap', 'unocss': 'res_unocss', '/_next/static/chunks/app/': 'res_next_app', '/_next/static/chunks/pages/': 'res_next_pages', 'element-plus': 'res_element_plus', 'element-ui': 'res_element_ui', 'antd': 'res_antd', 'vuetify': 'res_vuetify', 'layui': 'res_layui', 'alpine': 'res_alpine', 'htmx': 'res_htmx', '/_expo/': 'res_expo', 'remixicon': 'res_remixicon', 'fontawesome': 'res_fontawesome', 'font-awesome': 'res_fontawesome' };
    for (const u of urls) for (const m in markers) if (u.includes(m)) inc(markers[m]);
    ev.resource_count = urls.size;

    // ---- CSS custom properties (computed on html, body and up to 60 shallow elements) ----
    const prefixCount = {};
    const probe = [document.documentElement, document.body];
    const lv1 = [...document.body.children].slice(0, 20);
    probe.push(...lv1);
    for (const c of lv1) probe.push(...[...c.children].slice(0, 5));
    for (const s of ['.v-application', '.ant-app', '#app', '#root', '.q-layout', '.n-config-provider', '.radix-themes', '[data-mantine-color-scheme]', '.chakra-ui-light, .chakra-ui-dark']) { try { const e = document.querySelector(s); if (e) probe.push(e); } catch (e) {} }
    const seenProps = new Set();
    for (const e of probe.slice(0, 70)) {
      let cs; try { cs = getComputedStyle(e); } catch (er) { continue; }
      for (let k = 0; k < cs.length; k++) {
        const p = cs[k];
        if (!p.startsWith('--') || seenProps.has(p)) continue;
        seenProps.add(p);
        const m = p.match(/^--([a-zA-Z0-9]+)-/);
        const pre = m ? m[1] : p.slice(2, 12);
        prefixCount[pre] = (prefixCount[pre] || 0) + 1;
      }
    }
    ev.css_var_prefixes = Object.entries(prefixCount).sort((a, b) => b[1] - a[1]).slice(0, 40);
    ev.css_var_total = seenProps.size;
    // accessible stylesheet scan for some markers
    let sheetsOk = 0, sheetsBlocked = 0; const sheetMarkers = { '--tw-': 0, '--un-': 0, '@layer': 0 };
    for (const sh of document.styleSheets) {
      let rules; try { rules = sh.cssRules; sheetsOk++; } catch (e) { sheetsBlocked++; continue; }
      let txt = '';
      try { for (let k = 0; k < rules.length && txt.length < 3e6; k++) txt += rules[k].cssText + '\n'; } catch (e) {}
      for (const m in sheetMarkers) { let pos = 0, c = 0; while ((pos = txt.indexOf(m, pos)) !== -1 && c < 100000) { c++; pos += m.length; } sheetMarkers[m] += c; }
    }
    ev.sheets_accessible = sheetsOk; ev.sheets_blocked = sheetsBlocked; ev.sheet_markers = sheetMarkers;
    return ev;
  }

  // =====================================================================
  // Public API
  // =====================================================================
  function collect(opts) {
    opts = opts || {};
    const t0 = performance.now();
    const W = walk();
    const S = skeleton(W);
    const EV = evidence(W);
    for (let i = 0; i < W.recs.length; i++) if (S.sk[i] >= 0) W.recs[i].k = S.sk[i];
    const inter = [];
    for (let i = 0; i < W.recs.length; i++) if (W.recs[i].it) inter.push(i);
    window.__dsm_inter = inter.map(i => W.els[i]);
    window.__dsm_inter_idx = inter;
    window.__dsm_els = W.els;
    return {
      url: location.href, title: document.title, lang: document.documentElement.lang || '',
      docW: W.docW, docH: W.docH, viewport: [innerWidth, innerHeight],
      counts: { elements: W.recs.length, shadowRoots: W.shadowRoots, iframes: W.iframes, svgInternalSkipped: W.svgSkipped, truncated: W.truncated, closedShadowHint: W.closedShadowHint },
      skeleton: { roots: S.roots, guards: S.guards, totalVisibleInteractive: S.totalIC },
      evidence: EV, inter, recs: W.recs, ms: Math.round(performance.now() - t0),
    };
  }

  function releaseRefs() { delete window.__dsm_inter; delete window.__dsm_inter_idx; delete window.__dsm_els; }

  // ---- run3 helpers ----
  const BAD_WORDS = /(log\s*-?\s*out|sign\s*-?\s*out|logoff|log-in|login|log\s+in|sign\s*-?\s*in|signin|sign\s*-?\s*up|signup|register|delete|remove|destroy|unsubscribe|reset|lock|退出|注销|删除|登出|登录|移除|清空|锁屏|注册)/i;
  const FILE_EXT = /\.(pdf|zip|gz|tgz|tar|rar|7z|dmg|exe|msi|pkg|deb|rpm|apk|png|jpe?g|gif|svg|webp|mp4|mp3|xml|rss|atom|json|txt|csv|xlsx?|docx?|pptx?)(\?|#|$)/i;
  function normUrl(u) {
    try {
      const x = new URL(u, location.href);
      let h = x.hash;
      if (!(h.startsWith('#/') || h.startsWith('#!'))) h = '';
      let p = x.pathname.replace(/\/index\.html?$/, '/');
      if (p.length > 1) p = p.replace(/\/+$/, '');
      return x.origin + p + x.search + h;
    } catch (e) { return u; }
  }
  function linkCandidates(W, S, opts) {
    const cur = normUrl(opts && opts.relativeTo || location.href);
    const out = [];
    for (let i = 0; i < W.recs.length; i++) {
      const r = W.recs[i];
      if (r.t !== 'a' || S.sk[i] < 0 || !r.v) continue;
      const el = W.els[i];
      const hrefAttr = el.getAttribute('href') || '';
      const reason = (() => {
        if (!hrefAttr || hrefAttr === '#') return 'empty_href';
        if (/^(javascript|mailto|tel|sms|data):/i.test(hrefAttr.trim())) return 'scheme';
        const tgt = (el.getAttribute('target') || '').toLowerCase();
        if (tgt && tgt !== '_self') return 'target';
        if (el.hasAttribute('download')) return 'download';
        let u; try { u = new URL(el.href, location.href); } catch (e) { return 'bad_url'; }
        if (u.origin !== location.origin) return 'cross_origin';
        if (FILE_EXT.test(u.pathname)) return 'file';
        const label = (r.x || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '') + ' ' + u.pathname + u.hash;
        if (BAD_WORDS.test(label)) return 'bad_word';
        if (normUrl(u.href) === cur) return 'current_page';
        return null;
      })();
      out.push({ i, href: r.h || hrefAttr, text: (r.x || '').slice(0, 60), skip: reason });
    }
    return out;
  }
  function pickNavLink(opts) {
    const W = walk(); const S = skeleton(W);
    const cands = linkCandidates(W, S, opts);
    const excl = new Set((opts && opts.exclude) || []);
    const ok = cands.filter(c => !c.skip && !excl.has(normUrl(c.href)));
    // prefer links with visible text (logo/icon links often point home or redirect), then document order
    const ranked = ok.filter(c => c.text).concat(ok.filter(c => !c.text));
    const pick = ranked[0] || null;
    if (pick) window.__dsm_navlink = W.els[pick.i];
    const reasons = {}; for (const c of cands) if (c.skip) reasons[c.skip] = (reasons[c.skip] || 0) + 1;
    return { pick: pick && { href: pick.href, text: pick.text, normHref: normUrl(pick.href) }, eligible: ok.length, total: cands.length, skipReasons: reasons, skeletonRoots: S.roots.length };
  }
  function pickBackLink(origUrl) {
    const W = walk(); const S = skeleton(W);
    const target = normUrl(origUrl);
    for (let i = 0; i < W.recs.length; i++) {
      const r = W.recs[i];
      if (r.t !== 'a' || S.sk[i] < 0 || !r.v) continue;
      const el = W.els[i];
      const tgt = (el.getAttribute('target') || '').toLowerCase();
      if (tgt && tgt !== '_self') continue;
      if (!el.getAttribute('href')) continue;
      if (normUrl(el.href) === target) { window.__dsm_backlink = el; return { href: r.h, text: (r.x || '').slice(0, 60) }; }
    }
    return null;
  }

  // block / challenge detection
  function blockCheck() {
    const title = document.title || '';
    const txt = (document.body && document.body.innerText || '').slice(0, 3000);
    const html = document.documentElement.outerHTML.slice(0, 200000);
    const reasons = [];
    if (/just a moment|attention required|checking your browser|verify you are human|verifying you are human|ddos-guard|pardon our interruption|access denied|请稍候|安全验证|人机验证|are you a robot|captcha/i.test(title)) reasons.push('title:' + title.slice(0, 60));
    // '/cdn-cgi/challenge-platform/scripts/jsd/main.js' is Cloudflare's passive bot script injected into normal pages; only
    // challenge-page markers count ('_cf_chl_opt', 'cf-chl-*' ids, '/challenge-platform/h/' orchestrator)
    if (/cf-chl-|_cf_chl_opt|cf_chl_|challenge-platform\/h\//i.test(html) && (txt.length < 800)) reasons.push('cloudflare_challenge');
    // a captcha iframe only counts when it is actually shown: invisible reCAPTCHA keeps its challenge frame (api2/bframe)
    // in a visibility:hidden / opacity:0 container at top:-10000px until a challenge is triggered
    const sx = window.scrollX, sy = window.scrollY, dw = document.documentElement.scrollWidth, dh = document.documentElement.scrollHeight;
    const frames = [...document.querySelectorAll('iframe')].map(f => {
      const r = f.getBoundingClientRect();
      let vis = true; try { if (f.checkVisibility) vis = f.checkVisibility({ opacityProperty: true, visibilityProperty: true }); } catch (e) {}
      const onPage = r.right + sx > 0 && r.bottom + sy > 0 && r.left + sx < dw && r.top + sy < dh;
      return { src: f.src || '', r, shown: vis && onPage };
    });
    for (const f of frames) {
      if (/challenges\.cloudflare\.com|hcaptcha\.com|recaptcha|geo\.captcha-delivery\.com|captcha/i.test(f.src) && !/size=invisible/.test(f.src) && f.r.width >= 100 && f.r.height >= 60 && f.shown) reasons.push('captcha_iframe:' + f.src.slice(0, 80));
    }
    if (/verify you are (a )?human|enable javascript and cookies to continue|请完成安全验证|访问验证|滑动验证/i.test(txt) && txt.length < 1500) reasons.push('challenge_text');
    return { blocked: reasons.length > 0, reasons, title: title.slice(0, 120), textLen: txt.length };
  }

  window.__dsm = { v: VERSION, collect, releaseRefs, pickNavLink, pickBackLink, blockCheck, normUrl };
  return 'installed';
}

const { skeletonCore } = require('./skeleton.js');
module.exports = { INPAGE_SRC: '(' + __dsmInstall.toString() + ')(' + skeletonCore.toString() + ')' };
