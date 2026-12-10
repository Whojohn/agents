import s from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.card}>
        <h3 className={s.cardTitle}>Status</h3>
        <p className={s.cardBody}>All systems operational.</p>
      </div>
      <small className={s.copy}>© Acme Inc.</small>
    </footer>
  );
}
