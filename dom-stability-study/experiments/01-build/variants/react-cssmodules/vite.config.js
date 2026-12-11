import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Default CSS Modules config (css.transformer default, no generateScopedName).
export default defineConfig({
  plugins: [react()],
});
