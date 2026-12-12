// End-to-end: draw an illustrative ~3,488 m² plot fronting Soi Ratchadaphisek 19, then change W 8 → 10 m.
// Usage: node tests/e2e-engine.mjs <url> <out-dir>
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__map && window.__draw && window.__map.loaded(), null, { timeout: 90000 });
await page.waitForTimeout(2000);

// Illustrative plot (NOT the surveyed boundary): 62 m frontage on the north side of the soi (OSM way 256832946,
// centreline lat ≈ 13.798976), set back W/2 = 4 m from the centreline, 56.3 m deep → ≈ 3,490 m².
const lat0 = 13.798976 + 4 / 110574;
const dLon = 62 / (111320 * Math.cos((13.799 * Math.PI) / 180));
const dLat = 56.3 / 110574;
const lonE = 100.57385, lonW = lonE - dLon;
const corners = [[lonW, lat0], [lonE, lat0], [lonE, lat0 + dLat], [lonW, lat0 + dLat]]; // edge 1 = road edge
await page.evaluate(([c]) => window.__map.jumpTo({ center: c, zoom: 17.2, pitch: 0, bearing: 0 }), [[(lonW + lonE) / 2, lat0 + dLat / 2]]);
await page.waitForTimeout(1500);
const box = await page.locator('#map canvas').boundingBox();
const px = await page.evaluate((cs) => cs.map((c) => { const p = window.__map.project(c); return [p.x, p.y]; }), corners);
for (const [x, y] of [...px, px[0]]) {
  await page.mouse.move(box.x + x, box.y + y, { steps: 3 });
  await page.mouse.click(box.x + x, box.y + y);
  await page.waitForTimeout(250);
}
await page.waitForTimeout(800);
await page.evaluate(([c]) => window.__map.jumpTo({ center: c, zoom: 16.9, pitch: 62, bearing: -25 }), [[(lonW + lonE) / 2, lat0 + dLat / 2 - 0.0004]]);

async function snapshot(label) {
  await page.waitForTimeout(500);
  await page.waitForFunction(() => window.__map.areTilesLoaded(), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const r = window.__result();
    const c = (x) => ({ allowed: x.allowed, gfa: Math.round(x.gfa), floors: x.floorsUsed, height: x.buildingHeight, top: x.envelopeTop,
      tiers: x.tiers.length, footprint: Math.round(x.groundFootprint), road: x.roadSetback, side: x.sideSetback, os: x.openSpace.governing,
      floorSum: Math.round(x.floorAreas.reduce((a, b) => a + b, 0)) });
    return { area: Math.round(r.plotArea * 10) / 10, frontage: r.frontage, roadTest: r.roadTest, governing: r.governing,
      low: c(r.low), high: c(r.high), engineMs: +r.ms.toFixed(1), updateMs: +window.__lastUpdateMs.toFixed(1),
      verdict: document.getElementById('verdict').innerText, panelArea: document.getElementById('area-m2').innerText,
      wah: document.getElementById('area-wah').innerText, roadEdge: document.getElementById('road-edge').innerText };
  });
  console.log(label, JSON.stringify(r));
  await page.screenshot({ path: `${out}/${label}.png` });
  return r;
}

await page.fill('#in-w', '8');
const r8 = await snapshot('W08');
await page.fill('#in-w', '10');
const r10 = await snapshot('W10');

// Live-update timing across 20 rapid W changes.
const times = [];
for (let i = 0; i < 20; i++) {
  await page.fill('#in-w', String(8 + (i % 5)));
  await page.waitForTimeout(60);
  times.push(await page.evaluate(() => window.__lastUpdateMs));
}
console.log('UPDATE_MS max', Math.max(...times).toFixed(1), 'median', times.sort((a, b) => a - b)[10].toFixed(1));

// Pick another road edge by clicking it on the map (edge 2 = east side).
await page.fill('#in-w', '10');
await page.evaluate(() => window.__map.jumpTo({ pitch: 0, bearing: 0, zoom: 17.2 }));
await page.waitForTimeout(800);
const mid = await page.evaluate(([a, b]) => { const p = window.__map.project([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); return [p.x, p.y]; }, [corners[1], corners[2]]);
await page.mouse.click(box.x + mid[0], box.y + mid[1]);
await page.waitForTimeout(600);
console.log('EDGE_CLICK', await page.evaluate(() => ({ state: window.__state.roadEdge, label: document.getElementById('road-edge').innerText })));

console.log('PASS_JUMP', r8.governing === 'low' && r10.governing === 'high');
console.log('PASS_DEFAULT_ROAD_EDGE_IS_SOI', Math.abs(r8.frontage - 62) < 1.5);
console.log('ERRORS', JSON.stringify(errors));
await browser.close();
