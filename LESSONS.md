# LESSONS.md — mistakes and learnings (append only, never delete)

Format: `- [time] What happened → Root cause → Rule for next time`

- [2026-12-11 ~20:00 IST] Automated fetches of ratchakitcha.soc.go.th, webportal.bangkok.go.th, bmaplanning/policy/openpolicy.bangkok.go.th all returned HTTP 403 → these government sites block bot fetches → For primary Thai sources, plan on the user opening pages in a browser (or approved Chrome tool) from the start; don't burn time retrying fetches.
- [2026-12-11 ~20:45 IST] Planned to source road widths from OSM `width` tags → none of 340 ways on 6 main candidate roads has `width`; and the plan's rules use เขตทาง (property-line right-of-way), not carriageway → Measure right-of-way from cadastral/imagery and label it "measured"; never derive legal road width from OSM lanes.
- [2026-12-11 ~20:45 IST] Overpass `area[...]` query over all of Bangkok hit "at capacity" 502 → heavy area query on a busy public server → Use a small bbox query and a descriptive User-Agent.
- [2026-12-12 ~08:35 IST] First production build showed a blank map: MapLibre v6 logged "Worker failed to load" → v6 loads its worker as a separate ES module by relative URL, which breaks after Vite bundling → With MapLibre v6 + Vite, always `import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'` and call `setWorkerUrl(workerUrl)`; test the *built* app (vite preview), not only dev.
- [2026-12-12 ~08:20 IST] Overpass query for the soi timed out (>120 s) → public Overpass slow/overloaded again → For a single name lookup use Nominatim (answered in seconds); keep Overpass for bbox geometry pulls, with a short timeout.
- [2026-12-12 ~08:40 IST] Smoke test failed with ERR_CONNECTION_REFUSED → ran it before `vite preview` had started (slow disk) → Wait for the server's "Local:" line before running browser tests.
