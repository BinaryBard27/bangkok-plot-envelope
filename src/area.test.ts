import { describe, expect, it } from 'vitest';
import { plotArea, isSelfIntersecting } from './area';
import type { Polygon } from 'geojson';

// ~50 m × 50 m square near Soi Ratchadaphisek 19 (lat ≈ 13.80°).
const lat0 = 13.8;
const dLat = 50 / 110_574; // metres per degree latitude (WGS84, approx.)
const dLon = 50 / (111_320 * Math.cos((lat0 * Math.PI) / 180));
const square: Polygon = {
  type: 'Polygon',
  coordinates: [[[100.57, lat0], [100.57 + dLon, lat0], [100.57 + dLon, lat0 + dLat], [100.57, lat0 + dLat], [100.57, lat0]]],
};

describe('plotArea', () => {
  it('50 m square ≈ 2,500 m² = 625 sq wah = 1 rai 2 ngan 25 wah', () => {
    const a = plotArea(square);
    expect(a.m2).toBeGreaterThan(2500 * 0.99);
    expect(a.m2).toBeLessThan(2500 * 1.01);
    expect(a.sqWah).toBeCloseTo(a.m2 / 4, 9);
    expect(a.rai).toBe(1);
    expect(a.ngan).toBe(2);
    expect(a.rai * 400 + a.ngan * 100 + a.wah).toBeCloseTo(a.sqWah, 9);
  });
  it('rejects a bow-tie', () => {
    const bow: Polygon = { type: 'Polygon', coordinates: [[[0, 0], [1, 1], [1, 0], [0, 1], [0, 0]]] };
    expect(isSelfIntersecting(bow)).toBe(true);
    expect(isSelfIntersecting(square)).toBe(false);
  });
});
