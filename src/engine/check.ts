// Independent pass/fail checklist for a design. It re-measures the design's floor polygons against the rules and
// does not reuse the allowed-space tiers, so a bug in the generator (or a hand-made design) shows up as a red row.
import { sanitize, type Inputs, type Result } from './envelope';
import type { Design } from './designs';
import {
  ZONES, TYPES, HIGH_RISE_M, EXTRA_LARGE_M2, BIG_GFA_M2, MR33_SETBACK, MR33_MIN_FRONTAGE, MR33_MIN_ROW, MR33_MIN_ROW_BIG,
  roadSetbackCl41, sideSetbackCl50, openSpaceShare, HOTEL_GFA_PER_ROOM, CLAUSES,
} from './rules';
import { type Pt, type Multi, multiArea, difference, distToRoadLine, segSegDist, multiEdges, closeRing, edgeLength, roadFrame } from './geom';

/** Even-odd point-in-region test over every ring. */
function inside(p: Pt, m: Multi): boolean {
  let c = false;
  for (const poly of m) for (const r of poly) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

export type Status = 'pass' | 'fail' | 'info';
export interface CheckRow { rule: string; required: string; actual: string; clause: string; status: Status }
export interface CheckResult {
  rows: CheckRow[];
  pass: boolean;
  failures: string[];
  gfa: number;
  height: number;
  isHighRiseOrXL: boolean;
}

const n = (x: number, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const TOL = 0.005; // m / m²: rounding tolerance

export function checkDesign(d: Design, raw: Inputs, r: Result): CheckResult {
  const inp = sanitize(raw);
  const rows: CheckRow[] = [];
  const add = (rule: string, required: string, actual: string, clause: string, ok: boolean | null) =>
    rows.push({ rule, required, actual, clause, status: ok === null ? 'info' : ok ? 'pass' : 'fail' });
  const ring = inp.ring;
  const A = r.plotArea;
  const W = Math.max(0, inp.W);
  const type = inp.type ?? 'condo';
  const z = ZONES[inp.zone];
  const floors = d.floors;

  // Re-measure: never use the generator's stored areas.
  const areas = floors.map((f) => multiArea(f.geom));
  const gfa = areas.reduce((a, b) => a + b, 0);
  const H = floors.length ? Math.max(...floors.map((f) => f.z1)) : 0;
  const fmax = Math.max(0, ...areas);
  const ground = areas[0] ?? 0;
  const isHR = H >= HIGH_RISE_M - TOL;
  const isXL = gfa >= EXTRA_LARGE_M2 || fmax >= EXTRA_LARGE_M2;
  const big = isHR || isXL;

  if (!floors.length) {
    add('Design exists', '≥ 1 floor of ≥ 50 m²', 'nothing fits', 'allowed space', false);
    return { rows, pass: false, failures: ['Nothing fits'], gfa: 0, height: 0, isHighRiseOrXL: false };
  }

  add('Building class', '—', `${n(H, 1)} m, ${n(gfa)} m²: ${big ? `${isHR ? 'high-rise' : ''}${isHR && isXL ? ' + ' : ''}${isXL ? 'extra-large' : ''}` : 'neither high-rise nor extra-large'}`, CLAUSES.defs, null);

  // Floor areas add up (generator's stated total vs re-measured floors).
  add('Floor areas add up', `Σ floors = stated total`, `${n(gfa)} m² vs ${n(d.gfa)} m²`, 'arithmetic', Math.abs(gfa - d.gfa) < 1);

  // Inside the plot.
  const plot = [closeRing(ring)];
  const outside = floors.reduce((s, f) => s + multiArea(difference(f.geom, [plot])), 0);
  add('Inside the plot', '0 m² outside', `${n(outside, 1)} m² outside`, 'plot boundary', outside < 0.5);

  // FAR.
  add('FAR', `≤ ${z.far.toFixed(2)} (${n(z.far * A)} m²)`, `${(gfa / A).toFixed(2)} (${n(gfa)} m²)`, z.clause, gfa <= z.far * A + TOL);

  // City-plan land-use limit for the type.
  const lu = r.landUse;
  if (type === 'hotel') {
    const rooms = Math.floor(gfa / HOTEL_GFA_PER_ROOM);
    const maxRooms = Number.isFinite(lu.cap) ? Math.round(lu.cap / HOTEL_GFA_PER_ROOM) : Infinity;
    add('Use: hotel rooms', Number.isFinite(maxRooms) ? `≤ ${maxRooms} rooms` : 'no limit (exception applies)', `≈ ${rooms} rooms (32 m² net/key, 60 % efficiency)`, lu.clause, rooms <= maxRooms);
  } else {
    add(`Use: ${TYPES[type].label.split(' (')[0].toLowerCase()} floor area`, Number.isFinite(lu.cap) ? `≤ ${n(lu.cap)} m²` : 'no limit', `${n(gfa)} m²`, lu.clause, gfa <= lu.cap + TOL);
  }

  // MR33 road test (only if high-rise or extra-large).
  const hasRoad = inp.roadEdge !== null;
  const frontage = hasRoad ? edgeLength(ring, inp.roadEdge!) : 0;
  const needW = gfa > BIG_GFA_M2 ? MR33_MIN_ROW_BIG : MR33_MIN_ROW;
  if (big) {
    add('Road access (high-rise / XL)', `W ≥ ${needW} m, frontage ≥ ${MR33_MIN_FRONTAGE} m`, hasRoad ? `W ${n(W, 1)} m, frontage ${n(frontage, 1)} m` : 'no road edge',
      CLAUSES.roadTest, hasRoad && W >= needW && frontage >= MR33_MIN_FRONTAGE);
  } else add('Road access (high-rise / XL)', 'not needed (< 23 m and < 10,000 m²)', '—', CLAUSES.roadTest, true);

  // Setbacks: exact minimum distance from every floor edge to each plot edge.
  const cl41 = roadSetbackCl41(W);
  const needRoad = big ? Math.max(cl41.d, MR33_SETBACK) : cl41.d;
  const needSide = big ? MR33_SETBACK : sideSetbackCl50(H);
  let minRoad = Infinity, minSide = Infinity, worstPlane = -Infinity, worstFloor = -1, worstLimit = 0;
  for (const f of floors) {
    const edges = multiEdges(f.geom);
    let sRoad = Infinity;
    for (const [p] of edges) if (hasRoad) sRoad = Math.min(sRoad, distToRoadLine(ring, inp.roadEdge!, p));
    if (hasRoad) {
      minRoad = Math.min(minRoad, sRoad);
      const limit = 2 * (W + sRoad); // MR55 cl.44
      if (f.z1 - limit > worstPlane) { worstPlane = f.z1 - limit; worstFloor = f.index; worstLimit = limit; }
    }
    for (let i = 0; i < ring.length; i++) {
      if (i === inp.roadEdge) continue;
      const a = ring[i] as Pt, b = ring[(i + 1) % ring.length] as Pt;
      for (const [p, q] of edges) minSide = Math.min(minSide, segSegDist(p, q, a, b));
    }
  }
  if (hasRoad) add('Road setback', `≥ ${n(needRoad, 1)} m`, `${n(minRoad, 2)} m`, big && MR33_SETBACK > cl41.d ? CLAUSES.mr33Setback : CLAUSES.roadSetback, minRoad >= needRoad - TOL);
  add('Side / rear setback', `≥ ${n(needSide, 1)} m`, `${n(minSide, 2)} m`, big ? CLAUSES.mr33Setback : CLAUSES.sideSetback, minSide >= needSide - TOL);
  if (hasRoad && worstFloor >= 0) {
    const wf = floors[worstFloor];
    add('Height plane H ≤ 2(W + s)', `each floor top ≤ 2 × (${n(W, 1)} + its distance from the road)`,
      `worst: floor ${worstFloor + 1}, top ${n(wf.z1, 1)} m vs limit ${n(worstLimit, 1)} m`, CLAUSES.heightPlane, worstPlane <= TOL);
  }

  // Front open space. BCO 2544 cl.52(6): buildings > 2 storeys or > 8 m need a front open space ≥ 6 m wide (≥ 12 m if
  // > 3 storeys), continuous for ≥ 1/6 of the building's outer perimeter. cl.53: a building on a public way does not
  // need it if its wall on the road side is longer than 1/8 of that perimeter and ≤ 20 m from the road.
  // Measured on the ground floor; the "connected to a ≥ 6 m internal road" part of cl.52(6) is not checked.
  if (hasRoad && (floors.length > 2 || H > 8)) {
    const g0 = floors[0].geom;
    const { n: inward, toUV } = roadFrame(ring, inp.roadEdge!);
    let P = 0, facing = 0;
    for (const poly of g0) {
      const r = poly[0];
      for (let i = 0; i < r.length - 1; i++) {
        const p = r[i] as Pt, q = r[i + 1] as Pt;
        P += Math.hypot(q[0] - p[0], q[1] - p[1]);
        const [pu, pv] = toUV(p), [qu, qv] = toUV(q);
        if (Math.abs(qv - pv) >= Math.abs(qu - pu)) continue; // not roughly parallel to the road
        const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const probe: Pt = [m[0] - inward[0] * 0.05, m[1] - inward[1] * 0.05]; // a step toward the road
        if (inside(probe, g0)) continue; // wall faces away from the road
        if (Math.max(pv, qv) <= 20) facing += Math.abs(qu - pu);
      }
    }
    const pass53 = facing > P / 8;
    const needFront = floors.length > 3 ? 12 : 6;
    const pass526 = minRoad >= needFront - TOL && frontage >= P / 6;
    add('Front open space',
      `cl.53: road-side wall ≤ 20 m from the road and > 1/8 of perimeter (${n(P / 8, 1)} m); else cl.52(6): ≥ ${needFront} m deep front space`,
      pass53 ? `road-side wall ${n(facing, 1)} m within 20 m (cl.53 applies)` : `road-side wall ${n(facing, 1)} m; front space ${n(minRoad, 1)} m deep, frontage ${n(frontage, 1)} m vs ${n(P / 6, 1)} m`,
      'BCO 2544 cl.52(6) / cl.53', pass53 || pass526);
  }

  // Open space = plot − ground floor (conservative). Required = strictest rule.
  const share = openSpaceShare(type);
  const o1 = z.osr * gfa, o2 = big ? share * A : 0, o3 = share * fmax, o4 = share * A;
  const req = Math.max(o1, o2, o3, o4);
  const open = A - ground;
  const which = req === o1 ? `O1 OSR ${n(z.osr * 100, 1)} % × floor area` : req === o4 ? `O4 ${share * 100} % of land` : req === o2 ? `O2 ${share * 100} % of land` : `O3 ${share * 100} % of largest floor`;
  add('Open space', `≥ ${n(req)} m² (${which})`, `${n(open)} m² (${n((open / A) * 100, 1)} % of plot)`, `${z.clause}; ${big ? 'MR33 cl.6; ' : ''}MR55 cl.33; BCO cl.52`, open >= req - TOL);
  add('Permeable planting', `≥ ${n(0.5 * o1)} m² of the open space`, `${n(open)} m² available: landscape plan must plant ≥ ${n(0.5 * o1)} m²`, z.clause, null);

  // Low-rise designs must also stay below the limits that would make them high-rise (statement, not a rule).
  const failures = rows.filter((x) => x.status === 'fail').map((x) => x.rule);
  return { rows, pass: failures.length === 0, failures, gfa, height: H, isHighRiseOrXL: big };
}
