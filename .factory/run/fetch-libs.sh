#!/bin/sh
# Downloads the CDN libraries (unpkg is blocked in the VM) and jsQR (QR decoder for checks)
# from the npm registry at pinned versions into .factory/run/vendor/, and checks qrcode.js
# against the sha384 in pins.json.
set -e
D="$(cd "$(dirname "$0")" && pwd)/vendor"
rm -rf "$D" && mkdir -p "$D" && cd "$D"
npm pack -q leaflet@1.9.4 qrcode-generator@2.0.4 jsqr@1.4.0 >/dev/null
for f in *.tgz; do mkdir "${f%.tgz}"; tar xzf "$f" -C "${f%.tgz}" --strip-components=1; rm "$f"; done
want=$(sed -n 's/.*"integrity": "sha384-\(.*\)".*/\1/p' "$D/../../../pins.json")
got=$(openssl dgst -sha384 -binary qrcode-generator-2.0.4/dist/qrcode.js | base64)
[ "$want" = "$got" ] || { echo "qrcode.js sha384 mismatch"; exit 1; }
echo "vendor ok"
