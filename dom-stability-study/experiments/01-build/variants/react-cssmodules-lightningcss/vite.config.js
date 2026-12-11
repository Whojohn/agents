import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// CSS Modules handled by Lightning CSS instead of postcss-modules (css.transformer = 'lightningcss',
// default lightningcss cssModules options, i.e. default pattern).
export default defineConfig({
  plugins: [react()],
  css: {
    transformer: 'lightningcss',
  },
});
