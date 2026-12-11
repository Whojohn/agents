import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// styled-components WITHOUT the babel/SWC plugin (plugin-react v6 has no babel by default).
export default defineConfig({
  plugins: [react()],
});
