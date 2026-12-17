# Tilal Al Ghaf 3D · BARNES Dubai

Interactive photoreal 3D map of Tilal Al Ghaf (Google Photorealistic 3D Tiles in CesiumJS), to send to villa owners.

- Open `index.html` with a Google Map Tiles API key: `index.html?key=YOUR_KEY` (or paste it into `GOOGLE_KEY`).
  For testing only, a free Cesium ion token works instead: `?ion=YOUR_TOKEN`.
- Add `?pin` to double-tap a roof and copy its coordinates.
- Owner page: `?villa=H1-045` (flies to the villa, gold highlight, rent card).
- Place villas: `?calibrate=h1`, double-tap 3+ known roofs, copy the result into `data/calibration.json`.
- Tests: `node tools/villas.test.js`; browser tests in `tools/` need `npm i cesium@1.120.0 playwright`.
- Project notes: `CLAUDE.md`.
