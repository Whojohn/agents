import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// No css.modules options: Vite defaults are measured on purpose.
export default defineConfig({ plugins: [react()] });
