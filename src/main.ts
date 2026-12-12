import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode, TerraDrawRenderMode } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import type { Feature, FeatureCollection, Polygon } from 'geojson';
import { plotArea, isSelfIntersecting } from './area';
import { compute, DEFAULT_FLOOR_HEIGHT, type Result } from './engine/envelope';
import { makeFrame, edgeLength, distToSegment, type Pt, type Ring } from './engine/geom';
import type { Zone, BuildingType } from './engine/rules';
import { generateDesigns, type Design, type DesignId } from './engine/designs';
import { checkDesign, type CheckResult } from './engine/check';
import { STATIONS } from './data/stations';
import { renderRules, renderDesigns } from './panel';
import './style.css';

// MapLibre v6 loads its worker as a separate ES module; after bundling the default relative URL breaks
// ("Worker failed to load"), so point it at the file Vite emits.
maplibregl.setWorkerUrl(workerUrl);

// Soi Ratchadaphisek 19, Din Daeng, Bangkok. OSM way 256832946 (Nominatim) centres at 13.79897, 100.57413;
// the view is nudged west so the soi, not Ratchadaphisek Road, is in the middle.
export const SITE_CENTER: [number, number] = [100.5735, 13.799];

const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: SITE_CENTER,
  zoom: 16.6,
  pitch: 60,
  bearing: -20,
  maxPitch: 75,
  attributionControl: { compact: true },
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- state ----------
const state = {
  roadEdge: 0 as number | null,
  W: 8,
  zone: 'y9' as Zone,
  type: 'condo' as BuildingType,
  fh: DEFAULT_FLOOR_HEIGHT,
  stationDist: null as number | null, // null = automatic from OSM stations
  show: 'auto' as 'auto' | 'low' | 'high' | 'none',
  design: 'tower' as DesignId,
};
let lastDesigns: { designs: Design[]; checks: CheckResult[] } | null = null;
let lastResult: Result | null = null;
// Exposed for automated checks (Playwright) only.
const dbg = window as unknown as Record<string, unknown>;
dbg.__map = map;
dbg.__state = state;
dbg.__result = () => lastResult;
dbg.__designs = () => lastDesigns;

/** Make sure real buildings are extruded in 3D from OSM heights (OpenFreeMap `render_height`). */
function ensure3DBuildings() {
  const style = map.getStyle();
  const existing = style.layers.find((l) => l.type === 'fill-extrusion');
  if (existing) {
    map.setPaintProperty(existing.id, 'fill-extrusion-opacity', 0.8);
    return;
  }
  const src = Object.keys(style.sources).find((k) => (style.sources[k] as { type: string }).type === 'vector');
  if (!src) return;
  map.addLayer({
    id: 'building-3d', type: 'fill-extrusion', source: src, 'source-layer': 'building', minzoom: 14,
    paint: {
      'fill-extrusion-color': '#d9d3c9',
      'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': 0.8,
    },
  });
}

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };

function addEngineLayers() {
  map.addSource('envelope', { type: 'geojson', data: EMPTY });
  map.addLayer({
    id: 'envelope-3d', type: 'fill-extrusion', source: 'envelope',
    paint: {
      'fill-extrusion-color': ['case', ['get', 'binds'], '#f2994a', '#2f80ed'],
      'fill-extrusion-base': ['get', 'base'],
      'fill-extrusion-height': ['get', 'top'],
      'fill-extrusion-opacity': 0.22,
    },
  });
  map.addSource('design', { type: 'geojson', data: EMPTY });
  map.addLayer({
    id: 'design-3d', type: 'fill-extrusion', source: 'design',
    paint: {
      'fill-extrusion-color': ['case', ['get', 'fail'], '#d64545', '#1f8a8a'],
      'fill-extrusion-base': ['get', 'base'],
      'fill-extrusion-height': ['get', 'top'],
      'fill-extrusion-opacity': 0.92,
    },
  });
  map.addSource('road-edge', { type: 'geojson', data: EMPTY });
  map.addLayer({
    id: 'road-edge-line', type: 'line', source: 'road-edge',
    paint: { 'line-color': '#d62828', 'line-width': 7, 'line-opacity': 0.9 },
    layout: { 'line-cap': 'round' },
  });
}

function setError(msg: string | null) {
  const el = $('error');
  el.hidden = !msg;
  el.textContent = msg ?? '';
}

function clearOutputs() {
  for (const id of ['area-m2', 'area-wah', 'area-rai', 'vertices']) $(id).textContent = '—';
  $('road-edge').textContent = '—';
  $('verdict').className = 'verdict';
  $('verdict').textContent = 'Draw a plot to start.';
  $('rules').innerHTML = '';
  $('tabs').innerHTML = '';
  $('design').innerHTML = '';
  (map.getSource('design') as maplibregl.GeoJSONSource | undefined)?.setData(EMPTY);
  lastDesigns = null;
  $('timing').textContent = '';
  (map.getSource('envelope') as maplibregl.GeoJSONSource | undefined)?.setData(EMPTY);
  (map.getSource('road-edge') as maplibregl.GeoJSONSource | undefined)?.setData(EMPTY);
  lastResult = null;
}

// ---------- recompute ----------
let currentLL: Ring | null = null; // open ring, lon/lat

function recompute() {
  const t0 = performance.now();
  const ring = currentLL;
  if (!ring || ring.length < 3) { clearOutputs(); return; }
  const poly: Polygon = { type: 'Polygon', coordinates: [[...ring, ring[0]]] };
  $('vertices').textContent = String(ring.length);
  if (isSelfIntersecting(poly)) {
    clearOutputs();
    $('vertices').textContent = String(ring.length);
    setError('The plot outline crosses itself. Move a corner so the edges do not cross.');
    return;
  }
  setError(null);
  const a = plotArea(poly);
  $('area-m2').textContent = `${fmt(a.m2, 1)} m²`;
  $('area-wah').textContent = `${fmt(a.sqWah, 1)} sq wah`;
  $('area-rai').textContent = `${a.rai}-${a.ngan}-${fmt(a.wah, 1)}`;

  if (state.roadEdge !== null && state.roadEdge >= ring.length) state.roadEdge = 0;
  const origin: Pt = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
  const frame = makeFrame(origin);
  const ringM = ring.map(frame.toM);
  // Distance to the nearest mass-transit station (for the 2013 plan's 500 m exceptions), unless the user typed one.
  let autoSt = Infinity, stName = '';
  for (const st of STATIONS) {
    const p = frame.toM([st.lon, st.lat]);
    const d = Math.min(...ringM.map((a, i) => distToSegment(p, a, ringM[(i + 1) % ringM.length])));
    if (d < autoSt) { autoSt = d; stName = `${st.line} ${st.name}`; }
  }
  const stationDist = state.stationDist ?? autoSt;
  if (state.stationDist === null) {
    $<HTMLInputElement>('in-st').value = String(Math.round(autoSt));
    $('st-note').textContent = `${stName}, ${fmt(autoSt)} m from the plot (OSM, automatic). Edit to override.`;
  }
  const inputs = { ring: ringM, roadEdge: state.roadEdge, W: state.W, zone: state.zone, type: state.type, stationDist, floorHeight: state.fh };
  const res = compute(inputs);
  lastResult = res;
  const designs = generateDesigns(inputs, res);
  const checks = designs.map((d) => checkDesign(d, inputs, res));
  lastDesigns = { designs, checks };

  // Road edge
  if (state.roadEdge !== null) {
    const i = state.roadEdge;
    $('road-edge').textContent = `Edge ${i + 1} of ${ring.length} · ${fmt(edgeLength(ringM, i), 1)} m frontage`;
    (map.getSource('road-edge') as maplibregl.GeoJSONSource).setData({
      type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [ring[i], ring[(i + 1) % ring.length]] },
    });
  } else $('road-edge').textContent = 'none (click an edge)';

  // 3D allowed space (faint) and the selected design's floors
  const shown = state.show === 'auto' || state.show === 'none' ? res[res.governing] : res[state.show];
  const toLL = (m: Pt[][][]) => m.map((p) => p.map((r) => r.map((q) => frame.toLL(q as Pt))));
  const di = Math.max(0, designs.findIndex((d) => d.id === state.design));
  const dFail = !checks[di].pass;
  const floorGap = Math.min(0.4, state.fh * 0.12);
  (map.getSource('design') as maplibregl.GeoJSONSource).setData({
    type: 'FeatureCollection',
    features: designs[di].floors.map((f) => ({
      type: 'Feature', properties: { base: f.z0, top: f.z1 - floorGap, fail: dFail },
      geometry: { type: 'MultiPolygon', coordinates: toLL(f.geom as Pt[][][]) },
    })),
  });
  const features: Feature[] = state.show === 'none' ? [] : shown.tiers.map((t) => ({
    type: 'Feature',
    properties: { base: t.base, top: t.top, binds: t.heightPlaneBinds },
    geometry: { type: 'MultiPolygon', coordinates: t.geom.map((p) => p.map((r) => r.map((q) => frame.toLL(q as Pt)))) },
  }));
  (map.getSource('envelope') as maplibregl.GeoJSONSource).setData({ type: 'FeatureCollection', features });

  renderRules(res, state, shown.id);
  renderDesigns(designs, checks, state.design, res.plotArea, (id) => { state.design = id; schedule(); });
  const total = performance.now() - t0;
  $('timing').textContent = `Engine ${fmt(res.ms, 1)} ms · total update ${fmt(total, 1)} ms (target < 100 ms)`;
  dbg.__lastUpdateMs = total;
}

let raf = 0;
const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(recompute); };

// ---------- inputs ----------
$<HTMLInputElement>('in-w').addEventListener('input', (e) => {
  const v = parseFloat((e.target as HTMLInputElement).value);
  state.W = Number.isFinite(v) && v >= 0 ? v : 0;
  schedule();
});
$<HTMLSelectElement>('in-zone').addEventListener('change', (e) => { state.zone = (e.target as HTMLSelectElement).value as Zone; schedule(); });
$<HTMLSelectElement>('in-type').addEventListener('change', (e) => { state.type = (e.target as HTMLSelectElement).value as BuildingType; schedule(); });
$<HTMLInputElement>('in-fh').addEventListener('input', (e) => {
  const v = parseFloat((e.target as HTMLInputElement).value);
  state.fh = Number.isFinite(v) && v >= 2.4 && v <= 6 ? v : DEFAULT_FLOOR_HEIGHT;
  schedule();
});
$<HTMLInputElement>('in-st').addEventListener('input', (e) => {
  const v = parseFloat((e.target as HTMLInputElement).value);
  state.stationDist = Number.isFinite(v) && v >= 0 ? v : null;
  $('st-note').textContent = state.stationDist === null ? 'Automatic from OSM stations.' : 'Manual value. Clear the box to go back to automatic.';
  schedule();
});
$<HTMLSelectElement>('in-show').addEventListener('change', (e) => { state.show = (e.target as HTMLSelectElement).value as typeof state.show; schedule(); });

// ---------- map + drawing ----------
map.once('load', () => performance.mark('gm:map-load'));
map.on('style.load', () => {
  performance.mark('gm:style-load');
  ensure3DBuildings();
  addEngineLayers();

  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [
      new TerraDrawPolygonMode({ styles: { fillColor: '#e4572e', fillOpacity: 0.25, outlineColor: '#e4572e', outlineWidth: 3 } }),
      new TerraDrawSelectMode({
        flags: { polygon: { feature: { draggable: true, coordinates: { midpoints: true, draggable: true, deletable: true } } } },
      }),
      new TerraDrawRenderMode({ modeName: 'static', styles: { polygonFillColor: '#e4572e', polygonFillOpacity: 0.12, polygonOutlineColor: '#e4572e', polygonOutlineWidth: 2 } }),
    ],
  });
  draw.start();
  dbg.__draw = draw;

  const readPolygon = (): Ring | null => {
    const polys = draw.getSnapshot().filter((f) => f.geometry.type === 'Polygon') as Feature<Polygon>[];
    if (!polys.length) return null;
    const c = polys[polys.length - 1].geometry.coordinates[0] as Pt[];
    return c.slice(0, -1);
  };

  const hints: Record<string, string> = {
    polygon: 'Click on the map to place corners. Click the first corner to close the plot.',
    select: 'Drag corners or midpoints; right-click a corner to delete it. Press "Done" when finished.',
    static: 'Click the plot edge that faces the road. Use "Edit corners" to reshape.',
  };
  const setMode = (mode: 'polygon' | 'select' | 'static') => {
    draw.setMode(mode);
    $('btn-draw').classList.toggle('active', mode === 'polygon');
    $('btn-edit').classList.toggle('active', mode === 'select');
    $('btn-edit').textContent = mode === 'select' ? 'Done' : 'Edit corners';
    $('hint').textContent = hints[mode];
  };
  dbg.__setMode = setMode;

  // terra-draw re-orders / re-winds the ring when a polygon is closed, so "the first edge drawn" is found by
  // matching the first two clicked corners against the stored ring (LESSONS.md).
  let firstClicks: Pt[] = [];
  let suppressEdgePickUntil = 0;
  map.on('click', (e) => {
    if (draw.getMode() === 'polygon' && firstClicks.length < 2) firstClicks.push([e.lngLat.lng, e.lngLat.lat]);
  });
  const edgeMatching = (ring: Ring, c: Pt[]): number => {
    if (c.length < 2) return 0;
    const d = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    let best = 0, bestS = Infinity;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const sc = Math.min(d(a, c[0]) + d(b, c[1]), d(a, c[1]) + d(b, c[0]));
      if (sc < bestS) { bestS = sc; best = i; }
    });
    return best;
  };

  draw.on('change', () => { currentLL = readPolygon(); schedule(); });
  draw.on('finish', (id, ctx) => {
    if (ctx.action === 'draw') {
      const old = draw.getSnapshot().filter((f) => f.id !== id).map((f) => f.id!);
      if (old.length) draw.removeFeatures(old);
      state.roadEdge = edgeMatching(readPolygon() ?? [], firstClicks);
      firstClicks = [];
      // The closing click also reaches the map's click handler after the mode switch: ignore it.
      suppressEdgePickUntil = performance.now() + 400;
      setMode('static');
    }
    currentLL = readPolygon();
    schedule();
  });

  // Click an edge to make it the road edge (only when not drawing / editing).
  map.on('click', (e) => {
    if (draw.getMode() !== 'static' || !currentLL || performance.now() < suppressEdgePickUntil) return;
    const p = e.point;
    // A click on a corner touches two edges: ambiguous, so ignore it.
    if (currentLL.some((c) => { const q = map.project(c as [number, number]); return Math.hypot(q.x - p.x, q.y - p.y) < 12; })) return;
    let best = -1, bestD = 25; // px
    currentLL.forEach((a, i) => {
      const b = currentLL![(i + 1) % currentLL!.length];
      const A = map.project(a as [number, number]), B = map.project(b as [number, number]);
      const dx = B.x - A.x, dy = B.y - A.y;
      const t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.y - A.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(p.x - (A.x + t * dx), p.y - (A.y + t * dy));
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best >= 0) { state.roadEdge = best; schedule(); }
  });

  $('btn-draw').addEventListener('click', () => { firstClicks = []; draw.clear(); currentLL = null; clearOutputs(); setMode('polygon'); });
  $('btn-edit').addEventListener('click', () => {
    if (!currentLL) return;
    if (draw.getMode() === 'select') setMode('static');
    else {
      setMode('select');
      const f = draw.getSnapshot().find((x) => x.geometry.type === 'Polygon');
      if (f) draw.selectFeature(f.id!);
    }
  });
  $('btn-clear').addEventListener('click', () => { firstClicks = []; draw.clear(); currentLL = null; clearOutputs(); setMode('polygon'); });
  setMode('polygon');
  performance.mark('gm:app-ready'); // drawing tool live, all inputs bound
});
