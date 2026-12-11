export default function Content() {
  return (
    <main className="flex-1 p-6">
      <h1 className="mb-4 text-2xl">Orders</h1>
      <div className="flex gap-2">
        <button type="button" className="rounded border-0 bg-blue-600 px-3.5 py-2 text-white" data-testid="btn-new">New order</button>
        <button type="button" className="rounded border border-gray-300 bg-white px-3.5 py-2 text-gray-900" data-testid="btn-export">Export</button>
        <button type="button" className="rounded border-0 bg-red-600 px-3.5 py-2 text-white" data-testid="btn-delete">Delete</button>
      </div>
    </main>
  );
}
