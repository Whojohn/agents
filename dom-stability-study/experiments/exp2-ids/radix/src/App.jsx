// Radix primitives without manually supplied ids.
// ?extra=1 inserts one extra id-using component (another Tabs) BEFORE the measured components.
import { useState, version } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Tabs from '@radix-ui/react-tabs';
import * as NavigationMenu from '@radix-ui/react-navigation-menu';

function Dropdown() {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content sideOffset={4}>
          <DropdownMenu.Item>Edit</DropdownMenu.Item>
          <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger>More</DropdownMenu.SubTrigger>
            <DropdownMenu.Portal>
              <DropdownMenu.SubContent>
                <DropdownMenu.Item>Move</DropdownMenu.Item>
                <DropdownMenu.Item>Archive</DropdownMenu.Item>
              </DropdownMenu.SubContent>
            </DropdownMenu.Portal>
          </DropdownMenu.Sub>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function TopMenu() {
  return (
    <NavigationMenu.Root>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <ul>
              <li><NavigationMenu.Link href="#analytics">Analytics</NavigationMenu.Link></li>
              <li><NavigationMenu.Link href="#billing">Billing</NavigationMenu.Link></li>
            </ul>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
        <NavigationMenu.Item><NavigationMenu.Link href="#pricing">Pricing</NavigationMenu.Link></NavigationMenu.Item>
        <NavigationMenu.Item><NavigationMenu.Link href="#about">About</NavigationMenu.Link></NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Viewport />
    </NavigationMenu.Root>
  );
}

function PageTabs({ labels }) {
  return (
    <Tabs.Root defaultValue={labels[0]}>
      <Tabs.List aria-label="Page tabs">
        {labels.map((l) => <Tabs.Trigger key={l} value={l}>{l}</Tabs.Trigger>)}
      </Tabs.List>
      {labels.map((l) => <Tabs.Content key={l} value={l}>{l} content</Tabs.Content>)}
    </Tabs.Root>
  );
}

export default function App() {
  const extra = new URLSearchParams(location.search).has('extra');
  const [showTabs, setShowTabs] = useState(true); // toggled twice by the capture to simulate a remount (route change)
  return (
    <div>
      <p>React {version}</p>
      <button type="button" data-exp-toggle onClick={() => setShowTabs((s) => !s)}>Toggle tabs</button>
      {extra && <div data-exp-region="extra"><PageTabs labels={['Inserted A', 'Inserted B']} /></div>}
      <div data-exp-region="main">
        <TopMenu />
        <Dropdown />
        {showTabs && <PageTabs labels={['Overview', 'Details', 'History']} />}
      </div>
    </div>
  );
}
