#!/bin/sh
# Wrapper used only for crawlergo variant E2: start the same Chrome, but force the
# pre-seeded profile (cookie Admin-Token in the browser jar). chromedp passes its own
# temp --user-data-dir first; Chrome keeps the last value of a repeated switch.
exec /opt/pw-browsers/chromium-1243/chrome-linux64/chrome "$@" --user-data-dir="$CRAWLERGO_PROFILE_DIR"
