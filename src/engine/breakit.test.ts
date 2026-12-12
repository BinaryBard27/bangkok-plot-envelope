// "Break-it" pass: odd inputs a client might try. Nothing may throw, return NaN, or leave a design without a verdict.
import { describe, expect, it } from 'vitest';
import { compute, type Inputs } from './envelope';
import { generateDesigns } from './designs';
import { checkDesign } from './check';
import type { Ring } from './geom';

const rect = (w: number, h: number): Ring => [[0, 0], [w, 0], [w, h], [0, h]];
const base = (over: Partial<Inputs> = {}): Inputs => ({ ring: rect(62, 56.3), roadEdge: 0, W: 8, zone: 'y9', type: 'condo', stationDist: 100, floorHeight: 3.2, ...over });

function run(inp: Inputs) {
  const r = compute(inp);
  const ds = generateDesigns(inp, r);
  const cs = ds.map((d) => checkDesign(d, inp, r));
  return { r, ds, cs };
}

/** Every number the panel prints must be finite. */
function assertSane({ r, ds, cs }: ReturnType<typeof run>, label: string) {
  const nums: [string, number][] = [
    ['plotArea', r.plotArea], ['maxGfaByFar', r.maxGfaByFar],
    ...(['low', 'high'] as const).flatMap((k) => [
      [`${k}.gfa`, r[k].gfa], [`${k}.gfaCap`, r[k].gfaCap], [`${k}.maxCoverage`, r[k].maxCoverage],
      [`${k}.groundFootprint`, r[k].groundFootprint], [`${k}.envelopeTop`, r[k].envelopeTop],
      [`${k}.openSpace`, r[k].openSpace.required], [`${k}.buildingHeight`, r[k].buildingHeight],
    ] as [string, number][]),
    ...ds.flatMap((d, i) => [[`${d.id}.gfa`, d.gfa], [`${d.id}.check.gfa`, cs[i].gfa], [`${d.id}.height`, cs[i].height]] as [string, number][]),
  ];
  for (const [k, v] of nums) expect(Number.isFinite(v), `${label}: ${k} = ${v}`).toBe(true);
  for (const c of cs) {
    expect(c.rows.length, label).toBeGreaterThan(0);
    for (const row of c.rows) expect(`${row.required} ${row.actual}`, label).not.toMatch(/NaN|Infinity|undefined/);
  }
}

describe('break-it inputs', () => {
  it('tiny plot (5 × 5 m): nothing fits, clear "Nothing fits" verdict on every design', () => {
    const out = run(base({ ring: rect(5, 5) }));
    assertSane(out, 'tiny');
    out.cs.forEach((c) => { expect(c.pass).toBe(false); expect(c.failures).toEqual(['Nothing fits']); });
  });
  it('W = 0', () => assertSane(run(base({ W: 0 })), 'W0'));
  it('W negative / NaN are treated as 0', () => {
    assertSane(run(base({ W: -5 })), 'W-5');
    assertSane(run(base({ W: Number.NaN })), 'WNaN');
  });
  it('no road edge: high-rise refused, everything still finite', () => {
    const out = run(base({ roadEdge: null }));
    assertSane(out, 'noroad');
    expect(out.r.roadTest.pass).toBe(false);
  });
  it('road edge index out of range is treated as no road', () => assertSane(run(base({ roadEdge: 99 })), 'edge99'));
  it('24-corner plot (near-circle)', () => {
    const ring: Ring = Array.from({ length: 24 }, (_, i) => [40 * Math.cos((i / 24) * 2 * Math.PI), 40 * Math.sin((i / 24) * 2 * Math.PI)]);
    const out = run(base({ ring, W: 12 }));
    assertSane(out, '24');
    expect(out.ds.some((d) => d.floors.length > 0)).toBe(true);
  });
  it('clockwise ring and duplicate consecutive corner', () => {
    assertSane(run(base({ ring: [...rect(62, 56.3)].reverse() as Ring })), 'cw');
    assertSane(run(base({ ring: [[0, 0], [62, 0], [62, 0], [62, 56.3], [0, 56.3]] })), 'dup');
  });
  it('3-corner sliver (very thin triangle)', () => assertSane(run(base({ ring: [[0, 0], [100, 0], [50, 1]] })), 'sliver'));
  it('huge plot (600 × 500 m = 30 ha) stays finite and fast enough', () => {
    const t0 = performance.now();
    const out = run(base({ ring: rect(600, 500), W: 30 }));
    assertSane(out, 'huge');
    expect(performance.now() - t0).toBeLessThan(3000);
  });
  it('floor height out of range falls back to a valid value', () => {
    assertSane(run(base({ floorHeight: 0 })), 'fh0');
    assertSane(run(base({ floorHeight: Number.NaN })), 'fhNaN');
  });
  it('every type × zone × W in {0, 8, 10, 18, 30}', () => {
    for (const type of ['condo', 'office', 'hotel'] as const) for (const zone of ['y8', 'y9', 'y10'] as const) for (const W of [0, 8, 10, 18, 30])
      assertSane(run(base({ type, zone, W, stationDist: 2000 })), `${type} ${zone} W${W}`);
  });
});

describe('front open space (BCO 2544 cl.52(6) / cl.53)', () => {
  it('slab along the road on the example plot: cl.53 applies (road-side wall within 20 m)', () => {
    const { ds, cs } = run(base({ W: 10 }));
    const i = ds.findIndex((d) => d.id === 'slab');
    const row = cs[i].rows.find((r) => r.rule === 'Front open space')!;
    expect(row.status).toBe('pass');
    expect(row.actual).toMatch(/cl\.53 applies/);
  });
  it('a block pushed 25 m back from the road with no 12 m-wide front space rule met fails', () => {
    const inp = base({ W: 10 });
    const r = compute(inp);
    // 4-storey 20 × 20 m block, 25 m behind the road, on a 62 m frontage: cl.53 fails (> 20 m), cl.52(6) passes (≥ 12 m deep).
    const sq = (v0: number): Ring => [[20, v0], [40, v0], [40, v0 + 20], [20, v0 + 20]];
    const floor = (k: number, v0: number) => ({ index: k, z0: k * 3.2, z1: (k + 1) * 3.2, geom: [[[...sq(v0), sq(v0)[0]]]] as never, area: 400 });
    const back = { id: 'slab' as const, name: 'test', basis: 'low' as const, note: '', floors: [0, 1, 2, 3].map((k) => floor(k, 25)), gfa: 1600 };
    expect(checkDesign(back, inp, r).rows.find((x) => x.rule === 'Front open space')!.status).toBe('pass');
    // Same block 7 m back on a frontage shorter than 1/6 of the perimeter would need cl.53; facing wall 20 m > 80/8 → passes.
    const near = { ...back, floors: [0, 1, 2, 3].map((k) => floor(k, 7)) };
    expect(checkDesign(near, inp, r).rows.find((x) => x.rule === 'Front open space')!.status).toBe('pass');
    // Flag lot with a 10 m frontage; block 25 m back: cl.53 fails (> 20 m) and cl.52(6) fails (frontage 10 m < 80/6 m).
    const flag: Ring = [[0, 0], [10, 0], [10, 20], [60, 20], [60, 70], [0, 70]];
    const inpF = { ...inp, ring: flag };
    const row = checkDesign(back, inpF, compute(inpF)).rows.find((x) => x.rule === 'Front open space')!;
    expect(row.status).toBe('fail');
  });
});
