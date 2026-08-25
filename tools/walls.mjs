/* Solve every floor's walls and report what the solver had to fix.
   Run: node tools/walls.mjs            (add --svg to write tools/out/*.svg) */
import fs from 'node:fs';
import path from 'node:path';
import { FLOORS, FLOOR_ORDER, DIMS } from '../src/data/floors.js';
import { buildFloor } from '../src/lib/wallSolver.js';

const wantSvg = process.argv.includes('--svg');
let errors = 0;
let warns = 0;

for (const id of FLOOR_ORDER) {
  const floor = FLOORS[id];
  const built = buildFloor(floor, DIMS.wallHeight);

  const by = { error: [], warn: [], info: [], detail: [] };
  for (const d of built.diagnostics) by[d.level].push(d);
  errors += by.error.length;
  warns += by.warn.length;

  console.log(`\n=== ${floor.name} (${id}) ===`);
  console.log(`  ${floor.walls.length} authored walls -> ${built.edges.length} edges, ` +
              `${built.nodes.filter((n) => n.half.length).length} junctions, ` +
              `${built.pieces.length} solid pieces, ${built.openings.length} openings placed`);

  const levels = process.argv.includes('--all')
    ? ['error', 'warn', 'info', 'detail']
    : ['error', 'warn', 'info'];
  for (const level of levels) {
    const list = by[level];
    if (!list.length) continue;
    // collapse the noisy categories
    const groups = new Map();
    for (const d of list) {
      if (!groups.has(d.code)) groups.set(d.code, []);
      groups.get(d.code).push(d);
    }
    for (const [code, items] of groups) {
      console.log(`  [${level}] ${code} x${items.length}`);
      for (const d of items.slice(0, 40)) console.log(`      ${d.msg}`);
      if (items.length > 40) console.log(`      ... and ${items.length - 40} more`);
    }
  }

  if (wantSvg) writeSvg(id, floor, built);
}

console.log(`\n${errors} error(s), ${warns} warning(s)`);
process.exitCode = errors ? 1 : 0;

/* --- a plan-view SVG of exactly what the solver produced ------------------ */
function writeSvg(id, floor, built) {
  const dir = path.resolve('tools/out');
  fs.mkdirSync(dir, { recursive: true });
  const S = 1.6;
  const W = 1000 * S;
  const H = 500 * S;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="-20 -30 1010 500">`,
    `<rect x="-20" y="-30" width="1010" height="500" fill="#faf8f4"/>`
  ];

  // rooms, faint
  for (const r of floor.rooms || []) {
    parts.push(`<rect x="${r.r[0]}" y="${r.r[1]}" width="${r.r[2]}" height="${r.r[3]}" ` +
      `fill="${r.outdoor ? '#eef3e8' : '#eef1f6'}" stroke="#c9d2dd" stroke-width="0.6"/>`);
  }

  // solved wall footprints at floor level
  const seen = new Set();
  for (const p of built.pieces) {
    if (p.z0 > 1) continue;
    const key = p.poly.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(`<polygon points="${key}" fill="${p.kind === 'glass' ? '#9fd0e6' : '#3d4650'}" ` +
      `stroke="#1c2229" stroke-width="0.35"/>`);
  }

  // openings
  for (const o of built.openings) {
    if (!o.primary) continue;
    const e = o.edge;
    const m = (o.s0 + o.s1) / 2;
    const cx = e.a.x + e.dir.x * m;
    const cy = e.a.y + e.dir.y * m;
    const col = o.kind === 'window' ? '#2f7fbf' : o.kind === 'slider' ? '#1f9d8f' : '#d2691e';
    parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.2" fill="${col}"/>`);
  }

  // junction nodes, so mitres can be eyeballed
  for (const n of built.nodes) {
    if (n.half.length < 2) continue;
    parts.push(`<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="1.6" ` +
      `fill="none" stroke="#e0245e" stroke-width="0.7"/>`);
  }

  for (const r of floor.rooms || []) {
    parts.push(`<text x="${r.r[0] + r.r[2] / 2}" y="${r.r[1] + r.r[3] / 2}" font-size="7" ` +
      `text-anchor="middle" fill="#5a6572" font-family="sans-serif">${esc(r.n)}</text>`);
  }

  parts.push('</svg>');
  fs.writeFileSync(path.join(dir, `${id}.svg`), parts.join('\n'));
  console.log(`  -> tools/out/${id}.svg`);
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
