/**
 * The atlas page. One self-contained HTML document: no network, no library.
 * The client script below is plain ES2020 and deliberately uses no template
 * literals, so that this file can hold it in a TypeScript string as written.
 * Every value from the scanned suite is rendered with textContent or setAttribute.
 */
export const DATA_PLACEHOLDER = '/*__ATLAS_DATA__*/null';

export const TEMPLATE = String.raw`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Saturday atlas</title>
<meta name="claude:search" content="An interactive dependency map of a Saturday test suite's site model: tests, sites, flows, pages, partials and elements in layered columns. Dependencies that point down the layers are green and flowing; ones that point back up are red and flashing. A side panel lists code smells with file and line, like an architecture linter report.">
<style>
:root{color-scheme:light dark;
  --bg:light-dark(#ffffff,#0f1214);--ink:light-dark(#14181c,#e9edf0);--muted:light-dark(#5b6670,#9aa6b0);
  --panel:light-dark(#f4f6f7,#171b1e);--line:light-dark(#dde2e6,#2a3136);--node:light-dark(#ffffff,#1d2226);
  --head:#14181c;--headink:#f2f5f7;
  --good:light-dark(#178a4a,#3ccf7a);--side:light-dark(#b86e00,#f0a73a);--wrong:light-dark(#d1202f,#ff4d5a);--info:light-dark(#2f6db5,#6fa8ff);
  --k-test:#7b61c9;--k-site:#0b4f8a;--k-flow:#0f8a8a;--k-page:#2f6db5;--k-partial:#8a6d0f;--k-element:#6b7782;--k-filter:#6b7782;--k-unmapped:#9aa6b0}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 "Inter",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;overflow:hidden}
header{background:var(--head);color:var(--headink);padding:16px max(16px,3vw) 14px;display:flex;flex-wrap:wrap;gap:12px 32px;align-items:end}
header h1{font:700 clamp(22px,3vw,34px)/1.1 "Inter Tight","Inter",system-ui,sans-serif;margin:0;flex:1 1 380px}
header p{margin:4px 0 0;color:#aeb8c0;font-size:14px}
.figs{display:flex;gap:22px;flex-wrap:wrap}
.fig b{display:block;font:700 26px/1 "Inter Tight","Inter",system-ui,sans-serif}
.fig span{font-size:13px;color:#aeb8c0}
.fig.good b{color:#3ccf7a}.fig.side b{color:#f0a73a}.fig.wrong b{color:#ff4d5a}
main{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 360px;min-height:0}
#stage{position:relative;min-height:0;overflow:hidden;background:
  radial-gradient(circle at 1px 1px,var(--line) 1px,transparent 0) 0 0/22px 22px}
#map{width:100%;height:100%;display:block;cursor:grab;touch-action:none}
#map.dragging{cursor:grabbing}
.tools{position:absolute;left:12px;top:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:6px 8px;max-width:calc(100% - 24px)}
.tools button{width:36px;height:36px;border-radius:8px;border:1px solid var(--line);background:var(--node);color:var(--ink);font-size:18px;cursor:pointer}
.tools label{display:flex;gap:6px;align-items:center;font-size:14px;padding:0 4px;min-height:36px;cursor:pointer}
.tools input[type=search]{font-size:16px;height:36px;border-radius:8px;border:1px solid var(--line);background:var(--node);color:var(--ink);padding:0 10px;width:180px}
button:focus-visible,input:focus-visible,.node:focus-visible{outline:3px solid var(--info);outline-offset:2px}
.legend{position:absolute;left:12px;bottom:12px;display:flex;gap:14px;flex-wrap:wrap;font-size:13px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:6px 10px}
.legend i{display:inline-block;width:22px;height:0;border-top:3px solid;vertical-align:middle;margin-right:6px}
aside{border-left:1px solid var(--line);background:var(--panel);overflow:auto;padding:16px}
aside h2{font:700 17px/1.2 "Inter Tight","Inter",system-ui,sans-serif;margin:18px 0 8px}
aside h2:first-child{margin-top:0}
.muted{color:var(--muted);font-size:13px}
.finding{display:block;width:100%;text-align:left;border:1px solid var(--line);border-left:4px solid var(--muted);background:var(--node);color:var(--ink);border-radius:8px;padding:8px 10px;margin:0 0 8px;cursor:pointer;font:inherit;font-size:14px}
.finding.error{border-left-color:var(--wrong)}.finding.warning{border-left-color:var(--side)}.finding.info{border-left-color:var(--info)}
.finding.active{outline:2px solid var(--info)}
.finding b{display:block;font-size:13px}
.finding code,.where{font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--muted);overflow-wrap:anywhere}
.snippet{display:block;margin-top:4px;padding:4px 6px;border-radius:4px;background:var(--panel);color:var(--ink);white-space:pre-wrap}
.deps{list-style:none;padding:0;margin:0}
.deps li{padding:4px 0;border-bottom:1px solid var(--line);font-size:14px;display:flex;gap:8px;align-items:center}
.dot{width:10px;height:10px;border-radius:50%;flex:none}
.dot.good{background:var(--good)}.dot.sideways{background:var(--side)}.dot.wrong{background:var(--wrong)}
.deps button{all:unset;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
table{border-collapse:collapse;width:100%;font-size:13px}
td,th{text-align:left;padding:4px 6px 4px 0;border-bottom:1px solid var(--line);vertical-align:top}
td code{font:12px ui-monospace,Menlo,monospace;overflow-wrap:anywhere}
.kind{display:inline-block;font-size:12px;padding:1px 8px;border-radius:999px;color:#fff}
.col-title{font:700 13px "Inter",system-ui,sans-serif;fill:var(--muted)}
.node rect{fill:var(--node);stroke:var(--line);stroke-width:1.2}
.node .bar{stroke:none}
.node text{font:600 13px "Inter",system-ui,sans-serif;fill:var(--ink)}
.node text.sub{font:400 11px "Inter",system-ui,sans-serif;fill:var(--muted)}
.node.ext rect{stroke-dasharray:4 3}
.node.bad rect.frame{stroke:var(--wrong);stroke-width:2.4;animation:pulse 1s ease-in-out infinite}
.node.selected rect.frame{stroke:var(--info);stroke-width:3}
.node{cursor:pointer}
.edge{fill:none;stroke-width:1.8}
.edge.good{stroke:var(--good);stroke-dasharray:7 6;animation:flow 1.1s linear infinite;opacity:.75}
.edge.sideways{stroke:var(--side);stroke-width:2.4;stroke-dasharray:3 4}
.edge.wrong{stroke:var(--wrong);stroke-width:3.2;animation:flash .8s ease-in-out infinite}
.dim{opacity:.08!important}
.hit{fill:none;stroke:transparent;stroke-width:12;cursor:help}
@keyframes flow{to{stroke-dashoffset:-13}}
@keyframes flash{50%{opacity:.2}}
@keyframes pulse{50%{stroke-opacity:.25}}
@media (prefers-reduced-motion:reduce){.edge,.node rect{animation:none!important}}
@media (max-width:860px){body{overflow:auto;height:auto}main{grid-template-columns:minmax(0,1fr)}#stage{height:70vh}aside{border-left:0;border-top:1px solid var(--line)}}
.review{border-top:1px solid var(--line);padding:16px max(16px,3vw)}
.review h2{font:700 17px/1.2 "Inter Tight","Inter",system-ui,sans-serif;margin:0 0 8px}
.review h3{font:700 14px/1.2 "Inter Tight","Inter",system-ui,sans-serif;margin:16px 0 6px}
.verdict{list-style:none;border-left:4px solid var(--muted);padding:4px 0 4px 10px;margin:0 0 6px;font-size:14px}
.verdict.pass{border-left-color:var(--good)}.verdict.warn{border-left-color:var(--side)}.verdict.fail{border-left-color:var(--wrong)}
</style>
</head>
<body>
<header>
  <div style="flex:1 1 380px">
    <h1 id="headline">Saturday atlas</h1>
    <p id="subline">Reading the site model…</p>
  </div>
  <div class="figs" id="figs"></div>
</header>
<main>
  <div id="stage">
    <svg id="map" role="img" aria-label="Dependency map of the site model"><g id="viewport"></g></svg>
    <div class="tools">
      <button id="zoomIn" title="Zoom in" aria-label="Zoom in">+</button>
      <button id="zoomOut" title="Zoom out" aria-label="Zoom out">−</button>
      <button id="fit" title="Fit to screen" aria-label="Fit to screen">⤢</button>
      <input id="search" type="search" placeholder="Find a class" aria-label="Find a class">
      <label><input id="problems" type="checkbox"> Problems only</label>
      <label><input id="tests" type="checkbox" checked> Tests</label>
      <label><input id="elements" type="checkbox" checked> Elements</label>
    </div>
    <div class="legend" aria-hidden="true">
      <span><i style="border-color:var(--good);border-top-style:dashed"></i>Points down the layers</span>
      <span><i style="border-color:var(--side);border-top-style:dotted"></i>Sideways, same layer</span>
      <span><i style="border-color:var(--wrong)"></i>Points back up</span>
    </div>
  </div>
  <aside id="panel" aria-live="polite"></aside>
</main>
<section id="review" class="review" aria-live="polite" aria-labelledby="reviewHeading" hidden>
  <h2 id="reviewHeading">AI review</h2>
  <p id="reviewSummary"></p>
  <h3>Rule verdicts</h3>
  <ul id="reviewVerdicts"></ul>
  <h3>Suggested changes</h3>
  <ol id="reviewChanges"></ol>
  <p id="reviewFooter" class="muted"></p>
</section>
<script id="atlas-data" type="application/json">/*__ATLAS_DATA__*/null</script>
<script>
{
const pageData = JSON.parse(document.getElementById('atlas-data').textContent);
const atlas = pageData.atlas;
const review = pageData.review;
const SVG = 'http://www.w3.org/2000/svg';
const COLUMNS = [
  { key: 'test', title: 'Tests', kinds: ['test'] },
  { key: 'site', title: 'Sites', kinds: ['site'] },
  { key: 'flow', title: 'Flows', kinds: ['flow'] },
  { key: 'page', title: 'Pages', kinds: ['page'] },
  { key: 'partial', title: 'Partials', kinds: ['partial'] },
  { key: 'element', title: 'Elements and filters', kinds: ['element', 'filter'] },
  { key: 'unmapped', title: 'No layer', kinds: ['unmapped'] }
];
const RULE_LABEL = {
  'wrong-direction': 'Points back up a layer', 'sideways': 'Sideways dependency', 'cycle': 'Dependency cycle',
  'test-bypasses-model': 'Test bypasses the site model', 'raw-locator-in-page': 'Inline locators in a page',
  'assertion-in-model': 'Assertion in the site model', 'hard-wait': 'Fixed wait', 'unused-page': 'Page nothing uses',
  'god-page': 'Page does too much', 'unmapped-classes': 'Classes with no layer'
};
const W = 190, H = 40, GAP_X = 96, GAP_Y = 14, TOP = 40;
const state = { selected: null, finding: null, problemsOnly: false, showTests: true, showElements: true, query: '', view: { x: 20, y: 20, k: 1 } };
const byId = new Map(atlas.nodes.map(function (n) { return [n.id, n]; }));
const severityOf = new Map();
atlas.findings.forEach(function (f) { f.nodeIds.forEach(function (id) {
  const rank = { error: 3, warning: 2, info: 1 }[f.severity];
  severityOf.set(id, Math.max(severityOf.get(id) || 0, rank));
}); });

function el(tag, attrs, text) {
  const node = document.createElementNS(SVG, tag);
  Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
  if (text !== undefined) node.textContent = text;
  return node;
}
function html(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function columnOf(node) { return COLUMNS.findIndex(function (c) { return c.kinds.indexOf(node.kind) >= 0; }); }

function visibleNodes() {
  return atlas.nodes.filter(function (n) {
    if (!state.showTests && n.kind === 'test') return false;
    if (!state.showElements && (n.kind === 'element' || n.kind === 'filter')) return false;
    if (state.problemsOnly && !severityOf.has(n.id) && !touchesBadEdge(n.id)) return false;
    return true;
  });
}
function touchesBadEdge(id) {
  return atlas.edges.some(function (e) { return e.verdict !== 'good' && (e.from === id || e.to === id); });
}
function visibleEdges(ids) {
  return atlas.edges.filter(function (e) {
    if (!ids.has(e.from) || !ids.has(e.to)) return false;
    return !(state.problemsOnly && e.verdict === 'good');
  });
}

/** Orders each column by the mean row of its neighbours, a few sweeps, to cut crossings. */
function layout(nodes, edges) {
  const cols = COLUMNS.map(function () { return []; });
  nodes.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
    .forEach(function (n) { cols[columnOf(n)].push(n); });
  const used = cols.map(function (c, i) { return c.length ? i : -1; }).filter(function (i) { return i >= 0; });
  const neighbours = new Map(nodes.map(function (n) { return [n.id, []]; }));
  edges.forEach(function (e) { neighbours.get(e.from).push(e.to); neighbours.get(e.to).push(e.from); });
  for (let sweep = 0; sweep < 6; sweep++) {
    const row = new Map();
    cols.forEach(function (c) { c.forEach(function (n, i) { row.set(n.id, i / Math.max(1, c.length - 1)); }); });
    cols.forEach(function (c) {
      c.sort(function (a, b) { return mean(neighbours.get(a.id), row, a.id) - mean(neighbours.get(b.id), row, b.id); });
    });
  }
  const tallest = Math.max.apply(null, cols.map(function (c) { return c.length; }));
  const pos = new Map();
  used.forEach(function (colIndex, slot) {
    const c = cols[colIndex];
    const offset = (tallest - c.length) * (H + GAP_Y) / 2;
    c.forEach(function (n, i) { pos.set(n.id, { x: slot * (W + GAP_X), y: TOP + offset + i * (H + GAP_Y), col: slot }); });
  });
  return { pos: pos, used: used, height: TOP + tallest * (H + GAP_Y) };
}
function mean(ids, row, self) {
  const values = ids.filter(function (id) { return row.has(id); }).map(function (id) { return row.get(id); });
  if (!values.length) return row.get(self) || 0;
  return values.reduce(function (a, b) { return a + b; }, 0) / values.length;
}

function edgePath(a, b) {
  const ay = a.y + H / 2, by = b.y + H / 2;
  if (a.col < b.col) {
    const mx = (a.x + W + b.x) / 2;
    return 'M' + (a.x + W) + ',' + ay + ' C' + mx + ',' + ay + ' ' + mx + ',' + by + ' ' + b.x + ',' + by;
  }
  if (a.col > b.col) {
    const lift = 40 + Math.abs(a.col - b.col) * 18;
    return 'M' + a.x + ',' + ay + ' C' + (a.x - lift) + ',' + (ay - lift) + ' ' + (b.x + W + lift) + ',' + (by - lift) + ' ' + (b.x + W) + ',' + by;
  }
  const bulge = a.x + W + 50 + Math.min(80, Math.abs(ay - by) / 4);
  return 'M' + (a.x + W) + ',' + ay + ' C' + bulge + ',' + ay + ' ' + bulge + ',' + by + ' ' + (a.x + W) + ',' + by;
}

function markers(defs) {
  ['good', 'sideways', 'wrong'].forEach(function (v) {
    const m = el('marker', { id: 'arrow-' + v, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
    m.appendChild(el('path', { d: 'M0,0 L10,5 L0,10 z', style: 'fill:var(--' + (v === 'good' ? 'good' : v === 'wrong' ? 'wrong' : 'side') + ')' }));
    defs.appendChild(m);
  });
}

function draw() {
  const g = document.getElementById('viewport');
  g.textContent = '';
  const defs = el('defs'); markers(defs); g.appendChild(defs);
  const nodes = visibleNodes();
  const ids = new Set(nodes.map(function (n) { return n.id; }));
  const edges = visibleEdges(ids);
  const L = layout(nodes, edges);
  state.bounds = { w: L.used.length * (W + GAP_X), h: L.height };
  L.used.forEach(function (colIndex, slot) {
    g.appendChild(el('text', { x: slot * (W + GAP_X), y: 18, class: 'col-title' }, COLUMNS[colIndex].title));
  });
  const focus = focusSet();
  const order = { good: 0, sideways: 1, wrong: 2 };
  edges.slice().sort(function (a, b) { return order[a.verdict] - order[b.verdict]; }).forEach(function (e) {
    const d = edgePath(L.pos.get(e.from), L.pos.get(e.to));
    const dim = focus && !(focus.has(e.from) && focus.has(e.to) && (e.from === state.selected || e.to === state.selected || state.finding));
    const path = el('path', { d: d, class: 'edge ' + e.verdict + (dim ? ' dim' : ''), 'marker-end': 'url(#arrow-' + e.verdict + ')' });
    const hit = el('path', { d: d, class: 'hit' });
    const from = byId.get(e.from), to = byId.get(e.to);
    hit.appendChild(el('title', {}, from.name + ' → ' + to.name + ' (' + e.verdict + ', ' + e.count + ' reference' + (e.count > 1 ? 's' : '') + ', ' + e.file + ':' + e.line + ')'));
    g.appendChild(path); g.appendChild(hit);
  });
  nodes.forEach(function (n) { g.appendChild(nodeShape(n, L.pos.get(n.id), focus)); });
  applyView();
}

function focusSet() {
  if (state.finding) return new Set(state.finding.nodeIds);
  if (!state.selected) return null;
  const set = new Set([state.selected]);
  atlas.edges.forEach(function (e) {
    if (e.from === state.selected) set.add(e.to);
    if (e.to === state.selected) set.add(e.from);
  });
  return set;
}

function nodeShape(n, p, focus) {
  const sev = severityOf.get(n.id) || 0;
  const matches = state.query && n.name.toLowerCase().indexOf(state.query) >= 0;
  const cls = ['node', n.isExternal ? 'ext' : '', sev === 3 ? 'bad' : '', state.selected === n.id ? 'selected' : '',
    focus && !focus.has(n.id) ? 'dim' : '', state.query && !matches ? 'dim' : ''].join(' ');
  const g = el('g', { class: cls, transform: 'translate(' + p.x + ',' + p.y + ')', tabindex: '0', role: 'button', 'aria-label': n.kind + ' ' + n.name });
  g.appendChild(el('rect', { class: 'frame', width: W, height: H, rx: 8 }));
  g.appendChild(el('rect', { class: 'bar', width: 5, height: H, rx: 2, style: 'fill:var(--k-' + n.kind + ')' }));
  g.appendChild(el('text', { x: 14, y: 17 }, clip(n.name, 24)));
  const sub = n.kind === 'test' ? clip(n.file, 30) : n.kind + (n.elements.length ? ' · ' + n.elements.length + ' elements' : '') + (n.isExternal ? ' · core' : '');
  g.appendChild(el('text', { x: 14, y: 32, class: 'sub' }, sub));
  if (sev) {
    const colour = sev === 3 ? 'var(--wrong)' : sev === 2 ? 'var(--side)' : 'var(--info)';
    g.appendChild(el('circle', { cx: W - 12, cy: 12, r: 5, style: 'fill:' + colour }));
  }
  g.addEventListener('click', function (ev) { ev.stopPropagation(); select(n.id); });
  g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(n.id); } });
  return g;
}
function clip(text, max) { return text.length > max ? text.slice(0, max - 1) + '…' : text; }

function select(id) { state.selected = id; state.finding = null; draw(); renderNode(byId.get(id)); }
function clearSelection() { state.selected = null; state.finding = null; draw(); renderOverview(); }

function applyView() {
  const v = state.view;
  document.getElementById('viewport').setAttribute('transform', 'translate(' + v.x + ',' + v.y + ') scale(' + v.k + ')');
}
function fit() {
  const svg = document.getElementById('map');
  const b = state.bounds; if (!b) return;
  const k = Math.min(1.4, Math.max(0.15, Math.min((svg.clientWidth - 40) / (b.w || 1), (svg.clientHeight - 110) / (b.h || 1))));
  state.view = { k: k, x: Math.max(20, (svg.clientWidth - b.w * k) / 2), y: Math.max(60, (svg.clientHeight - b.h * k) / 2) };
  applyView();
}
function zoomAt(factor, cx, cy) {
  const v = state.view;
  const k = Math.min(3, Math.max(0.1, v.k * factor));
  v.x = cx - (cx - v.x) * (k / v.k); v.y = cy - (cy - v.y) * (k / v.k); v.k = k;
  applyView();
}

function figure(cls, value, label) {
  const f = html('div', 'fig ' + cls); f.appendChild(html('b', '', String(value))); f.appendChild(html('span', '', label)); return f;
}
function renderHeader() {
  const count = function (v) { return atlas.edges.filter(function (e) { return e.verdict === v; }).length; };
  const wrong = count('wrong');
  const errors = atlas.findings.filter(function (f) { return f.severity === 'error'; }).length;
  document.getElementById('headline').textContent = wrong
    ? wrong + (wrong === 1 ? ' dependency points' : ' dependencies point') + ' back up the layers'
    : errors ? 'Every dependency points down the layers, with ' + errors + ' other errors to fix' : 'Every dependency points down the layers';
  const classes = atlas.nodes.filter(function (n) { return n.kind !== 'test' && !n.isExternal; }).length;
  const presetLine = atlas.meta.preset ? ' · preset: ' + atlas.meta.preset + (atlas.meta.presetReason ? ' (' + atlas.meta.presetReason + ')' : '') : '';
  document.getElementById('subline').textContent = atlas.meta.root + ' · ' + classes + ' classes, ' +
    atlas.nodes.filter(function (n) { return n.kind === 'test'; }).length + ' test files, ' + atlas.meta.fileCount + ' files read · ' + errors + ' errors' + presetLine;
  const figs = document.getElementById('figs');
  figs.appendChild(figure('good', count('good'), 'flow down'));
  figs.appendChild(figure('side', count('sideways'), 'sideways'));
  figs.appendChild(figure('wrong', wrong, 'point back up'));
  figs.appendChild(figure('', atlas.findings.length, 'findings'));
}

function findingButton(f) {
  const b = html('button', 'finding ' + f.severity + (state.finding === f ? ' active' : ''));
  b.appendChild(html('b', '', RULE_LABEL[f.rule] || f.rule));
  b.appendChild(document.createTextNode(f.message));
  const where = html('code', 'where', ' ' + f.file + (f.line ? ':' + f.line : ''));
  b.appendChild(html('br')); b.appendChild(where);
  if (f.snippet) b.appendChild(html('code', 'snippet', f.snippet));
  b.addEventListener('click', function () { state.finding = f; state.selected = f.nodeIds[0]; draw(); renderFinding(f); });
  return b;
}

function renderOverview() {
  const panel = document.getElementById('panel'); panel.textContent = '';
  panel.appendChild(html('h2', '', 'Findings'));
  panel.appendChild(html('p', 'muted', 'Pick a finding to see where it is, or a box on the map to see what it depends on.'));
  if (!atlas.findings.length) panel.appendChild(html('p', '', 'No smells found.'));
  atlas.findings.forEach(function (f) { panel.appendChild(findingButton(f)); });
}

function renderFinding(f) {
  const panel = document.getElementById('panel'); panel.textContent = '';
  panel.appendChild(backButton());
  panel.appendChild(html('h2', '', RULE_LABEL[f.rule] || f.rule));
  panel.appendChild(findingButton(f));
  panel.appendChild(html('h2', '', 'Involves'));
  const list = html('ul', 'deps');
  f.nodeIds.forEach(function (id) { list.appendChild(linkItem(byId.get(id))); });
  panel.appendChild(list);
}

function backButton() {
  const b = html('button', 'finding', '← All findings');
  b.addEventListener('click', clearSelection);
  return b;
}
function linkItem(n, verdict) {
  const li = html('li');
  if (verdict) li.appendChild(html('span', 'dot ' + verdict));
  const b = html('button', '', n.name); b.addEventListener('click', function () { select(n.id); });
  li.appendChild(b); li.appendChild(html('span', 'muted', n.kind));
  return li;
}

function renderNode(n) {
  const panel = document.getElementById('panel'); panel.textContent = '';
  panel.appendChild(backButton());
  const h = html('h2', '', n.name + ' '); const k = html('span', 'kind', n.kind);
  k.style.background = 'var(--k-' + n.kind + ')'; h.appendChild(k); panel.appendChild(h);
  panel.appendChild(html('p', 'where', n.file + (n.line ? ':' + n.line : '')));
  if (!n.isExternal && n.kind !== 'test') panel.appendChild(html('p', 'muted', n.publicMemberCount + ' public members, ' + n.lineCount + ' lines'));
  if (n.placedBy) panel.appendChild(html('p', 'muted', 'Placed by: ' + n.placedBy));
  if (n.extends) panel.appendChild(html('p', 'muted', 'Extends: ' + n.extends));
  dependencyList(panel, 'Depends on', atlas.edges.filter(function (e) { return e.from === n.id; }), 'to');
  dependencyList(panel, 'Used by', atlas.edges.filter(function (e) { return e.to === n.id; }), 'from');
  if (n.elements.length) elementTable(panel, n.elements);
  const mine = atlas.findings.filter(function (f) { return f.nodeIds.indexOf(n.id) >= 0; });
  if (mine.length) { panel.appendChild(html('h2', '', 'Findings')); mine.forEach(function (f) { panel.appendChild(findingButton(f)); }); }
}
function dependencyList(panel, title, edges, end) {
  panel.appendChild(html('h2', '', title + ' (' + edges.length + ')'));
  const list = html('ul', 'deps');
  edges.forEach(function (e) { list.appendChild(linkItem(byId.get(e[end]), e.verdict)); });
  if (!edges.length) list.appendChild(html('li', 'muted', 'Nothing'));
  panel.appendChild(list);
}
function elementTable(panel, elements) {
  panel.appendChild(html('h2', '', 'Registered elements (' + elements.length + ')'));
  const t = html('table'); const head = html('tr');
  ['Name', 'Class', 'Selector'].forEach(function (c) { head.appendChild(html('th', '', c)); }); t.appendChild(head);
  elements.forEach(function (e) {
    const tr = html('tr'); tr.appendChild(html('td', '', e.name)); tr.appendChild(html('td', '', e.className));
    const td = html('td'); td.appendChild(html('code', '', e.selector)); tr.appendChild(td); t.appendChild(tr);
  });
  panel.appendChild(t);
}

function bindControls() {
  const svg = document.getElementById('map');
  let drag = null;
  svg.addEventListener('pointerdown', function (ev) {
    if (ev.target.closest && ev.target.closest('.node')) return;
    drag = { x: ev.clientX, y: ev.clientY, vx: state.view.x, vy: state.view.y, moved: false };
    svg.setPointerCapture(ev.pointerId); svg.classList.add('dragging');
  });
  svg.addEventListener('pointermove', function (ev) {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    state.view.x = drag.vx + dx; state.view.y = drag.vy + dy; applyView();
  });
  svg.addEventListener('pointerup', function () {
    if (drag && !drag.moved && (state.selected || state.finding)) clearSelection();
    drag = null; svg.classList.remove('dragging');
  });
  svg.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    const r = svg.getBoundingClientRect();
    zoomAt(ev.deltaY < 0 ? 1.12 : 1 / 1.12, ev.clientX - r.left, ev.clientY - r.top);
  }, { passive: false });
  const centre = function () { return [svg.clientWidth / 2, svg.clientHeight / 2]; };
  document.getElementById('zoomIn').addEventListener('click', function () { const c = centre(); zoomAt(1.25, c[0], c[1]); });
  document.getElementById('zoomOut').addEventListener('click', function () { const c = centre(); zoomAt(0.8, c[0], c[1]); });
  document.getElementById('fit').addEventListener('click', fit);
  document.getElementById('search').addEventListener('input', function (ev) { state.query = ev.target.value.trim().toLowerCase(); draw(); });
  document.getElementById('problems').addEventListener('change', function (ev) { state.problemsOnly = ev.target.checked; draw(); fit(); });
  document.getElementById('tests').addEventListener('change', function (ev) { state.showTests = ev.target.checked; draw(); fit(); });
  document.getElementById('elements').addEventListener('change', function (ev) { state.showElements = ev.target.checked; draw(); fit(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') clearSelection(); });
  const resize = new ResizeObserver(fit); resize.observe(svg);
}

/** Only the first line of a model-authored string is ever shown — never more than one quoted source line per claim. */
function firstLineOnly(text) { return text.split('\n')[0]; }

function renderReview() {
  const section = document.getElementById('review');
  if (!review) { section.hidden = true; return; }
  section.hidden = false;
  document.getElementById('reviewSummary').textContent = review.summary;
  const verdicts = document.getElementById('reviewVerdicts'); verdicts.textContent = '';
  review.verdicts.forEach(function (v) {
    const li = html('li', 'verdict ' + v.status);
    const names = v.evidence.map(function (id) { const n = byId.get(id); return n ? n.name : id; }).join(', ');
    li.appendChild(html('b', '', v.ruleId + ': ' + v.status));
    li.appendChild(document.createTextNode(' — ' + names));
    verdicts.appendChild(li);
  });
  if (review.droppedClaimCount) {
    verdicts.appendChild(html('li', 'muted', review.droppedClaimCount + ' claim(s) dropped: cited a node id not on this map.'));
  }
  const changes = document.getElementById('reviewChanges'); changes.textContent = '';
  review.rankedChanges.forEach(function (c) { changes.appendChild(html('li', '', firstLineOnly(c))); });
  document.getElementById('reviewFooter').textContent =
    'Model: ' + review.model + ' · ' + review.generatedAt.slice(0, 10) + ' · ~' + review.inputTokens + ' input tokens';
}

renderHeader();
renderOverview();
draw();
bindControls();
fit();
renderReview();
}
</script>
</body>
</html>
`;
