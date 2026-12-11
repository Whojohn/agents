#!/usr/bin/env python3
"""Evidence for download-bias note: fetch latest manifests of well-known dependents and record dependency/peerDependency ranges of target packages."""
import json, os, time, urllib.request, urllib.parse
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
OUT = f"{ROOT}/data/raw_api/dependents_probe.json"
# (dependent, [targets])
PROBE = {
 "next": ["styled-jsx","react","sass"], "@mui/material": ["@emotion/react","@emotion/styled","@base-ui/react","@mui/system","@popperjs/core"],
 "@mui/styled-engine": ["@emotion/react","@emotion/styled"], "@mui/system":["@emotion/react","@emotion/styled","@mui/styled-engine"],
 "cmdk": ["@radix-ui/react-dialog"], "vaul": ["@radix-ui/react-dialog"], "radix-ui": ["@radix-ui/react-dialog"],
 "react-hot-toast": ["goober"], "@chakra-ui/react": ["@emotion/react","@ark-ui/react"], "@ark-ui/react":[],
 "antd": ["@ant-design/cssinjs","@ant-design/icons","rc-dialog","@rc-component/dialog"], "@mantine/core": ["@floating-ui/react","react-textarea-autosize"],
 "@heroui/react": ["react-aria-components","@react-aria/utils"], "@nuxt/ui": ["reka-ui","@headlessui/vue","tailwindcss"], "shadcn-vue": ["reka-ui"],
 "@angular/material": ["@angular/core"], "vuetify":[], "primevue": ["@primeuix/themes","@primevue/core"], "element-plus": ["@element-plus/icons-vue","@ctrl/tinycolor"],
 "bootstrap": ["@popperjs/core"], "react-bootstrap": ["bootstrap","@restart/ui"], "@react-spectrum/button":["react-aria-components"],
 "@headlessui/react": ["@floating-ui/react"], "@kobalte/core": [], "shadcn-solid": [], "sass-loader": ["sass","sass-embedded"], "vite": ["sass","less","stylus"],
 "gulp-sass": ["sass"], "@vue/cli-service": ["sass"], "storybook": [], "@storybook/react-vite": [], "bootstrap-vue": ["bootstrap","jquery"],
 "datatables.net": ["jquery"], "select2": ["jquery"], "bootstrap@3": [], "jquery-ui": ["jquery"], "@fortawesome/fontawesome-free": [],
 "@docusaurus/core": ["react-router"], "@emotion/styled": ["@emotion/react"], "@mui/x-data-grid": ["@mui/material"], "@mui/lab": ["@mui/material"],
 "react-select": ["@emotion/react"], "@storybook/components": [], "vue-router": [], "@vitejs/plugin-react": [], "less-loader": ["less"], "stylus-loader":["stylus"],
 "@vanilla-extract/vite-plugin": ["@vanilla-extract/css"], "@vanilla-extract/recipes": [], "sprinkles": [],
 "react-native-web": [], "@tanstack/react-start": ["@tanstack/react-router"], "@remix-run/react": ["react-router"], "gatsby": ["react"],
}
def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent":"research-script"}), timeout=30) as r: return json.loads(r.read())
    except Exception as e: return {"error": str(e)}
res = {}
for dep, targets in PROBE.items():
    if "@" in dep[1:] : continue
    d = get(f"https://registry.npmjs.org/{urllib.parse.quote(dep, safe='@')}/latest"); time.sleep(0.3)
    if "error" in d: res[dep] = {"error": d["error"]}; continue
    row = {"version": d.get("version")}
    for k in ("dependencies","peerDependencies","optionalDependencies"):
        for t in targets:
            if t in (d.get(k) or {}): row[f"{k}:{t}"] = d[k][t]
    row["all_dependency_count"] = len(d.get("dependencies") or {})
    res[dep] = row
json.dump({"fetched_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "probe": res}, open(OUT,"w"), indent=1, ensure_ascii=False)
for k,v in res.items(): print(k, {a:b for a,b in v.items() if ":" in a} or v)
