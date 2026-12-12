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

// ---------------------------------------------------------------------------------------------------------------
// Building types. Sources (read 2026-12-12 from the ASA copies, see RULES.md "Building types"):
//  - 2013 Bangkok plan cl.15 (ย.8) items (8) hotels, (12) offices; cl.16 (ย.9) items (8), (10); cl.17 (ย.10) items (8), (10).
//  - Open space for offices: MR33 cl.6(2) 10 % of land (high-rise/XL), MR55 cl.33(2) 10 % of the largest floor,
//    BCO 2544 cl.52(2) 10 % of land. Residential and hotels: 30 % in each (cl.6(1), cl.33(1), cl.52(1)). See openSpaceShare.

export type BuildingType = 'condo' | 'office' | 'hotel';

export const TYPES: Record<BuildingType, { label: string; residential: boolean }> = {
  condo: { label: 'Condominium (อาคารชุด)', residential: true },
  office: { label: 'Office (สำนักงาน)', residential: false },
  hotel: { label: 'Hotel (โรงแรม)', residential: false },
};

/**
 * Open-space share of land / largest floor (MR33 cl.6, MR55 cl.33, BCO cl.52). Item (1) residential: 30 %.
 * Item (2) "buildings not used for dwelling": 10 %, "but if the building is also used for dwelling, item (1)".
 * Offices: 10 %. Hotels: 30 % (conservative). A hotel is named as a public building (อาคารสาธารณะ), but guests sleep
 * there and "อาคารอยู่อาศัย" covers dwelling "day and night, permanently or temporarily", so the item (2) proviso can
 * pull it into item (1). DECISIONS.md 2026-12-12 evening.
 */
export const openSpaceShare = (t: BuildingType) => (t === 'office' ? 0.1 : 0.3);
export const openSpaceItem = (t: BuildingType) => (t === 'office' ? '(2)' : '(1)');

/** Hotel rooms are not designed here: estimated from floor area. 32 m² net per key at 60 % net-to-gross. */
export const HOTEL_GFA_PER_ROOM = 32 / 0.6;
export const STATION_RADIUS_M = 500;

export interface LandUse {
  cap: number; // max floor area the city plan allows for this use here (m²), Infinity = no cap
  text: string; // the rule in words
  clause: string;
  exempt: string | null; // which exception applies, if any
}

/**
 * City-plan limit for the building type in this zone. "พื้นที่ประกอบการ" (operating area) is approximated by total floor
 * area, which is conservative. Exceptions: road right-of-way W, or "within 500 m of a mass-transit station".
 */
export function landUse(type: BuildingType, zone: Zone, W: number, stationDist: number): LandUse {
  const st = stationDist <= STATION_RADIUS_M;
  const near = (w: number) => (W >= w ? `W ${W} m ≥ ${w} m` : st ? `within ${STATION_RADIUS_M} m of a station` : null);
  const zc = { y8: 'cl.15', y9: 'cl.16', y10: 'cl.17' }[zone];
  if (type === 'condo') return { cap: Infinity, text: 'No floor-area limit: condominiums are not on the prohibited list', clause: `2013 plan ${zc}`, exempt: null };
  if (type === 'office') {
    if (zone === 'y8') {
      // (12): > 1,000 prohibited except ≤ 2,000 (W ≥ 12 | st), ≤ 5,000 (W ≥ 16 | st), ≤ 10,000 (W ≥ 30 | st). > 10,000 always prohibited.
      const tiers: [number, number][] = [[10_000, 30], [5_000, 16], [2_000, 12]];
      for (const [cap, w] of tiers) {
        const e = near(w);
        if (e) return { cap, text: `Office ≤ ${cap.toLocaleString('en-US')} m² (${e}); > 10,000 m² prohibited in ย.8`, clause: '2013 plan cl.15 (12)', exempt: e };
      }
      return { cap: 1_000, text: 'Office ≤ 1,000 m² (W < 12 m and no station within 500 m)', clause: '2013 plan cl.15 (12)', exempt: null };
    }
    const w = zone === 'y9' ? 16 : 12;
    const e = near(w);
    return e
      ? { cap: Infinity, text: `Office > 10,000 m² allowed: ${e}`, clause: `2013 plan ${zc} (10)`, exempt: e }
      : { cap: 10_000, text: `Office ≤ 10,000 m² (needs W ≥ ${w} m or a station within 500 m to exceed)`, clause: `2013 plan ${zc} (10)`, exempt: null };
  }
  // hotel
  const rooms = zone === 'y8' ? 50 : 80;
  const w = zone === 'y8' ? 16 : 12;
  const e = near(w);
  const cap = rooms * HOTEL_GFA_PER_ROOM;
  return e
    ? { cap: Infinity, text: `Hotel > ${rooms} rooms allowed: ${e}`, clause: `2013 plan ${zc} (8)`, exempt: e }
    : { cap, text: `Hotel ≤ ${rooms} rooms ≈ ${Math.round(cap).toLocaleString('en-US')} m² (needs W ≥ ${w} m or a station within 500 m)`, clause: `2013 plan ${zc} (8)`, exempt: null };
}
