const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [base,pages] of [['http://localhost:5211',['useid','mui','radix','antd','headless']],['http://localhost:5212',['useid','mui','radix','antd','headless']],['http://localhost:5213',['element']],['http://localhost:5214',['element']]]){
 for(const rep of [1,2]) for(const p of pages){const pg=await b.newPage();try{await pg.goto(`${base}/${p}.html`,{waitUntil:'networkidle',timeout:60000});await pg.waitForTimeout(1500);}catch(e){console.log('warn',base,p,e.message.split('\n')[0])}await pg.close();}}
await b.close();console.log('warm done');})();
