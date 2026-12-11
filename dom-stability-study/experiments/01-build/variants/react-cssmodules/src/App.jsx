import TopNav from './TopNav.jsx';
import SideMenu from './SideMenu.jsx';
import Content from './Content.jsx';
import Footer from './Footer.jsx';
import styles from './App.module.css';

export default function App() {
  return (
    <div className={styles.app}>
      <TopNav />
      <div className={styles.body}>
        <SideMenu />
        <Content />
      </div>
      <Footer />
    </div>
  );
}
