// Plain React components whose ids all come from React.useId().
// ?extra=1 inserts one extra id-using component (Tabs) BEFORE the measured components.
import { useId, useState, version } from 'react';
import { createPortal } from 'react-dom';

function DropdownContent({ id }) {
  const itemsId = useId(); // mounted on every open
  return createPortal(
    <ul id={id} role="menu" aria-label="Actions menu">
      {['Edit', 'Duplicate', 'Archive'].map((t, i) => (
        <li key={t} role="menuitem" id={`${itemsId}-item-${i}`} tabIndex={-1}>{t}</li>
      ))}
    </ul>,
    document.body,
  );
}

function Dropdown() {
  const menuId = useId();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => setOpen(!open)}>Actions</button>
      {open && <DropdownContent id={menuId} />}
    </div>
  );
}

function Submenu({ id }) {
  const itemId = useId(); // mounted on every expand
  return (
    <ul id={id} role="menu" aria-label="Customers">
      {['Active', 'Archived'].map((t, i) => (
        <li key={t} role="none"><a role="menuitem" id={`${itemId}-${i}`} href={`#${t.toLowerCase()}`}>{t}</a></li>
      ))}
    </ul>
  );
}

function SideMenu() {
  const subId = useId();
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="Side menu">
      <ul role="menubar" aria-orientation="vertical">
        <li role="none"><a role="menuitem" href="#dashboard">Dashboard</a></li>
        <li role="none"><a role="menuitem" href="#orders">Orders</a></li>
        <li role="none">
          <button type="button" role="menuitem" aria-haspopup="menu" aria-expanded={open} aria-controls={subId} onClick={() => setOpen(!open)}>Customers</button>
          {open && <Submenu id={subId} />}
        </li>
        <li role="none"><a role="menuitem" href="#reports">Reports</a></li>
        <li role="none"><a role="menuitem" href="#settings">Settings</a></li>
      </ul>
    </nav>
  );
}

function Tabs({ labels }) {
  const id = useId();
  const [sel, setSel] = useState(0);
  return (
    <div>
      <div role="tablist">
        {labels.map((l, i) => (
          <button key={l} type="button" role="tab" id={`${id}-tab-${i}`} aria-selected={sel === i} aria-controls={`${id}-panel-${i}`} onClick={() => setSel(i)}>{l}</button>
        ))}
      </div>
      {labels.map((l, i) => (
        <div key={l} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`} hidden={sel !== i}>{l} content</div>
      ))}
    </div>
  );
}

export default function App() {
  const extra = new URLSearchParams(location.search).has('extra');
  const [showTabs, setShowTabs] = useState(true); // toggled twice by the capture to simulate a remount (route change)
  return (
    <div>
      <p>React {version}</p>
      <button type="button" data-exp-toggle onClick={() => setShowTabs((s) => !s)}>Toggle tabs</button>
      {extra && <div data-exp-region="extra"><Tabs labels={['Inserted A', 'Inserted B']} /></div>}
      <div data-exp-region="main">
        <Dropdown />
        <SideMenu />
        {showTabs && <Tabs labels={['Overview', 'Details', 'History']} />}
      </div>
    </div>
  );
}
