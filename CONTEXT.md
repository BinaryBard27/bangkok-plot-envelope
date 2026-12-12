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
- 2026-12-12 evening: CLIENT-READY PASS live. Opens with the example plot (62 × 56.3 m, 3,506 m2) drawn and results shown (panel ~0.7-1.3 s, 3D design ~2.1 s, map loaded ~3.5-3.8 s, headed Chrome live). Answer card at top; largest passing design auto-selected (W 8: courtyard 5 F 16 m 9,999 m2).
- OSM buildings overlapping the plot hidden (id filter). Design drawn before the translucent allowed space (fixes hidden/striped design).
- Engine: hotel open space now 30 % (proviso "also used for dwelling"); offices 10 %. Front open space BCO cl.52(6)/cl.53 = checklist row. sanitize() for W / road edge / floor height.
- Break-it e2e (tests/e2e-breakit.mjs, headed, live): 22/22 pass (W 0/empty/neg, no road edge, tiny, other street, self-crossing, 20+ corners, deleting corners, 30 ha plot, 60 rapid changes), no console errors.
- Designs e2e (live, headed): W 10 all pass (tower 19 F 60.8 m 24,544 m2); W 8 tower red (road access). Screenshots docs/screenshots/.
- Tests: 44 unit tests pass.
- CODE FROZEN (2026-12-12, user): no more features. Soi W = 8 m labelled placeholder, final (needs land-office map/survey; flips FAR ~2.9 to 7 at 10 m).
- NOT done: Vercel <-> GitHub auto-deploy (user must install the Vercel GitHub app); retail type; parking/EIA/FAR bonuses.
- Access key: NOT in any file. BRIEF.md gitignored.

## 4. Architecture
- Vite 8 + TS. MapLibre GL 6 (setWorkerUrl) + OpenFreeMap liberty (OSM heights). terra-draw 1.x. clipper-lib (integer mm). @turf/area + kinks.
- src/engine: rules.ts (numbers + clauses + landUse per type), geom.ts (frame, capsules, road band, Clipper diff/intersect/offset, segSegDist), envelope.ts (compute: low/high cases, tiers, open space, caps), designs.ts (3 generators), check.ts (independent checklist), *.test.ts.
- src/main.ts (map, draw, inputs, layers envelope-3d / design-3d / road-edge-line, perf marks gm:*), src/panel.ts (rules table, tabs, checklist), src/data/stations.ts.
- Run: npm run dev / npm test / npm run build. E2E: node tests/e2e-breakit.mjs <url> <dir> [--headed]; node tests/e2e-designs.mjs <url> <dir> [--headed]; node tests/e2e-engine.mjs; node tests/perf-headed.mjs <url>. Deploy: npx vercel deploy --prod --yes.

## 5. Next 3 steps
1. User: install Vercel GitHub app (optional); review DECISIONS (hotel 30 %, evening block, final block).
2. Submission doc (BRIEF.md 5, 7 parts): the user writes it; the agent can prepare facts and screenshots.
3. Code frozen: only doc fixes. time_left before submit; submit only on the user's "submit now".

## 6. Open questions / risks
- Transcripts required from THIS session (the start session) through research/planning — keep it exportable; no coding sessions needed.
- Thai-only regulations: risk of AI hallucinating numbers — verify each rule against a primary source.
- Write-up must be written by the user, not the agent.
- No questions answered by GM: record every judgment call in DECISIONS.md.
- Do not call submit_application without the user's explicit "submit now".
