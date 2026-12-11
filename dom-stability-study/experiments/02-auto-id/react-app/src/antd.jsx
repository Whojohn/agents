import React from 'react';
import {Select,Dropdown,Button,Tabs} from 'antd';
import {mount,Sec} from './shell.jsx';
const Sel=()=><Select defaultValue="a" style={{width:160}} options={[{value:'a',label:'Apple'},{value:'b',label:'Banana'}]}/>;
const M=()=><Dropdown menu={{items:[{key:'1',label:'One'},{key:'2',label:'Two'}]}} trigger={['click']}><Button>Open menu</Button></Dropdown>;
const T=()=><Tabs defaultActiveKey="a" items={[{key:'a',label:'A',children:'PA'},{key:'b',label:'B',children:'PB'}]}/>;
function Demo(){return <>{__PRE__&&<Sec name="pre"><Sel/></Sec>}
  <Sec name="dropdown"><Sel/></Sec><Sec name="menu"><M/></Sec><Sec name="tabs"><T/></Sec></>;}
mount(Demo);
