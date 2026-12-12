# TECH-PLAN.md — how the tool will be built (no code yet)

Written 2026-12-11. Rules come from RULES.md, decisions from DECISIONS.md. Library choices marked **[spike]** get a 30–60 min check in the first coding session before we commit to them.

## 1. What it does (one screen)
Left panel: inputs, the rules that apply, and two or more designs, each with a pass/fail checklist. Main view: a 3D map with the plot, its real neighbours and roads, the allowed space (translucent), and the selected design.

Inputs: plot polygon (drawn on the map), zone (ย.8/ย.9/ย.10 dropdown), which plot edges face a road (auto-detected, user can override), the road's เขตทาง per road edge (number input, measured default), and building type (condo in v1; the type drives which rules switch on).

## 2. Stack
| Layer | Choice | Why |
|---|---|---|
| App | **Vite + TypeScript**, no framework, or a thin one (Preact) | Fast start. Static output. Nothing server-side to break. |
| Base map | **MapLibre GL JS** + a free, key-free vector tile source (OpenFreeMap) **[spike]** | Open source, no API key in the repo (CLAUDE.md: no secrets), handles 3D pitch and rotation. |
| 3D layers | **deck.gl** via `MapboxOverlay` on MapLibre: extruded `SolidPolygonLayer` / `PolygonLayer` | Extruded polygons are all we need (context buildings, envelope slices, designs). GPU-instanced, smooth with thousands of buildings, cheap per-layer data updates. |
| Drawing the plot | **terra-draw** (MapLibre adapter) **[spike]**. Fallback: a minimal click-to-place-vertex tool of our own | Any shape, vertex drag, live change events. |
| 2D geometry | **Clipper2** (JS port) for offsets and booleans **[spike]**. Fallback: `polygon-clipping` + our own strip buffers | Robust union and difference on concave polygons. Integer coordinates (mm) avoid float slivers. |
| Projection | Local metric frame: equirectangular around the plot centroid (error < 0.1 % over 1 km) | All rules are in metres. Convert lon/lat ↔ metres once at the edges of the pipeline. |
| Tests | **Vitest** on the geometry and rules modules | Hand-checked cases (rectangle plot, known road width) prove "floor areas add up". |
| Deploy | Static site on **Vercel** (`.vercel` already in .gitignore). Public repo on GitHub | The brief needs an open live link and a public repo. |

## 3. Site data (real surroundings)
- **Buildings:** OSM building footprints, extruded by `height`, else `building:levels × 3.2 m`, else a default by `building=*` type (marked "estimated" on hover). Fetched from Overpass for a ~600 m radius around the plot, using a small bbox query with a descriptive User-Agent (LESSONS: area queries overloaded the public server).
  - **Bundled snapshot:** the example plot's neighbourhood is fetched once at build time and shipped as static GeoJSON, so the demo never depends on Overpass being up. Drawing elsewhere triggers a live fetch, with a cache.
  - **Alternative [spike]:** Overture Maps buildings, which fill in more heights for Bangkok. Pick whichever covers Ratchada better, and write the call in DECISIONS.md.
  - Not chosen for v1: Google Photorealistic 3D Tiles, because they need an API key and Cesium, and are heavier. That is the "with more time" option.
- **Roads:** OSM `highway=*` centrelines, drawn as lines. Used to auto-detect which plot edges face a road (an edge within ~15 m of a centreline and roughly parallel to it).
- **Road width (เขตทาง):** never from OSM (no `width` tags, and OSM would give carriageway width anyway). The user enters it per road edge. The example plot ships with a **measured** default, from facade-to-facade distance across the soi on imagery / OSM footprints, labelled as an estimate.
- **Rail:** OSM `railway=station` for MRT/BTS, shown on the map so the "~150 m from MRT" context is visible.

## 4. How the allowed space is computed (any plot shape)
Core idea: **every setback is "remove a strip along some edges"**, and **every height-dependent rule is "a different set of strips at a different height"**. The envelope is therefore a stack of floor slices, each = plot − union of edge strips.

### 4.1 Per-edge strips (handles concave and irregular plots)
For each plot edge *i*, the rules give a setback dᵢ(h) that depends on the edge type (road edge vs neighbour edge) and on the height h:
- Road edge with right-of-way W (MR55 cl.41 / BCO cl.50, for buildings > 2 storeys or > 8 m): W < 10 → d = max(0, 6 − W/2); 10 ≤ W ≤ 20 → d = W/10; W > 20 → d = 2. For h ≥ 23 m (high-rise) → d = max(that, 6) (MR33 cl.4). For > 3 storeys add the BCO cl.52(6) front-yard depth (12 m) unless the design uses the cl.53 route.
- Neighbour edge: walls with openings → 2 m (h ≤ 9) / 3 m (h > 9) (MR55 cl.50 / BCO cl.54). At least 1 m (h ≤ 15) / 2 m (h > 15) (BCO cl.55). 6 m when the building is high-rise or extra-large (MR33 cl.4).

Strip for edge i = the segment buffered by dᵢ (a rectangle along the inside plus round caps at its ends, so corners stay correct). **Buildable(h) = Plot − ⋃ᵢ Strip(edge i, dᵢ(h))**. This uses only polygon difference and union, so it works for any simple polygon, concave ones included. Strips with different widths meet correctly at vertices, which a single uniform inset cannot do.

### 4.2 Height plane (MR55 cl.44, BCO cl.49)
At a point p at distance s from a road edge with right-of-way W: H(p) ≤ 2(W + s). At slice height h this becomes "stay at least s(h) = h/2 − W from that road edge", which is **just another road-edge strip** of width max(dᵢ(h), h/2 − W). With two roads, the wider road governs under the cl.45/46 conditions; v1 implements the corner case (cl.46) and flags the two-parallel-roads case.

### 4.3 Slicing
- Slice the envelope every floor-to-floor height (3.0 m default, user-editable) from 0 up to the cap. **Cap** = 23 m if the MR33 cl.2 road test fails (W < 10, or frontage < 12 m), else the height where Buildable(h) becomes empty.
- Each slice is Buildable(h). Render it as an extruded polygon from h to h+3 (translucent, colour by the rule that bites hardest).
- When the user changes a rule input, the affected slices visibly shrink. The brief asks that "each rule visibly changes it". A per-rule toggle in the panel shows the envelope with and without each rule.

### 4.4 Floor area and open space
- **FAR cap:** GFA ≤ FAR(zone) × A (cl.15–17).
- **Open space:** required = max(O1 = OSR × GFA, O2 = 0.3A if high-rise/XL, O3 = 0.3 × Fmax, O4 = 0.3A). Permeable ≥ 0.5 × O1. Open space is counted as A − ground footprint. So **max footprint = A − required open space**, which depends on GFA. Solve by iterating (2–3 rounds converge, because O1 is linear in GFA).
- **Floor areas add up:** the UI shows per-floor areas summed to GFA, GFA/A = achieved FAR, and footprint/A, from the same polygons that are rendered. Unit tests assert the identity.

### 4.5 Designs (at least two, generated, each with a checklist)
Generated from the envelope, not hand-modelled:
1. **Tower on podium:** a podium of 3–5 floors fills Buildable(h) up to the max footprint. A tower plate (default 800–1,200 m², user slider) is placed inside the high slices, centred away from road strips. Floors are added until the FAR cap or the envelope top.
2. **Mid-rise slab (< 23 m):** stays below the high-rise threshold, so MR33 does not apply and setbacks are smaller. Useful exactly when the soi is < 10 m.
3. (Stretch) **Courtyard / L-block.**

Each design's checklist has one row per rule (FAR, O1, O1b, O2, O3, O4, each setback class, the height plane, the 23 m / 10,000 m² road test, BCO 52(6)/53), each showing required vs achieved and the clause number. A design fails visibly if any row fails, for example tower-on-podium on a 6 m soi.

## 5. Keeping it smooth and live
- **One pure function:** `compute(inputs) → {rules, slices, designs, checks}`. There is no hidden state, so every input change triggers one recompute, and the result replaces the deck.gl layer data.
- **Cost:** about 25 slices × (one union of < 50 strips + one difference) on a polygon of < 50 vertices takes milliseconds. Designs reuse the slices. Recompute is throttled to one per animation frame during vertex drag (`requestAnimationFrame`, latest input wins).
- **Fallback if profiling shows > 12 ms:** move `compute` into a Web Worker and keep the last result on screen until the new one arrives.
- **Render:** the context-building layer is created once and never rebuilt (stable data reference). Only the envelope and design layers change, via deck.gl `updateTriggers`. Context buildings are clipped to the ~600 m radius. Target: 60 fps orbit on an integrated-GPU laptop. Measured with the Chrome Performance panel and noted in the one-pager.
- **No reload:** all state lives in memory and is mirrored to the URL hash (plot vertices, zone, W, type), so a link reproduces a scenario. That also helps the reviewers who "will try to break it".

## 6. Robustness ("we will try to break it")
- Self-intersecting plot → reject with a clear message (no silent fix).
- Plot too small or thin for any slice → the envelope is empty and the checklist says why.
- W = 0 or no road edge → "no public road frontage": the building fails MR33 cl.2 and is capped at < 23 m and < 10,000 m².
- Huge plot (> 5 ha) → still computes. Warn that the 2013 plan's large-site rules are out of scope.
- Every number shown has a units label and a clause reference. The rules come from one `rules.ts` table with a citation per rule.

## 7. Order of work (when coding starts)
1. Spikes: MapLibre + deck.gl + terra-draw together; Clipper2 per-edge strips on a concave polygon; OSM vs Overture building heights around Soi Ratchada 19. Log the outcomes.
2. The geometry core (`compute`) + Vitest with hand-calculated cases.
3. Map, drawing, context buildings, envelope slices.
4. Designs + checklists.
5. Polish (client-ready look), performance pass, deploy, README.

## 8. Open items that affect the build
- The example soi's right-of-way is **not measured yet**. It decides whether a high-rise is legal on the example plot.
- The BCO 2544 amendments and its precedence vs MR55 are unchecked. Mitigated by applying the strictest rule.
- The zone comes from a listing for the example plot. The zone map is unavailable, so it is a dropdown.
