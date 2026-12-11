const items = [
  { href: '#/dashboard', label: 'Dashboard' },
  { href: '#/orders', label: 'Orders', current: true },
  { href: '#/customers', label: 'Customers' },
  { href: '#/reports', label: 'Reports' },
  { href: '#/settings', label: 'Settings' },
];

export default function SideMenu() {
  return (
    <aside data-testid="sidemenu" className="w-50 border-r border-gray-200 bg-gray-50 py-4">
      <nav className="block" id="side-nav" aria-label="Sidebar">
        <ul className="m-0 list-none p-0">
          {items.map((i) => (
            <li key={i.href} className="m-0">
              <a
                className={
                  i.current
                    ? 'block bg-blue-100 px-4 py-2 font-semibold text-blue-700 no-underline'
                    : 'block px-4 py-2 text-gray-700 no-underline'
                }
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
