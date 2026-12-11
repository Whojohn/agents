// Build-state patches, applied on top of the pristine B0 sources by scripts/apply-state.mjs.
// B1: unrelated component (Footer) style change. B2: navigation component (TopNav) style change.
// B3 (extra): insert a NEW emotion styled component definition before TopNav's styled definitions
//             (not rendered; DOM structure unchanged) to test definition-order sensitivity.
export default {
  B1: [{ file: 'src/Footer.jsx', from: 'background-color: #f3f4f6;', to: 'background-color: #e5e7eb;' }],
  B2: [{ file: 'src/TopNav.jsx', from: 'background-color: #1f2937;', to: 'background-color: #111827;' }],
  B3: [{
    file: 'src/TopNav.jsx',
    from: '/* @@B3-INSERT@@ */',
    to: "/* @@B3-INSERT@@ */\nexport const Badge = styled.span`\n  padding: 2px 6px;\n  border-radius: 9999px;\n  background-color: #fde68a;\n`;",
  }],
};
