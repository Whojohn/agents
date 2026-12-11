const { chromium } = require('playwright');
(async()=>{const [url]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage();
try{await p.goto(url,{waitUntil:'load',timeout:30000});}catch(e){console.log('ERR',e.message.split('\n')[0])}
await p.waitForTimeout(4000);
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,a.btn')].map(e=>({t:e.tagName,type:e.type,id:e.id,name:e.name,cls:e.className.toString().slice(0,50),val:e.value,ph:e.placeholder,txt:(e.innerText||'').slice(0,30)})) ),null,0));
await b.close();})();
