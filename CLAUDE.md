# Tilal Al Ghaf 3D map – BARNES Dubai (Karol Bednarski)

## Goal
An interactive, photoreal 3D map of Tilal Al Ghaf (Dubai) that Karol can send to villa owners to win rental listings.
Must look real: real buildings, colours, trees and the lagoon (Google Photorealistic 3D Tiles), not blocks.
Phase 1: the whole community, smooth and easy to explore on phone and desktop, with BARNES branding.
Phase 2: villa numbers – pin each villa, then one page (or URL parameter) per owner that flies to their villa,
highlights it in gold and shows their numbers (current rent, comparables).

## What exists
- `index.html` – CesiumJS 1.120 + Google Photorealistic 3D Tiles via `Cesium.createGooglePhotorealistic3DTileset`.
  Key: paste into GOOGLE_KEY or open with `?key=`; for building only, `?ion=CESIUM_ION_TOKEN` (no Google key needed). With no key the page shows a box to paste an ion token, remembered in that browser (localStorage tag3d_ion); a refused token is cleared and asked again (tools/token.test.js).
  Fly-to buttons, loading cover, camera limits (40 m–9 km), idle orbit (stops on touch, off for reduced motion),
  lighter detail on phones. `?pin` turns on double-tap-a-roof-to-copy-coordinates (hidden for owners).
  Tested 17 Dec 2026 in headless Chromium: Cesium boots with WebGL, no key -> "Map key missing", wrong key ->
  "key was refused". 21 Dec 2026: real photoreal tiles tested through Cesium ion (see tools/user.test.js):
  ~700 tiles, cover gone after ~8 s, all 9 buttons land on the right area, no errors on phone or desktop.
- Phase 2 (built 17 Dec 2026, waiting for calibration):
  - `?villa=H1-045` (also `h1/45`, `H3-PV5`): owner page. Flies to the villa, gold footprint draped on the 3D tiles
    (classification polygon ~16x20 m turned by the plan angle `a`), gold pin + label, card with beds, latest DLD
    rent, same-size median and 3 nearest same-size rents (Harmony 1 only), WhatsApp button to Karol.
    Until a community is calibrated the card says the position is being finalised and flies to Harmony.
    The card has a Hide/Show button (shrinks to title + WhatsApp) so owners on phones can see the map.
  - `?calibrate=h1|h2|h3`: pick a villa, double-tap its roof; with 3+ points every villa appears as a white dot and
    each point shows how many metres it is off. "Copy calibration" gives JSON for `data/calibration.json`
    (format `{"h1":[{"k":"001","lon":..,"lat":..}, ...]}`). Use corner villas far apart; 4-5 points is better.
  - `js/villas.js`: pure logic (villa ids, least-squares affine plan->lon/lat, footprints, comparables).
  - Harmony 1 = the grid of straight villa rows on the community's EAST side (approx 55.229–55.237, 25.021–25.030),
    west of the big road junction; its curved boulevard faces the lagoon. Plan proportions did not line up cleanly
    with the satellite block by eye, so do the calibration in 3D, not from imagery guesses.
- Scenery (21 Dec 2026, `js/scenery.js` + `data/scenery.json`, `?noscenery` turns it off): makes TAG look finished.
  Lagoon water (outline traced from a straight-down capture of the tiles, 6.7 ha ~ the real 7 ha lagoon): draped
  teal classification + flat animated Water surface at 1.8 m (ellipsoid). Two islands (Lanai) = sand beach ring +
  lawn; west construction site lawn. GREEN REMOVED 21 Dec at Karol's request (he disliked it): data has no
  green/greenLevels/islandLevels now, so only water draws. Code for lawn kept; lawn is a custom noise shader
  (Cesium 1.120 has no czm_snoise / Grass material). Levels sit at ~90th percentile of sampled ground heights.
  Water ripples need redraws: 20 fps desktop / 10 fps phone while visible, off for reduced motion.
  Sky: clock fixed at 17:15 Dubai, camera pitches -20 to -24 so the villas read as 3D.
- `tools/villas.test.js` (node, 34 checks) and `tools/page.test.js` (Playwright, 15 checks: owner cards,
  calibration panel, no errors; uses a fake key, so tiles never load).
- `tools/user.test.js` – real-tile visitor test (rapid button taps, drag, zoom limits, idle orbit, owner card
  Hide/Show, calibration double-taps/undo/copy, `?pin`), saves screenshots. Needs the ion token: the session
  proxy adds it as `Authorization: Bearer` for api.cesium.com; the test opens `?ion=proxy-injected` and strips
  `access_token` from api.cesium.com requests so the proxy header is used. assets.ion.cesium.com is blocked
  (only the ion logo), so the test stubs it.
- `tools/boot-test.js` – Playwright test: `node boot-test.js <project dir> <local Cesium Build/Cesium dir> "?key=..."`.
  Serves the page, routes jsdelivr to a local Cesium (`npm i cesium@1.120.0`), prints load status and errors.
- `data/tilal_osm.geojson` – OpenStreetMap export: full road network and Tilal Al Ghaf boundary (named "تلال الغاف",
  approx lon 55.2106–55.2384, lat 25.013–25.0349). Most villas and the lagoon are NOT in OSM.
- `data/h1.jpg`, `h2.jpg`, `h3.jpg` – Harmony 1/2/3 masterplans with villa numbers.
- `data/masterplan_villa_pins.json` – pixel position of every villa number on those masterplan images
  (h1: 1776x980, h2: 2410x1292, h3: 1226x1286). Georeference with 3+ control points to get villa lat/lon.
- `data/h1_villas_rents.json` – Harmony 1 villas: beds and latest DLD registered rent (AED k/yr, date yymmdd).
- `data/prototype_v1_blocks.html` – first Three.js prototype on the flat masterplan. Rejected as amateur; reference only.

## Known positions (Google Maps places + plus codes, checked in the 3D tiles 21 Dec 2026)
- Harmony 1 25.02294, 55.23057 · Harmony 2 25.01876, 55.22323 · Serenity 25.01983, 55.21612 ·
  Aura Gardens ~25.0280, 55.2254 · Lanai Island 25.02433, 55.22649 · Elysian 25.02208, 55.22452 ·
  Alaya 25.02291, 55.21530 · Alaya North ~25.0274, 55.2217 · Alaya Beach ~25.0243, 55.2219 · Lagoon ~55.2235, 25.0240.
- The old "Elysian" (55.2160, 25.0270, Jumeirah Golf Estates) and "Alaya" (east side) buttons were wrong; fixed.
- Google's 3D model of TAG is out of date: the lagoon shows as an empty sand basin and many plots are still under
  construction. That is Google's data; nothing in the code can change it.
- Masterplans: h3 = west part (highway on its left edge); h2 has a north arrow pointing up-left. Georeferencing
  (Phase 2) still to do; satellite tiles from server.arcgisonline.com work for picking control points.

## Data source / key
- Testing in Claude cloud sessions: the key must be added in the environment settings (Network secret for
  tile.googleapis.com with header X-Goog-Api-Key, or an environment variable GOOGLE_MAP_TILES_KEY); the
  in-chat credential form only supports Bearer tokens, which Google keys are not.
- Free for building: Cesium ion free account token (asset 2275207, Google Photorealistic 3D Tiles). Ion's free
  plan is non-commercial (credit line shows "Upgrade for commercial use"), so don't send ion links to owners.
- For sending to owners: Google Map Tiles API key (1,000 free root-tile loads/month, then ~$6 per 1,000),
  restricted to the hosting domain.

## Hosting
GitHub Pages under Karol's account karolbednarski2004-bit (new repo, e.g. `tag3d`).
Never put client names, phone numbers or other client data in a public repo.

## Style
BARNES look: black / porcelain / brass (#c9a24f), Bodoni Moda headings, Jost UI. Phone first.
Karol wants direct, short replies.
