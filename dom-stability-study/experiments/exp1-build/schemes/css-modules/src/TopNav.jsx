import s from './TopNav.module.css';

export default function TopNav() {
  return (
    <header className={s.header}>
      <span className={s.logo}>Acme</span>
      <nav className={s.links}>
        <a className={`${s.link} ${s.active}`} href="#home">Home</a>
        <a className={s.link} href="#products">Products</a>
        <a className={s.link} href="#pricing">Pricing</a>
        <a className={s.link} href="#about">About</a>
      </nav>
    </header>
  );
}
