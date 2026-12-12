# Bangkok plot envelope (skeleton)

Browser tool for one Bangkok zone: draw a plot near Soi Ratchadaphisek 19 and see what can legally be built.
This is the **skeleton build**: a 3D map with real surrounding buildings, a polygon drawing tool, and the plot area in m², square wah and rai-ngan-wah.

- Map: MapLibre GL JS + OpenFreeMap vector tiles (no API key). Buildings are extruded from OSM heights (`render_height`; estimated where OSM has no height tag).
- Drawing: terra-draw (MapLibre adapter). Any polygon; corners can be dragged afterwards. A self-crossing outline is rejected, not silently fixed.
- Area: `@turf/area` (geodesic). 1 sq wah = 4 m², 1 ngan = 100 sq wah, 1 rai = 400 sq wah.

Rules research, plan and decisions: `RULES.md`, `TECH-PLAN.md`, `DECISIONS.md`.

## Run
```
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (area, self-intersection)
npm run build && npm run preview
node tests/smoke.mjs <url> <screenshot-dir>   # Playwright: load map, draw a polygon, read the panel
```
