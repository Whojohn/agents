import styled from 'styled-components';

const Header = styled.header`
  display: flex; align-items: center; gap: 24px; padding: 12px 24px; background: #1f2937; color: #fff;
`;
const Logo = styled.span`font-weight: 700; font-size: 20px;`;
const Links = styled.nav`display: flex; gap: 16px;`;
const Link = styled.a`
  color: #d1d5db; text-decoration: none;
  ${(p) => p.$active && 'color: #fff; border-bottom: 2px solid #60a5fa;'}
`;

export default function TopNav() {
  return (
    <Header>
      <Logo>Acme</Logo>
      <Links>
        <Link $active href="#home">Home</Link>
        <Link href="#products">Products</Link>
        <Link href="#pricing">Pricing</Link>
        <Link href="#about">About</Link>
      </Links>
    </Header>
  );
}
