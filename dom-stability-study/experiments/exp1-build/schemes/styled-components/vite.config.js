import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// styled-components used WITHOUT the babel/SWC plugin (plain Vite + plugin-react defaults).
export default defineConfig({ plugins: [react()] });
