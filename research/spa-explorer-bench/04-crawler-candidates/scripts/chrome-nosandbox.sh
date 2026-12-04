#!/bin/bash
# wrapper: Chrome 158 refuses to run as root without --no-sandbox
exec /opt/pw-browsers/chromium-1243/chrome-linux64/chrome --no-sandbox "$@"
