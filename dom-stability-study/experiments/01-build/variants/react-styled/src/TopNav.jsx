import styled from 'styled-components';

const links = [
  { href: '#/', label: 'Home', current: true },
  { href: '#/products', label: 'Products' },
  { href: '#/pricing', label: 'Pricing' },
  { href: '#/docs', label: 'Docs' },
];

/* @@B3-INSERT@@ */
const Header = styled.header`
  display: flex;
  align-items: center;
  gap: 24px;
  height: 56px;
  padding: 0 16px;
  background-color: #1f2937;
  color: #f9fafb;
`;
const Brand = styled.a`
  font-weight: 700;
  color: inherit;
  text-decoration: none;
`;
const Nav = styled.nav`
  flex: 1;
`;
const List = styled.ul`
  display: flex;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
`;
const Item = styled.li`
  margin: 0;
`;
const Link = styled.a`
  color: #d1d5db;
  text-decoration: none;
  ${(p) => p.$current && 'color: #ffffff; font-weight: 600; border-bottom: 2px solid #60a5fa;'}
`;
const Button = styled.button`
  padding: 6px 12px;
  border: 0;
  border-radius: 4px;
  background-color: #2563eb;
  color: #ffffff;
  cursor: pointer;
`;

export default function TopNav() {
  return (
    <Header>
      <Brand href="#/">Acme</Brand>
      <Nav id="main-nav" aria-label="Main">
        <List>
          {links.map((l) => (
            <Item key={l.href}>
              <Link $current={l.current} href={l.href} aria-current={l.current ? 'page' : undefined}>
                {l.label}
              </Link>
            </Item>
          ))}
        </List>
      </Nav>
      <Button type="button" data-testid="topnav-signin">
        Sign in
      </Button>
    </Header>
  );
}
