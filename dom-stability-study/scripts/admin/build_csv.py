import json,csv,datetime,io
S='/tmp/claude-0/s/470513379645/scratchpad/s/cands.json'
d=json.load(open(S))
FETCHED='2026-12-11T02:54:49Z'
# name -> (demo_url, claimed_stack, status, reject_reason, notes)
T={
'PanJiaChen/vue-element-admin':('https://panjiachen.github.io/vue-element-admin/','vue2+element-ui','ok','','登录页预填 admin/111111(页面写明 admin/any、editor/any)，pre_steps 实测进入 #/dashboard；页面含 Carbon 广告'),
'ColorlibHQ/AdminLTE':('https://adminlte.io/themes/v4/','bootstrap5+vanilla-js(AdminLTE4)','ok','','无需登录；v3 demo https://adminlte.io/themes/v3/ 也可用(jquery+bootstrap4)，仓库当前为 v4'),
'tabler/tabler':('https://preview.tabler.io/','bootstrap5+vanilla-js','ok','','无需登录；页面有促销横幅'),
'YunaiV/ruoyi-vue-pro':('http://dashboard-vue3.yudao.iocoder.cn','vue3+element-plus (full-stack java system)','rejected','README demo(dashboard-vue3.yudao.iocoder.cn)登录页预填 admin/admin123，但点登录后要求扫码关注公众号获取验证(需真实账号/微信)，剔除','首轮误测了旧域名 dashboard-vue3.iocoder.cn(跳博客)，复核后改用 README 的 yudao 域名'),
'ant-design/ant-design-pro':('https://preview.pro.ant.design/','react+antd(umi/max)','ok','','无需登录，自动落到 /dashboard/analysis'),
'refinedev/refine':('https://example.admin.refine.dev/','react+antd (framework, Finefoods example)','ok','','框架官方示例应用(口径：框架自带官方 demo 算 admin 模板)；无需登录直接落到 Dashboard；页面内 Google Maps 因 BillingNotEnabled 报错，不影响菜单/导航'),
'vbenjs/vue-vben-admin':('https://ele.vben.pro/','vue3+shadcn/element-plus/antdv','rejected','登录页含滑块验证码(请按住滑块拖动)，账号虽预填但无法不绕过验证码进入；www.vben.pro 仅停在 loading/登录；antdv.vben.pro 本环境隧道失败','按规则不绕过验证码'),
'filamentphp/filament':('https://demo.filamentphp.com/login','php+laravel+livewire+alpine+tailwind (framework)','ok','','框架(与 react-admin 同类)；登录页预填 admin@filamentphp.com 与公开 demo 密码，pre_steps 实测进入 /(Welcome)'),
'marmelab/react-admin':('https://marmelab.com/react-admin-demo/','react+mui (framework)','ok','','框架；官方 e-commerce demo，登录页 Hint: demo / demo(未预填)，pre_steps 填写后实测进入 #/ 仪表盘'),
'akveo/ngx-admin':('https://demo.akveo.com/ngx-admin/themes','angular15+nebular','ok','','demo 不需账号，但入口是主题选择页(直链 /pages/dashboard 服务器返回404再被SPA重定向到 /themes)；pre_steps 点击 Light 主题卡片进入 /pages/dashboard?theme=default'),
'flipped-aurora/gin-vue-admin':('http://demo.gin-vue-admin.com/','vue3+element-plus+gin (full-stack)','rejected','登录页需图片验证码(请输入验证码)',''),
'elunez/eladmin':('https://eladmin.vip/demo','vue+element-ui+springboot (full-stack)','rejected','登录页需图片验证码',''),
'ColorlibHQ/gentelella':('https://preview.colorlib.com/theme/gentelella/production/index.html','vanilla-js+scss+vite (2026 redesign v4)','ok','','无需登录；仓库 homepage 是营销页，demo 入口取 Live preview 的 production/index.html'),
'pure-admin/vue-pure-admin':('https://pure-admin.github.io/vue-pure-admin/','vue3+element-plus+tailwind','rejected','登录页含验证码输入框(验证码，预填 admin/admin123 但验证码为空)',''),
'PanJiaChen/vue-admin-template':('https://panjiachen.github.io/vue-admin-template/','vue2+element-ui','ok','','与 vue-element-admin 同作者同系列；登录页预填 admin/111111(页面写明 admin/any)，pre_steps 实测进入 #/dashboard；含 Carbon 广告'),
'YunaiV/yudao-cloud':('http://dashboard-vue3.yudao.iocoder.cn','java spring cloud + vue (full-stack)','rejected','README 的 demo(dashboard-vue3.yudao.iocoder.cn / dashboard.yudao.iocoder.cn)实测：vue3 版预填 admin/admin123，但点登录后要求扫码关注公众号获取验证；dashboard 版为账号密码/短信验证码登录且无预填，均需真实账号/验证','已单独实测'),
'lin-xin/vue-manage-system':('https://lin-xin.github.io/example/vue-manage-system/','vue3+element-plus','ok_not_selected','','demo 可用(无需登录)，但补测 refine 后排在第10名之外，未入选'),
}
# lower-ranked templates (not tested: 10 already collected)
LOWER=['zxwk1998/vue-admin-better','satnaing/shadcn-admin','iview/iview-admin','soybeanjs/soybean-admin','bailicangdu/vue2-manage','go-admin-team/go-admin','macrozheng/mall-admin-web','d2-projects/d2-admin','coreui/coreui-free-bootstrap-admin-template','akveo/blur-admin','z-song/laravel-admin','keen/dashboards','epicmaxco/vuestic-admin','vueComponent/ant-design-vue-pro','StartBootstrap/startbootstrap-sb-admin-2','zuiidea/antd-admin','activeadmin/activeadmin','GoAdminGroup/go-admin','SoftwareBrothers/adminjs','hs-web/hsweb-framework','HalseySpicy/Geeker-Admin','railsadminteam/rails_admin','Kiranism/next-shadcn-dashboard-starter','un-pany/v3-admin-vite','yangzongzhuan/RuoYi-Vue3','yezihaohao/react-admin','taylorchen709/vue-admin','Daymychen/art-design-pro','thoughtbot/administrate','pallets-eco/flask-admin','jekip/naive-ui-admin','Armour/vue-typescript-admin-template','devias-io/material-kit-react','duxianwei520/react','coreui/coreui-free-react-admin-template','zhongshaofa/layuimini','puikinsh/Adminator-admin-dashboard','buqiyuan/vue3-antdv-admin','zclzone/vue-naive-admin','coreui/coreui-free-vue-admin-template','arhamkhnz/next-shadcn-admin-dashboard','yangzongzhuan/RuoYi-Vue','StartBootstrap/startbootstrap-sb-admin','zuramai/mazer','lotusding/slash-admin','themesberg/flowbite-admin-dashboard','TailAdmin/free-nextjs-admin-dashboard','horizon-ui/horizon-ui-chakra','youlaitech/vue3-element-admin','cruip/tailwind-dashboard-template','stisla/stisla','kailong321200875/vue-element-plus-admin','iczer/vue-antd-admin','fantastic-admin/basic','Laravel-Backpack/CRUD','EasyCorp/EasyAdminBundle','unfoldadmin/django-unfold','smithyhq/sqladmin','themesberg/volt-bootstrap-5-dashboard','minimal-ui-kit/material-kit-react','modularcode/modular-admin-html','bopoda/ace','0wczar/airframe-react','marmelab/ng-admin','newbee-ltd/vue3-admin','RainManGO/vue3-composition-admin','PanJiaChen/electron-vue-admin','herozhou/vue-framework-wz','wdlhao/vue2-element-touzi-admin','dromara/RuoYi-Vue-Plus','LyricTian/gin-admin','puikinsh/Bootstrap-Admin-Template','ArgoZhang/BootstrapAdmin','misterGF/CoPilot','mgbq/nx-admin','usmanhalalit/charisma','cool-team-official/cool-admin-midway','newpanjing/simpleui','sshwsfc/xadmin','fastapi-admin/fastapi-admin','orchidsoftware/platform','logamee/lin-cms-vue','vue-bulma/vue-admin']
rows=[]
pool=[]
for n,v in sorted(d.items(),key=lambda x:-x[1]['stars']):
    if v['stars']<2500: continue
    if n in T: pool.append(n)
    elif n in LOWER: pool.append(n)
rank={n:i+1 for i,n in enumerate(pool)}
for n,v in sorted(d.items(),key=lambda x:-x[1]['stars']):
    if v['stars']<2500: continue
    if n in T:
        u,st,s,rr,nt=T[n]
    elif n in LOWER:
        u,st,s,rr,nt=(v['homepage'] or ''),'', 'not_tested','已凑满10个合格样本，未验证',''
    else:
        u,st,s,rr,nt=(v['homepage'] or ''),'', 'excluded','非后台模板/管理界面模板(监控、BI、低代码平台、电商系统、CMS、库、应用、与admin无关等)',(v['desc'] or '')[:80]
    nt=(f'pool_rank={rank[n]}; ' if n in rank else '')+nt
    rows.append([n,v['stars'],FETCHED,u,st,s,rr,nt])
with open('/home/user/agents/dom-stability-study/data/candidates/ADMIN.csv','w',newline='',encoding='utf-8') as f:
    w=csv.writer(f); w.writerow('full_name,stars,stars_fetched_at_utc,demo_url,claimed_stack,demo_status,reject_reason,notes'.split(',')); w.writerows(rows)
# sites
PRE={
'PanJiaChen/vue-element-admin':'{"type":"click","selector":".login-container button.el-button--primary:not(.thirdparty-button)","note":"账号已预填 admin/111111"}',
'filamentphp/filament':'{"type":"click","selector":"button[type=submit]","note":"账号已预填 admin@filamentphp.com/公开demo密码"}',
'marmelab/react-admin':'{"type":"fill_and_click","fills":[["input[name=username]","demo"],["input[name=password]","demo"]],"selector":"button[type=submit]","note":"登录页 Hint: demo / demo"}',
'akveo/ngx-admin':'{"type":"click","selector":"nb-card:nth-of-type(3)","note":"主题选择页，点 Light 主题进入 dashboard，无账号"}',
'PanJiaChen/vue-admin-template':'{"type":"click","selector":"button.el-button--primary","note":"账号已预填 admin/111111"}',
}
sid={'PanJiaChen/vue-element-admin':'vue-element-admin','ColorlibHQ/AdminLTE':'adminlte','tabler/tabler':'tabler','ant-design/ant-design-pro':'ant-design-pro','refinedev/refine':'refine','filamentphp/filament':'filament','marmelab/react-admin':'react-admin','akveo/ngx-admin':'ngx-admin','ColorlibHQ/gentelella':'gentelella','PanJiaChen/vue-admin-template':'vue-admin-template','refinedev/refine':'refine'}
land={'PanJiaChen/vue-element-admin':'登录后落地 https://panjiachen.github.io/vue-element-admin/#/dashboard','filamentphp/filament':'登录后落地 https://demo.filamentphp.com/','marmelab/react-admin':'登录后落地 #/ (Posters Galore 仪表盘)','akveo/ngx-admin':'点击后落地 /pages/dashboard?theme=default','PanJiaChen/vue-admin-template':'登录后落地 #/dashboard'}
with open('/home/user/agents/dom-stability-study/data/sites_admin.csv','w',newline='',encoding='utf-8') as f:
    w=csv.writer(f); w.writerow('site_id,url,group,expected_tech,role,source,sampling,candidate_pool_size,pre_steps,notes'.split(','))
    for n,i in sid.items():
        u,st,s,rr,nt=T[n]
        w.writerow([f'ADM-{i}',u,'ADMIN',st,'admin',f'https://github.com/{n}',f'top-stars(rank={rank[n]})',len(pool),PRE.get(n,''),'; '.join(x for x in [f'stars={d[n]["stars"]}',land.get(n,''),nt] if x)])
print(len(rows),len(pool)); print({n:rank[n] for n in sid}); print({k:rank.get(k) for k in ['PanJiaChen/vue-element-admin','ant-design/ant-design-pro','vbenjs/vue-vben-admin','ColorlibHQ/AdminLTE','zhongshaofa/layuimini']})
