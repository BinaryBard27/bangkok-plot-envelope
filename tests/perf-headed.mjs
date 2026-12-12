// Load-time check in a normal (headed, GPU) Chrome window: cold load with an empty cache, then 2 warm reloads.
// Usage: node tests/perf-headed.mjs <url>
import { chromium } from 'playwright';
const url = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', headless: false });
const ctx = await browser.newContext({ viewport: { width: 1500, height: 920 } });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.clearBrowserCache');
await page.addInitScript(() => {
  window.__long = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
});
for (const run of ['cold', 'warm1', 'warm2']) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => performance.getEntriesByName('gm:map-load').length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const m = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const mk = (n) => Math.round(performance.getEntriesByName(n)[0]?.startTime ?? -1);
    const lt = window.__long;
    const lastLong = lt.length ? Math.max(...lt.map(([s, d]) => s + d)) : 0;
    return { dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), fcp: Math.round(fcp?.startTime ?? -1),
      styleLoad: mk('gm:style-load'), appReady: mk('gm:app-ready'), mapLoad: mk('gm:map-load'),
      longTasks: lt.length, longTaskMs: lt.reduce((s, [, d]) => s + d, 0), lastLongTaskEnd: lastLong,
      transferKB: Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0) / 1024) };
  });
  // Interactivity probe: how long until a typed input is reflected in the page.
  const t = await page.evaluate(async () => {
    const t0 = performance.now();
    const el = document.getElementById('in-w');
    el.value = '9'; el.dispatchEvent(new Event('input'));
    await new Promise((r) => requestAnimationFrame(() => r()));
    return Math.round(performance.now() - t0);
  });
  console.log(run, JSON.stringify({ ...m, inputToFrameMs: t }));
}
await browser.close();
