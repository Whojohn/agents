const { chromium } = require('playwright');
(async()=>{const [url,re]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage();
try{await p.goto(url,{waitUntil:'load',timeout:30000});}catch(e){console.log('ERR',e.message.split('\n')[0])}
await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('a')].map(a=>a.innerText.trim().slice(0,25)+' => '+a.href).filter(x=>/demo|live|preview|dashboard|index|app/i.test(x)).slice(0,25)),null,1));
await b.close();})();
