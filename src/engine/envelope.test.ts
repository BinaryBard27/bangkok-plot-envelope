import { describe, expect, it } from 'vitest';
import { compute, type Inputs, type Result } from './envelope';
import { roadSetbackCl41, sideSetbackCl50 } from './rules';
import { type Ring, type Pt, distToSegment, distToRoadLine, signedArea, selfIntersects } from './geom';

const rect = (w: number, h: number): Ring => [[0, 0], [w, 0], [w, h], [0, h]];
const rotate = (r: Ring, deg: number): Ring => {
  const t = (deg * Math.PI) / 180;
  return r.map(([x, y]) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)] as Pt);
};
// Area checks use toBeCloseTo(x, 0) (± 0.5 m²): every setback zone is 2 mm wider than the rule (geom.ts SAFETY).
const run = (ring: Ring, W: number, extra: Partial<Inputs> = {}) => compute({ ring, roadEdge: 0, W, zone: 'y9', floorHeight: 3, ...extra });

/** Every vertex of every tier must respect every setback and the height plane (the definition of "allowed"). */
function assertEnvelopeLegal(r: Result, inp: Inputs) {
  for (const c of [r.low, r.high]) {
    for (const t of c.tiers) {
      const roadNeed = Math.max(c.roadSetback, t.top / 2 - inp.W);
      for (const poly of t.geom) for (const ring of poly) for (const p of ring as Pt[]) {
        for (let i = 0; i < inp.ring.length; i++) {
          if (i === inp.roadEdge) {
            expect(distToRoadLine(inp.ring, i, p)).toBeGreaterThanOrEqual(roadNeed - 1e-6);
          } else {
            expect(distToSegment(p, inp.ring[i], inp.ring[(i + 1) % inp.ring.length])).toBeGreaterThanOrEqual(c.sideSetback - 1e-6);
          }
        }
      }
      expect(t.area).toBeLessThanOrEqual(r.plotArea + 1e-6);
    }
    // Floor areas add up, and never exceed FAR × plot area.
    expect(c.floorAreas.reduce((a, b) => a + b, 0)).toBeCloseTo(c.gfa, 6);
    expect(c.gfa).toBeLessThanOrEqual(r.maxGfaByFar + 1e-6);
    // Ground floor leaves the required open space.
    if (c.floorAreas.length) expect(c.floorAreas[0]).toBeLessThanOrEqual(r.plotArea - c.openSpace.required + 1e-6);
  }
  // Timing is asserted in perf.test.ts (p95 over 200 runs); a single-call check here was flaky under parallel test workers.
}

describe('rule functions', () => {
  it('MR55 cl.41 road setback bands', () => {
    expect(roadSetbackCl41(4).d).toBe(4); // 6 m from centreline − 2 m half-width
    expect(roadSetbackCl41(8).d).toBe(2);
    expect(roadSetbackCl41(10).d).toBe(1);
    expect(roadSetbackCl41(15).d).toBe(1.5);
    expect(roadSetbackCl41(20).d).toBe(2);
    expect(roadSetbackCl41(30).d).toBe(2);
  });
  it('MR55 cl.50 side setback', () => {
    expect(sideSetbackCl50(9)).toBe(2);
    expect(sideSetbackCl50(21)).toBe(3);
  });
});

describe('10 plot shapes', () => {
  it('1. rectangle 60 × 58 m (≈ the example plot): W 8 → low-rise, W 10 → high-rise', () => {
    const ring = rect(60, 58);
    const r8 = run(ring, 8);
    assertEnvelopeLegal(r8, { ring, roadEdge: 0, W: 8, zone: 'y9' });
    expect(r8.roadTest.pass).toBe(false);
    expect(r8.high.allowed).toBe(false);
    expect(r8.governing).toBe('low');
    expect(r8.low.groundFootprint).toBeCloseTo(54 * 53, 0); // 3 m sides, 2 m road (6 − 8/2)
    expect(r8.low.envelopeTop).toBe(21); // 7 floors × 3 m < 23 m
    expect(r8.low.tiers.at(-1)!.area).toBeCloseTo(54 * (58 - 2.5 - 3), 0); // floor 7 top 21 m → s ≥ 21/2 − 8 = 2.5 m
    expect(r8.low.gfa).toBeLessThan(10_000);

    const r10 = run(ring, 10);
    assertEnvelopeLegal(r10, { ring, roadEdge: 0, W: 10, zone: 'y9' });
    expect(r10.roadTest.pass).toBe(true);
    expect(r10.governing).toBe('high');
    expect(r10.high.groundFootprint).toBeCloseTo(48 * 46, 0); // 6 m all round
    expect(r10.high.envelopeTop).toBeGreaterThan(23);
    expect(r10.high.gfa).toBeCloseTo(7 * 60 * 58, 1); // reaches FAR 7
  });

  it('2. L-shape (concave): uniform 6 m inset = 1,404 m² mitred + (36 − 9π) rounded at the reflex corner', () => {
    const ring: Ring = [[0, 0], [60, 0], [60, 30], [30, 30], [30, 60], [0, 60]];
    const r = run(ring, 12);
    assertEnvelopeLegal(r, { ring, roadEdge: 0, W: 12, zone: 'y9' });
    // Points near the inside corner (30,30) are ≥ 6 m from both edges once they are 6 m from the corner itself,
    // so the legal region is rounded there: +6×6 square − quarter circle of radius 6.
    expect(r.high.groundFootprint).toBeGreaterThan(48 * 18 + 18 * 30 + 36 - 9 * Math.PI - 0.5);
    expect(r.high.groundFootprint).toBeLessThanOrEqual(48 * 18 + 18 * 30 + 36 - 9 * Math.PI);
  });

  it('3. equilateral triangle, side 80 m: inset by 6 m matches the similar-triangle formula', () => {
    const s = 80;
    const ring: Ring = [[0, 0], [s, 0], [s / 2, (s * Math.sqrt(3)) / 2]];
    const r = run(ring, 12);
    assertEnvelopeLegal(r, { ring, roadEdge: 0, W: 12, zone: 'y9' });
    const area = (Math.sqrt(3) / 4) * s * s;
    const inr = s / (2 * Math.sqrt(3));
    expect(r.high.groundFootprint).toBeCloseTo(area * ((inr - 6) / inr) ** 2, 0);
  });

  it('4. thin sliver 100 × 5 m: 2 m road + 3 m side setbacks leave nothing', () => {
    const ring = rect(100, 5);
    const r = run(ring, 8);
    expect(r.low.groundFootprint).toBeLessThan(1);
    expect(r.low.allowed).toBe(false);
    expect(r.low.gfa).toBe(0);
    expect(r.low.tiers.length).toBe(0);
  });

  it('5. tiny 5 × 5 m plot: footprint disappears in both cases', () => {
    const ring = rect(5, 5);
    const r = run(ring, 12);
    expect(r.low.allowed).toBe(false);
    expect(r.high.allowed).toBe(false);
    expect(r.low.gfa + r.high.gfa).toBe(0);
  });

  it('6. very large 600 × 600 m plot (36 ha): low-rise floors stay < 10,000 m², computes < 100 ms', () => {
    const ring = rect(600, 600);
    const r = run(ring, 20);
    assertEnvelopeLegal(r, { ring, roadEdge: 0, W: 20, zone: 'y9' });
    for (const f of r.low.floorAreas) expect(f).toBeLessThan(10_000);
    expect(r.low.gfa).toBeLessThan(10_000);
    expect(r.high.allowed).toBe(true);
    // W 12 < 18 → high-rise GFA capped at 30,000 m² (MR33 cl.2 para 2)
    expect(run(ring, 12).high.gfa).toBeLessThanOrEqual(30_000);
  });

  it('7. 12-corner irregular plot', () => {
    const ring: Ring = [[0, 0], [35, -4], [62, 3], [70, 22], [58, 30], [66, 48], [50, 66], [31, 58], [22, 70], [4, 61], [10, 40], [-6, 20]];
    expect(selfIntersects(ring)).toBe(false);
    for (const W of [6, 8, 10, 16, 24]) assertEnvelopeLegal(run(ring, W), { ring, roadEdge: 0, W, zone: 'y9' });
  });

  it('8. rotated rectangle (37°): same result as the axis-aligned one', () => {
    const a = run(rect(60, 58), 8);
    const ring = rotate(rect(60, 58), 37);
    const b = run(ring, 8);
    assertEnvelopeLegal(b, { ring, roadEdge: 0, W: 8, zone: 'y9' });
    expect(b.low.groundFootprint).toBeCloseTo(a.low.groundFootprint, 1);
    expect(b.low.gfa).toBeCloseTo(a.low.gfa, 1);
  });

  it('9. U-shape (two reflex corners), clockwise winding', () => {
    const ccw: Ring = [[0, 0], [70, 0], [70, 60], [50, 60], [50, 20], [20, 20], [20, 60], [0, 60]];
    const ring = [...ccw].reverse() as Ring; // edge 0 is now (0,60)→(20,60), the end of one arm
    expect(signedArea(ring)).toBeLessThan(0);
    for (const W of [8, 12]) assertEnvelopeLegal(run(ring, W), { ring, roadEdge: 0, W, zone: 'y9' });
  });

  it('10. trapezoid on a wide road, zones change the FAR cap', () => {
    const ring: Ring = [[0, 0], [90, 0], [70, 50], [15, 50]];
    for (const zone of ['y8', 'y9', 'y10'] as const) {
      const r = run(ring, 22, { zone });
      assertEnvelopeLegal(r, { ring, roadEdge: 0, W: 22, zone });
      expect(r.maxGfaByFar).toBeCloseTo({ y8: 6, y9: 7, y10: 8 }[zone] * r.plotArea, 6);
    }
  });
});

describe('open space: strictest rule wins', () => {
  it('O1 (OSR × GFA) governs at full FAR 7 on the example plot; O4 (30 % land) at low GFA', () => {
    const r = run(rect(60, 58), 10);
    expect(r.high.openSpace.governing).toBe('O1'); // 0.045 × 24,360 = 1,096 > 0.3 × 3,480 = 1,044
    expect(r.low.openSpace.governing).toBe('O4'); // GFA < 10,000 → O1 ≤ 450
  });
});
