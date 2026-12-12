// Smoke test: open the app, check 3D buildings render, draw a test polygon, read the area panel.
// Usage: node tests/smoke.mjs <url> <out-dir>
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 850 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__map && window.__draw && window.__map.loaded() && window.__map.areTilesLoaded(), null, { timeout: 60000 });
await page.waitForTimeout(2500);

const mapInfo = await page.evaluate(() => {
  const m = window.__map;
  const ext = m.getStyle().layers.filter((l) => l.type === 'fill-extrusion').map((l) => l.id);
  const feats = m.queryRenderedFeatures({ layers: ext });
  const heights = feats.map((f) => f.properties.render_height).filter((h) => typeof h === 'number');
  return {
    center: m.getCenter(), zoom: m.getZoom(), pitch: m.getPitch(), extrusionLayers: ext,
    renderedBuildings: feats.length, tallest: Math.max(0, ...heights),
    over23m: heights.filter((h) => h >= 23).length,
  };
});
console.log('MAP', JSON.stringify(mapInfo));
await page.screenshot({ path: `${out}/1-loaded.png` });

// Draw a test quadrilateral near the centre of the map canvas.
const box = await page.locator('#map canvas').boundingBox();
const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
const pts = [[cx - 120, cy - 60], [cx + 110, cy - 80], [cx + 140, cy + 70], [cx - 100, cy + 90]];
for (const [x, y] of pts) { await page.mouse.move(x, y, { steps: 4 }); await page.mouse.click(x, y); await page.waitForTimeout(250); }
await page.mouse.move(pts[0][0], pts[0][1], { steps: 4 });
await page.mouse.click(pts[0][0], pts[0][1]);
await page.waitForTimeout(800);

const panel = await page.evaluate(() => ({
  m2: document.getElementById('area-m2').textContent,
  wah: document.getElementById('area-wah').textContent,
  rai: document.getElementById('area-rai').textContent,
  corners: document.getElementById('vertices').textContent,
  error: document.getElementById('error').hidden ? null : document.getElementById('error').textContent,
  features: window.__draw.getSnapshot().map((f) => f.geometry.type),
  // Independent check: shoelace area in a local equirectangular metre frame (not turf).
  shoelaceM2: (() => {
    const ring = window.__draw.getSnapshot().find((f) => f.geometry.type === 'Polygon').geometry.coordinates[0];
    const lat0 = (ring[0][1] * Math.PI) / 180, R = 6371008.8;
    const xy = ring.map(([lo, la]) => [((lo * Math.PI) / 180) * R * Math.cos(lat0), ((la * Math.PI) / 180) * R]);
    let a = 0; for (let i = 0; i < xy.length - 1; i++) a += xy[i][0] * xy[i + 1][1] - xy[i + 1][0] * xy[i][1];
    return Math.abs(a / 2);
  })(),
}));
console.log('PANEL', JSON.stringify(panel));
await page.screenshot({ path: `${out}/2-drawn.png` });
console.log('ERRORS', JSON.stringify(errors));
await browser.close();
