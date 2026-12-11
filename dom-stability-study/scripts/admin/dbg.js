const { chromium } = require('playwright');
(async()=>{const [url,wait='15000']=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage();
p.on('requestfailed',r=>console.log('FAIL',r.url().slice(0,100),r.failure().errorText));
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,150))});
try{await p.goto(url,{waitUntil:'load',timeout:30000});}catch(e){console.log('ERR',e.message.split('\n')[0])}
await p.waitForTimeout(+wait);
console.log(p.url(),await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,300)));
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button')].map(e=>({type:e.type,name:e.name,ph:e.placeholder,val:e.value,txt:(e.innerText||'').slice(0,20),cls:e.className.toString().slice(0,40)})))));
await b.close();})();
