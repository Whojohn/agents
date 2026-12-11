// Build-state patches, applied on top of the pristine B0 sources by scripts/apply-state.mjs.
// B1: unrelated component (Footer.vue) style change. B2: navigation component (TopNav.vue) style change.
// B3 (extra): non-visual, non-style edit of TopNav.vue (a JS comment inside <script setup>).
export default {
  B1: [{ file: 'src/Footer.vue', from: 'background-color: #f3f4f6;', to: 'background-color: #e5e7eb;' }],
  B2: [{ file: 'src/TopNav.vue', from: 'background-color: #1f2937;', to: 'background-color: #111827;' }],
  B3: [{ file: 'src/TopNav.vue', from: '<script setup>\n', to: '<script setup>\n// primary navigation links\n' }],
};
