// usage: node probe.js <url> [pre_steps_json] [outdir]
const { chromium } = require('playwright');
(async () => {
  const [url, pre, out='/tmp/claude-0/s/470513379645/scratchpad/s/shots'] = process.argv.slice(2);
  require('fs').mkdirSync(out,{recursive:true});
  const b = await chromium.launch({headless:true});
  const ctx = await b.newContext({viewport:{width:1440,height:900}});
  const p = await ctx.newPage();
  const t0=Date.now();
  let status=null;
  p.on('response',r=>{ if(r.url()===url||r.url()===url+'/') status=status||r.status(); });
  try { await p.goto(url,{waitUntil:'load',timeout:30000}); } catch(e){ console.log('GOTO_ERR',e.message.split('\n')[0]); }
  await p.waitForTimeout(4000);
  const info = async (tag)=> {
    const r = await p.evaluate(()=>{
      const q=s=>document.querySelectorAll(s).length;
      return {url:location.href,title:document.title,
        nav:q('nav,aside,[role=navigation],.sidebar,.sidebar-menu,.ant-menu,.el-menu,.layout-sider,.main-sidebar,.sidenav,.navbar'),
        menuItems:q('li a,.ant-menu-item,.el-menu-item,[role=menuitem],.nav-item'),
        pw:q('input[type=password]'),captcha:q('[class*=captcha],[id*=captcha],iframe[src*=captcha],[class*=verify]'),
        text:document.body.innerText.replace(/\s+/g,' ').slice(0,300)};});
    console.log(tag,JSON.stringify(r));
  };
  await info('INITIAL');
  await p.screenshot({path:`${out}/${url.replace(/[^a-z0-9]/gi,'_').slice(0,60)}_0.png`});
  if(pre){
    const steps=JSON.parse(pre); const arr=Array.isArray(steps)?steps:[steps];
    for(const s of arr){
      try{
        if(s.type==='fill_and_click'){ for(const [sel,v] of s.fills) await p.fill(sel,v); await p.click(s.selector); }
        else if(s.type==='click'){ await p.click(s.selector); }
        else if(s.type==='fill'){ for(const [sel,v] of s.fills) await p.fill(sel,v); }
        else if(s.type==='wait'){ await p.waitForTimeout(s.ms||1000); }
      }catch(e){ console.log('STEP_ERR',e.message.split('\n')[0]); }
      await p.waitForTimeout(5000);
    }
    await info('AFTER_PRE');
    await p.screenshot({path:`${out}/${url.replace(/[^a-z0-9]/gi,'_').slice(0,60)}_1.png`});
  }
  console.log('ms',Date.now()-t0,'status',status);
  await b.close();
})();
