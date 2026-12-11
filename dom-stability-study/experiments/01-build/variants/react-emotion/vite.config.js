import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// @emotion/styled API (same component code as the styled-components variant),
// WITHOUT @emotion/babel-plugin (plugin-react v6 has no babel by default).
export default defineConfig({
  plugins: [react()],
});
