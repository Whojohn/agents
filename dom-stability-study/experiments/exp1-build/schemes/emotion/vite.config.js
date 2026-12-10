import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Emotion css prop via jsxImportSource; no @emotion/babel-plugin.
export default defineConfig({ plugins: [react({ jsxImportSource: '@emotion/react' })] });
