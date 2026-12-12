import turfArea from '@turf/area';
import kinks from '@turf/kinks';
import type { Feature, Polygon } from 'geojson';

/** 1 square wah (ตารางวา) = 2 m × 2 m = 4 m². 1 ngan = 100 sq wah, 1 rai = 400 sq wah. */
export const M2_PER_SQ_WAH = 4;

export interface PlotArea {
  m2: number;
  sqWah: number;
  rai: number;
  ngan: number;
  wah: number;
}

export function plotArea(poly: Feature<Polygon> | Polygon): PlotArea {
  const m2 = turfArea(poly);
  const sqWah = m2 / M2_PER_SQ_WAH;
  const rai = Math.floor(sqWah / 400);
  const ngan = Math.floor((sqWah - rai * 400) / 100);
  const wah = sqWah - rai * 400 - ngan * 100;
  return { m2, sqWah, rai, ngan, wah };
}

/** True if the polygon's edges cross each other (a bow-tie plot is rejected, not silently fixed). */
export function isSelfIntersecting(poly: Feature<Polygon> | Polygon): boolean {
  return kinks(poly).features.length > 0;
}
