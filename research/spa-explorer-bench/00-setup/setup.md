# Phase 0 setup (2026-12-04)

## Git
- Branch: claude/peaceful-volta-5r6k1p (already checked out; `git fetch origin claude/peaceful-volta-5r6k1p` -> "couldn't find remote ref", so local branch kept). No commit/push.
- Dirs: research/spa-explorer-bench/{00-setup,01-katana-crawlergo,02-agent-browser-layers,03-browser-frameworks,04-crawler-candidates}

## Target (port 9530)
Commands (per spec step 1): mkdir -p ~/bench/www; git clone --depth 1 -b gh-pages https://github.com/PanJiaChen/vue-element-admin.git ~/bench/www/vue-element-admin; (cd ~/bench/www && nohup python3 -m http.server 9530 --bind 127.0.0.1 > ../target.log 2>&1 &)
- `curl http://127.0.0.1:9530/vue-element-admin/` -> 200, HTML starts `<!DOCTYPE html>...<title>Vu...` OK.
- Restart: `pkill -f "http.server 9530"; cd ~/bench/www && nohup python3 -m http.server 9530 --bind 127.0.0.1 > ../target.log 2>&1 &`
- Files: ~/bench/gt.json, ~/bench/score.py (verbatim from spec), ~/bench/selftest/{all55.txt,root.txt}

## Score self-test
- all55.txt (55 URLs `http://127.0.0.1:9530/vue-element-admin/#<route>`, edit route -> /example/edit/1): all 55/55, menu_visible 49/49, nested 5/5, missed [].
- root.txt (only base URL): all 0/55, menu 0/49, nested 0/5 (unique_routes_found 1, i.e. "/").

## Inventory
| item | result |
|---|---|
| go | go1.24.7 linux/amd64 (GOPROXY=https://proxy.golang.org,direct; GOTOOLCHAIN=auto). Note katana needs go 1.27.4 per spec -> toolchain auto-download needed |
| docker | CLI 29.9.3; daemon NOT running (no /var/run/docker.sock); /usr/bin/dockerd exists, running as root (not tried to start) |
| chrome | `google-chrome` on PATH: Google Chrome for Testing 158.0.8127.88; /opt/pw-browsers/chromium-1243/chrome-linux64/chrome same version 158.0.8127.88; also /opt/pw-browsers/chromium_headless_shell-1243, headless_shell_as_downloaded, ffmpeg-1011. No `chromium`/`chromium-browser` command |
| node/npm | v22.23.5 / 10.9.9 |
| python | 3.13.18, pip 24.0 (no venv checked) |
| playwright node | 1.63.0 global (/opt/node-tools/node_modules/playwright) |
| playwright python | not installed (ModuleNotFoundError) |
| nproc / mem / disk | 4 / 15Gi (14Gi free) / 252G total, 60G avail |
| git | 2.43.0 |

## Network probes (timeout 10s, HEAD/GET via agent proxy)
| target | result |
|---|---|
| proxy.golang.org (module list) | 200 |
| sum.golang.org/latest | 200 |
| dl.google.com/go/go1.27.4.linux-amd64.tar.gz | 200 (HEAD) |
| proxy.golang.org golang.org/toolchain zip go1.27.4 | 302 (redirect, reachable) |
| `GOPROXY=https://proxy.golang.org go list -m github.com/projectdiscovery/katana@latest` | `github.com/projectdiscovery/katana v1.9.0` |
| github.com/projectdiscovery/katana/releases/latest | 403 |
| api.github.com/repos/projectdiscovery/katana/releases/latest | 403 |
| github.com/.../releases/download/v1.1.0/katana_1.1.0_linux_amd64.zip (-L) | 200, redirected to release-assets.githubusercontent.com (works; so asset download OK, only the /releases/latest page is 403) |
| registry-1.docker.io/v2/ | 401 (reachable, auth needed) |
| auth.docker.io/token | 200 |
| hub.docker.com | 200 |
| pypi.org | 200 |
| registry.npmjs.org | 200 |
| api.anthropic.com | 404 on / ; 401 on /v1/models (reachable) |
| api.openai.com | 421 on / ; 401 on /v1/models (reachable) |
| generativelanguage.googleapis.com | 404 on / ; 403 on /v1beta/models (reachable) |

The 403 on github.com/releases/latest body (verbatim start): `{"message":"GitHub access to this repository is not enabled for this session. If this session has an add_repo tool ... use it to request access to the repository you need, then retry..."}`. No [agent-proxy] lines were emitted (commands did not fail). It is a per-repo GitHub policy: add_repo for projectdiscovery/katana would likely open it; release-asset downloads by direct URL worked anyway.
No TLS failures encountered.

## LLM keys (names only)
Matching env names for *API_KEY/OPENAI/ANTHROPIC/AZURE/GEMINI/GOOGLE/DEEPSEEK/OPENROUTER: only `ANTHROPIC_BASE_URL` (not a key). No API key variables present -> LLM-driven tools cannot be run unless a key is provided.
