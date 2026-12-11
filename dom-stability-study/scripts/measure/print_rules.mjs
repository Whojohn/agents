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
L.push('', 'Bootstrap 词表（无前缀；仅当 Bootstrap 被检测到时归 library:bootstrap；只含组件/内容类，栅格和 helper 见 R3 的 BS_GRID / BS_HELPER）：', '', code(esc(C.BOOTSTRAP_LIB)), '');
L.push('Bootstrap **检测**仍用第 1 轮核查前的完整词表（组件 + 栅格 + helper），检测结果不受上面拆分影响：', '', code(esc(C.BOOTSTRAP_DETECT_VOCAB)), '');
L.push('### R2b. 第三方组件 / 插件 / 小部件（library；判定顺序在 R2 组件库之前，紧跟 R1 及 R4 前两条）', '',
  'library 的含义 = UI 组件库 + 第三方组件/插件/小部件/图标库 + 被检测到的 CSS/后台框架自带的类。门槛：无 = 前缀本身是品牌名，直接生效；anchor = 本站（tech run）必须至少有一个 token 匹配该正则；tech = 必须检测到该技术。命中 token 若整体或最后一段 `looksRandom` → hash:lib-prefixed-random。来源 = 核对过类名的 npm 包文件（npm pack，2026-12-11 的最新版）或实测 DOM（非 npm 的厂商脚本）。', '',
  '| id | 名称 | token 正则 | 门槛 | 来源 |', '|---|---|---|---|---|');
for (const e of C.THIRD_PARTY) L.push(`| ${e.id} | ${esc(e.label)} | ${code(esc(e.token))} | ${e.anchor ? 'anchor ' + code(esc(e.anchor)) : e.tech ? 'tech: ' + e.tech : '无'} | ${esc(e.src)} |`);
L.push('', '未收录：ECharts（echarts@6.1.0 不给 DOM 加默认类，只有 `_echarts_instance_` 属性）；WordPress 核心类（wp-block-*、is-style-*、has-*-color；第 1 轮人工把 `is-style-post-grid-4`、`has-post-thumbnail` 标为 semantic，边界未定，暂不改）；图标库见 R2 表的 icons:*。', '');
L.push('**元素级规则**（`elementSig(同元素其他类, 标签)` 进入 annotate 的缓存键）：', '',
  `- Nebular 宿主：检测到 nebular，且元素标签以 nb- 开头或同元素有 ≥2 个 ${code(esc(C.NEBULAR_HOST_MARK))} 类时，token 属于 @nebular/theme 的 host-binding 类表（${C.VENDOR_VOCAB.nebular.size} 个，${esc(C.VENDOR_VOCAB_SOURCE.nebular)}）→ library:nebular；`,
  `- Prism：本站 \`token\` 类 ≥3 次（signal prism），且同元素有 \`token\` 时，\`token\` 与同元素的小写词 ${code(esc(C.PRISM_TYPE))} → library:prism（prismjs@1.30.0 prism.js: \`classes: ['token', o.type]\`）。`, '');
L.push('**框架词表**（在 R3 原子类之后判定，框架自带的工具类仍归 atomic）：检测到 adminlte / tabler 时，token 在该框架发布的 CSS 类表中 → library:adminlte / library:tabler。类表由 `scripts/measure/build_vendor_vocab.py` 从 npm 包生成到 `lib/vendor_vocab.mjs`：', '');
for (const [k, v] of Object.entries(C.VENDOR_VOCAB_SOURCE)) L.push(`- ${k}: ${C.VENDOR_VOCAB[k].size} 个类，${esc(v)}`);
L.push('');
L.push('### R3. 原子类（优先级 3）', '', '（下列为 JS 源码原文：字符串常量里的 `\\\\` 即正则中的 `\\`；TW_STRONG 由前面几个片段拼成。）', '');
const grab = name => { const m = new RegExp(`const ${name} = ([^;]+);`).exec(src); return m ? m[1] : '?'; };
for (const n of ['TW_COLOR', 'TW_NUM', 'TW_SIZE', 'TW_ARB', 'TW_SPACING_PREFIX', 'TW_STRONG', 'TW_PREFIX_KEYWORD', 'TW_VARIANT', 'ARB_PROP', 'TW_ARB_ANY', 'TW_MODIFIER', 'TW_GRADIENT_POS', 'TW_NAMED_GROUP', 'BS_UTIL', 'BS_GRID', 'BS_HELPER', 'UNO_SHORT', 'WEAK_UTIL', 'PANDA']) L.push(`- **${n}** = ${code(esc(grab(n)))}`);
L.push('', 'variant 判定（`isVariantToken`）：先试 TW_VARIANT；不中时在方括号/圆括号之外按 `:` 切分，≥2 段且每段非空、前缀段只含 `[!@\\w.\\-[\\]&>*~+=()\'"#%,/:^$|]` 也算 variant（如 `[&::-webkit-details-marker]:hidden`）。');
L.push(`- **TW_KEYWORDS**（精确匹配；其中 container/group/peer/table/hidden/block/inline/collapse/border/rounded/shadow 这类歧义词只在“原子类站点”才算原子类）= ${code(grab('TW_KEYWORDS').slice(0, 2000))}`);
L.push('', '`atomicRule` 判定顺序：variant 前缀 → 任意属性 `[prop:value]` → TW_KEYWORDS → TW_STRONG → TW_PREFIX_KEYWORD → TW_ARB_ANY → TW_GRADIENT_POS / TW_NAMED_GROUP → BS_UTIL（Bootstrap/Vuetify/Quasar 工具类）→ BS_GRID（所有站点）→ BS_HELPER（仅 Bootstrap 站点）→ UNO_SHORT（仅 UnoCSS 站点）→ PANDA（仅 Panda 站点）→ WEAK_UTIL（仅原子类站点：检测到 tailwind/unocss/bootstrap/vuetify/quasar/panda）→ TW_MODIFIER（去掉 `/修饰` 后本身是原子类）。', '');
L.push('### R4. 其余', '', '- （紧跟 R1 之后判定）站点 emotion 用了自定义 cache key（`style[data-emotion]` 的 key，非 css/mantine/chakra/mui/emotion/tss/cx）时，`<key>-<4–8 位小写字母数字且含数字>` → hash:emotion-keyed；检测到自定义前缀的 Mantine 时，`<前缀>-<大写开头>` → library:mantine；', '- （紧跟 R1 之后判定）同一元素上有 styled-components componentId（`SC_COMPONENT` = `' + /export const SC_COMPONENT = (.*);/.exec(src)[1] + '`）时，4–8 个纯字母且首字母之后含大写的 token（styled-components `generateAlphabeticName` 生成名，如 `dwoKmg`）→ hash:styled-components-generated；同元素上碰巧是 `isActive` 这类驼峰语义类会被误判（已知）；', '- 整个 token `looksRandom` → hash:random-looking；按 `-`/`_` 切分后任一段（长度≥6）`looksRandom` → hash:random-segment；', '- 库前缀 token 的最后一段 `looksRandom` → hash:lib-prefixed-random（如 mantine-1x2y3z）；',
  `- 同形态短哈希族（站点级，用 tech run 中本会归 semantic 的 token 计算，结果存进 analysis.json 的 tech.families，三个 run 共用）：token 形态 ${code(esc(C.FAMILY.shape))}；(1) 共享数字后缀族：≥${C.FAMILY.minSuffix} 个不同 token 以同一个 2–3 位数字串结尾，且 ≥50% 的词干不透明（≤3 字符，或首字符后有大写/数字，或以 _/- 开头）→ 该后缀且词干不透明的 token 归 hash:family-shared-suffix（来源：@react-spectrum/s2@1.9.0 style/style-macro.ts 给每个类追加 POSTFIX = version.replace(/[0.]/g,'') = '19'）；(2) 计数器族：≥${C.FAMILY.minCounter} 个 ${code(esc(C.FAMILY.counter))} 共享字母前缀且 ≥50% 的数 n 有 n+1 → hash:family-counter（来源：jss@10.10.0 src/utils/createGenerateId.js 的 minify 格式 \`\${prefix || 'c'}\${moduleId}\${jssId}\${ruleCounter}\`）；`,
  '- 否则 → semantic。', '');
L.push('### R5. id 分类（按顺序，命中即 auto）', '', '| 子规则 | 正则 |', '|---|---|');
for (const [name, re] of C.ID_RULES) L.push(`| ${name} | ${code(esc(re))} |`);
L.push('', '上表未命中时（第 1 轮核查后新增）：', '',
  '- random-segment(>=8)：按 `-` `_` `.` `:` 切分后有一段 ≥8 个字母数字、同时含字母和数字、且 `looksRandom`（字母间夹数字且 ≥2 个数字，或大小写翻转率 ≥0.4）→ auto（不含数字的驼峰 id 如 `goToTSABtn` 不受影响）；',
  '- random-family（站点级，存进 tech.families.idTemplates）：把 id 中最后一个 ≥6 字符、含字母和数字、且不是「单词+≤4 位数字」的段替换成 `*` 得到模板（模板除 `*` 外 ≥3 字符）；同一模板 ≥3 个不同 id，且这些段去掉公共前缀/后缀后平均可变长度 ≥4 → 该模板的 id 归 auto（如 `uid_*`；`panel1a-header`/`panel2a-header` 只变 1 个字符，不算）。', '',
  '仍未命中 → semantic（其中以 `-数字/_数字`（1–3 位）结尾的另标 `semantic:counter-suffix`，仍计为语义 id）。', '');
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
