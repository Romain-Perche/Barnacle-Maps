#!/bin/sh
# Downloads jsQR 1.4.0 (QR decoder used by the checks only, not by the app) from the npm registry
# into .factory/run/vendor/. The app's own libraries load from the real unpkg CDN.
set -e
D="$(cd "$(dirname "$0")" && pwd)/vendor"
rm -rf "$D" && mkdir -p "$D" && cd "$D"
npm pack -q jsqr@1.4.0 >/dev/null
for f in *.tgz; do mkdir "${f%.tgz}"; tar xzf "$f" -C "${f%.tgz}" --strip-components=1; rm "$f"; done
echo "vendor ok"
