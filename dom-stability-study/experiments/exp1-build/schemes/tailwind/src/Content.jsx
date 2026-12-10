export default function Content() {
  const btn = 'px-3.5 py-1.5 border rounded-md cursor-pointer';
  return (
    <section className="p-6">
      <h1 className="text-2xl mb-4">Dashboard</h1>
      <div className="flex gap-2">
        <button className={`${btn} bg-blue-600 border-blue-600 text-white`} type="button">Save</button>
        <button className={`${btn} bg-white border-gray-300`} type="button">Cancel</button>
        <button className={`${btn} bg-red-600 border-red-600 text-white`} type="button">Delete</button>
      </div>
    </section>
  );
}
