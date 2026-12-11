import React from 'react';
import * as Select from '@radix-ui/react-select';
import * as DM from '@radix-ui/react-dropdown-menu';
import * as Tabs from '@radix-ui/react-tabs';
import {mount,Sec} from './shell.jsx';
const Sel=()=><Select.Root defaultValue="a"><Select.Trigger><Select.Value/></Select.Trigger>
  <Select.Portal><Select.Content><Select.Viewport><Select.Item value="a"><Select.ItemText>Apple</Select.ItemText></Select.Item><Select.Item value="b"><Select.ItemText>Banana</Select.ItemText></Select.Item></Select.Viewport></Select.Content></Select.Portal></Select.Root>;
const Menu=()=><DM.Root><DM.Trigger>Open menu</DM.Trigger><DM.Portal><DM.Content><DM.Item>One</DM.Item><DM.Item>Two</DM.Item></DM.Content></DM.Portal></DM.Root>;
const T=()=><Tabs.Root defaultValue="a"><Tabs.List><Tabs.Trigger value="a">A</Tabs.Trigger><Tabs.Trigger value="b">B</Tabs.Trigger></Tabs.List><Tabs.Content value="a">PA</Tabs.Content><Tabs.Content value="b">PB</Tabs.Content></Tabs.Root>;
function Demo(){return <>{__PRE__&&<Sec name="pre"><Sel/></Sec>}
  <Sec name="dropdown"><Sel/></Sec><Sec name="menu"><Menu/></Sec><Sec name="tabs"><T/></Sec></>;}
mount(Demo);
