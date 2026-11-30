#!/bin/sh
# Serves the static app on http://localhost:8000 (same as npm start).
cd "$(dirname "$0")/../.." && exec python3 -m http.server 8000 --bind 0.0.0.0
