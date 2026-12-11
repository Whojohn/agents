// Build-state patches, applied on top of the pristine B0 sources by scripts/apply-state.mjs.
// In Tailwind, "changing a component's style" == changing its utility class tokens in markup.
// B1: unrelated component (Footer) background bg-gray-100 -> bg-gray-200.
// B2: navigation component (TopNav header) background bg-gray-800 -> bg-gray-900.
// B3 (extra): non-visual edit of TopNav.jsx (a JS comment line at the top).
export default {
  B1: [{ file: 'src/Footer.jsx', from: 'bg-gray-100 px-4 py-3', to: 'bg-gray-200 px-4 py-3' }],
  B2: [{ file: 'src/TopNav.jsx', from: 'gap-6 bg-gray-800 px-4', to: 'gap-6 bg-gray-900 px-4' }],
  B3: [{ file: 'src/TopNav.jsx', from: 'const links = [', to: '// primary navigation links\nconst links = [' }],
};
