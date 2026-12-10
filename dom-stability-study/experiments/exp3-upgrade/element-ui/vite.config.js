import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue2';
// @vitejs/plugin-vue2 2.3.4 supports vite <=7, hence vite 7 here (vite 8 elsewhere).
export default defineConfig({ plugins: [vue()] });
