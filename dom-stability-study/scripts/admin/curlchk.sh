#!/bin/bash
for u in "$@"; do echo -n "$u -> "; curl -sL -o /dev/null -m 20 -w "%{http_code} %{url_effective} %{time_total}s\n" -A "Mozilla/5.0" "$u"; sleep 2; done
