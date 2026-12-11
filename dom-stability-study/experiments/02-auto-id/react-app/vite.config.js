import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
const libs=['useid','mui','radix','antd','headless'];
export default defineConfig({
  plugins:[react()],
  define:{__PRE__:JSON.stringify(process.env.PRE==='1')},
  build:{outDir:process.env.OUT||'dist-base',emptyOutDir:true,
    rollupOptions:{input:Object.fromEntries(libs.map(l=>[l,`${l}.html`]))}},
});
