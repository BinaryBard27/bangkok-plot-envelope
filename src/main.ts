import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode, TerraDrawRenderMode } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import type { Feature, FeatureCollection, Polygon } from 'geojson';
import { plotArea, isSelfIntersecting } from './area';
import { compute, DEFAULT_FLOOR_HEIGHT, type Result } from './engine/envelope';
import { makeFrame, edgeLength, distToSegment, multiArea, intersect, type Pt, type Ring, type Multi, type PCPoly } from './engine/geom';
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

// Example plot shown on first load (illustrative 62 × 56.3 m ≈ 3,506 m² on Soi Ratchadaphisek 19; the brief's real
// plot outline was not given). Edge 0 (first two corners, the south side) faces the soi.
const EX_LAT0 = 13.798976 + 4 / 110574;
const EX_DLON = 62 / (111320 * Math.cos((13.799 * Math.PI) / 180));
const EX_DLAT = 56.3 / 110574;
const EX_LONE = 100.57385, EX_LONW = EX_LONE - EX_DLON;
const EXAMPLE_RING: Ring = [[EX_LONW, EX_LAT0], [EX_LONE, EX_LAT0], [EX_LONE, EX_LAT0 + EX_DLAT], [EX_LONW, EX_LAT0 + EX_DLAT]];
const EXAMPLE_CENTER: [number, number] = [(EX_LONW + EX_LONE) / 2, EX_LAT0 + EX_DLAT / 2];

const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: EXAMPLE_CENTER,
  zoom: 18.2,
  pitch: 52,
  bearing: 25,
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
/** Set a GeoJSON source if the map style has loaded (the panel is computed before the map is ready). */
const setSrc = (id: string, data: Feature | FeatureCollection) => (map.getSource(id) as maplibregl.GeoJSONSource | undefined)?.setData(data);

// ---------- hide existing OSM buildings standing on the plot ----------
// Building features in OpenFreeMap tiles carry OSM ids, so the existing buildings that overlap the drawn plot are
// filtered out of every building layer (they would otherwise hide the design).
const baseFilters = new Map<string, unknown>();
let hiddenKey = '';
function updateHiddenBuildings() {
  if (!map.isStyleLoaded()) return;
  const layers = map.getStyle().layers.filter((l) => (l as { 'source-layer'?: string })['source-layer'] === 'building');
  if (!layers.length) return;
  const ids = new Set<number | string>();
  if (currentLL && currentLL.length >= 3) {
    const origin: Pt = currentLL[0];
    const frame = makeFrame(origin);
    const plot = [[...currentLL.map(frame.toM), frame.toM(currentLL[0])]] as PCPoly;
    const src = (layers[0] as { source: string }).source;
    for (const f of map.querySourceFeatures(src, { sourceLayer: 'building' })) {
      if (f.id === undefined) continue;
      const g = f.geometry;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      for (const poly of polys) {
        const m = [poly.map((r) => r.map((q) => frame.toM(q as Pt)))] as Multi;
        const own = multiArea(m);
        if (own <= 0) continue;
        const ov = multiArea(intersect(m, [plot]));
        if (ov >= 20 || ov >= 0.3 * own) { ids.add(f.id); break; }
      }
    }
  }
  const key = [...ids].sort().join(',');
  if (key === hiddenKey) return;
  hiddenKey = key;
  for (const l of layers) {
    if (!baseFilters.has(l.id)) baseFilters.set(l.id, (l as { filter?: unknown }).filter ?? null);
    const base = baseFilters.get(l.id);
    const hide = ['!', ['in', ['id'], ['literal', [...ids]]]];
    map.setFilter(l.id, (ids.size ? (base ? ['all', base, hide] : hide) : base ?? null) as maplibregl.FilterSpecification);
  }
  dbg.__hiddenBuildings = [...ids];
}

function addEngineLayers() {
  map.addSource('envelope', { type: 'geojson', data: EMPTY });
  map.addLayer({
    id: 'envelope-3d', type: 'fill-extrusion', source: 'envelope',
    paint: {
      'fill-extrusion-color': ['case', ['get', 'binds'], '#f2994a', '#2f80ed'],
      'fill-extrusion-base': ['get', 'base'],
      'fill-extrusion-height': ['get', 'top'],
      'fill-extrusion-opacity': 0.07,
    },
  });
  map.addSource('design', { type: 'geojson', data: EMPTY });
  map.addLayer({
    id: 'design-3d', type: 'fill-extrusion', source: 'design',
    paint: {
      'fill-extrusion-color': ['case', ['get', 'fail'], '#e04848', '#2a9d8f'],
      'fill-extrusion-base': ['get', 'base'],
      'fill-extrusion-height': ['get', 'top'],
      'fill-extrusion-opacity': 1,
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
  $('verdict').textContent = 'Draw a plot to start: press "Draw your own plot" or "Reset to example plot".';
  $('answer-design').innerHTML = '';
  $('rules').innerHTML = '';
  $('tabs').innerHTML = '';
  $('design').innerHTML = '';
  setSrc('design', EMPTY);
  lastDesigns = null;
  $('timing').textContent = '';
  setSrc('envelope', EMPTY);
  setSrc('road-edge', EMPTY);
  lastResult = null;
}

// ---------- recompute ----------
let currentLL: Ring | null = null; // open ring, lon/lat
let pickBestDesign = true; // after a new plot: show the largest passing design first
let fixLayerOrder: () => void = () => {};

function recompute() {
  try {
    recomputeInner();
  } catch (err) {
    // Never leave a blank panel: say what happened and keep the last good map state.
    console.error(err);
    setError(`Could not compute this plot (${err instanceof Error ? err.message : String(err)}). Try moving a corner or redrawing.`);
  }
  updateHiddenBuildings();
  fixLayerOrder();
}

function recomputeInner() {
  const t0 = performance.now();
  const ring = currentLL ? currentLL.filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]) : null;
  if (!ring || ring.length < 3) {
    clearOutputs();
    if (currentLL) setError('A plot needs at least 3 corners.');
    return;
  }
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
  if (a.m2 < 1) { clearOutputs(); setError('The plot has no area. Place the corners further apart.'); return; }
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
  if (pickBestDesign) {
    pickBestDesign = false;
    let best = -1;
    designs.forEach((d, i) => { if (checks[i].pass && (best < 0 || d.gfa > designs[best].gfa)) best = i; });
    if (best >= 0) state.design = designs[best].id;
  }

  // Road edge
  if (state.roadEdge !== null) {
    const i = state.roadEdge;
    $('road-edge').textContent = `Edge ${i + 1} of ${ring.length} · ${fmt(edgeLength(ringM, i), 1)} m frontage`;
    setSrc('road-edge', {
      type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [ring[i], ring[(i + 1) % ring.length]] },
    });
  } else { $('road-edge').textContent = 'none: click the edge on the road'; setSrc('road-edge', EMPTY); }

  // 3D allowed space (faint) and the selected design's floors
  const shown = state.show === 'auto' || state.show === 'none' ? res[res.governing] : res[state.show];
  const toLL = (m: Pt[][][]) => m.map((p) => p.map((r) => r.map((q) => frame.toLL(q as Pt))));
  const di = Math.max(0, designs.findIndex((d) => d.id === state.design));
  const dFail = !checks[di].pass;
  const floorGap = Math.min(0.15, state.fh * 0.05);
  setSrc('design', {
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
  setSrc('envelope', { type: 'FeatureCollection', features });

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
      new TerraDrawPolygonMode({ styles: { fillColor: '#e4572e', fillOpacity: 0.1, outlineColor: '#e4572e', outlineWidth: 3 } }),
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
    static: 'Click the plot edge that faces the road (red line). "Edit corners" to reshape, "Draw your own plot" to start over.',
  };
  /** Static view: buildings drawn over the flat plot fill. Drawing/editing: terra-draw's handles on top. */
  const layerOrder = (mode: string) => {
    const td = map.getStyle().layers.map((l) => l.id).filter((id) => id.startsWith('td-'));
    // The opaque design must be drawn before the translucent allowed space: the envelope writes depth and would
    // otherwise hide the design standing inside it.
    const ours = ['road-edge-line', 'design-3d', 'envelope-3d'];
    for (const id of mode === 'static' ? ours : td) if (map.getLayer(id)) map.moveLayer(id);
  };
  // terra-draw adds its layers lazily (first feature of each kind), so the order is re-checked after each update.
  fixLayerOrder = () => {
    const ids = map.getStyle().layers.map((l) => l.id);
    const mode = draw.getMode();
    const top = ids[ids.length - 1];
    if ((mode === 'static') !== (top === 'envelope-3d')) layerOrder(mode);
  };
  const setMode = (mode: 'polygon' | 'select' | 'static') => {
    draw.setMode(mode);
    layerOrder(mode);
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

  /** Put a ring (lon/lat) into terra-draw as the plot, road edge = the edge from corner 0 to corner 1. */
  const loadPlot = (ring: Ring) => {
    draw.clear();
    // terra-draw rejects coordinates with more than 9 decimals.
    const r7 = ring.map((p) => [+p[0].toFixed(8), +p[1].toFixed(8)]);
    const res = draw.addFeatures([{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[...r7, r7[0]]] }, properties: { mode: 'polygon' } }]);
    if (!res.every((x) => x.valid)) console.warn('example plot rejected', res);
    currentLL = readPolygon();
    state.roadEdge = edgeMatching(currentLL ?? [], [ring[0], ring[1]]);
    pickBestDesign = true;
    setMode('static');
    schedule();
  };
  draw.on('finish', (id, ctx) => {
    if (ctx.action === 'draw') {
      const old = draw.getSnapshot().filter((f) => f.id !== id).map((f) => f.id!);
      if (old.length) draw.removeFeatures(old);
      state.roadEdge = edgeMatching(readPolygon() ?? [], firstClicks);
      firstClicks = [];
      pickBestDesign = true;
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
  $('btn-example').addEventListener('click', () => { firstClicks = []; loadPlot(EXAMPLE_RING); map.easeTo({ center: EXAMPLE_CENTER, zoom: 18.2, pitch: 52, bearing: 25 }); });
  // Start with the example plot already drawn (the panel was filled before the map loaded).
  if (currentLL === EXAMPLE_RING || currentLL === null) loadPlot(EXAMPLE_RING);
  else setMode('static');
  map.on('idle', () => { updateHiddenBuildings(); fixLayerOrder(); });
  performance.mark('gm:app-ready'); // drawing tool live, all inputs bound
});

// Fill the panel straight away from the example plot, before the map and its tiles have loaded.
currentLL = EXAMPLE_RING;
recompute();
performance.mark('gm:panel-ready');
