import { it, expect } from 'vitest';
import { compute } from './envelope';

it('engine timing on the example-size plot (62 × 56.3 m, road on the long side), 200 runs', () => {
  const ring: [number, number][] = [[0, 0], [62, 0], [62, 56.3], [0, 56.3]];
  const ts: number[] = [];
  for (let i = 0; i < 200; i++) ts.push(compute({ ring, roadEdge: 0, W: 8 + (i % 5), zone: 'y9' }).ms);
  ts.sort((a, b) => a - b);
  console.log(`engine ms: median ${ts[100].toFixed(2)}, p95 ${ts[190].toFixed(2)}, max ${ts[199].toFixed(2)}`);
  expect(ts[190]).toBeLessThan(50);
});
