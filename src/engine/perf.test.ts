import { it, expect } from 'vitest';
import { compute } from './envelope';
import { generateDesigns } from './designs';
import { checkDesign } from './check';

it('full update (engine + 3 designs + 3 checklists) on the example-size plot, 100 runs', () => {
  const ring: [number, number][] = [[0, 0], [62, 0], [62, 56.3], [0, 56.3]];
  const eng: number[] = [], all: number[] = [];
  for (let i = 0; i < 100; i++) {
    const inp = { ring, roadEdge: 0, W: 8 + (i % 5), zone: 'y9' as const, type: 'condo' as const, stationDist: 100, floorHeight: 3.2 };
    const t0 = performance.now();
    const r = compute(inp);
    eng.push(r.ms);
    generateDesigns(inp, r).forEach((d) => checkDesign(d, inp, r));
    all.push(performance.now() - t0);
  }
  const q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
  console.log(`engine ms median ${q(eng, 0.5).toFixed(1)} p95 ${q(eng, 0.95).toFixed(1)} | full ms median ${q(all, 0.5).toFixed(1)} p95 ${q(all, 0.95).toFixed(1)} max ${q(all, 1).toFixed(1)}`);
  expect(q(all, 0.95)).toBeLessThan(100);
});
