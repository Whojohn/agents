import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
export function mount(Demo){
  function App(){
    const [show,setShow]=useState(true);
    return <div><button data-probe="toggle" onClick={()=>setShow(s=>!s)}>toggle</button>{show&&<Demo/>}</div>;
  }
  createRoot(document.getElementById('root')).render(<App/>);
}
export const Sec=({name,children})=><section data-section={name}>{children}</section>;
