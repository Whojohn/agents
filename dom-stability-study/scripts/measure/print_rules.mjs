#!/usr/bin/env node
// Prints the classifier / detection rules as markdown, straight from the code.
// README.md embeds this output between <!-- RULES:BEGIN --> and <!-- RULES:END -->.
// Usage: node scripts/measure/print_rules.mjs [--update-readme]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import * as C from './lib/classify.mjs';
import { TW_THRESH, MINOR_COVERAGE } from './lib/tech.mjs';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, 'lib/classify.mjs'), 'utf8');
const skSrc = fs.readFileSync(path.join(here, 'lib/skeleton.js'), 'utf8');
const esc = s => String(s).replace(/\|/g, '\\|');
const code = s => '`' + String(s).replace(/`/g, "'") + '`';
const L = [];
L.push('### R1. hash / 生成类（优先级 1，命中即归 hash）', '', '| 子规则 | 正则 | 附加条件 |', '|---|---|---|');
for (const [name, re, cond] of C.HASH_RULES) L.push(`| ${name} | ${code(esc(re))} | ${cond ? code(esc(cond.toString().replace(/\s+/g, ' '))) : ''} |`);
L.push(`| griffel（仅 Fluent UI 被检测到时） | ${code(esc(/^[fr][a-z0-9]{5,8}$/))} | 含数字 |`);
L.push('', '`looksRandom(s)`（随机串判定，用于 R4 与库前缀尾段）：', '```js', /export function looksRandom[\s\S]*?\n}\n/.exec(src)[0].trim(), '```', '');
L.push('### R2. 组件库类（优先级 2；仅当该库在本站被检测到时生效）', '', '| lib id | 名称 | token 正则 | anchor（去误判：必须出现的组件类） | 最少 token 实例 | 最少不同 anchor |', '|---|---|---|---|---|---|');
for (const l of C.LIBS) L.push(`| ${l.id} | ${l.label} | ${l.token ? code(esc(l.token)) : '(见 Bootstrap 词表)'} | ${l.anchors ? code(esc(l.anchors)) : (l.requireSignal ? 'signal: ' + l.requireSignal : '')} | ${l.minTokens} | ${l.minAnchors || (l.anchors ? 1 : '')}${l.requireAnchor ? '；必须含 ' + l.requireAnchor : ''}${l.cssVar ? '；或 --' + l.cssVar + '- 变量' : ''} |`);
L.push('', 'Bootstrap 词表（无前缀；仅当 Bootstrap 被检测到时归 library:bootstrap）：', '', code(esc(C.BOOTSTRAP_LIB)), '');
L.push('### R3. 原子类（优先级 3）', '', '（下列为 JS 源码原文：字符串常量里的 `\\\\` 即正则中的 `\\`；TW_STRONG 由前面几个片段拼成。）', '');
const grab = name => { const m = new RegExp(`const ${name} = ([^;]+);`).exec(src); return m ? m[1] : '?'; };
for (const n of ['TW_COLOR', 'TW_NUM', 'TW_SIZE', 'TW_ARB', 'TW_SPACING_PREFIX', 'TW_STRONG', 'TW_PREFIX_KEYWORD', 'TW_VARIANT', 'ARB_PROP', 'BS_UTIL', 'WEAK_UTIL', 'PANDA']) L.push(`- **${n}** = ${code(esc(grab(n)))}`);
L.push(`- **TW_KEYWORDS**（精确匹配；其中 container/group/peer/table/hidden/block/inline/collapse/border/rounded/shadow 这类歧义词只在“原子类站点”才算原子类）= ${code(grab('TW_KEYWORDS').slice(0, 2000))}`);
L.push('', '`atomicRule` 判定顺序：variant 前缀 → 任意属性 `[prop:value]` → TW_KEYWORDS → TW_STRONG → TW_PREFIX_KEYWORD → BS_UTIL（Bootstrap/Vuetify/Quasar 工具类）→ PANDA（仅 Panda 站点）→ WEAK_UTIL（仅原子类站点：检测到 tailwind/unocss/bootstrap/vuetify/quasar/panda）。', '');
L.push('### R4. 其余', '', '- （紧跟 R1 之后判定）站点 emotion 用了自定义 cache key（`style[data-emotion]` 的 key，非 css/mantine/chakra/mui/emotion/tss/cx）时，`<key>-<4–8 位小写字母数字且含数字>` → hash:emotion-keyed；检测到自定义前缀的 Mantine 时，`<前缀>-<大写开头>` → library:mantine；', '- （紧跟 R1 之后判定）同一元素上有 styled-components componentId（`SC_COMPONENT` = `' + /export const SC_COMPONENT = (.*);/.exec(src)[1] + '`）时，4–8 个纯字母且首字母之后含大写的 token（styled-components `generateAlphabeticName` 生成名，如 `dwoKmg`）→ hash:styled-components-generated；同元素上碰巧是 `isActive` 这类驼峰语义类会被误判（已知）；', '- 整个 token `looksRandom` → hash:random-looking；按 `-`/`_` 切分后任一段（长度≥6）`looksRandom` → hash:random-segment；', '- 库前缀 token 的最后一段 `looksRandom` → hash:lib-prefixed-random（如 mantine-1x2y3z）；', '- 否则 → semantic。', '');
L.push('### R5. id 分类（按顺序，命中即 auto）', '', '| 子规则 | 正则 |', '|---|---|');
for (const [name, re] of C.ID_RULES) L.push(`| ${name} | ${code(esc(re))} |`);
L.push('', '未命中 → semantic（其中以 `-数字/_数字`（1–3 位）结尾的另标 `semantic:counter-suffix`，仍计为语义 id）。', '');
L.push('### R6. 骨架识别（lib/skeleton.js，页面内与离线共用同一函数）', '', '```js', skSrc.slice(skSrc.indexOf('function skeletonCore'), skSrc.indexOf('module.exports')).trim(), '```', '');
L.push('### R7. 检测阈值常量', '', `- Tailwind: ${code(JSON.stringify(TW_THRESH))}`, `- 框架覆盖率低于 ${MINOR_COVERAGE} 记为 minor（如第三方小部件里的 Preact），不进入 by_tech 分组。`);
const md = L.join('\n');
if (process.argv.includes('--update-readme')) {
  const f = path.join(here, 'README.md');
  const r = fs.readFileSync(f, 'utf8');
  const a = r.indexOf('<!-- RULES:BEGIN -->'), b = r.indexOf('<!-- RULES:END -->');
  if (a < 0 || b < 0) throw new Error('markers not found in README.md');
  fs.writeFileSync(f, r.slice(0, a) + '<!-- RULES:BEGIN -->\n' + md + '\n' + r.slice(b));
  console.log('README.md rules section updated');
} else console.log(md);
