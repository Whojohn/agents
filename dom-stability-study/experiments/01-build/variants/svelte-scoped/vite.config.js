import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Default @sveltejs/vite-plugin-svelte options (no compilerOptions.cssHash override).
export default defineConfig({
  plugins: [svelte()],
});
