# DECISIONS.md — judgment calls

Format per entry: Decision · Options considered · Why · What I'd do with more time

## 2026-12-11 — Deadline left as TBD in CONTEXT.md
- Options: (a) start the clock to get a real start time; (b) leave TBD until the user says yes.
- Chose (b): server confirms the clock is not running, and start_assignment is irreversible and needs the user's explicit yes.
- More time: n/a — fill in right after start.

## 2026-12-11 — BRIEF.md not created yet
- The full brief is only returned by start_assignment; creating BRIEF.md now would mean inventing or paraphrasing it, and it must be word for word.

## 2026-12-11 — BRIEF.md content boundaries
- Saved the brief from "# Generalist Assignment" through "What happens next" word for word.
- Left out the server's "Your clock" block because it contains the access key and the personal PDF link (which embeds the key). The times from it are in CONTEXT.md.

## 2026-12-11 — Own submit deadline 15:00 IST on 13 Dec
- Options: submit right at the deadline vs. keep a buffer.
- Chose ~4h buffer for link checks (the server rejects links that need sign-in) and resubmits. User can change it.

## 2026-12-11 — Which Bangkok plan to model: 2013 plan (in force), not the 4th-revision draft
- Options: (a) 2013 ministerial-regulation plan; (b) 4th revision draft (2026 posting version); (c) both, with a toggle.
- Why (a) first: the evidence (RULES.md "Plan in force") says the draft is not enacted, and the 2562 Act keeps old plans in force until replaced. A developer's question is "what can I build now".
- Caveat: still PROVISIONAL until the primary pages are read directly (403 blocks).
- More time: (c) — add the draft rules as a comparison layer, since a developer buying now may build under the new plan.

## 2026-12-11 — Plan in force confirmed: 2013 (no longer provisional for s.111)
- The user verified s.111 para 1 in the Royal Gazette (Vol. 136 Part 71 Kor p.69). The draft's status remains secondary-sourced.

## 2026-12-11 — Source copy of the 2013 plan text: ASA-hosted gazette PDF
- Options: (a) wait for ratchakitcha access; (b) use the ASA copy of the gazette PDF (same page headers: Vol. 130 Part 41 Kor, 16 May 2013).
- Chose (b) so the work could continue. It is a reproduction of the primary document, not a summary. Still to do: the user spot-checks the same pages on ratchakitcha in a browser.

## 2026-12-11 — Not proposing plots until zone and right-of-way can be verified
- The zone map is unreachable to the agent, and OSM has no width tags. Proposing "ย.10 plots" now would mean guessing.
- More time: get the BMA zone GIS layer so the tool can look up a plot's zone automatically.

## 2026-12-11 — Zone is a user dropdown (ย.8 / ย.9 / ย.10)
- Options: automatic lookup from the BMA zone GIS layer; hard-coding one zone; a dropdown.
- Chose a dropdown. The BMA zone map is down (agent: 403 or no connection; user: down in Chrome). FAR/OSR per zone come from cl.15–17.
- More time: automatic lookup from the BMA zone layer once it is reachable.

## 2026-12-11 — Example plot: Soi Ratchadaphisek 19, ~872 sq wah (~3,488 m²), ย.9
- The zone is LISTING-SOURCED (a land listing). Its FAR 7:1 matches cl.16, but it is not verified on the BMA map.
- Implication: full FAR is ~24,400 m² > 10,000 m², so the soi's right-of-way decides whether a high-rise or extra-large building is allowed at all (MR33 cl.2).

## 2026-12-11 — Road width = user input (เขตทาง) with a measured default
- OSM has no width tags, and OSM width would be the carriageway, not the right-of-way. The default for the example plot is still TBD and must be measured.

## 2026-12-11 — Building-control sources: ASA consolidated texts of MR33 and MR55
- The Royal Gazette originals are blocked (403). The ASA consolidated copies footnote every amendment (MR42, 50, 58, 61, 66, 68), which is what the current law needs anyway.
- Risk: a consolidation error. More time: spot-check cl.2, 4 and 6 of MR33 and cl.41, 44 and 50 of MR55 against the gazette in a browser.

## 2026-12-11 — "Road width vs building size" rule: MR33 cl.2, not the 2013 plan
- The 2013 plan text has no 23 m / 10,000 m² residential road rule for brown zones. MR33 cl.2 does, and the test is high-rise OR extra-large, not AND as the news put it.

## 2026-12-11 — MR55 cl.41 re-checked
- For buildings > 2 storeys / > 8 m there is one < 10 m band (6 m from the centreline). The < 6 m → 3 m-from-centreline rule is para 1 (any building) and never binds a condo. No change to the formula.

## 2026-12-11 — Open space: apply every rule and use the strictest (user decision)
- O1 city-plan OSR × GFA (+ 50 % permeable), O2 MR33 30 % of land (high-rise/XL), O3 MR55 30 % of the largest floor, O4 BMA ordinance cl.52(1) 30 % of land.
- Why: the legal precedence between the BMA ordinance and the MRs is unchecked, and "strictest wins" is safe for a pre-architect feasibility tool.

## 2026-12-11 — FAR bonuses (2013 plan cl.51–57) out of scope (user decision)

## 2026-12-11 — BMA Building Control Ordinance 2544 included (timeboxed 30 min)
- Adds 30 % of land as open space for all residential (cl.52(1)), a front open space of 6 m / 12 m (cl.52(6)) or the cl.53 alternative, 1 m / 2 m clearance all round (cl.55), and side openings at 2 m / 3 m (cl.54).
- Not done: checking amendments to the ordinance; the 1/6-perimeter continuity rule is approximated.

## 2026-12-11 — Tech plan (TECH-PLAN.md)
- Vite + TS, MapLibre + deck.gl, terra-draw, Clipper2, OSM/Overture buildings, static deploy. The envelope is computed as floor slices of "plot − union of per-edge strips".
- Options considered: Cesium + Google 3D Tiles (needs an API key, heavier); Three.js custom layer (more work than deck.gl extrusions); a straight-skeleton envelope (elegant, but it can't express height-dependent, per-edge rules as simply as slices).
- More time: Google Photorealistic 3D Tiles for the context; a true sloped top surface instead of 3 m steps.

## 2026-12-12 — Skeleton: native MapLibre extrusions + turf now; deck.gl + Clipper2 deferred to the envelope step
- Options: follow TECH-PLAN fully now (deck.gl overlay, Clipper2) vs. the minimum the skeleton needs.
- Chose: OpenFreeMap's own `fill-extrusion` layer (it carries OSM `render_height`) for context buildings, and `@turf/area` for area. TECH-PLAN's deck.gl/Clipper2 choices still stand for envelope slices and setback strips; adding them now would be unused weight before the 10 am goal.
- turf vs Clipper2 for geometry: turf for measures (area, kinks); Clipper2 still planned for robust offsets/booleans (turf's buffer is weaker on concave plots). To be confirmed in the TECH-PLAN §7 spike.
- More time: compare OSM vs Overture heights around the site (TECH-PLAN spike).

## 2026-12-12 — Map centre: OSM way 256832946 "ซอยรัชดาภิเษก 19"
- Nominatim returns one tertiary way (13.79897 N, 100.57413 E), Din Daeng, next to MRT Ratchadaphisek. View centre nudged west to 100.5735, 13.799, zoom 16.6, pitch 60.
- The example plot's exact boundary is unknown (listing only), so the user draws it.

## 2026-12-12 — Area units: m², sq wah, and rai-ngan-wah
- The brief asks for m² and sq wah. Rai-ngan-wah added because Thai land listings quote it (e.g. the example's 872 sq wah = 2-0-72). Cheap, no risk.

## 2026-12-12 — BRIEF.md kept out of the public repo (user decision)
- It's the assignment brief word for word. Adding it later is easy; removing it from public git history is not.

## 2026-12-12 — Deploy tooling: gh CLI (winget) + `npx vercel` (user decision)
- Neither CLI was installed or logged in. User logs in interactively; no tokens stored in the repo.

## 2026-12-12 — Building heights: OSM only; Overture comparison skipped (user decision)
- Options: OSM `render_height` via OpenFreeMap tiles (already live); Overture Maps buildings (separate GeoParquet/PMTiles pipeline).
- Why OSM: it is already in the key-free base tiles (no extra fetch, no build step, no licence mix), and it was checked live: the buildings around the site render in 3D with real heights (tallest in view 107 m). The context buildings are visual context only: no rule in the engine reads them, so height accuracy does not change any number the tool reports.
- Risk: untagged buildings use the tiles' estimated default height. The footer says so.
- More time: compare Overture heights for the blocks around Soi Ratchada 19 and switch if coverage is clearly better.

## 2026-12-12 — Geometry library: Clipper (clipper-lib, integer, mm) instead of polygon-clipping
- polygon-clipping crashed ("Unable to complete output ring") on the rotated-rectangle and 12-corner test plots: a float sweep-line robustness bug. Clipper works on integers (1 unit = 1 mm) and is the library TECH-PLAN asked for.
- Used the Clipper 1 JS port (clipper-lib 6.4.2) rather than a Clipper2 port: same author and algorithm family, stable API, types on DefinitelyTyped. Every setback zone is widened by 2 mm so mm rounding can never put a vertex on the illegal side (tests assert ≥ setback for every vertex).
- More time: Clipper2 (faster, newer) once a maintained JS port is vetted.

## 2026-12-12 — 3D volume rendered with MapLibre fill-extrusion, not deck.gl
- Each tier is a flat-topped prism (base, top), exactly what fill-extrusion draws. One GeoJSON source, setData on change. deck.gl would add ~1 MB for no visual gain at this stage.

## 2026-12-12 — Engine modelling choices
- Two cases are always computed: low-rise (< 23 m, < 10,000 m² total and per floor; cl.41 road + cl.50 3 m sides) and high-rise (MR33 cl.4 6 m all round; road test MR33 cl.2; ≤ 30,000 m² if W < 18). The tool shows the case with the larger legal floor area. "High-rise gives more" is the "larger legal one" in the brief's sense.
- Distance to the road (setback and height plane) is measured at right angles to the straight line through the chosen road edge, extended past the plot (MR55 cl.44 wording). Other edges use the exact "within d of the segment" zone (capsule), so concave plots and reflex corners are handled correctly (the L-shape test shows the rounded inner corner).
- Height plane: each 3 m floor must satisfy it at its top (h_top ≤ 2(W + s)), so tiers step back floor by floor; consecutive identical floors merge into one tier.
- Low-rise side setback fixed at 3 m (building assumed > 9 m, i.e. ≥ 4 floors). A ≤ 3-storey variant (2 m) is not modelled.
- Open space = max(O1 OSR × GFA, O2 30 % land if high-rise, O3 30 % largest floor, O4 BCO 30 % land), as already decided. O4 is included although the brief's list named only MR55, MR33 and the zone OSR: it was a recorded user decision (strictest of four).
- Every floor's area is capped at max ground coverage (plot − required open space). This is conservative: it treats every floor as if it stood over the ground floor.
- NOT yet modelled: BCO cl.52(6) 12 m front open space / cl.53 alternative; two-road cases (cl.45/46); FAR bonuses; parking; EIA.
- Road right-of-way default 8 m is a PLACEHOLDER: the user's brief left the measured width blank ("__ m"). Labelled in the UI.

## 2026-12-12 — Example plot for testing is illustrative
- The listing gives only the area (~872 sq wah). The e2e test draws a 62 × 56.3 m plot on the north side of the soi way (OSM 256832946), ≈ 3,490 m². It is not the surveyed boundary.

## 2026-12-12 (user away until 13:00) — calls made without the user
- **Soi width W:** 8 m placeholder (user instruction). Still labelled "not measured" in the UI.
- **Height-plane question (36 m tower at W 10):** answered with tests, not argument. The allowed space checks each floor's top against 2(W + s) floor by floor, so the 11th/12th floors were already stepped back. New: a checker (check.ts) re-measures designs independently; a test builds a naive 36 m box at the 6 m setback and confirms it FAILS ("limit 32.0 m"); every generated design is asserted floor-by-floor against H ≤ 2(W + s).
- **Floor-to-floor height:** input, default 3.2 m (user). Low-rise case = floors whose top < 23 m (7 × 3.2 = 22.4 m).
- **Designs** (generated, not hand-modelled; sized from the allowed space, FAR / use caps and open space):
  1. Podium + tower: always uses the high-rise allowed space, 4-floor podium (≤ max coverage and ≤ half the floor-area cap), tower plate ≈ 0.3 × plot (400–1,500 m²) at the back of the plot, where the height plane allows most. When the road test fails it is still shown, in red. That is the deliberate "fails a rule" case.
  2. Single slab: low-rise allowed space, a bar along the road with the depth that spreads the < 10,000 m² cap over the low-rise floors.
  3. Courtyard (or L-block on small plots): governing case; wings 16→9 m around a courtyard from an inward offset; L-block cuts the back corner if no courtyard fits.
  A floor that would pass the floor-area cap is trimmed from the back and becomes the top floor.
- **Checklist is independent of the generator:** it re-measures floor polygons (exact segment-to-segment setback distances, per-floor height plane, open space = plot − ground floor) and compares the re-measured total to the generator's stated total ("floor areas add up").
- **Building types:** condo / office / hotel. City-plan limits per type from the gazette text (RULES.md "Building types"). Office/hotel use the 10 % open-space rules (MR33 cl.6(2), MR55 cl.33(2), BCO cl.52(2)). Hotel treated as non-residential. Hotel rooms estimated from floor area (32 m² net per key, 60 % efficiency ≈ 53 m² gross per room). Operating area ≈ total floor area (conservative). Retail/commercial not modelled.
- **Station distance:** automatic from 13 OSM station nodes bundled in src/data/stations.ts (nearest point of the plot), editable. The 500 m exception is why office/hotel caps do not bite on the example plot (76 m from MRT Ratchadaphisek); the e2e test forces 2,000 m to show the caps working.
- **Geometry library unchanged** (Clipper). Bisection steps cut from 30 to 16 (≈ 5 mm on a 300 m range) for speed: full update median 12.7 ms, p95 34 ms in Node.
- **Allowed space drawn at 10 % opacity** under the design floors, so designs read clearly; a "Hide" option was added.
- **Not done / known gaps:** existing OSM buildings standing on the drawn plot are still drawn (MapLibre's `within` filter does not take polygons); BCO cl.52(6) 12 m front open space still not modelled; parking, EIA, FAR bonuses out of scope.

## 2026-12-12 evening — client-readiness pass
- **Soi width:** still the 8 m placeholder, labelled in the UI ("not measured yet"). The user's message offered "measured 8 m / keep 8 m placeholder, labelled" without choosing; I kept it labelled as a placeholder.
- **Hotel open space → 30 %** (was 10 %). Options: (a) 10 % because a hotel is named as a public building; (b) 30 % because of the "if also used for dwelling, item (1)" proviso in MR33 cl.6, MR55 cl.33 and BCO cl.52 and the definition of อาคารอยู่อาศัย (day and night, permanent or temporary). Chose (b): conservative, and the brief asks for accuracy. With more time: ask a Bangkok permit architect how district offices treat hotels. Offices stay at 10 %. Quotes in RULES.md.
- **Station exemption:** re-read; it only lifts the use prohibition, which is all the engine applied it to. No change.
- **First load:** the example plot (62 × 56.3 m) is preloaded and the panel is computed from it before the map has loaded, so the answer shows without drawing. The largest passing design is selected after each new plot (courtyard at W = 8 m); the red tower is one click away.
- **Hiding OSM buildings on the plot:** OpenFreeMap building features carry OSM ids, so the building layers get an id filter. A building is hidden if ≥ 20 m² or ≥ 30 % of its footprint overlaps the plot (avoids hiding neighbours that only touch the boundary). Re-evaluated on every update and on map idle (new tiles).
- **Layer order:** design floors are drawn before the translucent allowed space. The other way round, the allowed space's depth hid the design inside it.
- **Break-it behaviour:** W empty / negative / NaN → 0; road edge out of range → none (high-rise refused, "No road edge chosen"); self-crossing outline → message, no results; < 3 corners → message; tiny plot → "Nothing fits" panel; slivers with < 50 m² → "Nothing useful can be built"; a compute exception → message, panel kept (never blank).
- **Front open space (BCO cl.52(6)/53) modelled** as a checklist row (≈ 30 min), not as a change to the allowed space: it constrains where the ground floor sits relative to the road, which the designs already satisfy. Simplifications are listed in RULES.md.
- **Assumptions section** in the UI lists plan version, example plot, floor height, hotel room size, operating area, stations, OSM heights and what is not modelled, and a not-legal-advice note.

## 2026-12-12 — final: soi width, code freeze
- **Soi width W: not measured. Kept 8 m as a labelled placeholder** (user's final decision). เขตทาง needs a land-office map or survey; this one input flips the result from low-rise (FAR ~2.9) to high-rise (FAR 7) at 10 m, so the tool makes it the most visible input. (Example plot: W 8 → courtyard 9,999 m² ≈ FAR 2.85; W 10 → tower 24,544 m² = FAR 7.0.)
- **Code freeze:** no more features. Only the submission write-up (by the user) and doc fixes from here.
