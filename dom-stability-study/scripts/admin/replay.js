// 复跑 data/sites_admin.csv 全部站点：每站一次，执行 pre_steps，判定是否进入主界面
const { chromium } = require('playwright'); const fs=require('fs');
function parse(t){const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}else if(c=='"')q=true;else if(c==','){r.push(f);f=''}else if(c=='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!='\r')f+=c}if(f||r.length){r.push(f);rows.push(r)}return rows}
(async()=>{const rows=parse(fs.readFileSync('/home/user/agents/dom-stability-study/data/sites_admin.csv','utf8'));const h=rows.shift();
const b=await chromium.launch();
for(const row of rows){const o=Object.fromEntries(h.map((k,i)=>[k,row[i]]));if(!o.site_id)continue;
 const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
 try{await p.goto(o.url,{waitUntil:'load',timeout:30000});}catch(e){}
 await p.waitForTimeout(4000);
 if(o.pre_steps){for(const s of [].concat(JSON.parse(o.pre_steps))){try{
  if(s.type==='fill_and_click'){for(const [a,v] of s.fills)await p.fill(a,v);await p.click(s.selector)}else if(s.type==='click')await p.click(s.selector)}catch(e){console.log('STEP_ERR',e.message.split('\n')[0])}
  await p.waitForTimeout(5000)}}
 const r=await p.evaluate(()=>({url:location.href,pw:document.querySelectorAll('input[type=password]').length,nav:document.querySelectorAll('nav,aside,[role=navigation],.sidebar,.ant-menu,.el-menu,.navbar,.nb-menu,.menu').length,links:document.querySelectorAll('a').length,txt:document.body.innerText.replace(/\s+/g,' ').slice(0,80)}));
 console.log(o.site_id,(r.pw==0&&r.nav>0)?'PASS':'FAIL',JSON.stringify(r));
 await p.close();await new Promise(r=>setTimeout(r,4000));}
await b.close();})();
