import styles from './TopNav.module.css';

const links = [
  { href: '#/', label: 'Home', current: true },
  { href: '#/products', label: 'Products' },
  { href: '#/pricing', label: 'Pricing' },
  { href: '#/docs', label: 'Docs' },
];

export default function TopNav() {
  return (
    <header className={styles.topnav}>
      <a className={styles.brand} href="#/">Acme</a>
      <nav className={styles.nav} id="main-nav" aria-label="Main">
        <ul className={styles.list}>
          {links.map((l) => (
            <li key={l.href} className={styles.item}>
              <a
                className={l.current ? `${styles.link} ${styles.current}` : styles.link}
                href={l.href}
                aria-current={l.current ? 'page' : undefined}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <button type="button" className={styles.button} data-testid="topnav-signin">
        Sign in
      </button>
    </header>
  );
}
