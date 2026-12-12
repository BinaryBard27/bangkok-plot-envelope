# CONTEXT.md — project memory (read first every session)

## 1. Goal
Browser tool for one Bangkok zone: draw any-shaped plot on a map, pick road + building type (e.g. condo) → show applicable rules (FAR, open space, setbacks, height), the allowed 3D envelope following the real outline, and ≥2 fitting concept designs with pass/fail checklists, in 3D among real surrounding buildings/roads, updating live. Plus one submission doc (7 parts, BRIEF.md §5).

## 2. Deadline
- Started: 2026-12-11 19:18:30 IST (13:48:30 UTC)
- Clock ends: 2026-12-13 19:18:30 IST (13:48:30 UTC)
- My submit deadline: 2026-12-13 15:00 IST (~4h buffer; proposed, user to confirm)
- Late window closes: 2026-12-14 19:18:30 IST (late submissions are recorded as late)

## 3. Current status
- 2026-12-12: SKELETON LIVE at https://bangkok-plot-envelope-tau.vercel.app (Vercel prod, deployed via `npx vercel deploy --prod`; not yet auto-deploying on push). Repo (public): https://github.com/BinaryBard27/bangkok-plot-envelope
- Live check (Playwright, tests/smoke.mjs): HTTP 200, 21 3D buildings (tallest 107 m), 4-corner test polygon = 41,714.4 m2 / 10,428.6 sq wah; independent shoelace area 41,714.3 m2; no console errors.
- Verified locally (vite preview + Playwright, tests/smoke.mjs): map loads at Soi Ratchadaphisek 19, OpenFreeMap `building-3d` extrusions render (21 in view, tallest 107 m), a 4-corner test polygon drew and the panel showed m2 / sq wah / rai-ngan-wah; no console errors. Vitest 2/2 pass.
- Secret scan: no 32+ char tokens in committed files; BRIEF.md is gitignored (user decision).
- Research (RULES.md): 2013 plan in force. y8 FAR6/OSR5%, y9 FAR7/OSR4.5%, y10 FAR8/OSR4%. Example plot ~3,488 m2, y9 (listing-sourced). MR33 cl.2 road rule; MR55 setbacks/height; BCO 2544.
- BLOCKED: example soi right-of-way unmeasured; BMA ordinance amendments unchecked.
- Access key: NOT stored in any file. The personal brief PDF URL contains the key — keep it out of files too.

## 4. Architecture
- Vite 8 + TypeScript, no framework. MapLibre GL 6 (setWorkerUrl needed, see LESSONS) + OpenFreeMap "liberty" style; terra-draw 1.x + maplibre adapter; @turf/area, @turf/kinks.
- Files: index.html (panel), src/main.ts (map, draw, panel), src/area.ts (+ area.test.ts), src/style.css, tests/smoke.mjs.
- Run: `npm run dev` / `npm test` / `npm run build && npm run preview`; smoke: `node tests/smoke.mjs <url> <outdir>`.
- Deploy: static Vite build on Vercel (`npx vercel --prod`), repo on GitHub (gh at C:\Program Files\GitHub CLI\gh.exe).
- Planned (TECH-PLAN): deck.gl for envelope slices, Clipper2 for setback strips, compute() pure function.

## 5. Next 3 steps
1. Optional: connect the Vercel project to the GitHub repo so pushes auto-deploy (`npx vercel git connect`).
2. TECH-PLAN spikes: deck.gl overlay + Clipper2 per-edge strips; OSM vs Overture heights.
3. compute() + Vitest, then envelope slices on the map, inputs (zone, road edges, ROW).

## 6. Open questions / risks
- Transcripts required from THIS session (the start session) through research/planning — keep it exportable; no coding sessions needed.
- Thai-only regulations: risk of AI hallucinating numbers — verify each rule against a primary source.
- Write-up must be written by the user, not the agent.
- No questions answered by GM: record every judgment call in DECISIONS.md.
- Do not call submit_application without the user's explicit "submit now".
