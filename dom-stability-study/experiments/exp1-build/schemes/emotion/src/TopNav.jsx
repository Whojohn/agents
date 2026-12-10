import { css } from '@emotion/react';

const header = css`display: flex; align-items: center; gap: 24px; padding: 12px 24px; background: #1f2937; color: #fff;`;
const logo = css`font-weight: 700; font-size: 20px;`;
const links = css`display: flex; gap: 16px;`;
const link = css`color: #d1d5db; text-decoration: none;`;
const active = css`color: #fff; border-bottom: 2px solid #60a5fa;`;

export default function TopNav() {
  return (
    <header css={header}>
      <span css={logo}>Acme</span>
      <nav css={links}>
        <a css={[link, active]} href="#home">Home</a>
        <a css={link} href="#products">Products</a>
        <a css={link} href="#pricing">Pricing</a>
        <a css={link} href="#about">About</a>
      </nav>
    </header>
  );
}
