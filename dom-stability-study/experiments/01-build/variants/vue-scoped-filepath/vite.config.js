import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Same as vue-scoped, but the scoped id ignores the SFC source in production too.
export default defineConfig({
  plugins: [vue({ features: { componentIdGenerator: 'filepath' } })],
});
