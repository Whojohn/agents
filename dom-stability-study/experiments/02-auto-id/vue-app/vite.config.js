import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
export default defineConfig({
  plugins:[vue()],
  define:{__PRE__:JSON.stringify(process.env.PRE==='1')},
  build:{outDir:process.env.OUT||'dist-base',emptyOutDir:true,rollupOptions:{input:{element:'element.html'}}},
});
