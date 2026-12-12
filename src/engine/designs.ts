// Three concept designs, each sized automatically from the allowed space (tiers), the floor-area cap and open space.
// Designs are generated here and then judged by check.ts, which does NOT trust this file: it re-measures the geometry.
import { allowedFloor, sanitize, type Inputs, type Result, type CaseResult } from './envelope';
import { type Multi, type PCPoly, type Pt, multiArea, intersect, difference, offset, frameRect, roadFrame } from './geom';

export type DesignId = 'tower' | 'slab' | 'court';

export interface Floor {
  index: number; // 0 = ground
  z0: number;
  z1: number;
  geom: Multi;
  area: number;
}

export interface Design {
  id: DesignId;
  name: string;
  basis: CaseResult['id']; // which allowed space it was sized from
  note: string;
  floors: Floor[];
  gfa: number; // sum of floor areas
}

const MIN_FLOOR = 50; // m²: smaller floors are not worth building

/** Bounds of a region in the road frame. */
function uvBounds(m: Multi, toUV: (p: Pt) => Pt) {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const poly of m) for (const ring of poly) for (const p of ring) {
    const [u, v] = toUV(p as Pt);
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  return { u0, u1, v0, v1 };
}

/** Largest t in [lo, hi] with f(t) ≤ target, for f increasing in t (bisection). */
function fit(f: (t: number) => number, target: number, lo: number, hi: number): number {
  if (f(hi) <= target) return hi;
  for (let i = 0; i < 16; i++) { // 16 halvings of a ≤ 300 m range ≈ 5 mm
    const mid = (lo + hi) / 2;
    if (f(mid) <= target) lo = mid; else hi = mid;
  }
  return lo;
}

/**
 * Stack floors bottom-up: floor k = shape(k). Stops when a floor is empty or too small. A floor that would pass the
 * floor-area cap is trimmed from the back (trim) to the remaining area and becomes the top floor.
 */
function stack(shape: (k: number) => Multi, fh: number, cap: number, maxFloors: number, trim: (g: Multi, target: number) => Multi): Floor[] {
  const floors: Floor[] = [];
  let sum = 0;
  for (let k = 0; k < maxFloors; k++) {
    let geom = shape(k);
    let area = multiArea(geom);
    let last = false;
    if (sum + area > cap + 1e-6) {
      geom = trim(geom, cap - sum);
      area = multiArea(geom);
      last = true;
    }
    if (area < MIN_FLOOR) break;
    floors.push({ index: k, z0: k * fh, z1: (k + 1) * fh, geom, area });
    sum += area;
    if (last) break;
  }
  return floors;
}

const make = (id: DesignId, name: string, basis: CaseResult['id'], note: string, floors: Floor[]): Design => ({
  id, name, basis, note, floors, gfa: floors.reduce((s, f) => s + f.area, 0),
});

export function generateDesigns(raw: Inputs, r: Result): Design[] {
  const inp = sanitize(raw);
  const fh = r.floorHeight;
  const A = r.plotArea;
  const frameEdge = inp.roadEdge ?? 0;
  const { o, u, n, toUV } = roadFrame(inp.ring, frameEdge);
  const rect = (u0: number, u1: number, v0: number, v1: number): PCPoly => frameRect(o, u, n, u0, u1, v0, v1);
  /** Keep the part of g nearest the road with area ≤ target. */
  const trim = (g: Multi, target: number): Multi => {
    const b = uvBounds(g, toUV);
    const band = (d: number) => intersect(g, [rect(b.u0 - 1, b.u1 + 1, b.v0 - 1, b.v0 + d)]);
    return band(fit((d) => multiArea(band(d)), target, 0, b.v1 - b.v0 + 2));
  };

  // ---- 1. Podium + tower: high-rise rules. Podium fills the ground up to max coverage; tower plate at the back
  //         (away from the road, where the height plane allows the most height).
  const hi = r.high;
  const hiGround = allowedFloor(hi, 0, fh);
  const hb = uvBounds(hiGround, toUV);
  const podiumFloors = 4;
  // Podium floor ≤ max coverage, and the podium takes at most half of the floor-area cap (the tower gets the rest).
  const podTarget = Math.min(hi.maxCoverage, (0.5 * hi.gfaCap) / podiumFloors);
  const podDepth = fit((d) => multiArea(intersect(hiGround, [rect(hb.u0 - 1, hb.u1 + 1, hb.v0 - 1, hb.v0 + d)])), podTarget, 0, hb.v1 - hb.v0 + 2);
  const podMask = rect(hb.u0 - 1, hb.u1 + 1, hb.v0 - 1, hb.v0 + podDepth);
  const plate = Math.max(400, Math.min(1_500, 0.3 * A));
  const tw = Math.min(hb.u1 - hb.u0, Math.sqrt(plate * 1.6));
  const td = Math.min(hb.v1 - hb.v0, plate / Math.max(tw, 1));
  const uc = (hb.u0 + hb.u1) / 2;
  const towerMask = rect(uc - tw / 2, uc + tw / 2, hb.v1 - td, hb.v1 + 1);
  const towerShape = (k: number) => intersect(allowedFloor(hi, k, fh), [k < podiumFloors ? podMask : towerMask]);
  const tower = make('tower', 'Podium + tower', 'high',
    `${podiumFloors}-floor podium; tower plate ≈ ${Math.round(tw)} × ${Math.round(td)} m at the back of the plot. Sized from the high-rise allowed space.`,
    stack(towerShape, fh, hi.gfaCap, 300, trim));

  // ---- 2. Single slab: low-rise rules (< 23 m, < 10,000 m²), a bar along the road, every floor the same depth.
  const lo = r.low;
  const loGround = allowedFloor(lo, 0, fh);
  const lb = uvBounds(loGround, toUV);
  const nFloors = Math.max(1, lo.tiers.reduce((s, t) => s + t.floors, 0));
  const perFloor = Math.min(lo.maxCoverage, lo.gfaCap / nFloors);
  const slabDepth = fit((d) => multiArea(intersect(loGround, [rect(lb.u0 - 1, lb.u1 + 1, lb.v0 - 1, lb.v0 + d)])), perFloor, 0, lb.v1 - lb.v0 + 2);
  const slabMask = rect(lb.u0 - 1, lb.u1 + 1, lb.v0 - 1, lb.v0 + slabDepth);
  const slab = make('slab', 'Single slab', 'low',
    `${nFloors}-floor bar along the road, ${Math.round(slabDepth)} m deep. Stays under 23 m and 10,000 m², so MR33 does not apply.`,
    stack((k) => intersect(allowedFloor(lo, k, fh), [slabMask]), fh, lo.gfaCap, nFloors, trim));

  // ---- 3. Courtyard (or L-block on small plots): the governing case's allowed space with a courtyard cut out.
  const g = r[r.governing];
  const gGround = allowedFloor(g, 0, fh);
  let hole: Multi = [];
  let label = 'Courtyard block';
  let note = '';
  for (const w of [16, 14, 12, 10, 9]) {
    const yard = offset(gGround, -w);
    const yardArea = multiArea(yard);
    if (yardArea < 64) continue; // courtyard narrower than ~8 m is not a courtyard
    if (multiArea(gGround) - yardArea <= g.maxCoverage + 1e-6 || w === 9) { hole = yard; note = `${w} m deep wings around a ${Math.round(yardArea)} m² courtyard.`; break; }
  }
  if (!hole.length) {
    // L-block: cut the back corner away until the ground floor fits the coverage limit.
    label = 'L-block';
    const gb = uvBounds(gGround, toUV);
    const cut = (f: number) => rect(gb.u0 + (gb.u1 - gb.u0) * f, gb.u1 + 1, gb.v0 + (gb.v1 - gb.v0) * f, gb.v1 + 1);
    const f = 1 - fit((t) => multiArea(difference(gGround, [cut(1 - t)])), g.maxCoverage, 0, 0.6);
    hole = [cut(f)];
    note = `Back corner (${Math.round((1 - f) * 100)} % of width and depth) left open as garden.`;
  }
  const court = make('court', label, g.id, `${note} Sized from the ${g.id === 'high' ? 'high-rise' : 'low-rise'} allowed space.`,
    stack((k) => difference(allowedFloor(g, k, fh), hole as PCPoly[]), fh, g.gfaCap, 300, trim));

  return [tower, slab, court];
}
