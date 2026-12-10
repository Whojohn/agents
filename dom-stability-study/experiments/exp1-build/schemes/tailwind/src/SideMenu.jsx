export default function SideMenu() {
  const link = 'block px-4 py-2 text-gray-700 no-underline';
  return (
    <nav className="w-[200px] min-h-[300px] bg-gray-50 border-r border-gray-200" aria-label="Side menu">
      <ul className="list-none m-0 py-2">
        <li className="p-0"><a className={`${link} bg-indigo-100 text-indigo-800`} href="#dashboard">Dashboard</a></li>
        <li className="p-0"><a className={link} href="#orders">Orders</a></li>
        <li className="p-0">
          <span className={link}>Customers</span>
          <ul className="list-none m-0 pl-4">
            <li className="text-sm"><a className={link} href="#active">Active</a></li>
            <li className="text-sm"><a className={link} href="#archived">Archived</a></li>
          </ul>
        </li>
        <li className="p-0"><a className={link} href="#reports">Reports</a></li>
        <li className="p-0"><a className={link} href="#settings">Settings</a></li>
      </ul>
    </nav>
  );
}
