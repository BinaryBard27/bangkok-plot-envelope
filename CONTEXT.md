# CONTEXT.md — project memory (read first every session)

## 1. Goal
Browser tool for one Bangkok zone: draw any-shaped plot on a map, pick road + building type (e.g. condo) → show applicable rules (FAR, open space, setbacks, height), the allowed 3D envelope following the real outline, and ≥2 fitting concept designs with pass/fail checklists, in 3D among real surrounding buildings/roads, updating live. Plus one submission doc (7 parts, BRIEF.md §5).

## 2. Deadline
- Started: 2026-12-11 19:18:30 IST (13:48:30 UTC)
- Clock ends: 2026-12-13 19:18:30 IST (13:48:30 UTC)
- My submit deadline: 2026-12-13 15:00 IST (~4h buffer; proposed, user to confirm)
- Late window closes: 2026-12-14 19:18:30 IST (late submissions are recorded as late)

## 3. Current status
- Assignment STARTED. Brief saved in BRIEF.md.
- Nothing built. No live URL. No repo yet (folder is not a git repo). .gitignore added.
- Research (RULES.md): 2013 plan in force (s.111 verified). Brown zones: y8 FAR6/OSR5%, y9 FAR7/OSR4.5%, y10 FAR8/OSR4% (cl.15-17, gazette text); condos not prohibited. Example plot: Soi Ratchadaphisek 19, ~3,488 m2, y9 (listing-sourced). Road-size rule = MR33 cl.2 (not the city plan); setbacks/height = MR55.
- CATCHES.md started. RULES.md now covers MR55 cl.41 re-check, BMA ordinance 2544, strictest-of-4 open space. TECH-PLAN.md written (no code yet).
- BLOCKED (2026-12-11, user away): example soi right-of-way unmeasured (no imagery access); BMA ordinance amendments unchecked (webportal 403).
- Access key: shown once to user in chat; NOT stored in any file. Note: the personal brief PDF URL contains the key — keep it out of files too.

## 4. Architecture
- Not built yet (no coding until the user says so). Must run in a browser.
- Inputs decided: zone dropdown (y8/y9/y10), plot polygon drawn on the map, road right-of-way (เขตทาง) as user input with a measured default, building type.
- Rule set decided (RULES.md): city plan cl.15-17 (FAR, OSR, 50% permeable) + MR33 cl.1-6 (high-rise/extra-large: road access, 6 m setbacks, 30% open space) + MR55 cl.33, 41, 44-46, 50 (road setback, height plane H <= 2(W+s), side setbacks).

## 5. Next 3 steps
1. Wait for the user's go to code. Then run the TECH-PLAN §7 spikes (MapLibre + deck.gl + terra-draw; Clipper2 strips; OSM vs Overture heights).
2. Measure the right-of-way of Soi Ratchadaphisek 19 (BLOCKED for now: needs imagery or a browser; candidate method is the facade-to-facade distance from OSM footprints, labelled as an estimate).
3. Build compute() + Vitest, then the map and envelope, then designs.

## 6. Open questions / risks
- Transcripts required from THIS session (the start session) through research/planning — keep it exportable; no coding sessions needed.
- Thai-only regulations: risk of AI hallucinating numbers — verify each rule against a primary source.
- Write-up must be written by the user, not the agent.
- No questions answered by GM: record every judgment call in DECISIONS.md.
- Do not call submit_application without the user's explicit "submit now".
