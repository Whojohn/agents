import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
// styled-components WITH babel-plugin-styled-components (default options: displayName + ssr/fileName-based componentId).
export default defineConfig({ plugins: [react(), babel({ plugins: ['babel-plugin-styled-components'] })] });
