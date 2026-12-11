import React, {useId, useState} from 'react';
import {mount,Sec} from './shell.jsx';
function Field(){const id=useId();return <div><label htmlFor={id}>Pre</label><input id={id}/></div>;}
function Dropdown(){const id=useId();return <div><label htmlFor={id}>Fruit</label><select id={id}><option>a</option><option>b</option></select></div>;}
function Menu(){const id=useId();const [o,setO]=useState(false);
  return <div><button aria-haspopup="menu" aria-expanded={o} aria-controls={id} onClick={()=>setO(!o)}>Menu</button>
  {o&&<ul id={id} role="menu"><li role="menuitem">One</li><li role="menuitem">Two</li></ul>}</div>;}
function Tabs(){const base=useId();const [t,setT]=useState(0);
  return <div><div role="tablist">{[0,1].map(i=><button key={i} role="tab" id={`${base}-tab-${i}`} aria-controls={`${base}-panel-${i}`} aria-selected={t===i} onClick={()=>setT(i)}>Tab {i}</button>)}</div>
  <div role="tabpanel" id={`${base}-panel-${t}`} aria-labelledby={`${base}-tab-${t}`}>Panel {t}</div></div>;}
function Demo(){return <>{__PRE__&&<Sec name="pre"><Field/><Dropdown/></Sec>}
  <Sec name="dropdown"><Dropdown/></Sec><Sec name="menu"><Menu/></Sec><Sec name="tabs"><Tabs/></Sec></>;}
mount(Demo);
