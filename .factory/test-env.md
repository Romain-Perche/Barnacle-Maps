# Test environment

## Services
- unpkg CDN (Leaflet 1.9.4, qrcode-generator 2.0.4): real (open from the VM). `state.noQrLib: true` in
  `.factory/run/fakes.cjs` aborts the qrcode-generator request to simulate an offline CDN (FR-010).
- Nominatim search: real (nominatim.openstreetmap.org); checks compute the expected link from its real answer.
- OSRM routing (routing.openstreetmap.de, foot and car): real. `.factory/run/fakes.cjs` only steps in for error
  cases: `state.osrm` = `ok` (real) | `fail` (HTTP 500) | `none` (OSRM `NoRoute` answer) | `slow` (3 s delay, then real).
- OSM tiles: real (tile.openstreetmap.org).
- www.openstreetmap.org (target of the phone link): blocked in the VM (403), so the phone page itself is not opened.
- Geolocation: Playwright context `geolocation` + `permissions: ["geolocation"]`.
- QR decoding for checks only: jsQR 1.4.0 (`npm pack jsqr@1.4.0`, `.factory/run/fetch-libs.sh`), injected in the page.

## Schemas
- none

## Docker images
- none

## How to run the app
- `.factory/run/fetch-libs.sh` (once), then `.factory/run/serve.sh &` (static server on :8000, same as `npm start`).
- `NODE_PATH=/opt/playwright/node_modules node .factory/run/qr-scenario.cjs <outDir>`: drives the phone QR card
  (walk, other route, car, new destination, routing failure, no route, stops note, missing library), decodes the QR
  with jsQR and saves screenshots to `<outDir>`. Reuse `installFakes(context, state)` from `fakes.cjs` for other scenarios.

## Smoke checks
1. .factory/run/fetch-libs.sh
2. test -s .factory/run/vendor/jsqr-1.4.0/dist/jsQR.js
3. curl -fs http://localhost:8000/ | grep -q 'id="panel"'
4. NODE_PATH=/opt/playwright/node_modules node .factory/run/qr-scenario.cjs /tmp --smoke
