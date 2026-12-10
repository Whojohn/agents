import s from './Content.module.css';

export default function Content() {
  return (
    <section className={s.content}>
      <h1 className={s.title}>Dashboard</h1>
      <div className={s.actions}>
        <button className={`${s.btn} ${s.primary}`} type="button">Save</button>
        <button className={s.btn} type="button">Cancel</button>
        <button className={`${s.btn} ${s.danger}`} type="button">Delete</button>
      </div>
    </section>
  );
}
