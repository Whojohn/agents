#!/bin/bash
# brozzler's check_version regex (chrome.py:51) only matches "Chromium N" / "Google Chrome N"; Chrome for Testing prints "Google Chrome for Testing N"
if [ "$1" = "--version" ]; then echo "Google Chrome 158.0.8127.88"; exit 0; fi
exec /opt/pw-browsers/chromium-1243/chrome-linux64/chrome --no-sandbox "--proxy-bypass-list=<-loopback>" "$@"
