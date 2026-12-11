import styles from './Content.module.css';

export default function Content() {
  return (
    <main className={styles.content}>
      <h1 className={styles.title}>Orders</h1>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} data-testid="btn-new">New order</button>
        <button type="button" className={styles.secondary} data-testid="btn-export">Export</button>
        <button type="button" className={styles.danger} data-testid="btn-delete">Delete</button>
      </div>
    </main>
  );
}
