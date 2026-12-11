import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// CSS Modules with a custom string generateScopedName (postcss-modules -> generic-names).
export default defineConfig({
  plugins: [react()],
  css: {
    modules: {
      generateScopedName: '[name]__[local]___[hash:base64:5]',
    },
  },
});
