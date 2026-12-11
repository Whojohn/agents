#!/bin/bash
# 安装并构建每个项目，日志写入 apps/<id>/build.log
cd "$(dirname "$0")/../apps"
build() { d=$1; (cd $d && pnpm install --ignore-workspace > build.log 2>&1 && npx vite build >> build.log 2>&1 && echo "OK $d" || echo "FAIL $d"); }
export -f build
ls -d */ | tr -d / | xargs -P 2 -I{} bash -c 'build {}'
