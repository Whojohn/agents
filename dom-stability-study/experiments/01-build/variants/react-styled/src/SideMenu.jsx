import styled from 'styled-components';

const items = [
  { href: '#/dashboard', label: 'Dashboard' },
  { href: '#/orders', label: 'Orders', current: true },
  { href: '#/customers', label: 'Customers' },
  { href: '#/reports', label: 'Reports' },
  { href: '#/settings', label: 'Settings' },
];

const Aside = styled.aside`
  width: 200px;
  padding: 16px 0;
  background-color: #f9fafb;
  border-right: 1px solid #e5e7eb;
`;
const Menu = styled.nav`
  display: block;
`;
const List = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;
const Item = styled.li`
  margin: 0;
`;
const Link = styled.a`
  display: block;
  padding: 8px 16px;
  color: #374151;
  text-decoration: none;
  ${(p) => p.$active && 'color: #1d4ed8; background-color: #dbeafe; font-weight: 600;'}
`;

export default function SideMenu() {
  return (
    <Aside data-testid="sidemenu">
      <Menu id="side-nav" aria-label="Sidebar">
        <List>
          {items.map((i) => (
            <Item key={i.href}>
              <Link $active={i.current} href={i.href} aria-current={i.current ? 'page' : undefined}>
                {i.label}
              </Link>
            </Item>
          ))}
        </List>
      </Menu>
    </Aside>
  );
}
