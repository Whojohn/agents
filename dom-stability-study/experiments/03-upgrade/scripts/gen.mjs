// 生成各版本的 Vite 项目（apps/<lib>-<ver>/）
import fs from 'fs'; import path from 'path'
const root = path.resolve(import.meta.dirname, '..')
const R = '18.3.1'
const P = [
  { id:'antd-4.24.16', fam:'antd', kind:'react', deps:{antd:'4.24.16', react:R,'react-dom':R,'@ant-design/icons':'4.8.3'} },
  { id:'antd-5.29.3',  fam:'antd', kind:'react', deps:{antd:'5.29.3', react:R,'react-dom':R,'@ant-design/icons':'5.6.1'} },
  { id:'antd-6.7.3',   fam:'antd', kind:'react', deps:{antd:'6.7.3', react:R,'react-dom':R,'@ant-design/icons':'6.3.4'} },
  { id:'mui-5.18.0',   fam:'mui', kind:'react', deps:{'@mui/material':'5.18.0','@emotion/react':'11.14.0','@emotion/styled':'11.14.1',react:R,'react-dom':R} },
  { id:'mui-6.5.0',    fam:'mui', kind:'react', deps:{'@mui/material':'6.5.0','@emotion/react':'11.14.0','@emotion/styled':'11.14.1',react:R,'react-dom':R} },
  { id:'mui-7.3.11',   fam:'mui', kind:'react', deps:{'@mui/material':'7.3.11','@emotion/react':'11.14.0','@emotion/styled':'11.14.1',react:R,'react-dom':R} },
  { id:'mui-9.6.0',    fam:'mui', kind:'react', deps:{'@mui/material':'9.6.0','@emotion/react':'11.14.0','@emotion/styled':'11.14.1',react:R,'react-dom':R} },
  { id:'element-ui-2.15.14', fam:'element-ui', kind:'vue2', deps:{'element-ui':'2.15.14', vue:'2.7.16'} },
  { id:'element-plus-2.14.9', fam:'element-plus', kind:'vue3', deps:{'element-plus':'2.14.9', '@element-plus/icons-vue':'2.3.2', vue:'3.5.13'} },
]
for (const p of P) {
  const d = path.join(root,'apps',p.id); fs.mkdirSync(path.join(d,'src'),{recursive:true})
  const dev = { vite:'5.4.11' }
  let plugin, imp
  if (p.kind==='react'){ dev['@vitejs/plugin-react']='4.3.4'; imp="import react from '@vitejs/plugin-react'"; plugin='react()' }
  if (p.kind==='vue2'){ dev['@vitejs/plugin-vue2']='2.3.4'; imp="import vue2 from '@vitejs/plugin-vue2'"; plugin='vue2()' }
  if (p.kind==='vue3'){ dev['@vitejs/plugin-vue']='5.2.1'; imp="import vue from '@vitejs/plugin-vue'"; plugin='vue()' }
  fs.writeFileSync(path.join(d,'package.json'), JSON.stringify({name:p.id.replace(/[.]/g,'-'),private:true,type:'module',dependencies:p.deps,devDependencies:dev},null,2))
  const alias = p.kind==='vue3' ? "resolve:{alias:{vue:'vue/dist/vue.esm-bundler.js'}}," : p.kind==='vue2' ? "resolve:{alias:{vue:'vue/dist/vue.esm.js'}}," : ''
  fs.writeFileSync(path.join(d,'vite.config.js'), `${imp}\nexport default { plugins:[${plugin}], ${alias} build:{minify:true} }\n`)
  fs.writeFileSync(path.join(d,'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${p.id}</title></head><body><div id="root">${p.kind==='vue2'?'<div id="mount"></div>':''}</div><script type="module" src="/src/main.${p.kind==='react'?'jsx':'js'}"></script></body></html>\n`)
  const sf = p.kind==='react'?'main.jsx':'main.js'
  let code=fs.readFileSync(path.join(root,'src',p.fam,sf),'utf8'); if(p.id.startsWith('antd-4')) code=code.replace('antd/dist/reset.css','antd/dist/antd.css'); fs.writeFileSync(path.join(d,'src',sf),code)
}
fs.writeFileSync(path.join(root,'apps','projects.json'), JSON.stringify(P,null,1))
