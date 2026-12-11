const links = [
  { href: '#/', label: 'Home', current: true },
  { href: '#/products', label: 'Products' },
  { href: '#/pricing', label: 'Pricing' },
  { href: '#/docs', label: 'Docs' },
];

export default function TopNav() {
  return (
    <header className="flex h-14 items-center gap-6 bg-gray-800 px-4 text-gray-50">
      <a className="font-bold text-inherit no-underline" href="#/">Acme</a>
      <nav className="flex-1" id="main-nav" aria-label="Main">
        <ul className="m-0 flex list-none gap-4 p-0">
          {links.map((l) => (
            <li key={l.href} className="m-0">
              <a
                className={
                  l.current
                    ? 'border-b-2 border-blue-400 font-semibold text-white no-underline'
                    : 'text-gray-300 no-underline'
                }
                href={l.href}
                aria-current={l.current ? 'page' : undefined}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        className="cursor-pointer rounded border-0 bg-blue-600 px-3 py-1.5 text-white"
        data-testid="topnav-signin"
      >
        Sign in
      </button>
    </header>
  );
}
