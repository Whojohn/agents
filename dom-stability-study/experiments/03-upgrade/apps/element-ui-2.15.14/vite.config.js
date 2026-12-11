import vue2 from '@vitejs/plugin-vue2'
export default { plugins:[vue2()], resolve:{alias:{vue:'vue/dist/vue.esm.js'}}, build:{minify:true} }
