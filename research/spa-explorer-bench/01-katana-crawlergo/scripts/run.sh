#!/usr/bin/env bash
# Usage: run.sh <run-name> <hard-timeout-seconds> -- <command...>
# Records cmd, stdout, stderr, start/end time, elapsed seconds, exit code.
# A hard timeout (GNU timeout, SIGTERM then SIGKILL after 30s) is a safety net only;
# exit code 124/137 means the tool did NOT stop by itself.
set -u
name="$1"; hard="$2"; shift 2
[ "$1" = "--" ] && shift
d="$HOME/bench/runs/A/$name"
mkdir -p "$d"
cd "$d" || exit 1
printf '%q ' "$@" > cmd.txt; echo >> cmd.txt
start=$(date +%s.%N); echo "start=$(date -Is)" > meta.txt
timeout -k 30 "$hard" "$@" > stdout.txt 2> stderr.txt
rc=$?
end=$(date +%s.%N)
{
  echo "end=$(date -Is)"
  echo "elapsed_s=$(python3 -c "print(round($end-$start,1))")"
  echo "exit=$rc"
  echo "hard_timeout_s=$hard"
} >> meta.txt
cat meta.txt
