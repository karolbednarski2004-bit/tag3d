# Tilal Al Ghaf 3D map – BARNES Dubai (Karol Bednarski)

## Goal
An interactive, photoreal 3D map of Tilal Al Ghaf (Dubai) that Karol can send to villa owners to win rental listings.
Must look real: real buildings, colours, trees and the lagoon (Google Photorealistic 3D Tiles), not blocks.
Phase 1: the whole community, smooth and easy to explore on phone and desktop, with BARNES branding.
Phase 2: villa numbers – pin each villa, then one page (or URL parameter) per owner that flies to their villa,
highlights it in gold and shows their numbers (current rent, comparables).

## What exists
- `index.html` – CesiumJS 1.120 + Google Photorealistic 3D Tiles via `Cesium.createGooglePhotorealistic3DTileset`.
  Key: paste into GOOGLE_KEY or open with `?key=`; for building only, `?ion=CESIUM_ION_TOKEN` (no Google key needed).
  Fly-to buttons, loading cover, camera limits (40 m–9 km), idle orbit (stops on touch, off for reduced motion),
  lighter detail on phones. `?pin` turns on double-tap-a-roof-to-copy-coordinates (hidden for owners).
  Tested 17 Dec 2026 in headless Chromium: Cesium boots with WebGL, no key -> "Map key missing", wrong key ->
  "key was refused". NOT yet seen with a real key: the photoreal tiles themselves are untested.
- Phase 2 (built 17 Dec 2026, waiting for calibration):
  - `?villa=H1-045` (also `h1/45`, `H3-PV5`): owner page. Flies to the villa, gold footprint draped on the 3D tiles
    (classification polygon ~16x20 m turned by the plan angle `a`), gold pin + label, card with beds, latest DLD
    rent, same-size median and 3 nearest same-size rents (Harmony 1 only), WhatsApp button to Karol.
    Until a community is calibrated the card says the position is being finalised and flies to Harmony.
  - `?calibrate=h1|h2|h3`: pick a villa, double-tap its roof; with 3+ points every villa appears as a white dot and
    each point shows how many metres it is off. "Copy calibration" gives JSON for `data/calibration.json`
    (format `{"h1":[{"k":"001","lon":..,"lat":..}, ...]}`). Use corner villas far apart; 4-5 points is better.
  - `js/villas.js`: pure logic (villa ids, least-squares affine plan->lon/lat, footprints, comparables).
  - Harmony 1 = the grid of straight villa rows on the community's EAST side (approx 55.229–55.237, 25.021–25.030),
    west of the big road junction; its curved boulevard faces the lagoon. Plan proportions did not line up cleanly
    with the satellite block by eye, so do the calibration in 3D, not from imagery guesses.
- `tools/villas.test.js` (node, 34 checks) and `tools/page.test.js` (Playwright, 15 checks: owner cards,
  calibration panel, no errors; uses a fake key, so tiles never load).
- `tools/boot-test.js` – Playwright test: `node boot-test.js <project dir> <local Cesium Build/Cesium dir> "?key=..."`.
  Serves the page, routes jsdelivr to a local Cesium (`npm i cesium@1.120.0`), prints load status and errors.
- `data/tilal_osm.geojson` – OpenStreetMap export: full road network and Tilal Al Ghaf boundary (named "تلال الغاف",
  approx lon 55.2106–55.2384, lat 25.013–25.0349). Most villas and the lagoon are NOT in OSM.
- `data/h1.jpg`, `h2.jpg`, `h3.jpg` – Harmony 1/2/3 masterplans with villa numbers.
- `data/masterplan_villa_pins.json` – pixel position of every villa number on those masterplan images
  (h1: 1776x980, h2: 2410x1292, h3: 1226x1286). Georeference with 3+ control points to get villa lat/lon.
- `data/h1_villas_rents.json` – Harmony 1 villas: beds and latest DLD registered rent (AED k/yr, date yymmdd).
- `data/prototype_v1_blocks.html` – first Three.js prototype on the flat masterplan. Rejected as amateur; reference only.

## Known positions (checked in Google Earth Studio)
- Lagoon centre approx 55.2210, 25.0234. Harmony 2 approx 55.221, 25.018. Other community positions are estimates.
- 17 Dec 2026 check against Esri satellite imagery (OSM roads line up with it, so no shift): imagery is older, lagoon
  not fully filled, so lagoon centre kept as above. "Elysian" (55.2160, 25.0270) lands on the boundary road on the
  NW edge - almost certainly wrong. Alaya also unverified. Fix both with `?pin` once the 3D tiles load.
- Masterplans: h3 = west part (highway on its left edge); h2 has a north arrow pointing up-left. Georeferencing
  (Phase 2) still to do; satellite tiles from server.arcgisonline.com work for picking control points.

## Data source / key
- Testing in Claude cloud sessions: the key must be added in the environment settings (Network secret for
  tile.googleapis.com with header X-Goog-Api-Key, or an environment variable GOOGLE_MAP_TILES_KEY); the
  in-chat credential form only supports Bearer tokens, which Google keys are not.
- Free for building: Cesium ion free account token (Google Photorealistic 3D Tiles asset, non-commercial only).
- For sending to owners: Google Map Tiles API key (1,000 free root-tile loads/month, then ~$6 per 1,000),
  restricted to the hosting domain.

## Hosting
GitHub Pages under Karol's account karolbednarski2004-bit (new repo, e.g. `tag3d`).
Never put client names, phone numbers or other client data in a public repo.

## Style
BARNES look: black / porcelain / brass (#c9a24f), Bodoni Moda headings, Jost UI. Phone first.
Karol wants direct, short replies.
