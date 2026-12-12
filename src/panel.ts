import type { Result, CaseResult, CaseId } from './engine/envelope';
import { ZONES, CLAUSES, type Zone } from './engine/rules';

const n = (x: number, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const m2 = (x: number) => `${n(x)} m²`;
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

export function renderRules(r: Result, s: { W: number; zone: Zone }, shown: CaseId) {
  const z = ZONES[s.zone];
  const g = r[r.governing];
  const verdict = document.getElementById('verdict')!;
  const other = r.governing === 'high' ? r.low : r.high;
  verdict.className = `verdict ${r.governing}`;
  verdict.innerHTML =
    g.gfa > 0
      ? `<strong>${r.governing === 'high' ? 'HIGH-RISE' : 'LOW-RISE'}</strong> · up to <strong>${m2(g.gfa)}</strong> ` +
        `(FAR ${n(g.achievedFar, 2)}) · ${g.floorsUsed} floors · ${n(g.buildingHeight)} m` +
        `<div class="why">${r.governing === 'low'
          ? other.whyNot.length ? `High-rise not allowed: ${esc([...other.whyNot, ...r.roadTest.reasons].join('; '))}` : `High-rise gives no more floor area here (${m2(other.gfa)}).`
          : `Larger than the low-rise case (${m2(other.gfa)}, capped < 10,000 m²).`}</div>`
      : `<strong>Nothing can be built</strong><div class="why">${esc([...r.low.whyNot].join('; ') || 'Setbacks leave no footprint.')}</div>`;

  const col = (c: CaseResult, f: (c: CaseResult) => string) => `<td class="${c.id === shown ? 'shown' : ''} ${c.allowed ? '' : 'na'}">${f(c)}</td>`;
  const row = (label: string, f: (c: CaseResult) => string, clause: string) =>
    `<tr><th>${label}</th>${col(r.low, f)}${col(r.high, f)}<td class="clause">${clause}</td></tr>`;
  const shared = (label: string, v: string, clause: string, cls = '') =>
    `<tr><th>${label}</th><td colspan="2" class="${cls}">${v}</td><td class="clause">${clause}</td></tr>`;
  const os = (c: CaseResult) => {
    const o = c.openSpace;
    return `${m2(o.required)} <span class="muted">(${o.governing})</span>`;
  };

  const html = `
  <table class="rules">
    <thead><tr><th>Rule</th><th>Low-rise<br><span class="muted">&lt; 23 m, &lt; 10,000 m²</span></th><th>High-rise<br><span class="muted">MR33 applies</span></th><th>Clause</th></tr></thead>
    <tbody>
      ${shared('Zone', `${z.label}: FAR ${z.far} : 1 · OSR ${n(z.osr * 100, 1)} %`, z.clause)}
      ${shared('Max floor area by FAR', `${z.far} × ${m2(r.plotArea)} = <strong>${m2(r.maxGfaByFar)}</strong>`, z.clause)}
      ${shared('Road test for high-rise / ≥ 10,000 m²', r.roadTest.pass
        ? `PASS · W ${n(s.W, 1)} m ≥ 10 m, frontage ${n(r.frontage ?? 0, 1)} m ≥ 12 m`
        : `FAIL · ${esc(r.roadTest.reasons.join('; '))} → capped &lt; 23 m and &lt; 10,000 m²`, CLAUSES.roadTest, r.roadTest.pass ? 'pass' : 'fail')}
      ${row('Status', (c) => (c.allowed ? '<span class="pass">allowed</span>' : `<span class="fail">not allowed</span>`), 'MR33 cl.1–2')}
      ${row('Road setback', (c) => `${n(c.roadSetback, 1)} m<div class="muted">${esc(c.roadSetbackRule)}</div>`, `${CLAUSES.roadSetback}; ${CLAUSES.mr33Setback}`)}
      ${row('Side / rear setback', (c) => `${n(c.sideSetback, 1)} m<div class="muted">${esc(c.sideSetbackRule)}</div>`, `${CLAUSES.sideSetback}; ${CLAUSES.mr33Setback}`)}
      ${row('Height plane', () => `H ≤ 2 × (${n(s.W, 1)} + s)<div class="muted">s = distance from road boundary</div>`, CLAUSES.heightPlane)}
      ${row('Height cap', (c) => (c.heightCap !== null ? `&lt; 23 m → ${n(c.heightCap)} m (3 m floors)` : 'none besides the height plane'), CLAUSES.defs)}
      ${row('Allowed space top', (c) => `${n(c.envelopeTop)} m · ${c.tiers.length} tier${c.tiers.length === 1 ? '' : 's'}`, 'from the rows above')}
      ${row('Ground footprint (setbacks)', (c) => m2(c.groundFootprint), 'plot − setback strips')}
      ${row('Open space required', os, 'max(O1–O4), below')}
      ${row('Max ground coverage', (c) => m2(c.maxCoverage), 'plot − open space')}
      ${row('Floor-area cap', (c) => `${m2(c.gfaCap)}<div class="muted">${esc(c.gfaCapReason)}</div>`, `${z.clause}; MR33 cl.1–2`)}
      ${row('<strong>Achievable floor area</strong>', (c) => (c.allowed ? `<strong>${m2(c.gfa)}</strong><div class="muted">${c.floorsUsed} floors · ${n(c.buildingHeight)} m · FAR ${n(c.achievedFar, 2)}</div>` : '—'), 'floors summed')}
    </tbody>
  </table>
  <table class="rules os">
    <thead><tr><th>Open space rule</th><th>Low-rise</th><th>High-rise</th><th>Clause</th></tr></thead>
    <tbody>
      ${row('O1 · OSR × floor area', (c) => m2(c.openSpace.o1), `${z.clause} (OSR, cl.4)`)}
      ${row('O1b · permeable ≥ 50 % of O1', (c) => m2(c.openSpace.o1b), z.clause)}
      ${row('O2 · 30 % of land (high-rise/XL)', (c) => (c.id === 'high' ? m2(c.openSpace.o2) : 'n/a'), CLAUSES.o2)}
      ${row('O3 · 30 % of largest floor', (c) => m2(c.openSpace.o3), CLAUSES.o3)}
      ${row('O4 · 30 % of land', (c) => m2(c.openSpace.o4), CLAUSES.o4)}
    </tbody>
  </table>
  ${floorList(r[shown])}`;
  document.getElementById('rules')!.innerHTML = html;
}

function floorList(c: CaseResult) {
  if (!c.floorAreas.length) return '';
  const sum = c.floorAreas.reduce((a, b) => a + b, 0);
  const rows = c.floorAreas.map((f, i) => `<span>F${i + 1}</span><span>${n(f)} m²</span>`).join('');
  return `<details class="floors"><summary>Floor areas, ${c.label.toLowerCase()} (${c.floorAreas.length} floors = ${n(sum)} m²)</summary><div class="grid">${rows}</div>
  <p class="muted">Floors fill the allowed space from the ground up, each ≤ max ground coverage, until the floor-area cap.</p></details>`;
}
