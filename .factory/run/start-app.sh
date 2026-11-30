#!/bin/sh
# Starts the static app on :8000 in the background (the repo's own `npm start`); run from the repo root.
npm install --silent >/dev/null 2>&1
nohup python3 -m http.server 8000 >/tmp/app.log 2>&1 &
