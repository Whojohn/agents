# sites-A1 选站日志（react / next / preact / vue / jquery / @tanstack/react-start）
日期 2026-12-11，种子 20261211。官网均 check_site ok=true。统一口径补充：组件库/设计系统/库文档站一律 library_docs_site 剔除。

## react
- 候选来源：GitHub 搜索 `topic:react topic:website` 按 star 排序、homepage 非空（react.dev 无官方 showcase，awesome-react 无站点列表，facebook/react wiki 的 Sites-Using-React 不可访问；属优先级③，source_url 为各仓库页）。池构建时剔除：库/框架文档站(docusaurus, modern.js, planby, react-zmage, dvc.org)、react.dev 镜像、其他技术官网(phenomic→nextjs.org)、书/博客链接、自述为 template/教程 的仓库(personal-website-react, react-tailwindcss-portfolio, Agency-website, wibe-studio)。
- 候选池大小：31（data/candidates/react.csv，顺序文件 react.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://binari.dev -> eligible=yes 
  - draw 2 https://hidden-spire-69243.herokuapp.com -> eligible=no http_404;almost_empty_page
  - draw 3 https://www.glidesrc.com -> eligible=yes 

## next
- 候选来源：nextjs.org/showcase 页面初始可见的 8 项 + awesome-nextjs 的 Apps 小节（非 github/gitlab 链接，部分条目较旧）。Sonos 条目链接指向 Vercel 博客，用其主页。
- 候选池大小：24（data/candidates/next.csv，顺序文件 next.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://jobs.netflix.com -> eligible=yes 
  - draw 2 https://www.magicleap.com -> eligible=yes 

## preact
- 候选来源：preactjs.com/about/we-are-using 官方列表全部站点链接。
- 候选池大小：59（data/candidates/preact.csv，顺序文件 preact.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://www.bluehive.com -> eligible=yes 人工复核：脚本判 challenge_or_captcha，但页面为正常内容页（text_len=21026, links=191, 标题正常），仅含 reCAPTCHA iframe；覆盖为合格; final_url=https://bluehive.com/?zip=75201
  - draw 2 https://next.smashingmagazine.com -> eligible=yes 
  - draw 3 https://housing.com -> eligible=no http_406; checked after 2 selected, not used
  - draw 4 https://withhugo.com -> eligible=yes checked after 2 selected, not used

## vue
- 候选来源：awesome-vue 的 "Apps/Websites" 小节（剔除 github.com/chrome 商店/frontendmasters/gitlab.io 链接）。
- 候选池大小：139（data/candidates/vue.csv，顺序文件 vue.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://video.vice.com -> eligible=yes final_url=https://video.vice.com/en/
  - draw 2 https://vectr.com/new -> eligible=no login_wall
  - draw 3 https://esa.io -> eligible=yes 人工复核：脚本判 challenge_or_captcha，但页面为正常日文产品落地页（text_len=7876, links=53），仅含 reCAPTCHA iframe；覆盖为合格
  - draw 4 https://pngk.org -> eligible=no load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://pngk.org/; checked after 2 selected, not used
  - draw 5 https://27.ua -> eligible=yes checked after 2 selected, not used

## jquery
- 候选来源：jQuery 无官方 showcase / awesome 站点列表；用 GitHub 搜索 `topic:jquery topic:website` 与 `topic:jquery topic:webapp` 按 star 排序、homepage 非空（优先级③）。剔除：非站点链接(github/behance/marketplace/youtube)、自述 template 的仓库、jQuery 插件/库 demo(daisy.js, sections-slider, JQDE)。
- 候选池大小：39（data/candidates/jquery.csv，顺序文件 jquery.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://logit-app.net -> eligible=no load_error:page.goto: net::ERR_TUNNEL_CONNECTION_FAILED at https://logit-app.net/
  - draw 2 https://stocker.portfolio.salahineo.com -> eligible=no http_502;almost_empty_page
  - draw 3 https://minhaj-313.github.io/minhajfoods.github.io -> eligible=yes 
  - draw 4 https://pacman-e281c.firebaseapp.com -> eligible=yes 

## @tanstack/react-start
- 候选来源：tanstack.com/showcase 官方 showcase 页的 24 项，去掉 tanstack.com 自身（官网）后 23 项。
- 候选池大小：23（data/candidates/tanstack_react-start.csv，顺序文件 tanstack_react-start.order.csv）
- 按 draw 顺序检查：
  - draw 1 https://marmelab.com/react-admin -> eligible=no library_docs_site: marmelab.com/react-admin 是 react-admin 库的文档/官网（脚本 ok=true，人工复核按口径剔除）
  - draw 2 https://marmelab.com/atomic-crm -> eligible=no template_demo: marmelab.com/atomic-crm 是 marmelab 的开源 CRM 示例应用/模板介绍页（脚本 ok=true，人工复核剔除）
  - draw 3 https://userjot.com -> eligible=yes 
  - draw 4 https://t3.chat -> eligible=no http_429;challenge_or_captcha
  - draw 5 https://ventraip.com.au/website-builder -> eligible=yes final_url=https://ventraip.com.au/website-builder/?flow=rebrand&step=entry&instanceId=eAZKfKc1rFN5llJF8kG0nBlHPL3sTvPz&lightbox=true

## 其他说明
- logit-app.net / pngk.org：浏览器 ERR_TUNNEL_CONNECTION_FAILED，curl 同样 000，记为不可达。
- 因脚本循环在人工覆盖前自动停止，个别 draw 在收满 2 个之后又多检查了几个（标注 checked after 2 selected, not used），未被选用。
- 脚本 ok=true 但人工剔除：tanstack 的 marmelab/react-admin（library_docs_site）、marmelab/atomic-crm（示例应用/模板介绍页）。脚本 challenge 误判人工放行：preact bluehive.com、vue esa.io（均为正常内容页，仅有 reCAPTCHA iframe）。
- jquery 池质量偏低（多为个人/小型项目），因无官方案例来源。
- ventraip.com.au/website-builder 访问后被重定向到带 flow/instanceId 查询串的 URL，sites_A1.csv 使用规范化 URL。
