// Build-state patches, applied on top of the pristine B0 sources by scripts/apply-state.mjs.
// B1: unrelated component (Footer) style change. B2: navigation component (TopNav) style change.
// B3 (extra): non-visual edit of the nav component's style file (a CSS comment line inserted at the top).
export default {
  B1: [{ file: 'src/Footer.module.css', from: 'background-color: #f3f4f6;', to: 'background-color: #e5e7eb;' }],
  B2: [{ file: 'src/TopNav.module.css', from: 'background-color: #1f2937;', to: 'background-color: #111827;' }],
  B3: [{ file: 'src/TopNav.module.css', from: '.topnav {', to: '/* top navigation */\n.topnav {' }],
};
