// Skeleton (app-shell) region detection. Pure function over element records; used both
// in the page (serialized via toString, for run3 link picking) and offline in analyze.mjs.
// Must stay self-contained (no outer references).
//
// recs[i]: { t: tag, p: parentIdx, v: visible(0/1), b: [x,y,w,h] (doc coords, visible only),
//            c: class string, a: {role,...}, it: 's'|'f' (interactive), ps: 'f'|'s' (position fixed/sticky) }
function skeletonCore(recs, docW, docH) {
  const UTIL_PREFIX = /^-?(shadow|bg|text|border|ring|from|to|via|fill|stroke|outline|decoration|divide|accent|caret|placeholder|p[xytrblse]?|m[xytrblse]?|w|h|min-w|max-w|min-h|max-h|size|z|top|left|right|bottom|inset|gap|space-[xy]|font|leading|tracking|rounded|opacity|duration|delay|ease|translate-[xy]|rotate|scale|grid-cols|col-span|row-span|order|basis|items|justify|self|place|overflow|cursor|select|pointer-events|transition|animate|backdrop|blur|brightness|drop-shadow|d|fw|fs|lh|align|elevation)-/;
  function skelWord(token) {
    if (token.includes(':') || token.includes('[') || UTIL_PREFIX.test(token)) return null; // atomic utilities (e.g. shadow-nav) are not structure hints
    const words = token.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).filter(Boolean);
    // in-page widgets, not app shell: tab bars (ant-tabs-nav, el-tabs__nav, nav-tabs), pagination
    if (words.some(w => w === 'tab' || w === 'tabs' || w === 'tablist' || w.startsWith('pagination') || w === 'pager')) return null;
    for (const w of words) {
      if (w === 'sider') return 'sider';
      if (w.includes('sidebar')) return 'sidebar';
      if (w.includes('layout')) return 'layout';
      if (w.startsWith('menu') || w.endsWith('menu')) return 'menu';
      if (w.startsWith('nav') || w.endsWith('nav')) return 'nav';
    }
    return null;
  }
  const n = recs.length;
  const ic = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    if (recs[i].it && recs[i].v) ic[i] += 1;
    if (recs[i].p >= 0) ic[recs[i].p] += ic[i];
  }
  const totalIC = n ? ic[0] : 0;
  const kids = recs.map(() => []);
  for (let i = 1; i < n; i++) if (recs[i].p >= 0) kids[recs[i].p].push(i);
  const anc = new Array(n);
  const match = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const r = recs[i];
    const pa = r.p >= 0 ? anc[r.p] : 0;
    const role = ((r.a && r.a.role) || '').toLowerCase().trim().split(/\s+/)[0];
    let flag = pa;
    if (r.t === 'main' || role === 'main') flag |= 1;
    if (r.t === 'article' || role === 'article') flag |= 2;
    if (r.t === 'section') flag |= 4;
    anc[i] = flag;
    if (!r.v || !ic[i]) continue;
    if (r.t === 'nav' || role === 'navigation') match[i] = 'landmark:nav';
    else if ((r.t === 'header' && !(pa & 7)) || role === 'banner') match[i] = 'landmark:header';
    else if (r.t === 'aside' && !(pa & 2)) match[i] = 'landmark:aside';
    else if (r.c) {
      // inside <article>/[role=article] only sidebar/sider words count (content-level menus/navs are not app shell)
      for (const tok of r.c.split(' ')) { const w = skelWord(tok); if (w && (!(pa & 2) || w === 'sidebar' || w === 'sider')) { match[i] = 'class:' + w; break; } }
    }
  }
  const roots = [], guards = [];
  const docArea = Math.max(1, docW * docH);
  function wrapperReason(i) {
    const b = recs[i].b; const area = b ? (b[2] * b[3]) / docArea : 0;
    if (area >= 0.6) return 'area=' + area.toFixed(2);
    if (match[i].startsWith('class:') && totalIC >= 20 && ic[i] / totalIC >= 0.9) return 'interactive_share=' + (ic[i] / totalIC).toFixed(2);
    return null;
  }
  const stack = n ? [0] : [];
  while (stack.length) {
    const i = stack.pop();
    if (match[i]) {
      const w = wrapperReason(i);
      if (!w) { roots.push(i); continue; }
      guards.push({ i, rule: match[i], reason: w, tag: recs[i].t, c: (recs[i].c || '').slice(0, 80) });
    }
    for (let k = kids[i].length - 1; k >= 0; k--) stack.push(kids[i][k]);
  }
  // Fallback (only when no landmark/class root was found): visually fixed/sticky app bars.
  //   fixed-top-bar : position fixed|sticky, top<=10px, width>=90% of doc width, height<=160px, >=2 visible interactive
  //   fixed-side-bar: position fixed|sticky, left<=10px, height>=500px, width<=400px, >=3 visible interactive
  if (!roots.length) {
    const st2 = n ? [0] : [];
    while (st2.length) {
      const i = st2.pop();
      const r = recs[i], b = r.b;
      let rule = null;
      if (r.v && (r.ps === 'f' || r.ps === 's') && b) {
        if (b[1] <= 10 && b[2] >= 0.9 * docW && b[3] <= 160 && ic[i] >= 2) rule = 'fallback:fixed-top-bar';
        else if (b[0] <= 10 && b[3] >= 500 && b[2] <= 400 && ic[i] >= 3) rule = 'fallback:fixed-side-bar';
      }
      if (rule) { match[i] = rule; roots.push(i); continue; }
      for (let k = kids[i].length - 1; k >= 0; k--) st2.push(kids[i][k]);
    }
  }
  roots.sort((a, b) => a - b);
  const sk = new Array(n).fill(-1);
  const rootSet = new Set(roots);
  for (let i = 0; i < n; i++) {
    if (rootSet.has(i)) sk[i] = i;
    else if (recs[i].p >= 0 && sk[recs[i].p] >= 0) sk[i] = sk[recs[i].p];
  }
  return {
    roots: roots.map(i => ({ i, rule: match[i], tag: recs[i].t, c: (recs[i].c || '').slice(0, 80), b: recs[i].b, ic: ic[i] })),
    guards, sk, totalIC,
  };
}

module.exports = { skeletonCore };
