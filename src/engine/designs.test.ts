import { describe, expect, it } from 'vitest';
import { compute, type Inputs } from './envelope';
import { generateDesigns, type Design } from './designs';
import { checkDesign } from './check';
import { type Ring, type Pt, distToRoadLine, multiEdges, frameRect, roadFrame, multiArea } from './geom';

const rect = (w: number, h: number): Ring => [[0, 0], [w, 0], [w, h], [0, h]];
const EXAMPLE = rect(62, 56.3); // ≈ 3,490 m², road on edge 0 (the 62 m side)

function run(inp: Inputs) {
  const r = compute(inp);
  const ds = generateDesigns(inp, r);
  return { r, ds, checks: ds.map((d) => checkDesign(d, inp, r)) };
}
const base = (over: Partial<Inputs> = {}): Inputs => ({ ring: EXAMPLE, roadEdge: 0, W: 10, zone: 'y9', type: 'condo', stationDist: 100, floorHeight: 3.2, ...over });

/** Direct geometric check of MR55 cl.44 on a design: every floor top ≤ 2 × (W + that floor's distance from the road). */
function assertHeightPlane(d: Design, inp: Inputs) {
  for (const f of d.floors) {
    const s = Math.min(...multiEdges(f.geom).map(([p]) => distToRoadLine(inp.ring, inp.roadEdge!, p)));
    expect(f.z1).toBeLessThanOrEqual(2 * (inp.W + s) + 1e-6);
  }
}

describe('designs on the example plot (62 × 56.3 m, ย.9, condo, floor-to-floor 3.2 m)', () => {
  it('W = 10 m: all three designs pass every rule; tower is high-rise and respects the height plane', () => {
    const inp = base();
    const { ds, checks } = run(inp);
    expect(ds.map((d) => d.id)).toEqual(['tower', 'slab', 'court']);
    checks.forEach((c, i) => expect(c.failures, ds[i].name).toEqual([]));
    const tower = ds[0];
    expect(checks[0].height).toBeGreaterThan(32); // taller than 2 × (10 + 6) …
    assertHeightPlane(tower, inp); // … so its upper floors must step back from the road, and they do
    for (const d of ds) assertHeightPlane(d, inp);
  });

  it('the user\'s case: a 36 m box at the 6 m road setback (W = 10) FAILS the height plane (limit 32 m)', () => {
    const inp = base();
    const r = compute(inp);
    const { o, u, n } = roadFrame(inp.ring, 0);
    const box = [frameRect(o, u, n, 6, 56, 6, 50.3)];
    const floors = Array.from({ length: 12 }, (_, k) => ({ index: k, z0: k * 3, z1: (k + 1) * 3, geom: box, area: multiArea(box) }));
    const bad: Design = { id: 'tower', name: 'naive box', basis: 'high', note: '', floors, gfa: floors.reduce((s, f) => s + f.area, 0) };
    const c = checkDesign(bad, inp, r);
    expect(c.failures).toContain('Height plane H ≤ 2(W + s)');
    const row = c.rows.find((x) => x.rule.startsWith('Height plane'))!;
    expect(row.actual).toContain('limit 32.0 m');
  });

  it('W = 8 m: podium + tower FAILS the MR33 road test (shown red); slab and courtyard pass', () => {
    const { checks } = run(base({ W: 8 }));
    expect(checks[0].failures).toEqual(['Road access (high-rise / XL)']);
    expect(checks[1].failures).toEqual([]);
    expect(checks[2].failures).toEqual([]);
  });

  it('floor areas add up, and no design exceeds FAR × plot area', () => {
    for (const W of [6, 8, 10, 12, 20]) {
      const { r, ds, checks } = run(base({ W }));
      ds.forEach((d, i) => {
        expect(d.floors.reduce((s, f) => s + f.area, 0)).toBeCloseTo(d.gfa, 6);
        expect(checks[i].gfa).toBeCloseTo(d.gfa, 3);
        expect(d.gfa).toBeLessThanOrEqual(r.maxGfaByFar + 1e-6);
      });
    }
  });
});

describe('building types', () => {
  it('office in ย.8, W 8 m, no station within 500 m → ≤ 1,000 m² (cl.15 (12)), and designs respect it', () => {
    const { r, ds, checks } = run(base({ zone: 'y8', type: 'office', W: 8, stationDist: 2000 }));
    expect(r.landUse.cap).toBe(1000);
    for (const d of ds) expect(d.gfa).toBeLessThanOrEqual(1000);
    checks.forEach((c) => expect(c.failures).not.toContain('Use: office floor area'));
  });
  it('office in ย.9 near MRT (100 m) → no 10,000 m² cap; far from MRT on an 8 m soi → capped', () => {
    expect(run(base({ type: 'office', stationDist: 100 })).r.landUse.cap).toBe(Infinity);
    expect(run(base({ type: 'office', stationDist: 2000, W: 8 })).r.landUse.cap).toBe(10_000);
  });
  it('hotel in ย.9 on an 8 m soi far from MRT → ≤ 80 rooms', () => {
    const { r, checks } = run(base({ type: 'hotel', stationDist: 2000, W: 8 }));
    expect(Math.round(r.landUse.cap / (32 / 0.6))).toBe(80);
    checks.forEach((c) => expect(c.failures).not.toContain('Use: hotel rooms'));
  });
  it('offices use the 10 % open-space rules (MR33 cl.6(2), MR55 cl.33(2), BCO cl.52(2)) → more floor area fits low', () => {
    const condo = run(base({ W: 8 })).r.low.maxCoverage;
    const office = run(base({ W: 8, type: 'office' })).r.low.maxCoverage;
    expect(office).toBeGreaterThan(condo);
  });
  it('hotels keep the 30 % residential open space (item (2) proviso: also used for dwelling)', () => {
    const condo = run(base({ W: 8 })).r.low.maxCoverage;
    const hotel = run(base({ W: 8, type: 'hotel' })).r.low.maxCoverage;
    expect(hotel).toBeCloseTo(condo, 0);
  });
});

describe('designs on all test shapes stay legal', () => {
  const shapes: Record<string, Ring> = {
    rectangle: rect(60, 58),
    L: [[0, 0], [60, 0], [60, 30], [30, 30], [30, 60], [0, 60]],
    triangle: [[0, 0], [80, 0], [40, 69.28]],
    irregular12: [[0, 0], [35, -4], [62, 3], [70, 22], [58, 30], [66, 48], [50, 66], [31, 58], [22, 70], [4, 61], [10, 40], [-6, 20]],
    U: [[0, 0], [70, 0], [70, 60], [50, 60], [50, 20], [20, 20], [20, 60], [0, 60]],
    large: rect(300, 200),
  };
  for (const [name, ring] of Object.entries(shapes)) {
    it(name, () => {
      for (const W of [8, 12]) for (const type of ['condo', 'office'] as const) {
        const inp = base({ ring, W, type });
        const { ds, checks } = run(inp);
        checks.forEach((c, i) => {
          // The only acceptable failure is the high-rise road test when W < 10 (that is the point of showing it).
          const allowed = W < 10 && ds[i].id === 'tower' ? ['Road access (high-rise / XL)'] : [];
          for (const f of c.failures) expect(allowed, `${name} W${W} ${type} ${ds[i].name}: ${f}`).toContain(f);
          assertHeightPlane(ds[i], inp);
        });
      }
    });
  }
});

// Silence unused import warning for Pt in some TS configs.
export type _P = Pt;
