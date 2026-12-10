import styled from 'styled-components';

const Menu = styled.nav`width: 200px; background: #f9fafb; border-right: 1px solid #e5e7eb; min-height: 300px;`;
const List = styled.ul`list-style: none; margin: 0; padding: 8px 0;`;
const Item = styled.li`padding: 0;`;
const ItemLink = styled.a`
  display: block; padding: 8px 16px; color: #374151; text-decoration: none;
  ${(p) => p.$active && 'background: #e0e7ff; color: #3730a3;'}
`;
const Submenu = styled.ul`list-style: none; margin: 0; padding-left: 16px;`;
const SubItem = styled.li`font-size: 14px;`;

export default function SideMenu() {
  return (
    <Menu aria-label="Side menu">
      <List>
        <Item><ItemLink $active href="#dashboard">Dashboard</ItemLink></Item>
        <Item><ItemLink href="#orders">Orders</ItemLink></Item>
        <Item>
          <ItemLink as="span">Customers</ItemLink>
          <Submenu>
            <SubItem><ItemLink href="#active">Active</ItemLink></SubItem>
            <SubItem><ItemLink href="#archived">Archived</ItemLink></SubItem>
          </Submenu>
        </Item>
        <Item><ItemLink href="#reports">Reports</ItemLink></Item>
        <Item><ItemLink href="#settings">Settings</ItemLink></Item>
      </List>
    </Menu>
  );
}
