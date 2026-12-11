import { createRequire } from 'module'
import { spawn } from 'child_process'
import fs from 'fs'; import path from 'path'
const require = createRequire(import.meta.url)
export const { chromium } = require('playwright')
export const ROOT = path.resolve(import.meta.dirname, '..')
export const APPS = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/projects.json'), 'utf8'))
export const INIT_LABELS = ['Home','Products','Docs','About','Dashboard','Team','Settings','Primary','Default','Search','Tab A','Tab B','Tab C']
export const EXP_LABELS = ['Phones','Laptops','Members','Roles']
export const sleep = ms => new Promise(r => setTimeout(r, ms))

export async function startPreview(app, port) {
  const dir = path.join(ROOT, 'apps', app.id)
  const proc = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: dir, stdio: 'ignore' })
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/`); if (r.ok) return proc } catch {}
    await sleep(250)
  }
  proc.kill(); throw new Error('preview not up ' + app.id)
}

// ---- 页面内函数 ----
export const IN_PAGE = {
  collect: () => {
    const out = []
    const ownText = e => Array.from(e.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim()
    const walk = (e, pathStr) => {
      const attrs = {}
      for (const a of e.attributes) if (a.name !== 'class' && a.name !== 'id') attrs[a.name] = a.value
      out.push({ path: pathStr, tag: e.tagName.toLowerCase(), id: e.id || '', classes: Array.from(e.classList), attrs, text: ownText(e) })
      let i = 0
      for (const c of e.children) { i++; if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(c.tagName)) continue; walk(c, pathStr + '>' + c.tagName.toLowerCase() + ':nth-child(' + i + ')') }
    }
    walk(document.body, 'body'); return out
  },
  mark: (labels) => {
    const INTER = '[role=button],[role=menuitem],[role=tab],[role=link],[role=menuitemradio],button,a[href]'
    const ownText = e => Array.from(e.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim()
    const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' }
    const all = Array.from(document.body.querySelectorAll('*')).filter(e => !['SCRIPT', 'STYLE'].includes(e.tagName))
    const res = {}
    for (const label of labels) {
      const c = all.filter(e => ownText(e) === label)
      const v = c.filter(vis)
      const t = (v[0] || c[0])
      if (!t) { res[label] = { found: false }; continue }
      const target = t.closest(INTER) || t.closest('li') || t
      target.setAttribute('data-rpa-target', label)
      res[label] = { found: true, nCands: c.length, nVisible: v.length, tag: target.tagName.toLowerCase(), viaFallback: !t.closest(INTER) }
    }
    return res
  },
  unmark: () => document.querySelectorAll('[data-rpa-target]').forEach(e => e.removeAttribute('data-rpa-target')),
  gen: (label) => {
    const el = document.querySelector('[data-rpa-target="' + label + '"]')
    if (!el) return null
    const hashed = c => /^(css-|jss\d)/.test(c)
    const esc = s => CSS.escape(s)
    const uniq = sel => { try { const l = document.querySelectorAll(sel); return l.length === 1 && l[0] === el } catch { return false } }
    const part = (e, incHash, nth) => {
      let s = e.tagName.toLowerCase()
      for (const c of e.classList) if (incHash || !hashed(c)) s += '.' + esc(c)
      if (nth) s += ':nth-child(' + (Array.prototype.indexOf.call(e.parentElement.children, e) + 1) + ')'
      return s
    }
    const cssGen = (incHash) => {
      const hasCls = e => Array.from(e.classList).some(c => incHash || !hashed(c))
      let sel = part(el, incHash, false)
      if (hasCls(el) && uniq(sel)) return { sel, idx: false, ok: true }
      const chain = []
      let a = el.parentElement
      while (a && a !== document.documentElement) { if (hasCls(a)) chain.push(a); a = a.parentElement }
      let cur = sel
      for (const anc of chain) { cur = part(anc, incHash, false) + ' ' + cur; if (hasCls(el) && uniq(cur)) return { sel: cur, idx: false, ok: true } }
      // 需要 nth-child
      cur = part(el, incHash, true)
      if (uniq(cur)) return { sel: cur, idx: true, ok: true }
      for (const anc of chain) { cur = part(anc, incHash, false) + ' ' + cur; if (uniq(cur)) return { sel: cur, idx: true, ok: true } }
      // 最后兜底：全路径，每层 tag.class:nth-child，用 > 连接直到唯一
      let full = part(el, incHash, true); let n = el
      while (!uniq(full) && n.parentElement && n.parentElement !== document.documentElement) { n = n.parentElement; full = part(n, incHash, true) + ' > ' + full }
      if (uniq(full)) return { sel: full, idx: true, ok: true, fullPath: true }
      return { sel: null, idx: false, ok: false }
    }
    const xp = []
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const sibs = Array.from(e.parentElement ? e.parentElement.children : [e]).filter(x => x.tagName === e.tagName)
      xp.unshift(e.tagName.toLowerCase() + '[' + (sibs.indexOf(e) + 1) + ']')
    }
    const dataAttr = Array.from(el.attributes).find(a => a.name.startsWith('data-') && a.name !== 'data-rpa-target')
    let da = null
    if (dataAttr) { const s = '[' + dataAttr.name + '="' + dataAttr.value + '"]'; da = { name: dataAttr.name, value: dataAttr.value, sel: s, uniqueInOld: uniq(s) } }
    return {
      css: cssGen(false), cssAll: cssGen(true),
      xpath: '/' + xp.join('/'),
      id: el.id || null, idUnique: el.id ? uniq('#' + esc(el.id)) : false,
      dataAttr: da,
      tag: el.tagName.toLowerCase(), classes: Array.from(el.classList), 
      attrs: Object.fromEntries(Array.from(el.attributes).filter(a => a.name !== 'class' && a.name !== 'data-rpa-target').map(a => [a.name, a.value])),
      depth: xp.length, pathTags: xp.map(x => x.replace(/\[\d+\]/, '')).join('>'),
      // 目标内部到文字元素的标签链
      inner: (() => { const own = e => Array.from(e.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim(); const chain = []; let cur = el; let guard = 0; while (own(cur) !== label && guard++ < 10) { const nx = Array.from(cur.children).find(c => c.textContent.replace(/\s+/g, ' ').trim().includes(label)); if (!nx) break; cur = nx; chain.push(cur.tagName.toLowerCase()) } return chain.join('>') })(),
    }
  },
  keyOf: (el) => el && el.getAttribute('data-rpa-target'),
}

export async function axInfo(ctx, page, label) {
  const cdp = await ctx.newCDPSession(page)
  try {
    await cdp.send('DOM.enable'); await cdp.send('Accessibility.enable')
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 })
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-rpa-target="${label}"]` })
    if (!nodeId) return { role: null, name: null }
    const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })
    const n = nodes[0]
    return { role: n.ignored ? null : (n.role && n.role.value), name: n.name && n.name.value, ignored: !!n.ignored }
  } catch (e) { return { role: null, name: null, err: String(e) } } finally { await cdp.detach() }
}

export async function pwRole(page, label) {
  try {
    const t = await page.locator(`[data-rpa-target="${label}"]`).ariaSnapshot({ timeout: 3000 })
    const first = t.split('\n')[0]
    const m = first.match(/^- (\S+?)(?: "((?:[^"\\]|\\.)*)")?(?: \[.*\])*:?(?: .*)?$/)
    if (!m || m[1] === 'text' || !m[2]) return { role: null, name: null, snap: first }
    return { role: m[1], name: m[2].replace(/\\"/g, '"'), snap: first }
  } catch (e) { return { role: null, name: null, err: String(e).slice(0, 80) } }
}
