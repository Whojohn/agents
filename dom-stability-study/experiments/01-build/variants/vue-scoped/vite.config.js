import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Default @vitejs/plugin-vue options (no features.componentIdGenerator override).
export default defineConfig({
  plugins: [vue()],
});
