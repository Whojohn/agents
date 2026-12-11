// Build-state patches, applied on top of the pristine B0 sources by scripts/apply-state.mjs.
// B1: unrelated component (Footer.svelte) style change. B2: navigation component (TopNav.svelte) style change.
// B3 (extra): non-visual, non-style edit of TopNav.svelte (a JS comment inside <script>).
export default {
  B1: [{ file: 'src/Footer.svelte', from: 'background-color: #f3f4f6;', to: 'background-color: #e5e7eb;' }],
  B2: [{ file: 'src/TopNav.svelte', from: 'background-color: #1f2937;', to: 'background-color: #111827;' }],
  B3: [{ file: 'src/TopNav.svelte', from: '<script>\n', to: '<script>\n  // primary navigation links\n' }],
};
