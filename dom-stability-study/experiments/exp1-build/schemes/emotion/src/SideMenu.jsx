import { css } from '@emotion/react';

const menu = css`width: 200px; background: #f9fafb; border-right: 1px solid #e5e7eb; min-height: 300px;`;
const list = css`list-style: none; margin: 0; padding: 8px 0;`;
const item = css`padding: 0;`;
const itemLink = css`display: block; padding: 8px 16px; color: #374151; text-decoration: none;`;
const active = css`background: #e0e7ff; color: #3730a3;`;
const submenu = css`list-style: none; margin: 0; padding-left: 16px;`;
const subItem = css`font-size: 14px;`;

export default function SideMenu() {
  return (
    <nav css={menu} aria-label="Side menu">
      <ul css={list}>
        <li css={item}><a css={[itemLink, active]} href="#dashboard">Dashboard</a></li>
        <li css={item}><a css={itemLink} href="#orders">Orders</a></li>
        <li css={item}>
          <span css={itemLink}>Customers</span>
          <ul css={submenu}>
            <li css={subItem}><a css={itemLink} href="#active">Active</a></li>
            <li css={subItem}><a css={itemLink} href="#archived">Archived</a></li>
          </ul>
        </li>
        <li css={item}><a css={itemLink} href="#reports">Reports</a></li>
        <li css={item}><a css={itemLink} href="#settings">Settings</a></li>
      </ul>
    </nav>
  );
}
