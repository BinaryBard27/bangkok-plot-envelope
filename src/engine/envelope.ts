// The allowed-space engine: one pure function, compute(inputs) → both cases, the governing one, and every rule value.
import {
  ZONES, type Zone, HIGH_RISE_M, EXTRA_LARGE_M2, BIG_GFA_M2, roadSetbackCl41, sideSetbackCl50, MR33_SETBACK,
  MR33_MIN_FRONTAGE, MR33_MIN_ROW, MR33_MIN_ROW_BIG, type BuildingType, openSpaceShare, landUse, type LandUse,
} from './rules';
import { type Ring, type Multi, type PCPoly, signedArea, multiArea, closeRing, edgeLength, edgeCapsule, roadBand, difference } from './geom';

export interface Inputs {
  ring: Ring; // plot outline in local metres, open ring, ≥ 3 points
  roadEdge: number | null; // index i of the edge ring[i] → ring[i+1] that faces the public road
  W: number; // right-of-way (เขตทาง) of that road, m
  zone: Zone;
  type?: BuildingType; // default condo
  stationDist?: number; // m to the nearest mass-transit station, default Infinity
  floorHeight?: number; // m floor-to-floor, default 3.2
}

export const DEFAULT_FLOOR_HEIGHT = 3.2;

/** Clean user inputs once: W not finite or < 0 → 0; road edge not a valid edge index → none; bad floor height → default. */
export function sanitize(inp: Inputs): Inputs {
  const n = inp.ring.length;
  const e = inp.roadEdge;
  return {
    ...inp,
    W: Number.isFinite(inp.W) && inp.W > 0 ? inp.W : 0,
    roadEdge: e !== null && Number.isInteger(e) && e >= 0 && e < n ? e : null,
    floorHeight: inp.floorHeight !== undefined && Number.isFinite(inp.floorHeight) && inp.floorHeight >= 2 ? inp.floorHeight : DEFAULT_FLOOR_HEIGHT,
    stationDist: inp.stationDist !== undefined && Number.isFinite(inp.stationDist) && inp.stationDist >= 0 ? inp.stationDist : Infinity,
  };
}

export interface Tier {
  base: number; // m
  top: number; // m
  floors: number;
  area: number; // m² per floor in this tier (geometric envelope)
  geom: Multi;
  heightPlaneBinds: boolean;
}

export interface OpenSpace {
  o1: number; o1b: number; o2: number; o3: number; o4: number;
  required: number; governing: 'O1' | 'O2' | 'O3' | 'O4';
}

export type CaseId = 'low' | 'high';

export interface CaseResult {
  id: CaseId;
  label: string;
  allowed: boolean;
  whyNot: string[];
  roadSetback: number;
  roadSetbackRule: string;
  sideSetback: number;
  sideSetbackRule: string;
  heightCap: number | null; // m, null = none besides the envelope
  tiers: Tier[];
  envelopeTop: number; // m
  groundFootprint: number; // m², geometric (setbacks only)
  maxCoverage: number; // m², A − required open space
  openSpace: OpenSpace;
  gfaCap: number; // m², min of the caps below
  gfaCapReason: string;
  gfa: number; // achievable floor area, m²
  floorsUsed: number;
  buildingHeight: number; // m
  achievedFar: number;
  floorAreas: number[]; // m² per floor actually used; sums to gfa
}

export interface Result {
  ok: boolean;
  error?: string;
  plotArea: number;
  far: number;
  osr: number;
  maxGfaByFar: number;
  landUse: LandUse;
  floorHeight: number;
  frontage: number | null;
  roadTest: { pass: boolean; reasons: string[] };
  low: CaseResult;
  high: CaseResult;
  governing: CaseId;
  ms: number;
}

const EPS_AREA = 1; // m²: anything smaller is treated as empty

export function compute(raw: Inputs): Result {
  const t0 = performance.now();
  const inp = sanitize(raw);
  const fh = inp.floorHeight && inp.floorHeight >= 2 ? inp.floorHeight : DEFAULT_FLOOR_HEIGHT;
  const lu = landUse(inp.type ?? 'condo', inp.zone, Math.max(0, inp.W), inp.stationDist ?? Infinity);
  const ring = inp.ring;
  const A = Math.abs(signedArea(ring));
  const z = ZONES[inp.zone];
  const W = Math.max(0, inp.W);
  const hasRoad = inp.roadEdge !== null && inp.roadEdge >= 0 && inp.roadEdge < ring.length;
  const frontage = hasRoad ? edgeLength(ring, inp.roadEdge!) : null;

  const reasons: string[] = [];
  if (!hasRoad) reasons.push('No road edge chosen: no public-road frontage');
  else {
    if (W < MR33_MIN_ROW) reasons.push(`Road right-of-way ${fmt(W)} m < ${MR33_MIN_ROW} m`);
    if (frontage! < MR33_MIN_FRONTAGE) reasons.push(`Frontage ${fmt(frontage!)} m < ${MR33_MIN_FRONTAGE} m`);
  }
  const roadTest = { pass: reasons.length === 0, reasons };

  const low = computeCase('low', ring, A, inp, W, fh, roadTest.pass, lu);
  const high = computeCase('high', ring, A, inp, W, fh, roadTest.pass, lu);
  const governing: CaseId = high.allowed && high.gfa > low.gfa ? 'high' : 'low';

  return {
    ok: true, plotArea: A, far: z.far, osr: z.osr, maxGfaByFar: z.far * A, landUse: lu, floorHeight: fh, frontage, roadTest,
    low, high, governing, ms: performance.now() - t0,
  };
}

function computeCase(id: CaseId, ring: Ring, A: number, inp: Inputs, W: number, fh: number, roadPass: boolean, lu: LandUse): CaseResult {
  const share = openSpaceShare(inp.type ?? 'condo');
  const z = ZONES[inp.zone];
  const isHigh = id === 'high';
  const hasRoad = inp.roadEdge !== null;
  const cl41 = roadSetbackCl41(W);

  // Setbacks. Low-rise: a condo taller than 9 m (≥ 4 floors), so cl.50 gives 3 m. High-rise: MR33 cl.4, 6 m all round.
  const lowTop = Math.floor((HIGH_RISE_M - 1e-6) / fh) * fh; // highest floor top that stays < 23 m
  const sideSetback = isHigh ? MR33_SETBACK : sideSetbackCl50(lowTop);
  const sideSetbackRule = isHigh ? 'MR33 cl.4: 6 m (high-rise / extra-large)' : `MR55 cl.50: ${sideSetback} m (walls with openings, 9 < H < 23 m)`;
  const roadSetback = hasRoad ? (isHigh ? Math.max(cl41.d, MR33_SETBACK) : cl41.d) : 0;
  const roadSetbackRule = !hasRoad ? 'no road edge' : isHigh && MR33_SETBACK > cl41.d ? `MR33 cl.4: 6 m (cl.41 alone: ${fmt(cl41.d)} m)` : `MR55 cl.41: ${cl41.band}`;

  const reach = 2 * Math.sqrt(A) + 1000;
  const sideClips: PCPoly[] = [];
  for (let i = 0; i < ring.length; i++) if (i !== inp.roadEdge) sideClips.push(...edgeCapsule(ring, i, sideSetback));
  const plot: PCPoly = [closeRing(ring)];
  const base = difference(plot, [...sideClips, ...(hasRoad ? roadBand(ring, inp.roadEdge!, roadSetback, reach) : [])]);
  const groundFootprint = multiArea(base);

  // Floor slices. Height plane MR55 cl.44: top of floor h ≤ 2(W + s) ⇔ s ≥ h/2 − W from the road boundary.
  const heightCap = isHigh ? null : lowTop;
  const maxFloors = isHigh ? 300 : Math.round(lowTop / fh);
  const tiers: Tier[] = [];
  for (let k = 0; k < maxFloors; k++) {
    const top = (k + 1) * fh;
    const planeD = hasRoad ? top / 2 - W : -Infinity;
    const binds = planeD > roadSetback;
    const geom = binds ? difference(base, roadBand(ring, inp.roadEdge!, planeD, reach)) : base;
    const area = binds ? multiArea(geom) : groundFootprint;
    if (area < EPS_AREA) break;
    const last = tiers[tiers.length - 1];
    if (last && Math.abs(last.area - area) < 0.01) {
      last.top = top;
      last.floors++;
    } else tiers.push({ base: top - fh, top, floors: 1, area, geom, heightPlaneBinds: binds });
  }
  const envelopeTop = tiers.length ? tiers[tiers.length - 1].top : 0;
  const sliceAreas = tiers.flatMap((t) => Array<number>(t.floors).fill(t.area));

  // Floor-area caps.
  let gfaCap = z.far * A;
  let gfaCapReason = `FAR ${z.far} × plot (${z.clause})`;
  if (!isHigh && EXTRA_LARGE_M2 < gfaCap) { gfaCap = EXTRA_LARGE_M2 - 1; gfaCapReason = '< 10,000 m² to stay below extra-large (MR33 cl.1)'; }
  if (isHigh && W < MR33_MIN_ROW_BIG && BIG_GFA_M2 < gfaCap) { gfaCap = BIG_GFA_M2; gfaCapReason = `≤ 30,000 m² because W < ${MR33_MIN_ROW_BIG} m (MR33 cl.2 para 2)`; }
  if (lu.cap < gfaCap) { gfaCap = lu.cap; gfaCapReason = `${lu.text} (${lu.clause})`; }
  const floorCap = isHigh ? Infinity : EXTRA_LARGE_M2 - 1; // any single floor ≥ 10,000 m² is extra-large

  // Open space depends on GFA (O1) and the largest floor (O3); coverage depends on open space. Iterate to a fixed point.
  let gfa = gfaCap;
  let floorAreas: number[] = [];
  let os: OpenSpace = openSpace(A, z.osr, gfa, 0, isHigh, share);
  for (let it = 0; it < 6; it++) {
    const cover = Math.max(0, A - os.required);
    floorAreas = [];
    let sum = 0;
    for (const s of sliceAreas) {
      if (sum >= gfaCap - 1e-6) break;
      const f = Math.min(s, cover, floorCap, gfaCap - sum);
      if (f < EPS_AREA) break;
      floorAreas.push(f);
      sum += f;
    }
    const next = openSpace(A, z.osr, sum, Math.max(0, ...floorAreas), isHigh, share);
    const done = Math.abs(sum - gfa) < 0.01 && Math.abs(next.required - os.required) < 0.01;
    gfa = sum;
    os = next;
    if (done) break;
  }
  const maxCoverage = Math.max(0, A - os.required);

  const whyNot: string[] = [];
  if (isHigh && !roadPass) whyNot.push('Fails the MR33 cl.2 road test');
  if (groundFootprint < EPS_AREA) whyNot.push('Setbacks leave no buildable footprint');
  const allowed = whyNot.length === 0;

  return {
    id, label: isHigh ? 'High-rise (MR33 applies)' : 'Low-rise (< 23 m, < 10,000 m²)',
    allowed, whyNot, roadSetback, roadSetbackRule, sideSetback, sideSetbackRule, heightCap, tiers, envelopeTop,
    groundFootprint, maxCoverage, openSpace: os, gfaCap, gfaCapReason,
    gfa: allowed ? gfa : 0, floorsUsed: allowed ? floorAreas.length : 0,
    buildingHeight: allowed ? floorAreas.length * fh : 0,
    achievedFar: allowed ? gfa / A : 0, floorAreas: allowed ? floorAreas : [],
  };
}

/** Required open space = max(O1 city-plan OSR × GFA, O2 MR33 30 % land if high-rise/XL, O3 MR55 30 % largest floor, O4 BCO 30 % land). */
export function openSpace(A: number, osr: number, gfa: number, fmax: number, isHigh: boolean, share = 0.3): OpenSpace {
  const o1 = osr * gfa;
  const o2 = isHigh ? share * A : 0;
  const o3 = share * fmax;
  const o4 = share * A;
  const all = { O1: o1, O2: o2, O3: o3, O4: o4 } as const;
  const governing = (Object.keys(all) as (keyof typeof all)[]).reduce((a, b) => (all[b] > all[a] ? b : a), 'O4');
  return { o1, o1b: 0.5 * o1, o2, o3, o4, required: all[governing], governing };
}

function fmt(n: number) {
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

/** Allowed geometry of floor k (0-based) in a case, or [] above the allowed space. */
export function allowedFloor(c: CaseResult, k: number, fh: number): Multi {
  const z = k * fh + 1e-6;
  for (const t of c.tiers) if (z >= t.base - 1e-6 && z < t.top) return t.geom;
  return [];
}
