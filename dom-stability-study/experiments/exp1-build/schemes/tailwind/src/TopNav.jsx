export default function TopNav() {
  return (
    <header className="flex items-center gap-6 px-6 py-3 bg-gray-800 text-white">
      <span className="font-bold text-xl">Acme</span>
      <nav className="flex gap-4">
        <a className="text-white no-underline border-b-2 border-blue-400" href="#home">Home</a>
        <a className="text-gray-300 no-underline" href="#products">Products</a>
        <a className="text-gray-300 no-underline" href="#pricing">Pricing</a>
        <a className="text-gray-300 no-underline" href="#about">About</a>
      </nav>
    </header>
  );
}
