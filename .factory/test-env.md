# Test environment

## Services
- unpkg CDN (Leaflet 1.9.4, qrcode-generator 2.0.4): blocked in the VM. `.factory/run/fetch-libs.sh` gets the same
  versions with `npm pack` into `.factory/run/vendor/` (git-ignored) and checks qrcode.js against the sha384 in
  `pins.json`; `.factory/run/fakes.cjs` serves them for `https://unpkg.com/**`. `noQrLib: true` makes the QR library
  fail to load (FR-010).
- Nominatim search: fake in `.factory/run/fakes.cjs` (jsonv2 array of `display_name`/`lat`/`lon`; knows "louvre",
  "eiffel", "bastille"), follows its docs (no public schema on GitHub).
- OSRM routing (routing.openstreetmap.de, foot and car): fake in `.factory/run/fakes.cjs` (`code`, `routes[]` with
  `distance`, `duration`, GeoJSON `geometry`; 2 routes with `alternatives`). `state.osrm` = `ok` | `fail` (HTTP 500) |
  `none` (`NoRoute`) | `slow` (3 s delay). Follows the OSRM HTTP API docs (no schema file on GitHub).
- OSM tiles: fake 1x1 PNG.
- Geolocation: Playwright context `geolocation` + `permissions: ["geolocation"]`.
- QR decoding for checks: jsQR 1.4.0 (`npm pack jsqr@1.4.0`, same script), injected in the page.

## Schemas
- none

## Docker images
- none

## How to run the app
- `.factory/run/fetch-libs.sh` (once), then `.factory/run/serve.sh &` (static server on :8000, same as `npm start`).
- `NODE_PATH=/opt/playwright/node_modules node .factory/run/qr-scenario.cjs <outDir>`: drives the phone QR card
  (walk, other route, car, new destination, routing failure, no route, missing library), decodes the QR with jsQR and
  saves screenshots to `<outDir>`. Reuse `installFakes(context, state)` from `fakes.cjs` for other scenarios.

## Smoke checks
1. .factory/run/fetch-libs.sh
2. test -s .factory/run/vendor/leaflet-1.9.4/dist/leaflet.js && test -s .factory/run/vendor/jsqr-1.4.0/dist/jsQR.js
3. curl -fs http://localhost:8000/ | grep -q 'id="panel"'
4. NODE_PATH=/opt/playwright/node_modules node .factory/run/qr-scenario.cjs /tmp --smoke
