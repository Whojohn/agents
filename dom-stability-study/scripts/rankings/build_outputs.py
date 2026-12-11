#!/usr/bin/env python3
"""Stage 3: assemble data/rankings.csv and data/rankings_all.csv from raw_api caches."""
import csv, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import *
ADD_REASON = {
 "goober": "npm search keywords:css-in-js lists it; real CSS-in-JS runtime (1kB styled-components alternative); downloads 87M mostly via react-hot-toast dependency",
 "stylus": "CSS preprocessor of the same class as sass/less (user list already has both); 15.8M downloads exceed unocss/panda/stylex",
 "@base-ui/react": "Successor of @mui/base and @base-ui-components/react; headless component library from the MUI team; found via npm search keywords:react-component; 137M downloads",
 "react-aria-components": "Adobe headless component library (also the foundation of HeroUI); found by checking known omissions; 38.9M",
 "@kobalte/core": "SolidJS headless UI library; found via GitHub/npm search for headless libs; 29.9M",
 "@headlessui/vue": "Vue port of Headless UI (sibling of user's @headlessui/react, different DOM output); 15.2M",
 "reka-ui": "Vue headless primitives (ex radix-vue), base of shadcn-vue and @nuxt/ui; in task's omission list; 14.8M",
}
ADD_REASON["@tanstack/react-start"] = "main-agent decision: full-stack meta-framework (Router is the routing lib); 67.0M downloads"
DEFAULT_ADD = "checked as possible omission (task list / npm search / GitHub topic search)"
def stars(repo):
    if not repo: return "NA", "NA", "no GitHub repository in npm registry"
    f = f"{RAW}/github/{repo.replace('/', '__')}.json"
    if not os.path.exists(f): return "NA", "NA", "not looked up (excluded or out of top-25)"
    d = json.load(open(f)); return d["stars"], d["source"], (f"matched {d['matched_full_name']}" if d.get("matched_full_name") else "")
HDR = "category,rank,package,downloads_last_month,dl_start,dl_end,github_repo,stars,star_source,npm_latest_version,last_publish,deprecated,added_by_agent,add_reason,notes,fetched_at_utc".split(",")
def mk(x):
    st, src, extra = stars(x["repo"])
    if src == "github-search-api": src = "GitHub search API (stargazers_count)"
    elif src == "ungh.cc": src = "ungh.cc (3rd-party mirror)"
    notes = []
    n = NOTES.get(x["package"]); 
    if n: notes.append(n)
    if x["repo"] and st != "NA" and x["package"] in ("@radix-ui/react-dialog","@mui/material","@emotion/react","@angular/core","tailwindcss","@sveltejs/kit","nuxt","react-aria-components","@headlessui/react","@headlessui/vue","@mantine/core","@chakra-ui/react","vuetify","primevue","quasar","@vanilla-extract/css","@base-ui/react","styled-jsx","@arco-design/web-react","tdesign-vue-next"):
        pass
    if x["repo"] and x["package"] not in ("react","next","preact","jquery","goober","lit","svelte","astro","solid-js","vue","sass","less","bootstrap","stylus","styled-components","antd","element-plus","layui","naive-ui","vant","reka-ui","@kobalte/core","@heroui/react","react-bootstrap"):
        notes.append("stars are for the whole repository (monorepo)")
    if extra and "matched" not in extra: notes.append(extra)
    if x["repo"] is None: notes.append("no repository field")
    ab = "yes" if x["origin"] == "agent" else "no"
    ar = (ADD_REASON.get(x["package"], DEFAULT_ADD)) if ab == "yes" else ""
    return {"category": x["category"], "rank": x["rank"], "package": x["package"], "downloads_last_month": x["dl"] if x["dl"] is not None else "NA",
            "dl_start": x["dl_start"], "dl_end": x["dl_end"], "github_repo": x["repo"] or "NA", "stars": st, "star_source": src if st != "NA" else "NA",
            "npm_latest_version": x["ver"], "last_publish": x["last_publish"], "deprecated": x["deprecated"], "added_by_agent": ab, "add_reason": ar,
            "notes": " | ".join(notes), "fetched_at_utc": x["fetched"], "status": x["status"]}
rows = build()
out = [mk(x) for x in rows]
order = {"top10": 0, "not_top10": 1}
out.sort(key=lambda r: (r["category"], order.get(r["status"], 2), r["rank"] if r["rank"] != "" else 999, r["package"]))
with open(f"{ROOT}/data/rankings_all.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, HDR + ["status"]); w.writeheader(); w.writerows(out)
with open(f"{ROOT}/data/rankings.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, HDR, extrasaction="ignore"); w.writeheader(); w.writerows([r for r in out if r["status"] == "top10"] + [dict(r, notes=("boundary (rank 11, not in top 10; main-agent boundary group) | " + r["notes"])) for r in out if r["rank"] == 11 and r["status"] == "not_top10"])
for r in out:
    if r["status"] == "top10" or r["rank"] == 11: print(r["category"], r["rank"], r["package"], r["downloads_last_month"], r["stars"], r["star_source"][:12], r["github_repo"])
