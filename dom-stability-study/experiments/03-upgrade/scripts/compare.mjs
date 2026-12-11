// 纯数据对比：读 captures/ 与 results/survival_raw.json，输出 results/compare.json + compare.md
import fs from 'fs'; import path from 'path'
const ROOT = path.resolve(import.meta.dirname, '..')
const APPS = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/projects.json'), 'utf8'))
const surv = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/survival_raw.json'), 'utf8'))
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const verOf = a => a.id.slice(a.fam.length + 1)
const cap = (a, st) => rd(path.join(ROOT, 'captures', a.fam, verOf(a) + (st === 'initial' ? '' : '.expanded') + '.json'))
const tg = a => rd(path.join(ROOT, 'captures', a.fam, verOf(a) + '.targets.json')).targets
const aria = (a, st) => fs.readFileSync(path.join(ROOT, 'captures', a.fam, verOf(a) + (st === 'initial' ? '' : '.expanded') + '.aria.txt'), 'utf8').split('\n').filter(Boolean)
const grp = a => a.fam.startsWith('element') ? 'element' : a.fam
const hashed = c => /^(css-|jss\d)/.test(c)
const jac = (A, B) => { const i = [...A].filter(x => B.has(x)).length; const u = new Set([...A, ...B]).size; return { inter: i, onlyOld: A.size - i, onlyNew: B.size - i, union: u, jaccard: u ? +(i / u).toFixed(3) : null, nOld: A.size, nNew: B.size } }
const lcs = (a, b) => { const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0)); for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]); return d[m][n] }
const maxDepth = els => Math.max(...els.map(e => e.path.split('>').length))
function attrStats(els) {
  const names = {}, ariaNames = {}, dataNames = {}
  let ids = 0, roles = 0, aria = 0, data = 0
  for (const e of els) {
    if (e.id && !['root', 'app-root', 'mount'].includes(e.id)) ids++
    for (const k of Object.keys(e.attrs)) { names[k] = (names[k] || 0) + 1; if (k === 'role') roles++; if (k.startsWith('aria-')) { aria++; ariaNames[k] = (ariaNames[k] || 0) + 1 } if (k.startsWith('data-')) { data++; dataNames[k] = (dataNames[k] || 0) + 1 } }
  }
  return { ids, roles, aria, data, ariaNames, dataNames }
}
const TYPES = ['css', 'cssAll', 'xpath', 'text', 'role', 'roleDefault', 'id', 'dataAttr']
const out = { pairs: [], reload: [] }
function survFor(oldId, newId) { const S = {}; for (const type of TYPES) { const all = surv.filter(x => x.old === oldId && x.new === newId && x.type === type); const r = all.filter(x => x.baseline === 'ok'); const cnt = o => r.filter(x => x.outcome === o).length; S[type] = { valid: r.length, ok: cnt('ok'), missing: cnt('missing'), ambiguous: cnt('ambiguous'), wrong: cnt('wrong'), rate: r.length ? +(cnt('ok') / r.length).toFixed(3) : null, naInOld: all.length - r.length, needsIndex: r.filter(x => x.needsIndex).length } } return S }
for (const A of APPS) out.reload.push({ id: A.id, survival: survFor(A.id, A.id + '@reload') })
for (const A of APPS) for (const B of APPS) {
  if (grp(A) !== grp(B) || APPS.indexOf(A) >= APPS.indexOf(B)) continue
  const fam = APPS.filter(x => grp(x) === grp(A))
  const adjacent = fam.indexOf(B) - fam.indexOf(A) === 1
  const P = { fam: A.fam, old: A.id, new: B.id, adjacent, states: {} }
  const TA = tg(A), TB = tg(B)
  for (const st of ['initial', 'expanded']) {
    const ea = cap(A, st).elements, eb = cap(B, st).elements
    const toks = els => { const s = new Set(); els.forEach(e => e.classes.forEach(c => s.add(c))); return s }
    const ta = toks(ea), tb = toks(eb)
    const split = (s, h) => new Set([...s].filter(c => hashed(c) === h))
    const cls = { all: jac(ta, tb), prefix: jac(split(ta, false), split(tb, false)), hashed: jac(split(ta, true), split(tb, true)) }
    cls.prefixOnlyOld = [...split(ta, false)].filter(c => !tb.has(c)).sort(); cls.prefixOnlyNew = [...split(tb, false)].filter(c => !ta.has(c)).sort()
    cls.prefixShared = [...split(ta, false)].filter(c => tb.has(c)).sort()
    cls.hashedOld = [...split(ta, true)].sort(); cls.hashedNew = [...split(tb, true)].sort()
    // class 实例级（元素*class）占比
    const inst = els => els.reduce((n, e) => n + e.classes.length, 0)
    cls.instances = { old: inst(ea), new: inst(eb), hashedOld: ea.reduce((n, e) => n + e.classes.filter(hashed).length, 0), hashedNew: eb.reduce((n, e) => n + e.classes.filter(hashed).length, 0) }
    // 按 path 对齐
    const mb = new Map(eb.map(e => [e.path, e])); let shared = 0, sameTag = 0, sameClsStable = 0
    for (const e of ea) { const f = mb.get(e.path); if (!f) continue; shared++; if (f.tag === e.tag) { sameTag++; const sa = new Set(e.classes.filter(c => !hashed(c))), sb = new Set(f.classes.filter(c => !hashed(c))); if (sa.size === sb.size && [...sa].every(c => sb.has(c))) sameClsStable++ } }
    const struct = { elemOld: ea.length, elemNew: eb.length, depthOld: maxDepth(ea), depthNew: maxDepth(eb), pathsShared: shared, pathJaccard: +(shared / (ea.length + eb.length - shared)).toFixed(3), alignedSameTag: sameTag, alignedSameStableClasses: sameClsStable }
    const sa = attrStats(ea), sb = attrStats(eb)
    const ariaNamesOld = new Set(Object.keys(sa.ariaNames)), ariaNamesNew = new Set(Object.keys(sb.ariaNames))
    const attrs = { idsOld: sa.ids, idsNew: sb.ids, roleOld: sa.roles, roleNew: sb.roles, ariaOld: sa.aria, ariaNew: sb.aria, dataOld: sa.data, dataNew: sb.data, ariaNameSets: jac(ariaNamesOld, ariaNamesNew), dataNameSets: jac(new Set(Object.keys(sa.dataNames)), new Set(Object.keys(sb.dataNames))), dataNamesOld: Object.keys(sa.dataNames), dataNamesNew: Object.keys(sb.dataNames), ariaNamesOld: [...ariaNamesOld], ariaNamesNew: [...ariaNamesNew] }
    const la = aria(A, st), lb = aria(B, st); const l = lcs(la, lb)
    const ar = { linesOld: la.length, linesNew: lb.length, lcs: l, changedRatio: +(1 - 2 * l / (la.length + lb.length)).toFixed(3), removed: la.length - l, added: lb.length - l }
    // 目标元素逐个对比
    const labels = Object.keys(TA[st]); const per = {}
    for (const lab of labels) {
      const x = TA[st][lab], y = TB[st][lab]; if (!x.gen || !y.gen) continue
      per[lab] = { tag: [x.gen.tag, y.gen.tag], depth: [x.gen.depth, y.gen.depth], inner: [x.gen.inner, y.gen.inner], role: [x.ax.role, y.ax.role], name: [x.ax.name, y.ax.name], id: [x.gen.id, y.gen.id], classes: [x.gen.classes, y.gen.classes] }
    }
    const L = Object.values(per)
    const tgt = { n: L.length, sameTag: L.filter(p => p.tag[0] === p.tag[1]).length, sameDepth: L.filter(p => p.depth[0] === p.depth[1]).length, sameInner: L.filter(p => p.inner[0] === p.inner[1]).length, sameRole: L.filter(p => p.role[0] === p.role[1]).length, sameRoleAndName: L.filter(p => p.role[0] === p.role[1] && p.name[0] === p.name[1]).length, sameStableClassSet: L.filter(p => { const f = c => c.filter(z => !hashed(z)).sort().join(' '); return f(p.classes[0]) === f(p.classes[1]) }).length, anyStableClassShared: L.filter(p => p.classes[0].some(c => !hashed(c) && p.classes[1].includes(c))).length }
    P.states[st] = { cls, struct, attrs, aria: ar, targets: tgt, per }
  }
  // 存活率
  P.survival = survFor(A.id, B.id)
  P.survivalRows = surv.filter(r => r.old === A.id && r.new === B.id)
  out.pairs.push(P)
}
fs.writeFileSync(path.join(ROOT, 'results/compare.json'), JSON.stringify(out, null, 1))
// markdown
let md = '# 自动生成：compare.md\n\n## 同版本重新加载对照（不升级）\n\n| 版本 | '+TYPES.join(' | ')+' |\n|'+'---|'.repeat(TYPES.length+1)+'\n'
for (const r of out.reload) md += `| ${r.id} | `+TYPES.map(t => `${r.survival[t].ok}/${r.survival[t].valid}`).join(' | ')+' |\n'
md += '\n'
for (const P of out.pairs) {
  md += `## ${P.old} -> ${P.new}${P.adjacent ? ' (相邻)' : ' (跨版本)'}\n\n`
  md += '定位器存活（旧版本有效且唯一的定位器，到新版本仍唯一命中同一元素）\n\n| 类型 | 有效 | 存活 | 存活率 | 缺失 | 多命中 | 命中错元素 | 旧版本即不适用 |\n|---|---|---|---|---|---|---|---|\n'
  for (const [k, v] of Object.entries(P.survival)) md += `| ${k} | ${v.valid} | ${v.ok} | ${v.rate} | ${v.missing} | ${v.ambiguous} | ${v.wrong} | ${v.naInOld} |\n`
  for (const st of ['initial', 'expanded']) {
    const s = P.states[st]
    md += `\n状态 ${st}\n- 类名 token（全部）：old ${s.cls.all.nOld} new ${s.cls.all.nNew} 交 ${s.cls.all.inter} Jaccard ${s.cls.all.jaccard}\n- 组件前缀类：old ${s.cls.prefix.nOld} new ${s.cls.prefix.nNew} 交 ${s.cls.prefix.inter} Jaccard ${s.cls.prefix.jaccard}\n- 哈希/生成类：old ${s.cls.hashed.nOld} new ${s.cls.hashed.nNew} 交 ${s.cls.hashed.inter} Jaccard ${s.cls.hashed.jaccard}\n- 元素数 ${s.struct.elemOld}->${s.struct.elemNew}，最大深度 ${s.struct.depthOld}->${s.struct.depthNew}，path 对齐 Jaccard ${s.struct.pathJaccard}，对齐元素同标签 ${s.struct.alignedSameTag}/${s.struct.pathsShared}\n- 目标元素(${s.targets.n})：同标签 ${s.targets.sameTag}，同深度 ${s.targets.sameDepth}，同内部包裹链 ${s.targets.sameInner}，同 role ${s.targets.sameRole}，同 role+name ${s.targets.sameRoleAndName}，稳定类集合完全相同 ${s.targets.sameStableClassSet}，至少共享一个组件类 ${s.targets.anyStableClassShared}\n- 属性：id ${s.attrs.idsOld}->${s.attrs.idsNew}；role ${s.attrs.roleOld}->${s.attrs.roleNew}；aria-* ${s.attrs.ariaOld}->${s.attrs.ariaNew}；data-* ${s.attrs.dataOld}->${s.attrs.dataNew}\n- ariaSnapshot：${s.aria.linesOld}->${s.aria.linesNew} 行，变化比例 ${s.aria.changedRatio}（删 ${s.aria.removed} 增 ${s.aria.added}）\n`
  }
  md += '\n'
}
fs.writeFileSync(path.join(ROOT, 'results/compare.md'), md)
console.log(md)
