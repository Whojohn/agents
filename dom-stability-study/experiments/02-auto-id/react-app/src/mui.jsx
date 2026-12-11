import React from 'react';
import {TextField,MenuItem,Button,Menu,Tabs,Tab} from '@mui/material';
import {mount,Sec} from './shell.jsx';
const Sel=({label})=><TextField select label={label} defaultValue="a" size="small" sx={{minWidth:160}}><MenuItem value="a">Apple</MenuItem><MenuItem value="b">Banana</MenuItem></TextField>;
function M(){const [a,setA]=React.useState(null);
  return <><Button onClick={e=>setA(e.currentTarget)}>Open menu</Button>
  <Menu anchorEl={a} open={!!a} onClose={()=>setA(null)}><MenuItem>One</MenuItem><MenuItem>Two</MenuItem></Menu></>;}
function T(){const [v,setV]=React.useState(0);return <Tabs value={v} onChange={(_,x)=>setV(x)}><Tab label="A"/><Tab label="B"/></Tabs>;}
function Demo(){return <>{__PRE__&&<Sec name="pre"><Sel label="Pre"/></Sec>}
  <Sec name="dropdown"><Sel label="Fruit"/></Sec><Sec name="menu"><M/></Sec><Sec name="tabs"><T/></Sec></>;}
mount(Demo);
