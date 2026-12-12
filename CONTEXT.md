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
- 2026-12-12: ALLOWED-SPACE ENGINE live. Inputs: drawn plot, road edge (click; default = first edge drawn), W, zone y8/y9/y10, type condo, 3D view case. Output: translucent 3D tiers + rules table (low-rise vs high-rise columns, clause per row) + open-space table + floor list.
- Verified on the live URL (tests/e2e-engine.mjs, Playwright): illustrative 3,506 m2 plot on Soi Ratchada 19, frontage 61.9 m. W 8 -> LOW-RISE 9,999 m2, 5 floors (high-rise fails MR33 cl.2). W 10 -> HIGH-RISE 24,544 m2 (FAR 7.00), 12 floors, envelope top 120 m. Edge click works. No console errors. Screenshots in docs/screenshots/.
- Timing: engine median 1.2 ms / p95 3.8 ms (Node, 200 runs). Browser full update median 18-41 ms, max 91-174 ms in headless software-GL on this low-memory laptop (one run > 100 ms).
- Unit tests: 16 pass (10 plot shapes, rule bands, open space, timing).
- NOT done: Vercel <-> GitHub auto-deploy (needs the Vercel GitHub app installed by the user in a browser); deploys are via `npx vercel deploy --prod`.
- Road W default 8 m is a PLACEHOLDER: user's measured soi width not given yet.
- Access key: NOT stored in any file. BRIEF.md gitignored.

## 4. Architecture
- Vite 8 + TS. MapLibre GL 6 (setWorkerUrl, see LESSONS) + OpenFreeMap liberty (OSM heights). terra-draw 1.x. @turf/area + kinks for the plot box. clipper-lib (integer mm) for setback booleans.
- src/engine/rules.ts (numbers + clauses), geom.ts (frame, capsules, road band, Clipper difference), envelope.ts (compute(): both cases, tiers, open space fixed-point, GFA caps), *.test.ts.
- src/main.ts (map, draw, inputs, layers 'envelope-3d' fill-extrusion + 'road-edge-line'), src/panel.ts (verdict + tables).
- Run: npm run dev / npm test / npm run build. E2E: node tests/e2e-engine.mjs <url> <outdir>. Deploy: npx vercel deploy --prod --yes.

## 5. Next 3 steps
1. User: measured soi W -> set default; install Vercel GitHub app for auto-deploy.
2. BCO cl.52(6) 12 m front open space / cl.53 alternative (in RULES, not yet in engine).
3. Concept designs (>= 2) with pass/fail checklists (brief requirement), then submission doc.

## 6. Open questions / risks
- Transcripts required from THIS session (the start session) through research/planning — keep it exportable; no coding sessions needed.
- Thai-only regulations: risk of AI hallucinating numbers — verify each rule against a primary source.
- Write-up must be written by the user, not the agent.
- No questions answered by GM: record every judgment call in DECISIONS.md.
- Do not call submit_application without the user's explicit "submit now".
