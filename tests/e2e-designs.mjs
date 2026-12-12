// E2E for designs: draw the illustrative plot, screenshot each design tab at W 10, the red case at W 8, and type changes.
// Usage: node tests/e2e-designs.mjs <url> <out-dir> [--headed]
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:4173';
const out = process.argv[3] ?? '.';
const headed = process.argv.includes('--headed');
const browser = headed
  ? await chromium.launch({ channel: 'chrome', headless: false })
  : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 920 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__map && window.__draw && window.__map.loaded(), null, { timeout: 90000 });
await page.waitForTimeout(1500);

const lat0 = 13.798976 + 4 / 110574;
const dLon = 62 / (111320 * Math.cos((13.799 * Math.PI) / 180));
const dLat = 56.3 / 110574;
const lonE = 100.57385, lonW = lonE - dLon;
const corners = [[lonW, lat0], [lonE, lat0], [lonE, lat0 + dLat], [lonW, lat0 + dLat]];
const mid = [(lonW + lonE) / 2, lat0 + dLat / 2];
await page.evaluate(([c]) => window.__map.jumpTo({ center: c, zoom: 17.2, pitch: 0, bearing: 0 }), [mid]);
await page.waitForTimeout(1200);
await page.click('#btn-draw'); // the example plot is preloaded: start a fresh drawing like a client would
await page.waitForTimeout(200);
const box = await page.locator('#map canvas').boundingBox();
const px = await page.evaluate((cs) => cs.map((c) => { const p = window.__map.project(c); return [p.x, p.y]; }), corners);
for (const [x, y] of [...px, px[0]]) { await page.mouse.move(box.x + x, box.y + y, { steps: 3 }); await page.mouse.click(box.x + x, box.y + y); await page.waitForTimeout(250); }
await page.waitForTimeout(800);
await page.evaluate(([c]) => window.__map.jumpTo({ center: c, zoom: 17.5, pitch: 55, bearing: 30 }), [mid]); // looks past the existing OSM buildings on the site

const summary = () => page.evaluate(() => {
  const { designs, checks } = window.__designs();
  const r = window.__result();
  return { W: window.__state.W, type: window.__state.type, landUse: r.landUse.text, frontage: +r.frontage.toFixed(1), area: +r.plotArea.toFixed(1),
    designs: designs.map((d, i) => ({ name: d.name, floors: d.floors.length, height: checks[i].height, gfa: Math.round(d.gfa), sumFloors: Math.round(d.floors.reduce((s, f) => s + f.area, 0)), pass: checks[i].pass, failures: checks[i].failures })) };
});
async function shot(label) {
  await page.waitForTimeout(400);
  await page.waitForFunction(() => window.__map.areTilesLoaded(), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.getElementById('tabs').scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: `${out}/${label}.png` });
}

await page.fill('#in-w', '10');
await page.waitForTimeout(400); // recompute runs on the next animation frame
console.log('W10', JSON.stringify(await summary()));
for (const [id, label] of [['tower', 'design-1-podium-tower-W10'], ['slab', 'design-2-slab-W10'], ['court', 'design-3-courtyard-W10']]) {
  await page.click(`.tab[data-id="${id}"]`);
  await shot(label);
  const t = await page.evaluate(() => [...document.querySelectorAll('table.check tbody tr')].map((r) => r.className + ':' + r.querySelector('th').innerText).join(' | '));
  console.log(label, t);
}
await page.fill('#in-w', '8');
await page.waitForTimeout(400);
await page.click('.tab[data-id="tower"]');
await page.waitForTimeout(200);
console.log('W8', JSON.stringify(await summary()));
await shot('design-1-podium-tower-W8-FAILS');
const red = await page.evaluate(() => [...document.querySelectorAll('table.check tr.fail')].map((r) => r.innerText.replace(/\s+/g, ' ')));
console.log('RED_ROWS', JSON.stringify(red));

// Building types (station automatic, then forced far away so the plan's caps bite).
await page.fill('#in-w', '10');
for (const type of ['office', 'hotel']) {
  await page.selectOption('#in-type', type);
  await page.waitForTimeout(300);
  console.log('TYPE', type, JSON.stringify(await summary()));
}
await page.fill('#in-st', '2000');
await page.fill('#in-w', '8');
await page.selectOption('#in-type', 'hotel');
await page.waitForTimeout(300);
console.log('TYPE hotel far+8m', JSON.stringify(await summary()));
await page.selectOption('#in-type', 'office');
await page.selectOption('#in-zone', 'y8');
await page.waitForTimeout(300);
console.log('TYPE office y8 far+8m', JSON.stringify(await summary()));
await page.click('.tab[data-id="slab"]');
await shot('type-office-y8-far-capped');

const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('gm:')).map((m) => [m.name, Math.round(m.startTime)])));
console.log('MARKS', JSON.stringify(marks));
console.log('ERRORS', JSON.stringify(errors));
await browser.close();
