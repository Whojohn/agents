#!/bin/bash
# wrapper: --no-sandbox (root) + make Chrome send loopback traffic through the configured proxy
# (Chrome bypasses proxies for localhost/127.0.0.1 by default; "<-loopback>" removes that implicit rule)
exec /opt/pw-browsers/chromium-1243/chrome-linux64/chrome --no-sandbox "--proxy-bypass-list=<-loopback>" "$@"
