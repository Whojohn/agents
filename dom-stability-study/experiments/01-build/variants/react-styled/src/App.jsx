import styled from 'styled-components';
import TopNav from './TopNav.jsx';
import SideMenu from './SideMenu.jsx';
import Content from './Content.jsx';
import Footer from './Footer.jsx';

const Layout = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  font-family: system-ui, sans-serif;
`;
const Body = styled.div`
  flex: 1;
  display: flex;
`;

export default function App() {
  return (
    <Layout>
      <TopNav />
      <Body>
        <SideMenu />
        <Content />
      </Body>
      <Footer />
    </Layout>
  );
}
