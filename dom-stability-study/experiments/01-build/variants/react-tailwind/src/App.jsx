import TopNav from './TopNav.jsx';
import SideMenu from './SideMenu.jsx';
import Content from './Content.jsx';
import Footer from './Footer.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col font-sans">
      <TopNav />
      <div className="flex flex-1">
        <SideMenu />
        <Content />
      </div>
      <Footer />
    </div>
  );
}
