import React from 'react';
import {Listbox,ListboxButton,ListboxOptions,ListboxOption,Menu,MenuButton,MenuItems,MenuItem,TabGroup,TabList,Tab,TabPanels,TabPanel} from '@headlessui/react';
import {mount,Sec} from './shell.jsx';
const Sel=()=>{const [v,setV]=React.useState('a');return <Listbox value={v} onChange={setV}><ListboxButton>{v}</ListboxButton><ListboxOptions anchor="bottom"><ListboxOption value="a">Apple</ListboxOption><ListboxOption value="b">Banana</ListboxOption></ListboxOptions></Listbox>;};
const M=()=><Menu><MenuButton>Open menu</MenuButton><MenuItems anchor="bottom"><MenuItem><a href="#1">One</a></MenuItem><MenuItem><a href="#2">Two</a></MenuItem></MenuItems></Menu>;
const T=()=><TabGroup><TabList><Tab>A</Tab><Tab>B</Tab></TabList><TabPanels><TabPanel>PA</TabPanel><TabPanel>PB</TabPanel></TabPanels></TabGroup>;
function Demo(){return <>{__PRE__&&<Sec name="pre"><Sel/></Sec>}
  <Sec name="dropdown"><Sel/></Sec><Sec name="menu"><M/></Sec><Sec name="tabs"><T/></Sec></>;}
mount(Demo);
