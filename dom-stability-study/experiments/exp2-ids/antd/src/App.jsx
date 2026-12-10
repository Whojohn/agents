// antd components without manually supplied ids.
// ?extra=1 inserts one extra id-using component (another Tabs) BEFORE the measured components.
import { useState } from 'react';
import { Button, Dropdown, Menu, Tabs } from 'antd';

const ddItems = [{ key: 'edit', label: 'Edit' }, { key: 'dup', label: 'Duplicate' }, { key: 'archive', label: 'Archive' }];
const menuItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'orders', label: 'Orders' },
  { key: 'customers', label: 'Customers', children: [{ key: 'active', label: 'Active' }, { key: 'archived', label: 'Archived' }] },
  { key: 'reports', label: 'Reports' },
  { key: 'settings', label: 'Settings' },
];
const tabItems = ['Overview', 'Details', 'History'].map((l) => ({ key: l.toLowerCase(), label: l, children: `${l} content` }));

export default function App() {
  const extra = new URLSearchParams(location.search).has('extra');
  const [showTabs, setShowTabs] = useState(true); // toggled twice by the capture to simulate a remount (route change)
  return (
    <div>
      <button type="button" data-exp-toggle onClick={() => setShowTabs((s) => !s)}>Toggle tabs</button>
      {extra && <div data-exp-region="extra"><Tabs items={[{ key: 'a', label: 'Inserted A', children: 'A' }, { key: 'b', label: 'Inserted B', children: 'B' }]} /></div>}
      <div data-exp-region="main">
        <Dropdown menu={{ items: ddItems }} trigger={['click']}>
          <Button type="primary">Actions</Button>
        </Dropdown>
        <Menu mode="inline" style={{ width: 220 }} defaultSelectedKeys={['dashboard']} items={menuItems} />
        {showTabs && <Tabs items={tabItems} />}
      </div>
    </div>
  );
}
