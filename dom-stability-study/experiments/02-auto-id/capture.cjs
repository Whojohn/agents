// usage: node capture.cjs <prod|dev> <R1|R2|R3> <reactBase> <vueBase> [libs,comma]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const [,, mode, render, reactBase, vueBase, libsArg]=process.argv;
const capDir=path.join(__dirname, mode==='prod'?'captures':'captures-dev');
const REF=['aria-controls','aria-labelledby','aria-describedby','aria-activedescendant','for','aria-owns','aria-details','aria-errormessage'];
const sec=(s,i)=>`[data-section=${s}]`;
const CFG={
 useid:{page:'useid',base:'react',dropdown:'[data-section=dropdown] select',menu:'[data-section=menu] button',tab:'[data-section=tabs] [role=tab] >> nth=1',skipDropdownOpen:true,clickClose:'menu'},
 mui:{page:'mui',base:'react',dropdown:'[data-section=dropdown] [role=combobox]',menu:'[data-section=menu] button',tab:'[data-section=tabs] [role=tab] >> nth=1'},
 radix:{page:'radix',base:'react',dropdown:'[data-section=dropdown] [role=combobox]',menu:'[data-section=menu] button',tab:'[data-section=tabs] [role=tab] >> nth=1'},
 antd:{page:'antd',base:'react',dropdown:'[data-section=dropdown] .ant-select',menu:'[data-section=menu] button',tab:'[data-section=tabs] [role=tab] >> nth=1'},
 headless:{page:'headless',base:'react',dropdown:'[data-section=dropdown] button',menu:'[data-section=menu] button',tab:'[data-section=tabs] [role=tab] >> nth=1'},
 'element-plus':{page:'element',base:'vue',dropdown:'[data-section=dropdown] .el-select',menu:'[data-section=menu] button',navmenu:'[data-section=navmenu] .el-sub-menu__title',tab:'[data-section=tabs] [role=tab] >> nth=1'},
};
const collect=(REF)=>{
  const out=[];
  const pathOf=el=>{const parts=[];let n=el;
    while(n&&n.nodeType===1&&n!==document.documentElement){
      if(n.hasAttribute('data-section')){parts.unshift('sec['+n.getAttribute('data-section')+']');break;}
      const p=n.parentElement;const i=p?[...p.children].indexOf(n)+1:1;
      parts.unshift(n.tagName.toLowerCase()+':nth-child('+i+')');n=p;}
    return parts.join('>');};
  for(const el of document.querySelectorAll('*')){
    if(el.getAttribute('data-probe')==='toggle')continue;
    const hasRef=REF.some(a=>el.hasAttribute(a));
    if(!el.id&&!hasRef)continue;
    const attrs={};for(const a of el.attributes){if(a.name==='id'||a.name==='class')continue;attrs[a.name]=a.value;}
    out.push({path:pathOf(el),tag:el.tagName.toLowerCase(),id:el.id||null,classes:[...el.classList],attrs,text:(el.textContent||'').trim().slice(0,40)});
  }
  return out;};
(async()=>{
 const libs=(libsArg||Object.keys(CFG).join(',')).split(',');
 const browser=await chromium.launch();
 for(const lib of libs){
  const c=CFG[lib];const base=c.base==='react'?reactBase:vueBase;
  const url=`${base}/${c.page}.html`;
  const ctx=await browser.newContext();const page=await ctx.newPage();
  const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await page.goto(url,{waitUntil:'networkidle'});await page.waitForSelector('[data-section=tabs]',{timeout:15000});await page.waitForTimeout(500);
  const states={};const dir=path.join(capDir,lib);fs.mkdirSync(dir,{recursive:true});
  const snap=async(name)=>{
    await page.waitForTimeout(500);
    const els=await page.evaluate(collect,REF);
    const html=await page.evaluate(()=>document.body.innerHTML);
    let aria='';try{aria=await page.locator('body').ariaSnapshot();}catch(e){aria='ERR '+e.message}
    fs.writeFileSync(path.join(dir,`${render}.${name}.html`),html);fs.writeFileSync(path.join(dir,`${render}.${name}.aria.yml`),aria);
    states[name]={elements:els};};
  const tryClick=async(sel,label)=>{try{await page.locator(sel).first().click({timeout:5000});}catch(e){errs.push('click '+label+': '+e.message.split('\n')[0]);}};
  await snap('init');
  await page.locator('[data-probe=toggle]').click();await page.waitForTimeout(300);
  await page.locator('[data-probe=toggle]').click();await page.waitForTimeout(500);await snap('remount0');
  const popups=[['dropdown',c.dropdown],['menu',c.menu],...(c.navmenu?[['navmenu',c.navmenu]]:[])];
  for(const [name,sel] of popups){
    if(c.skipDropdownOpen&&name==='dropdown'){continue;}
    await tryClick(sel,name+'-open1');await snap(name+'-open1');
    if(name==='navmenu'||c.clickClose===name){await tryClick(sel,name+'-close');}else{await page.keyboard.press('Escape');}
    await page.waitForTimeout(400);await snap(name+'-closed1');
    await tryClick(sel,name+'-open2');await snap(name+'-open2');
    if(name==='navmenu'||c.clickClose===name){await tryClick(sel,name+'-close');}else{await page.keyboard.press('Escape');}
    await page.waitForTimeout(400);
  }
  await tryClick(c.tab,'tab2');await snap('tabs-b');
  // unmount + remount
  await page.locator('[data-probe=toggle]').click();await page.waitForTimeout(300);await snap('unmounted');
  await page.locator('[data-probe=toggle]').click();await page.waitForTimeout(500);await snap('remount');
  const out={experiment:'02-auto-id',variant:lib,mode,build:render==='R3'?'B-pre':'B-base',region:'demo',render,
   captured_at:new Date().toISOString(),url,errors:errs,elements:states.init.elements,states};
  fs.writeFileSync(path.join(dir,`${render}.json`),JSON.stringify(out,null,1));
  console.log(lib,render,Object.entries(states).map(([k,v])=>k+':'+v.elements.length).join(' '),errs.length?('ERR '+errs.join('|')):'');
  await ctx.close();
 }
 await browser.close();
})();
