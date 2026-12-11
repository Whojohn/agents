const {createRequire}=require('module');const fs=require('fs'),path=require('path'),cp=require('child_process');
const {chromium}=require('playwright');
const versions=process.argv.slice(2);
const out={};
const app=`
import * as React from 'react';
import {createRoot,hydrateRoot} from 'react-dom/client';
const {useId}=React;
function Leaf({n}){const id=useId();return React.createElement('span',{'data-n':n,id});}
function Group(){const a=useId();return React.createElement('div',{id:a,className:'g'},React.createElement(Leaf,{n:'child1'}),React.createElement(Leaf,{n:'child2'}),React.createElement(React.Fragment,null,React.createElement(Leaf,{n:'child3'})));}
export function App(){return React.createElement('main',null,React.createElement(Leaf,{n:'top1'}),React.createElement(Group),React.createElement(Leaf,{n:'top2'}));}
window.__React=React;
const mode=window.__MODE;
const el=document.getElementById('root');
if(mode==='csr'){createRoot(el).render(React.createElement(App));}
else if(mode==='hydrate'){hydrateRoot(el,React.createElement(App));}

`;
(async()=>{
const b=await chromium.launch();
for(const v of versions){
 const dir=path.join('v',v);fs.mkdirSync(dir,{recursive:true});
 if(!fs.existsSync(dir+'/node_modules')){fs.writeFileSync(dir+'/package.json','{"private":true}');
  cp.execSync(`npm i --silent react@${v} react-dom@${v} esbuild@0.25`,{cwd:dir,stdio:'inherit'});}
 const res={};
 const major=parseInt(v);
 fs.writeFileSync(dir+'/app.js',app);
 const hasUseId=major>=18;
 res.hasUseId=null;
 if(!hasUseId){
  const r=cp.execSync(`node -e "const R=require('react');console.log(typeof R.useId, R.version)"`,{cwd:dir}).toString().trim();
  res.hasUseId=r;out[v]=res;continue;}
 // client bundle (iife)
 cp.execSync(`npx esbuild app.js --bundle --format=iife --global-name=A --outfile=bundle.js --define:process.env.NODE_ENV='"production"' --log-level=error`,{cwd:dir});
 // SSR html
 const ssr=cp.execSync(`node -e "
const R=require('react');const S=require('react-dom/server');
const {renderToString}=S;
const useId=R.useId;
function Leaf(p){const id=useId();return R.createElement('span',{'data-n':p.n,id});}
function Group(){const a=useId();return R.createElement('div',{id:a,className:'g'},R.createElement(Leaf,{n:'child1'}),R.createElement(Leaf,{n:'child2'}),R.createElement(R.Fragment,null,R.createElement(Leaf,{n:'child3'})));}
function App(){return R.createElement('main',null,R.createElement(Leaf,{n:'top1'}),R.createElement(Group),R.createElement(Leaf,{n:'top2'}));}
process.stdout.write(renderToString(R.createElement(App)));
"`,{cwd:dir}).toString();
 const bundle=fs.readFileSync(dir+'/bundle.js','utf8');
 const collect=()=>[...document.querySelectorAll('[id]')].filter(e=>e.id!=='root'&&e.id!=='root2').map(e=>(e.dataset.n||'group')+'='+e.id);
 for(const mode of ['csr','hydrate']){
  const p=await b.newPage();const errs=[];p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text().slice(0,200))});p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  const html=`<!doctype html><html><body><div id="root">${mode==='hydrate'?ssr:''}</div><script>window.__MODE='${mode}'</script><script>${bundle}</script></body></html>`;
  await p.setContent(html);await p.waitForTimeout(300);
  const before=mode==='hydrate'?await p.evaluate(collect):null;
  const after=await p.evaluate(collect);
  let second=null;
  if(mode==='csr'){await p.evaluate(()=>window.A&&0);}
  res[mode]={ids:after,errs, ssrIds: mode==='hydrate'?[...ssr.matchAll(/id="([^"]+)"/g)].map(m=>m[1]):undefined};
  await p.close();
 }
 // two roots in same page, csr
 {const p=await b.newPage();
  await p.setContent(`<!doctype html><body><div id="root"></div><script>window.__MODE='csr'</script><script>${bundle}</script>`);
  await p.waitForTimeout(200);
  await p.evaluate(()=>window.A.__root2&&0);
  await p.evaluate(()=>{});
  res.twoRoots=null;await p.close();}
 out[v]=res;
}
await b.close();
fs.writeFileSync('results.json',JSON.stringify(out,null,1));
console.log(JSON.stringify(out,null,1));
})();
