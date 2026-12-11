import styles from './SideMenu.module.css';

const items = [
  { href: '#/dashboard', label: 'Dashboard' },
  { href: '#/orders', label: 'Orders', current: true },
  { href: '#/customers', label: 'Customers' },
  { href: '#/reports', label: 'Reports' },
  { href: '#/settings', label: 'Settings' },
];

export default function SideMenu() {
  return (
    <aside data-testid="sidemenu" className={styles.sidemenu}>
      <nav className={styles.menu} id="side-nav" aria-label="Sidebar">
        <ul className={styles.list}>
          {items.map((i) => (
            <li key={i.href} className={styles.item}>
              <a
                className={i.current ? `${styles.link} ${styles.active}` : styles.link}
                href={i.href}
                aria-current={i.current ? 'page' : undefined}
              >
                {i.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
