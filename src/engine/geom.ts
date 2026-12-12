// Planar geometry in a local metre frame. Booleans via Clipper (Angus Johnson's integer clipper, JS port),
// on millimetre integer coordinates: robust on rotated / concave inputs where float sweep-line libraries fail (LESSONS.md).
import * as ClipperLib from 'clipper-lib';

export type Pt = [number, number];
export type Pair = [number, number];
export type Ring = Pt[]; // open ring (first point not repeated)
export type PCPoly = Pair[][]; // closed rings: outer, then holes
export type Multi = PCPoly[];
const SCALE = 1000; // 1 unit = 1 mm
/** Every setback zone is widened by 2 mm so millimetre rounding can never put a vertex on the wrong side. */
const SAFETY = 0.002;

const R_EARTH = 6_371_008.8;

/** Equirectangular projection around an origin: error < 0.1 % within ~1 km, far below any setback tolerance. */
export function makeFrame(origin: Pt) {
  const [lon0, lat0] = origin;
  const k = (Math.PI / 180) * R_EARTH;
  const c = Math.cos((lat0 * Math.PI) / 180);
  return {
    toM: ([lon, lat]: Pt): Pt => [(lon - lon0) * k * c, (lat - lat0) * k],
    toLL: ([x, y]: Pt): Pt => [lon0 + x / (k * c), lat0 + y / k],
  };
}

export function signedArea(ring: Ring): number {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

export function multiArea(m: Multi): number {
  let a = 0;
  for (const poly of m) {
    poly.forEach((ring, i) => {
      const r = ring.slice(0, -1) as Ring;
      a += (i === 0 ? 1 : -1) * Math.abs(signedArea(r));
    });
  }
  return a;
}

export const closeRing = (r: Ring): Pair[] => [...r, r[0]] as Pair[];

const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Pt, s: number): Pt => [a[0] * s, a[1] * s];
const len = (a: Pt) => Math.hypot(a[0], a[1]);

export function edgeLength(ring: Ring, i: number): number {
  return len(sub(ring[(i + 1) % ring.length], ring[i]));
}

/** Unit direction and the unit normal pointing into the polygon, for edge i. */
function edgeFrame(ring: Ring, i: number) {
  const a = ring[i];
  const b = ring[(i + 1) % ring.length];
  const d = sub(b, a);
  const L = len(d) || 1;
  const u: Pt = [d[0] / L, d[1] / L];
  const sign = signedArea(ring) > 0 ? 1 : -1; // CCW → interior is on the left
  const n: Pt = [-u[1] * sign, u[0] * sign];
  return { a, b, u, n };
}

const CIRCLE_SEGS = 32;
/** Circle circumscribed by its polygon, so every point within r of the centre is covered (conservative). */
function circle(c: Pt, r: number): PCPoly {
  const R = r / Math.cos(Math.PI / CIRCLE_SEGS);
  const pts: Pair[] = [];
  for (let k = 0; k < CIRCLE_SEGS; k++) {
    const t = (2 * Math.PI * k) / CIRCLE_SEGS;
    pts.push([c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)]);
  }
  pts.push(pts[0]);
  return [pts];
}

/** All points within distance d of segment i (a capsule: rectangle + round caps). Exact setback zone for that edge. */
export function edgeCapsule(ring: Ring, i: number, d: number): PCPoly[] {
  if (d <= 0) return [];
  d += SAFETY;
  const { a, b, n } = edgeFrame(ring, i);
  const rect: Pair[] = [add(a, mul(n, d)), add(b, mul(n, d)), add(b, mul(n, -d)), add(a, mul(n, -d))] as Pair[];
  rect.push(rect[0]);
  return [[rect], circle(a, d), circle(b, d)];
}

/**
 * Band of depth d on the plot side of the (straight, extended) road line through edge i.
 * The road is assumed to continue straight past the plot, so distance is measured at right angles to that line
 * (MR55 cl.44: "horizontal distance at right angles").
 */
export function roadBand(ring: Ring, i: number, d: number, reach: number): PCPoly[] {
  if (d <= 0) return [];
  d += SAFETY;
  const { a, b, u, n } = edgeFrame(ring, i);
  const a2 = add(a, mul(u, -reach));
  const b2 = add(b, mul(u, reach));
  // A sliver past the line too, so floating-point noise along the boundary is removed cleanly.
  const back = mul(n, -0.01);
  const rect = [add(a2, back), add(b2, back), add(b2, mul(n, d)), add(a2, mul(n, d))] as Pair[];
  rect.push(rect[0]);
  return [[rect]];
}

const toPath = (ring: Pair[]): ClipperLib.Path => {
  const r = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;
  return r.map(([x, y]) => ({ X: Math.round(x * SCALE), Y: Math.round(y * SCALE) }));
};
const fromPath = (p: ClipperLib.Path): Pair[] => {
  const r = p.map((q) => [q.X / SCALE, q.Y / SCALE] as Pair);
  r.push(r[0]);
  return r;
};

/** subject − ∪clips. Subject rings use even-odd (so holes stay holes); clips are unioned (non-zero, all made CCW). */
export function difference(subject: Multi | PCPoly, clips: PCPoly[]): Multi {
  return runClipper(ClipperLib.ClipType.ctDifference, isMulti(subject) ? subject : [subject], clips);
}

function isMulti(g: Multi | PCPoly): g is Multi {
  return Array.isArray(g[0]?.[0]?.[0]);
}

/** True if the ring's edges cross (non-adjacent edges intersect). */
export function selfIntersects(ring: Ring): boolean {
  const n = ring.length;
  const cross = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(i - j) <= 1 || (i === 0 && j === n - 1)) continue;
      const c = ring[j], d = ring[(j + 1) % n];
      const d1 = cross(a, b, c), d2 = cross(a, b, d), d3 = cross(c, d, a), d4 = cross(c, d, b);
      if (d1 * d2 < 0 && d3 * d4 < 0) return true;
    }
  }
  return false;
}

/** Distance from point p to segment ab. */
export function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2 || 1)));
  return len(sub(p, add(a, mul(ab, t))));
}

/** Perpendicular distance from p to the infinite line through edge i, on the plot side (negative = across the road). */
export function distToRoadLine(ring: Ring, i: number, p: Pt): number {
  const { a, n } = edgeFrame(ring, i);
  return (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
}

function runClipper(type: ClipperLib.ClipType, subject: Multi, clips: PCPoly[]): Multi {
  const subj = subject.flat().map(toPath);
  const clipPaths = clips.flat().map((r) => {
    const p = toPath(r);
    if (!ClipperLib.Clipper.Orientation(p)) p.reverse();
    return p;
  });
  const c = new ClipperLib.Clipper();
  c.AddPaths(subj, ClipperLib.PolyType.ptSubject, true);
  if (clipPaths.length) c.AddPaths(clipPaths, ClipperLib.PolyType.ptClip, true);
  const tree = new ClipperLib.PolyTree();
  c.Execute(type, tree, ClipperLib.PolyFillType.pftEvenOdd, ClipperLib.PolyFillType.pftNonZero);
  return treeToMulti(tree);
}

function treeToMulti(tree: ClipperLib.PolyTree): Multi {
  const out: Multi = [];
  const walk = (node: ClipperLib.PolyNode) => {
    for (const outer of node.Childs()) {
      out.push([fromPath(outer.Contour()), ...outer.Childs().map((h) => fromPath(h.Contour()))]);
      for (const hole of outer.Childs()) walk(hole);
    }
  };
  walk(tree);
  return out;
}

/** subject ∩ ∪masks. */
export function intersect(subject: Multi, masks: PCPoly[]): Multi {
  if (!subject.length || !masks.length) return [];
  return runClipper(ClipperLib.ClipType.ctIntersection, subject, masks);
}

/** Inward (delta < 0) or outward offset of a region, mitred corners. */
export function offset(m: Multi, delta: number): Multi {
  if (!m.length) return [];
  const co = new ClipperLib.ClipperOffset(2, 0.25 * SCALE);
  co.AddPaths(m.flat().map(toPath), ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etClosedPolygon);
  const tree = new ClipperLib.PolyTree();
  co.Execute(tree, delta * SCALE);
  return treeToMulti(tree);
}

/** Polygon in local metres from a rectangle in a road-aligned frame (origin o, along-road u, into-plot n). */
export function frameRect(o: Pt, u: Pt, n: Pt, u0: number, u1: number, v0: number, v1: number): PCPoly {
  const P = (x: number, y: number): Pair => [o[0] + u[0] * x + n[0] * y, o[1] + u[1] * x + n[1] * y];
  const r = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  r.push(r[0]);
  return [r];
}

/** Road-aligned frame for edge i: origin at its start, u along it, n into the plot. */
export function roadFrame(ring: Ring, i: number) {
  const a = ring[i];
  const b = ring[(i + 1) % ring.length];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u: Pt = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const sign = signedArea(ring) > 0 ? 1 : -1;
  const n: Pt = [-u[1] * sign, u[0] * sign];
  const toUV = (p: Pt): Pt => [(p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]];
  return { o: a, u, n, toUV };
}

/** Exact distance between segments pq and rs (0 if they cross). */
export function segSegDist(p: Pt, q: Pt, r: Pt, s: Pt): number {
  const cross = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = cross(p, q, r), d2 = cross(p, q, s), d3 = cross(r, s, p), d4 = cross(r, s, q);
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
  return Math.min(distToSegment(p, r, s), distToSegment(q, r, s), distToSegment(r, p, q), distToSegment(s, p, q));
}

/** Every edge of a region (all rings). */
export function multiEdges(m: Multi): [Pt, Pt][] {
  const out: [Pt, Pt][] = [];
  for (const poly of m) for (const ring of poly) for (let i = 0; i < ring.length - 1; i++) out.push([ring[i] as Pt, ring[i + 1] as Pt]);
  return out;
}
