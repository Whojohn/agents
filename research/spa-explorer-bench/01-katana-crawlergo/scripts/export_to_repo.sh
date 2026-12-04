#!/usr/bin/env bash
# Copy compact artifacts (each file < 1MB) from ~/bench/runs/A into the repo folder.
set -eu
SRC="$HOME/bench/runs/A"
DST=/home/user/agents/research/spa-explorer-bench/01-katana-crawlergo
mkdir -p "$DST/install" "$DST/runs" "$DST/diag" "$DST/scripts"
strip() { sed 's/\x1b\[[0-9;]*m//g'; }
# install logs / help output
for f in install_katana_m1.log install_crawlergo.log build_crawlergo.log katana_help.txt crawlergo_help.txt; do
  strip < "$SRC/$f" > "$DST/install/$f"
done
# runs
for d in A_interactive_dashboard A2_interactive_root B_interactive_selector C_headless_xhr D_standard_jc D2_standard_jc_duf \
         E_crawlergo E2_crawlergo_cookiejar E3_diag_nodom0_cookiejar A_diag_debug C_diag_debug E_diag_debug; do
  o="$DST/runs/$d"; mkdir -p "$o"
  for f in cmd.txt meta.txt urls.txt score.json urls_req_list.txt score_req_list.json internal_state_urls.txt; do
    [ -f "$SRC/$d/$f" ] && cp "$SRC/$d/$f" "$o/$f"
  done
  if [ -f "$SRC/$d/stderr.txt" ]; then
    n=$(grep -c "could not unmarshal event" "$SRC/$d/stderr.txt" || true)
    { [ "$n" -gt 0 ] && echo "# [export] removed $n lines 'ERROR: could not unmarshal event: ...' (chromedp/cdproto vs Chrome 158)"; \
      strip < "$SRC/$d/stderr.txt" | grep -v "could not unmarshal event"; } > "$o/stderr.txt"
  fi
  if [ -f "$SRC/$d/result.json" ] && [ "$(wc -c < "$SRC/$d/result.json")" -lt 1000000 ]; then cp "$SRC/$d/result.json" "$o/result.json"; fi
  if [ -f "$SRC/$d/internal_state_urls.txt" ]; then python3 -I "$HOME/bench/score.py" "$SRC/$d/internal_state_urls.txt" "$HOME/bench/gt.json" > "$o/internal_state_score.json"; fi
done
cp "$SRC"/check_header_cookie.txt "$SRC"/check_crawlergo_initjs.txt "$SRC"/check_initjs_bisect.txt "$DST/diag/"
cp "$HOME"/bench/scripts/A/*.sh "$HOME"/bench/scripts/A/*.js "$DST/scripts/"
find "$DST" -type f -size +1000k -print
du -sh "$DST"
