// IDENTICAL in exp3-upgrade/antd4, antd5, antd6 (only src/antd-css.js differs).
import { Button, Menu } from 'antd';

const topItems = ['Home', 'Products', 'Pricing', 'About'].map((l) => ({ key: l.toLowerCase(), label: l }));
const sideItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'orders', label: 'Orders' },
  { key: 'customers', label: 'Customers', children: [{ key: 'active', label: 'Active' }, { key: 'archived', label: 'Archived' }] },
  { key: 'reports', label: 'Reports' },
  { key: 'settings', label: 'Settings' },
];

export default function App() {
  return (
    <div>
      <div data-exp-region="topnav">
        <Menu mode="horizontal" theme="dark" selectedKeys={['home']} items={topItems} />
      </div>
      <div style={{ display: 'flex' }}>
        <div data-exp-region="sidemenu" style={{ width: 220 }}>
          <Menu mode="inline" defaultSelectedKeys={['dashboard']} defaultOpenKeys={['customers']} items={sideItems} />
        </div>
        <div data-exp-region="content" style={{ padding: 24 }}>
          <Button type="primary">Save</Button>
          <Button>Cancel</Button>
          <Button danger>Delete</Button>
        </div>
      </div>
    </div>
  );
}
