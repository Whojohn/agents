// usage: node compare.cjs [captures|captures-dev]
const fs=require('fs'),path=require('path');
const capName=process.argv[2]||'captures';
const capDir=path.join(__dirname,capName);const outDir=path.join(__dirname,capName==='captures'?'diffs':'diffs-dev');
fs.mkdirSync(outDir,{recursive:true});
const REF=['aria-controls','aria-labelledby','aria-describedby','aria-activedescendant','for','aria-owns','aria-details','aria-errormessage'];
const IGN=new Set(['root','app']);
const load=(lib,r)=>JSON.parse(fs.readFileSync(path.join(capDir,lib,r+'.json')));
const norm=s=>s.replace(/(_r_|_R_)([0-9a-v]+)_/g,(m,a,x)=>a+parseInt(x,32)+'_');
const nums=s=>(norm(s).match(/\d+/g)||[]).map(Number);
const skel=s=>norm(s).replace(/\d+/g,'#');
function pattern(a,b){
  if(skel(a)!==skel(b)){
    // same structure but maybe random letters?
    return 'structure-differs';}
  const na=nums(a),nb=nums(b);const d=na.map((x,i)=>nb[i]-x);
  const nz=d.map((x,i)=>x?`n${i}:${x>0?'+':''}${x}`:null).filter(Boolean);
  return nz.join(',')||'same';
}
function idMap(st){const m=new Map();for(const e of st.elements)m.set(e.path,e);return m;}
function cmpState(sa,sb){
  const A=idMap(sa),B=idMap(sb);
  let total=0,changed=0,unchanged=0,onlyA=0,onlyB=0,refTotal=0,refChanged=0;const pats={};const ex=[];const onlyAex=[],onlyBex=[];
  for(const [p,ea] of A){
    const eb=B.get(p);
    if(ea.id&&!IGN.has(ea.id)){
      if(!eb||!eb.id){onlyA++;onlyAex.push(ea.id);}else{total++;
        if(ea.id!==eb.id){changed++;const pt=pattern(ea.id,eb.id);pats[pt]=(pats[pt]||0)+1;if(ex.length<6)ex.push(ea.id+' -> '+eb.id);}else unchanged++;}
    }
    if(eb){for(const r of REF){if(ea.attrs[r]!==undefined||eb.attrs[r]!==undefined){refTotal++;if(ea.attrs[r]!==eb.attrs[r]){refChanged++;}}}}
  }
  for(const [p,eb] of B){const ea=A.get(p);if(eb.id&&!IGN.has(eb.id)&&(!ea||!ea.id)){onlyB++;onlyBex.push(eb.id);}}
  return {matchedIds:total,changed,unchanged,onlyInA:onlyA,onlyInB:onlyB,refAttrsCompared:refTotal,refAttrsChanged:refChanged,patterns:pats,examples:ex,onlyAex:onlyAex.slice(0,4),onlyBex:onlyBex.slice(0,4)};
}
const libs=fs.readdirSync(capDir).filter(d=>fs.statSync(path.join(capDir,d)).isDirectory());
const summary={};
for(const lib of libs){
  const R={};for(const r of ['R1','R2','R3'])R[r]=load(lib,r);
  summary[lib]={};
  const states=Object.keys(R.R1.states);
  const jobs=[];
  for(const [x,y] of [['R1','R2'],['R1','R3']])for(const s of states)if(R[y].states[s])jobs.push([`${x}_vs_${y}`,s,R[x].states[s],R[y].states[s]]);
  // within render: reopen / remount
  for(const r of ['R1','R2','R3']){
    const S=R[r].states;
    for(const k of ['dropdown','menu','navmenu'])if(S[k+'-open1']&&S[k+'-open2'])jobs.push([`${r}:reopen`,k,S[k+'-open1'],S[k+'-open2']]);
    jobs.push([`${r}:remount`,'init',S.init,S.remount0]);jobs.push([`${r}:remount-late`,'init',S.init,S.remount]);
  }
  for(const [cmp,s,a,b] of jobs){(summary[lib][cmp]=summary[lib][cmp]||{})[s]=cmpState(a,b);}
  fs.writeFileSync(path.join(outDir,lib+'.json'),JSON.stringify(summary[lib],null,1));
}
fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(summary,null,1));
// markdown table
let md=`# id 变化汇总（${capName}）\n\n单元格 = 变化数/对齐的 id 总数 (比例)；括号内 ref = 引用属性（aria-controls 等）变化数/对比数；+a/-b = 仅一侧出现的 id 数。\n\n`;
const fmt=c=>{if(!c)return '-';const r=c.matchedIds?(100*c.changed/c.matchedIds).toFixed(0)+'%':'n/a';
  return `${c.changed}/${c.matchedIds} (${r}); ref ${c.refAttrsChanged}/${c.refAttrsCompared}`+(c.onlyInA||c.onlyInB?`; -${c.onlyInA}/+${c.onlyInB}`:'');};
const cols=['R1_vs_R2','R1_vs_R3','R1:reopen','R1:remount'];
for(const s of ['init','dropdown-open1','menu-open1','navmenu-open1','tabs-b']){
  md+=`\n## 状态 ${s}\n\n| 库 | R1 vs R2 | R1 vs R3 | 弹层重开(R1 open1→open2) | 卸载重挂(R1 init→remount) |\n|---|---|---|---|---|\n`;
  for(const lib of libs){const L=summary[lib];
    const reopenKey=s.endsWith('-open1')?s.replace('-open1',''):null;
    md+=`| ${lib} | ${fmt(L.R1_vs_R2&&L.R1_vs_R2[s])} | ${fmt(L.R1_vs_R3&&L.R1_vs_R3[s])} | ${reopenKey?fmt(L['R1:reopen']&&L['R1:reopen'][reopenKey]):'-'} | ${s==='init'?fmt(L['R1:remount']&&L['R1:remount'].init):'-'} |\n`;}
}
md+='\n## 变化模式（R1 vs R3 init；R1 vs R2 init；remount）\n\n';
for(const lib of libs){const L=summary[lib];for(const [k,s] of [['R1_vs_R2','init'],['R1_vs_R3','init'],['R1:remount','init']]){const c=L[k]&&L[k][s];if(c)md+=`- ${lib} ${k}: patterns=${JSON.stringify(c.patterns)} e.g. ${c.examples.slice(0,3).join(' ; ')}\n`;}}
fs.writeFileSync(path.join(outDir,'summary.md'),md);
console.log(md);
