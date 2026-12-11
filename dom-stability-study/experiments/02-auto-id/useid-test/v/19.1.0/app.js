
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

