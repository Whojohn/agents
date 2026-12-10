import TopNav from './TopNav.jsx';
import SideMenu from './SideMenu.jsx';
import Content from './Content.jsx';
import Footer from './Footer.jsx';

// data-exp-region wrappers are experimenter-owned locator hooks; they carry no classes/styles.
export default function App() {
  return (
    <div>
      {/*BANNER*/}
      <div data-exp-region="topnav"><TopNav /></div>
      <div style={{ display: 'flex' }}>
        <div data-exp-region="sidemenu"><SideMenu /></div>
        <div data-exp-region="content"><Content /></div>
      </div>
      <div data-exp-region="footer"><Footer /></div>
    </div>
  );
}
