// 起 preview，采集每个版本两个状态，并做定位器存活矩阵（同族所有有序版本对 old->new）
import fs from 'fs'; import path from 'path'
import { chromium, ROOT, APPS, INIT_LABELS, EXP_LABELS, IN_PAGE, startPreview, axInfo, pwRole, sleep } from './lib.mjs'

const BASE_PORT = 5300
const grp = a => a.fam.startsWith('element') ? 'element' : a.fam
const procs = []
const browser = await chromium.launch()
const live = {}   // id -> {ctx, pages:{initial,expanded}, targets:{initial:{},expanded:{}}}
const log = []
const L = (...a) => { const s = a.join(' '); console.log(s); log.push(s) }

async function loadPage(ctx, url) {
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await page.goto(url, { waitUntil: 'networkidle' }); await sleep(1000)
  page._errs = errs
  return page
}
const pkgVer = (app) => {
  const out = {}
  for (const d of Object.keys(app.deps)) { try { out[d] = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', app.id, 'node_modules', d, 'package.json'), 'utf8')).version } catch { out[d] = '?' } }
  return out
}

for (let i = 0; i < APPS.length; i++) {
  const app = APPS[i]; const port = BASE_PORT + i
  const fam = app.fam; const ver = app.id.slice(fam.length + 1)
  const url = `http://127.0.0.1:${port}/`
  procs.push(await startPreview(app, port))
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const outDir = path.join(ROOT, 'captures', fam); fs.mkdirSync(outDir, { recursive: true })
  const targets = { initial: {}, expanded: {} }
  const pages = {}
  for (const state of ['initial', 'expanded']) {
    const page = await loadPage(ctx, url); pages[state] = page
    const suffix = state === 'initial' ? '' : '.expanded'
    if (state === 'expanded') {
      IN_PAGE.mark // noop
      await page.evaluate(IN_PAGE.mark, ['Team', 'Products'])
      await page.locator('[data-rpa-target="Team"]').click(); await sleep(800)
      await page.locator('[data-rpa-target="Products"]').click(); await sleep(1000)
      await page.evaluate(IN_PAGE.unmark)
    }
    const elements = await page.evaluate(IN_PAGE.collect)
    const doc = { experiment: '03-upgrade', variant: `${fam}-${ver}`, mode: 'prod', build: state, region: 'page(menu+buttons+tabs)', captured_at: new Date().toISOString(), url, versions: pkgVer(app), elements }
    fs.writeFileSync(path.join(outDir, `${ver}${suffix}.json`), JSON.stringify(doc, null, 1))
    fs.writeFileSync(path.join(outDir, `${ver}${suffix}.html`), await page.content())
    fs.writeFileSync(path.join(outDir, `${ver}${suffix}.aria.txt`), await page.locator('body').ariaSnapshot())
    await page.screenshot({ path: path.join(outDir, `${ver}${suffix}.png`) })
    const labels = state === 'initial' ? INIT_LABELS : EXP_LABELS
    const marks = await page.evaluate(IN_PAGE.mark, labels)
    for (const label of labels) {
      if (!marks[label].found) { targets[state][label] = { mark: marks[label] }; continue }
      const gen = await page.evaluate(IN_PAGE.gen, label)
      const cdp = await axInfo(ctx, page, label)
      const ax = await pwRole(page, label)
      targets[state][label] = { mark: marks[label], gen, ax, cdpAx: cdp }
    }
    L(`[${app.id}] ${state}: elements=${elements.length} found=${Object.values(targets[state]).filter(t => t.mark.found).length}/${labels.length} errs=${page._errs.length}`)
  }
  fs.writeFileSync(path.join(outDir, `${ver}.targets.json`), JSON.stringify({ app: app.id, versions: pkgVer(app), targets }, null, 1))
  live[app.id] = { ctx, pages, targets, fam, ver }
  // 同版本重新加载（新上下文）作为对照：衡量“不升级、仅重载”时定位器的存活
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const pages2 = {}
  for (const state of ['initial', 'expanded']) {
    const page = await loadPage(ctx2, url); pages2[state] = page
    if (state === 'expanded') {
      await page.evaluate(IN_PAGE.mark, ['Team', 'Products'])
      await page.locator('[data-rpa-target="Team"]').click(); await sleep(800)
      await page.locator('[data-rpa-target="Products"]').click(); await sleep(1000)
      await page.evaluate(IN_PAGE.unmark)
    }
    await page.evaluate(IN_PAGE.mark, state === 'initial' ? INIT_LABELS : EXP_LABELS)
  }
  live[app.id + '@reload'] = { ctx: ctx2, pages: pages2, targets, fam, ver }
}

// ---- 存活矩阵 ----
async function evalLoc(page, loc, kind) {
  let n
  try { n = await loc.count() } catch (e) { return { outcome: 'error', n: -1 } }
  if (n === 0) return { outcome: 'missing', n }
  if (n > 1) {
    // 看是否全部指向同一目标(不计)，直接记 ambiguous
    return { outcome: 'ambiguous', n }
  }
  const key = await loc.evaluate((el, kind) => kind === 'text' ? (el.closest('[data-rpa-target]') || {getAttribute: () => null}).getAttribute('data-rpa-target') : el.getAttribute('data-rpa-target'), kind)
  return { outcome: key ? 'ok' : 'wrong', n, key }
}
function locators(page, g, ax, label) {
  const L = {}
  if (g.css.ok) L.css = { desc: g.css.sel, loc: page.locator(g.css.sel), idx: g.css.idx }
  if (g.cssAll.ok) L.cssAll = { desc: g.cssAll.sel, loc: page.locator(g.cssAll.sel), idx: g.cssAll.idx }
  L.xpath = { desc: g.xpath, loc: page.locator('xpath=' + g.xpath) }
  L.text = { desc: `getByText("${label}",exact)`, loc: page.getByText(label, { exact: true }), kind: 'text' }
  if (ax.role && ax.name) { L.role = { desc: `getByRole("${ax.role}",{name:"${ax.name}",exact})`, loc: page.getByRole(ax.role, { name: ax.name, exact: true }) }
    L.roleDefault = { desc: `getByRole("${ax.role}",{name:"${ax.name}"})`, loc: page.getByRole(ax.role, { name: ax.name }) } }
  if (g.id && g.idUnique) L.id = { desc: '#' + g.id, loc: page.locator('#' + g.id.replace(/([^\w-])/g, '\\$1')) }
  if (g.dataAttr && g.dataAttr.uniqueInOld) L.dataAttr = { desc: g.dataAttr.sel, loc: page.locator(g.dataAttr.sel) }
  return L
}
const matrix = []
for (const a of APPS) for (const b of APPS) {
  if (grp(a) !== grp(b)) continue
  const ia = APPS.indexOf(a), ib = APPS.indexOf(b); if (ia > ib) continue
  const A = live[a.id], B = ia === ib ? live[a.id + '@reload'] : live[b.id]
  for (const state of ['initial', 'expanded']) {
    const labels = state === 'initial' ? INIT_LABELS : EXP_LABELS
    for (const label of labels) {
      const t = A.targets[state][label]; if (!t.gen) continue
      const locOld = locators(A.pages[state], t.gen, t.ax, label)
      const locNew = locators(B.pages[state], t.gen, t.ax, label)
      for (const k of Object.keys(locOld)) {
        const base = await evalLoc(A.pages[state], locOld[k].loc, locOld[k].kind)
        const res = await evalLoc(B.pages[state], locNew[k].loc, locNew[k].kind)
        matrix.push({ old: a.id, new: ia === ib ? a.id + '@reload' : b.id, state, label, type: k, selector: locOld[k].desc, needsIndex: !!locOld[k].idx, baseline: base.outcome, outcome: res.outcome, n: res.n })
      }
      for (const k of ['css', 'cssAll', 'role', 'roleDefault', 'id', 'dataAttr']) if (!locOld[k]) matrix.push({ old: a.id, new: ia === ib ? a.id + '@reload' : b.id, state, label, type: k, selector: null, baseline: 'na', outcome: 'na' })
    }
  }
}
fs.mkdirSync(path.join(ROOT, 'results'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'results/survival_raw.json'), JSON.stringify(matrix, null, 1))
fs.writeFileSync(path.join(ROOT, 'results/capture_log.txt'), log.join('\n'))
await browser.close(); procs.forEach(p => p.kill())
process.exit(0)
