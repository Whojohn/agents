const R=require('react');const {renderToString}=require('react-dom/server');
function Two(){const a=R.useId(),b=R.useId();return R.createElement('i',{id:a,'data-b':b});}
function Many(){return R.createElement('div',null,[...Array(40)].map((_,i)=>R.createElement(Two,{key:i})));}
const h=renderToString(R.createElement(Many),{identifierPrefix:'px-'});
const ids=[...h.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);const bs=[...h.matchAll(/data-b="([^"]+)"/g)].map(m=>m[1]);
console.log(R.version,'prefix px-:',ids.slice(0,3).join(' '),'...',ids[39],'| 2nd useId:',bs.slice(0,2).join(' '),bs[39]);
console.log(R.version,'noprefix:', [...renderToString(R.createElement(Many)).matchAll(/ id="([^"]+)"/g)].map(m=>m[1]).slice(0,2).join(' '));
