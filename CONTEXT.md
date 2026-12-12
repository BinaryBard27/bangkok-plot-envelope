# CONTEXT.md — project memory (read first every session)

## 1. Goal
Browser tool for one Bangkok zone: draw any-shaped plot on a map, pick road + building type (e.g. condo) → show applicable rules (FAR, open space, setbacks, height), the allowed 3D envelope following the real outline, and ≥2 fitting concept designs with pass/fail checklists, in 3D among real surrounding buildings/roads, updating live. Plus one submission doc (7 parts, BRIEF.md §5).

## 2. Deadline
- Started: 2026-12-11 19:18:30 IST (13:48:30 UTC)
- Clock ends: 2026-12-13 19:18:30 IST (13:48:30 UTC)
- My submit deadline: 2026-12-13 15:00 IST (~4h buffer; proposed, user to confirm)
- Late window closes: 2026-12-14 19:18:30 IST (late submissions are recorded as late)

## 3. Current status
- LIVE: https://bangkok-plot-envelope-tau.vercel.app · repo (public): https://github.com/BinaryBard27/bangkok-plot-envelope
- 2026-12-12 ~13:00: DESIGNS + CHECKLISTS + BUILDING TYPES live. Inputs: plot, road edge (click), W (8 m PLACEHOLDER), zone, type condo/office/hotel, floor-to-floor (3.2 m), station distance (auto from OSM, editable), allowed-space view.
- Three designs as tabs (podium + tower, single slab, courtyard/L), floors in 3D (teal pass / red fail), checklist per design re-measured independently (check.ts).
- Verified on the live URL in headed Chrome (tests/e2e-designs.mjs --headed): illustrative 3,506 m2 plot. W 10: all 3 pass; tower 19 F 60.8 m 24,544 m2 FAR 7.00; slab 7 F 22.4 m 9,988 m2; courtyard 13 F 41.6 m 24,544 m2. W 8: tower FAILS "Road access (high-rise / XL)" (red), slab + courtyard pass. Office y8 + far station + W 8 -> capped 1,000 m2; hotel far + W 8 -> 80 rooms ~4,267 m2. No console errors. Screenshots: docs/screenshots/live-design-*.png.
- Load (headed Chrome, live, empty cache): app ready (draw tool + inputs) 0.6-1.9 s; map fully loaded 2.1-3.7 s; warm reload ready 0.3-0.5 s. Full update median 12.7 ms / p95 34 ms (Node).
- Tests: 30 unit tests pass (shapes, designs incl. naive 36 m box failing the height plane, types, perf).
- NOT done: Vercel <-> GitHub auto-deploy (user must install the Vercel GitHub app); soi W unmeasured; OSM buildings on the plot still drawn.
- Access key: NOT in any file. BRIEF.md gitignored.

## 4. Architecture
- Vite 8 + TS. MapLibre GL 6 (setWorkerUrl) + OpenFreeMap liberty (OSM heights). terra-draw 1.x. clipper-lib (integer mm). @turf/area + kinks.
- src/engine: rules.ts (numbers + clauses + landUse per type), geom.ts (frame, capsules, road band, Clipper diff/intersect/offset, segSegDist), envelope.ts (compute: low/high cases, tiers, open space, caps), designs.ts (3 generators), check.ts (independent checklist), *.test.ts.
- src/main.ts (map, draw, inputs, layers envelope-3d / design-3d / road-edge-line, perf marks gm:*), src/panel.ts (rules table, tabs, checklist), src/data/stations.ts.
- Run: npm run dev / npm test / npm run build. E2E: node tests/e2e-designs.mjs <url> <dir> [--headed]; node tests/e2e-engine.mjs; node tests/perf-headed.mjs <url>. Deploy: npx vercel deploy --prod --yes.

## 5. Next 3 steps
1. User: measured soi W; install Vercel GitHub app; review design choices in DECISIONS (2026-12-12 user-away block).
2. Submission doc (BRIEF.md 5, 7 parts) — the user writes it; agent can prepare facts/screens.
3. Polish: hide OSM buildings on the plot, BCO cl.52(6) front open space, URL-hash state.

## 6. Open questions / risks
- Transcripts required from THIS session (the start session) through research/planning — keep it exportable; no coding sessions needed.
- Thai-only regulations: risk of AI hallucinating numbers — verify each rule against a primary source.
- Write-up must be written by the user, not the agent.
- No questions answered by GM: record every judgment call in DECISIONS.md.
- Do not call submit_application without the user's explicit "submit now".
