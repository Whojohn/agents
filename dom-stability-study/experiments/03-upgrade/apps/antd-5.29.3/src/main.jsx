import React from 'react'
import { createRoot } from 'react-dom/client'
import { Menu, Button, Tabs } from 'antd'
import { SearchOutlined, HomeOutlined } from '@ant-design/icons'
import 'antd/dist/reset.css'

const top = [
  { key: 'home', label: 'Home' },
  { key: 'products', label: 'Products', children: [
    { key: 'phones', label: 'Phones' }, { key: 'laptops', label: 'Laptops' } ] },
  { key: 'docs', label: 'Docs' },
  { key: 'about', label: 'About' },
]
const side = [
  { key: 'dashboard', icon: <HomeOutlined />, label: 'Dashboard' },
  { key: 'team', label: 'Team', children: [
    { key: 'members', label: 'Members' }, { key: 'roles', label: 'Roles' } ] },
  { key: 'settings', label: 'Settings' },
]
const tabs = [
  { key: 'a', label: 'Tab A', children: 'Content A' },
  { key: 'b', label: 'Tab B', children: 'Content B' },
  { key: 'c', label: 'Tab C', children: 'Content C' },
]
function App() {
  return (
    <div id="app-root">
      <Menu mode="horizontal" items={top} defaultSelectedKeys={['home']} />
      <div style={{ display: 'flex' }}>
        <Menu mode="inline" items={side} defaultSelectedKeys={['dashboard']} style={{ width: 240 }} />
        <div style={{ padding: 16 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="primary">Primary</Button>
            <Button>Default</Button>
            <Button icon={<SearchOutlined />}>Search</Button>
          </div>
          <Tabs items={tabs} defaultActiveKey="a" />
        </div>
      </div>
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
