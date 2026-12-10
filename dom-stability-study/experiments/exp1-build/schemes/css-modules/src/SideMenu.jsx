import s from './SideMenu.module.css';

export default function SideMenu() {
  return (
    <nav className={s.menu} aria-label="Side menu">
      <ul className={s.list}>
        <li className={s.item}><a className={`${s.itemLink} ${s.active}`} href="#dashboard">Dashboard</a></li>
        <li className={s.item}><a className={s.itemLink} href="#orders">Orders</a></li>
        <li className={s.item}>
          <span className={s.itemLink}>Customers</span>
          <ul className={s.submenu}>
            <li className={s.subItem}><a className={s.itemLink} href="#active">Active</a></li>
            <li className={s.subItem}><a className={s.itemLink} href="#archived">Archived</a></li>
          </ul>
        </li>
        <li className={s.item}><a className={s.itemLink} href="#reports">Reports</a></li>
        <li className={s.item}><a className={s.itemLink} href="#settings">Settings</a></li>
      </ul>
    </nav>
  );
}
