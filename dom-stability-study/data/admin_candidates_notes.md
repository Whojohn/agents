# Admin template candidate selection (2026-12-10)

## Stars
Obtained from GitHub Search API (`/search/repositories`, sort=stars, per_page=100) on 2026-12-10; union of 12 queries deduped and sorted by stargazers_count. `rank_by_stars` is the rank in that union (including non-admin noise). Raw responses: `data/admin_check/search_1..12.json`.

## Queries
1 "admin template"; 2 "admin dashboard"; 3 "admin panel" (first attempt returned 502, re-run OK); 4 "vue admin"; 5 "react admin"; 6 "angular admin"; 7 "后台管理"; 8 "admin stars:>10000"; 9 topic:admin-template; 10 topic:admin-dashboard; 11 topic:vue-admin; 12 topic:react-admin. topic: and stars: qualifiers worked.

## Method
Demo URL from repo homepage / README (raw.githubusercontent.com works; ungh not needed). Playwright Chromium 1440x900, goto + networkidle (max 30s) + 2s, screenshots in `data/admin_check/<slug>.png`; login flows in `*_afterlogin.png`. Stack from package.json (raw.githubusercontent.com).

## Result
10 usable demos reached in star order (rows with status=rejected list skipped repos in that range; only repos examined are listed, not every non-admin hit). Preferred deep links: ant-design-pro, vue-manage-system; no-login: AdminLTE, tabler, gentelella, shadcn-admin; prefilled login click: vue-element-admin, vue-admin-template; typed public creds: react-admin; theme picker click: ngx-admin.

## Problems / caveats
- Search "admin panel" 502 once; retried.
- vue-element-admin / vue-admin-template pages carry Carbon ad overlays (DOM noise).
- AdminLTE demo is v3 (jQuery/BS4), while repo master is v4.
- ngx-admin: demo.akveo.com deep link 404s; must click a theme at /ngx-admin/themes. Screenshot ngx-admin_afterclick.png.
- Screenshots with suffix -dl are deep-link probes (some redirected to login); extra files (e.g. gentelella-prod/-cdn, vue-admin-better) are probes.
- Not verified for rejected rows beyond the first landing; refine/ruoyi-vue-pro not opened for a demo.
- Package.json UI-lib fields for AdminLTE/tabler/gentelella/react-admin inferred from README/known stack when not in dependencies.
