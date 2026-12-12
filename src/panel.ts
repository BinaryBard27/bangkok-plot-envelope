import type { Design, DesignId } from './engine/designs';
import type { CheckResult } from './engine/check';
import type { Result, CaseResult, CaseId } from './engine/envelope';
import { ZONES, CLAUSES, type Zone, type BuildingType, openSpaceShare, openSpaceItem } from './engine/rules';

const n = (x: number, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const m2 = (x: number) => `${n(x)} m²`;
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

export function renderRules(r: Result, s: { W: number; zone: Zone; type: BuildingType }, shown: CaseId) {
  const pct = `${openSpaceShare(s.type) * 100} %`;
  const sub = openSpaceItem(s.type);
  const z = ZONES[s.zone];
  const g = r[r.governing];
  const verdict = document.getElementById('verdict')!;
  const other = r.governing === 'high' ? r.low : r.high;
  verdict.className = `verdict ${r.governing}`;
  verdict.innerHTML =
    g.gfa > 0
      ? `<strong>${r.governing === 'high' ? 'HIGH-RISE' : 'LOW-RISE'}</strong> · up to <strong>${m2(g.gfa)}</strong> ` +
        `(FAR ${n(g.achievedFar, 2)}) · ${g.floorsUsed} floor${g.floorsUsed === 1 ? '' : 's'} · ${n(g.buildingHeight)} m` +
        `<div class="why">${r.governing === 'low'
          ? other.whyNot.length ? `High-rise not allowed: ${esc([...other.whyNot, ...r.roadTest.reasons].join('; '))}` : `High-rise gives no more floor area here (${m2(other.gfa)}).`
          : `Larger than the low-rise case (${m2(other.gfa)}, capped < 10,000 m²).`}</div>`
      : `<strong>Nothing can be built</strong><div class="why">${esc([...r.low.whyNot].join('; ') || 'Setbacks leave no footprint.')}</div>`;
  if (g.gfa > 0 && g.gfa < 50) verdict.innerHTML = `<strong>Nothing useful can be built</strong><div class="why">Only ${m2(g.gfa)} of floor area fits in the allowed space (setbacks and open space take the rest).</div>`;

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
      ${shared('Use limit for this building type', `${esc(r.landUse.text)}`, r.landUse.clause)}
      ${shared('Max floor area by FAR', `${z.far} × ${m2(r.plotArea)} = <strong>${m2(r.maxGfaByFar)}</strong>`, z.clause)}
      ${shared('Road test for high-rise / ≥ 10,000 m²', r.roadTest.pass
        ? `PASS · W ${n(s.W, 1)} m ≥ 10 m, frontage ${n(r.frontage ?? 0, 1)} m ≥ 12 m`
        : `FAIL · ${esc(r.roadTest.reasons.join('; '))} → capped &lt; 23 m and &lt; 10,000 m²`, CLAUSES.roadTest, r.roadTest.pass ? 'pass' : 'fail')}
      ${row('Status', (c) => (c.allowed ? '<span class="pass">allowed</span>' : `<span class="fail">not allowed</span>`), 'MR33 cl.1–2')}
      ${row('Road setback', (c) => `${n(c.roadSetback, 1)} m<div class="muted">${esc(c.roadSetbackRule)}</div>`, `${CLAUSES.roadSetback}; ${CLAUSES.mr33Setback}`)}
      ${row('Side / rear setback', (c) => `${n(c.sideSetback, 1)} m<div class="muted">${esc(c.sideSetbackRule)}</div>`, `${CLAUSES.sideSetback}; ${CLAUSES.mr33Setback}`)}
      ${row('Height plane', () => `H ≤ 2 × (${n(s.W, 1)} + s)<div class="muted">s = distance from road boundary</div>`, CLAUSES.heightPlane)}
      ${row('Height cap', (c) => (c.heightCap !== null ? `&lt; 23 m → ${n(c.heightCap, 1)} m (${n(r.floorHeight, 1)} m floors)` : 'none besides the height plane'), CLAUSES.defs)}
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
      ${row(`O2 · ${pct} of land (high-rise/XL)`, (c) => (c.id === 'high' ? m2(c.openSpace.o2) : 'n/a'), `MR33 cl.6${sub}`)}
      ${row(`O3 · ${pct} of largest floor`, (c) => m2(c.openSpace.o3), `MR55 cl.33${sub}`)}
      ${row(`O4 · ${pct} of land`, (c) => m2(c.openSpace.o4), `BCO 2544 cl.52${sub}`)}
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


export function renderDesigns(ds: Design[], cs: CheckResult[], selected: DesignId, plotArea: number, onSelect: (id: DesignId) => void) {
  const tabs = document.getElementById('tabs')!;
  tabs.innerHTML = ds
    .map((d, i) => `<button class="tab ${cs[i].pass ? 'pass' : 'fail'} ${d.id === selected ? 'selected' : ''}" data-id="${d.id}" role="tab" aria-selected="${d.id === selected}">
      ${esc(d.name)}<span class="badge">${cs[i].pass ? '✓ passes' : `✗ fails ${cs[i].failures.length}`}</span></button>`)
    .join('');
  tabs.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) => b.addEventListener('click', () => onSelect(b.dataset.id as DesignId)));

  const i = Math.max(0, ds.findIndex((d) => d.id === selected));
  const d = ds[i], c = cs[i];
  const ans = document.getElementById('answer-design')!;
  const nChk = c.rows.filter((x) => x.status !== 'info').length;
  ans.className = `answer-design ${c.pass ? 'pass' : 'fail'}`;
  ans.innerHTML = d.floors.length
    ? `Shown in 3D: <strong>${esc(d.name)}</strong> · ${d.floors.length} floor${d.floors.length === 1 ? '' : 's'} · ${n(c.height, 1)} m · ${m2(c.gfa)} · ` +
      (c.pass ? `<span class="pass">✓ passes all ${nChk} checks</span>` : `<span class="fail">✗ fails ${esc(c.failures.join(', '))}</span>`) +
      `<div class="muted">${ds.filter((_, k) => cs[k].pass).length} of 3 designs pass. Checklists in section 3.</div>`
    : `<span class="fail">No design fits on this plot.</span>`;
  if (!d.floors.length) {
    document.getElementById('design')!.innerHTML = `<div class="nofit"><strong>Nothing fits on this plot.</strong> After the setbacks and the open space
      the rules require, less than 50 m² is left for a floor. Try a larger plot, a wider road (W), or check that the right edge is marked as the road.</div>`;
    return;
  }
  const rows = c.rows
    .map((r) => `<tr class="${r.status}"><th>${esc(r.rule)}</th><td>${esc(r.required)}</td><td>${esc(r.actual)}</td><td class="status">${r.status === 'pass' ? '✓' : r.status === 'fail' ? '✗ FAIL' : 'info'}</td><td class="clause">${esc(r.clause)}</td></tr>`)
    .join('');
  const floorRows = d.floors.map((f) => `<span>F${f.index + 1}</span><span>${n(f.area)} m²</span>`).join('');
  const sum = d.floors.reduce((s, f) => s + f.area, 0);
  document.getElementById('design')!.innerHTML = `
    <div class="dsum ${c.pass ? 'pass' : 'fail'}">
      <strong>${esc(d.name)}</strong> · ${d.floors.length} floor${d.floors.length === 1 ? '' : 's'} · ${n(c.height, 1)} m · <strong>${m2(c.gfa)}</strong> · FAR ${n(c.gfa / plotArea, 2)}
      <div class="why">${esc(d.note)}</div>
      ${c.pass ? '<div class="why pass">Passes every checked rule.</div>' : `<div class="why fail">Fails: ${esc(c.failures.join('; '))}</div>`}
    </div>
    <table class="rules check">
      <thead><tr><th>Rule</th><th>Required</th><th>This design</th><th></th><th>Clause</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <details class="floors"><summary>Floor areas: ${d.floors.length} floors = ${n(sum)} m²</summary><div class="grid">${floorRows}</div>
      <p class="muted">Each floor is measured from its polygon; the checklist re-measures them independently and compares the sum.</p></details>`;
}
