# Test environment

## Services
- Nominatim (https://nominatim.openstreetmap.org, search): no fake written yet; a scenario that searches needs a
  Playwright route fake in `.factory/run/` that answers with Nominatim's JSON search format (follows its docs).
- OSRM (https://routing.openstreetmap.de, routes): no fake written yet; a route scenario needs a Playwright route
  fake that answers with OSRM's `/route/v1` JSON (`routes[].distance`, `duration`, `geometry`), per its docs.
- OSM tiles (https://tile.openstreetmap.org): no fake yet; a Playwright route can answer with a small PNG.
- unpkg (https://unpkg.com): CDN for leaflet@1.9.4 and convert@8.0.2. If the VM blocks it, serve the local copies
  (`npm pack leaflet@1.9.4`; `node_modules/convert` after `npm install`) through a Playwright route.

## Schemas

## Docker images

## How to run the app
- `sh .factory/run/start-app.sh` (runs `npm install`, then the static server on http://localhost:8000).
- `formatDistance` can be checked without a browser:
  `node --input-type=module -e 'import {formatDistance,distanceFormatReady} from "./src/geo.js"; await distanceFormatReady; console.log(formatDistance(1500))'`

## Smoke checks
1. sh .factory/run/start-app.sh && sleep 1 && curl -fs http://localhost:8000/ | grep -q importmap
2. test -d node_modules/convert
