import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode, TerraDrawRenderMode } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import type { Feature, Polygon } from 'geojson';
import { plotArea, isSelfIntersecting } from './area';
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
// Exposed for automated checks (Playwright) only.
(window as unknown as { __map: maplibregl.Map }).__map = map;

const $ = (id: string) => document.getElementById(id)!;
const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Make sure real buildings are extruded in 3D from OSM heights (OpenFreeMap `render_height`). */
function ensure3DBuildings() {
  const style = map.getStyle();
  const existing = style.layers.find((l) => l.type === 'fill-extrusion');
  if (existing) {
    map.setPaintProperty(existing.id, 'fill-extrusion-opacity', 0.85);
    return;
  }
  const src = Object.keys(style.sources).find((k) => (style.sources[k] as { type: string }).type === 'vector');
  if (!src) return;
  map.addLayer({
    id: 'buildings-3d',
    type: 'fill-extrusion',
    source: src,
    'source-layer': 'building',
    minzoom: 14,
    paint: {
      'fill-extrusion-color': '#d9d3c9',
      'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': 0.85,
    },
  });
}

function showError(msg: string | null) {
  const el = $('error');
  el.hidden = !msg;
  el.textContent = msg ?? '';
}

function renderStats(poly: Polygon | null) {
  if (!poly || poly.coordinates[0].length < 4) {
    for (const id of ['area-m2', 'area-wah', 'area-rai', 'vertices']) $(id).textContent = '—';
    showError(null);
    return;
  }
  const corners = poly.coordinates[0].length - 1;
  $('vertices').textContent = String(corners);
  if (isSelfIntersecting(poly)) {
    for (const id of ['area-m2', 'area-wah', 'area-rai']) $(id).textContent = '—';
    showError('The plot outline crosses itself. Move a corner so the edges do not cross.');
    return;
  }
  showError(null);
  const a = plotArea(poly);
  $('area-m2').textContent = `${fmt(a.m2, 1)} m²`;
  $('area-wah').textContent = `${fmt(a.sqWah, 1)} sq wah`;
  $('area-rai').textContent = `${a.rai}-${a.ngan}-${fmt(a.wah, 1)}`;
}

map.on('style.load', () => {
  ensure3DBuildings();

  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [
      new TerraDrawPolygonMode({
        styles: { fillColor: '#e4572e', fillOpacity: 0.35, outlineColor: '#e4572e', outlineWidth: 3 },
      }),
      new TerraDrawSelectMode({
        flags: {
          polygon: {
            feature: { draggable: true, coordinates: { midpoints: true, draggable: true, deletable: true } },
          },
        },
      }),
      new TerraDrawRenderMode({ modeName: 'static', styles: {} }),
    ],
  });
  draw.start();
  (window as unknown as { __draw: TerraDraw }).__draw = draw;

  const currentPolygon = (): Polygon | null => {
    const polys = draw.getSnapshot().filter((f) => f.geometry.type === 'Polygon') as Feature<Polygon>[];
    return polys.length ? polys[polys.length - 1].geometry : null;
  };
  const setMode = (mode: 'polygon' | 'select' | 'static') => {
    draw.setMode(mode);
    $('btn-draw').classList.toggle('active', mode === 'polygon');
    $('btn-edit').classList.toggle('active', mode === 'select');
    $('hint').textContent =
      mode === 'polygon'
        ? 'Click on the map to place corners. Click the first corner to close the plot.'
        : mode === 'select'
          ? 'Click the plot, then drag corners or midpoints. Right-click a corner to delete it.'
          : 'Plot drawn. Use Edit to adjust corners, or Draw plot to start again.';
  };

  // Live update while drawing and while dragging corners.
  let raf = 0;
  draw.on('change', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => renderStats(currentPolygon()));
  });
  draw.on('finish', (id, ctx) => {
    if (ctx.action === 'draw') {
      // Keep one plot only: drop older ones.
      const old = draw.getSnapshot().filter((f) => f.id !== id).map((f) => f.id!);
      if (old.length) draw.removeFeatures(old);
      setMode('select');
      draw.selectFeature(id);
    }
    renderStats(currentPolygon());
  });

  $('btn-draw').addEventListener('click', () => {
    draw.clear();
    renderStats(null);
    setMode('polygon');
  });
  $('btn-edit').addEventListener('click', () => setMode('select'));
  $('btn-clear').addEventListener('click', () => {
    draw.clear();
    renderStats(null);
    setMode('polygon');
  });
  setMode('polygon');
});
