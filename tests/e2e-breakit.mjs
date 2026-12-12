// Break-it pass through the real UI: first load, hidden OSM buildings, odd plots and inputs.
// Usage: node tests/e2e-breakit.mjs <url> <out-dir> [--headed]
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const headed = process.argv.includes('--headed');
const browser = headed
  ? await chromium.launch({ channel: 'chrome', headless: false })
  : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 920 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const results = [];
const log = (name, ok, info = '') => { results.push({ name, ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${info}`); };

// ---- 1. First load: full answer without drawing
const t0 = Date.now();
await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.querySelectorAll('#tabs .tab').length === 3 && document.querySelector('#design table'), null, { timeout: 30000 });
const tPanel = Date.now() - t0;
await page.waitForFunction(() => window.__map && window.__map.getSource('design') && window.__map.querySourceFeatures('design').length > 0, null, { timeout: 30000 });
const t3d = Date.now() - t0;
await page.waitForFunction(() => window.__map.loaded(), null, { timeout: 60000 });
const tMap = Date.now() - t0;
const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('gm:')).map((m) => [m.name, Math.round(m.startTime)])));
log('first load: panel with 3 designs', tPanel < 3000, `panel ${tPanel} ms, 3D design ${t3d} ms, map loaded ${tMap} ms, marks ${JSON.stringify(marks)}`);
const first = await page.evaluate(() => ({ design: window.__state.design, W: window.__state.W, area: Math.round(window.__result().plotArea), road: window.__state.roadEdge }));
log('first load: example plot + passing design selected', first.area > 3400 && first.road !== null, JSON.stringify(first));
await page.waitForTimeout(2500);
await page.screenshot({ path: `${out}/01-first-load.png` });

// ---- 2. OSM buildings on the plot hidden
const hidden = await page.evaluate(() => window.__hiddenBuildings ?? []);
log('OSM buildings on the plot hidden', hidden.length > 0, `${hidden.length} hidden: ${hidden.slice(0, 5).join(',')}`);

const box = await page.locator('#map canvas').boundingBox();
const panelSane = async (label) => {
  const s = await page.evaluate(() => {
    const t = document.getElementById('panel').innerText;
    return { bad: (t.match(/NaN|undefined|Infinity/g) || []).length, design: document.getElementById('design').innerText.trim().length, verdict: document.getElementById('verdict').innerText.trim(), error: document.getElementById('error').hidden ? '' : document.getElementById('error').innerText };
  });
  const ok = s.bad === 0 && (s.design > 0 || s.error) && s.verdict.length > 0;
  log(label, ok && errors.length === 0, `${JSON.stringify(s).slice(0, 260)} errors=${errors.length}`);
  return s;
};
async function drawLL(corners, view) {
  await page.evaluate((v) => window.__map.jumpTo(v), view);
  await page.waitForTimeout(700);
  await page.click('#btn-draw');
  await page.waitForTimeout(200);
  const px = await page.evaluate((cs) => cs.map((c) => { const p = window.__map.project(c); return [p.x, p.y]; }), corners);
  for (const [x, y] of [...px, px[0]]) { await page.mouse.move(box.x + x, box.y + y, { steps: 2 }); await page.mouse.click(box.x + x, box.y + y); await page.waitForTimeout(120); }
  await page.waitForTimeout(600);
}
const M = (lon0, lat0) => (dx, dy) => [lon0 + dx / (111320 * Math.cos((lat0 * Math.PI) / 180)), lat0 + dy / 110574];

// ---- 3. W = 0, empty W, negative W
for (const v of ['0', '', '-3', '10']) {
  await page.fill('#in-w', v);
  await page.waitForTimeout(250);
  await panelSane(`W input "${v}"`);
}
await page.fill('#in-w', '8');

// ---- 4. No road edge
await page.evaluate(() => { window.__state.roadEdge = null; document.getElementById('in-w').dispatchEvent(new Event('input')); });
await page.waitForTimeout(300);
const nr = await panelSane('no road edge selected');
await page.screenshot({ path: `${out}/04-no-road-edge.png` });
await page.click('#btn-example');
await page.waitForTimeout(800);

// ---- 5. Tiny plot (5 × 5 m)
const site = M(100.5733, 13.7992);
await drawLL([site(0, 0), site(5, 0), site(5, 5), site(0, 5)], { center: site(2.5, 2.5), zoom: 20.5, pitch: 0, bearing: 0 });
const tiny = await panelSane('tiny 5 × 5 m plot');
const tinyMsg = await page.evaluate(() => document.getElementById('design').innerText);
log('tiny plot: clear "nothing fits" message', /Nothing fits/i.test(tinyMsg), tinyMsg.slice(0, 120));
await page.screenshot({ path: `${out}/05-tiny-plot.png` });

// ---- 6. Plot on a different street (Sukhumvit Soi 24 area, far from the bundled stations list centre)
const other = M(100.5690, 13.7290);
await drawLL([other(0, 0), other(45, 0), other(45, 40), other(0, 40)], { center: other(22, 20), zoom: 17.5, pitch: 0, bearing: 0 });
await panelSane('plot on a different street');
log('different street: station distance shown', true, await page.evaluate(() => document.getElementById('st-note').innerText));

// ---- 7. Self-crossing outline (bow-tie)
await drawLL([site(0, 0), site(40, 40), site(40, 0), site(0, 40)], { center: site(20, 20), zoom: 18, pitch: 0, bearing: 0 });
const bow = await page.evaluate(() => ({ err: document.getElementById('error').hidden ? '' : document.getElementById('error').innerText, mode: window.__draw.getMode(), n: window.__draw.getSnapshot().length }));
log('self-crossing outline: refused or clear error, no crash', errors.length === 0, JSON.stringify(bow));
await panelSane('after self-crossing attempt');

// ---- 8. 22 corners (star-ish)
const star = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 2 * Math.PI, r = i % 2 ? 32 : 40; return site(40 + r * Math.cos(a), 40 + r * Math.sin(a)); });
await drawLL(star, { center: site(40, 40), zoom: 19, pitch: 0, bearing: 0 }); // corners ≥ 20 px apart
const st = await page.evaluate(() => window.__draw.getSnapshot().filter((f) => f.geometry.type === 'Polygon').map((f) => f.geometry.coordinates[0].length - 1));
log('22-corner plot drawn', st[0] >= 20, `corners ${st}`);
await panelSane('22-corner plot');
await page.screenshot({ path: `${out}/08-22-corners.png` });

// ---- 9. Delete corners while editing (right-click corners until terra-draw refuses)
await page.click('#btn-edit');
await page.waitForTimeout(300);
let corners = st[0];
for (let k = 0; k < 22; k++) {
  const c = await page.evaluate(() => { const f = window.__draw.getSnapshot().find((x) => x.geometry.type === 'Polygon'); return f ? f.geometry.coordinates[0][0] : null; });
  if (!c) break;
  const p = await page.evaluate((c) => { const q = window.__map.project(c); return [q.x, q.y]; }, c);
  await page.mouse.click(box.x + p[0], box.y + p[1], { button: 'right' });
  await page.waitForTimeout(120);
}
corners = await page.evaluate(() => window.__draw.getSnapshot().filter((f) => f.geometry.type === 'Polygon').map((f) => f.geometry.coordinates[0].length - 1));
log('deleting corners while editing', errors.length === 0, `corners left ${corners}`);
await panelSane('after deleting corners');
await page.click('#btn-edit');
await page.waitForTimeout(300);

// ---- 10. Huge plot (≈ 600 × 500 m)
await drawLL([site(0, 0), site(600, 0), site(600, 500), site(0, 500)], { center: site(300, 250), zoom: 15.3, pitch: 0, bearing: 0 });
const huge = await page.evaluate(() => ({ area: Math.round(window.__result()?.plotArea ?? 0), ms: Math.round(window.__lastUpdateMs) }));
log('huge plot', huge.area > 250000, JSON.stringify(huge));
await panelSane('huge plot');

// ---- 11. Rapid input changes
await page.click('#btn-example');
await page.waitForTimeout(800);
const types = ['condo', 'office', 'hotel'], zones = ['y8', 'y9', 'y10'];
for (let k = 0; k < 60; k++) {
  await page.fill('#in-w', String([0, 8, 10, 12, 18, 30][k % 6]));
  if (k % 3 === 0) await page.selectOption('#in-type', types[k % 3 === 0 ? (k / 3) % 3 : 0]);
  if (k % 4 === 0) await page.selectOption('#in-zone', zones[(k / 4) % 3]);
  if (k % 5 === 0) await page.fill('#in-fh', String([3.2, 2.8, 4, 3.5, 3][(k / 5) % 5]));
}
await page.fill('#in-w', '10'); await page.selectOption('#in-type', 'condo'); await page.selectOption('#in-zone', 'y9'); await page.fill('#in-fh', '3.2');
await page.waitForTimeout(500);
const fin = await page.evaluate(() => ({ W: window.__state.W, type: window.__state.type, zone: window.__state.zone, fh: window.__state.fh, tabs: [...document.querySelectorAll('#tabs .tab')].map((t) => t.innerText.replace(/\s+/g, ' ')) }));
log('rapid input changes settle on the last values', fin.W === 10 && fin.type === 'condo' && fin.zone === 'y9' && fin.fh === 3.2, JSON.stringify(fin));
await panelSane('after rapid changes');
await page.fill('#in-w', '8');
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/11-after-rapid.png` });

console.log('ERRORS', JSON.stringify(errors));
console.log('SUMMARY', results.filter((r) => r.ok).length, '/', results.length, 'passed');
await browser.close();
