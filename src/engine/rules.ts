// Rule numbers and their legal sources. Every number the engine uses comes from here.
// Sources and how they were read: RULES.md.

export type Zone = 'y8' | 'y9' | 'y10';

export const ZONES: Record<Zone, { label: string; far: number; osr: number; clause: string }> = {
  y8: { label: 'ย.8', far: 6, osr: 0.05, clause: '2013 Bangkok plan cl.15 (1)(2)' },
  y9: { label: 'ย.9', far: 7, osr: 0.045, clause: '2013 Bangkok plan cl.16 (1)(2)' },
  y10: { label: 'ย.10', far: 8, osr: 0.04, clause: '2013 Bangkok plan cl.17 (1)(2)' },
};

/** MR33 cl.1: high-rise = height ≥ 23 m; extra-large = total floor area or any single floor ≥ 10,000 m². */
export const HIGH_RISE_M = 23;
export const EXTRA_LARGE_M2 = 10_000;
/** MR33 cl.2: GFA > 30,000 m² needs a ≥ 18 m right-of-way instead of ≥ 10 m. */
export const BIG_GFA_M2 = 30_000;

/**
 * Road setback from the road boundary, for buildings > 2 storeys or > 8 m (every condo here).
 * MR55 cl.41 para 2: W < 10 → 6 m from the centreline (= 6 − W/2 from the boundary); 10–20 → W/10; > 20 → 2 m.
 */
export function roadSetbackCl41(W: number): { d: number; band: string } {
  if (W < 10) return { d: Math.max(0, 6 - W / 2), band: 'W < 10 m: 6 m from the road centreline' };
  if (W <= 20) return { d: W / 10, band: '10 ≤ W ≤ 20 m: W/10 from the road boundary' };
  return { d: 2, band: 'W > 20 m: 2 m from the road boundary' };
}

/** MR55 cl.50 / BCO cl.54: walls with openings or balconies. H ≤ 9 m → 2 m; 9 < H < 23 m → 3 m. */
export function sideSetbackCl50(H: number): number {
  return H <= 9 ? 2 : 3;
}

/** MR33 cl.4: high-rise or extra-large → ≥ 6 m from neighbours' boundaries and from the public road. */
export const MR33_SETBACK = 6;

/** MR33 cl.2: frontage ≥ 12 m on a road with right-of-way ≥ 10 m (≥ 18 m if GFA > 30,000 m²). */
export const MR33_MIN_FRONTAGE = 12;
export const MR33_MIN_ROW = 10;
export const MR33_MIN_ROW_BIG = 18;

/** Open space 30 % rules: MR33 cl.6(1) (land, high-rise/XL), MR55 cl.33(1) (largest floor), BCO 2544 cl.52(1) (land). */
export const OPEN_SPACE_SHARE = 0.3;

export const CLAUSES = {
  far: 'cl.4 (definition); FAR per zone',
  roadSetback: 'MR55 cl.41 para 2',
  sideSetback: 'MR55 cl.50 / BCO 2544 cl.54',
  mr33Setback: 'MR33 cl.4',
  heightPlane: 'MR55 cl.44 / BCO 2544 cl.49',
  roadTest: 'MR33 cl.2 (amended by MR50)',
  defs: 'MR33 cl.1',
  o2: 'MR33 cl.6(1)',
  o3: 'MR55 cl.33(1)',
  o4: 'BCO 2544 cl.52(1)',
} as const;
