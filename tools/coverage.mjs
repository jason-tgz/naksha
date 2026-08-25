/* ============================================================================
   coverage.mjs — proves the mitre solver leaves no holes.

   Rasterises two things at ½" and compares them:
     NAIVE   every authored wall as a plain rectangle, centreline ± t/2 over its
             whole span.  This is "what the author asked for", and it is solid
             through every junction because the rectangles simply overlap.
     SOLVED  the union of the solver's pieces, projected in plan (a doorway is
             covered by its own header, so the projection is complete).

   A cell in NAIVE but not in SOLVED is a gap the mitring opened up — the class
   of bug that leaves a triangle of nothing at every T-junction.
   Cells in SOLVED but not NAIVE are expected: they are the outer corners that
   mitring correctly fills and the naive rectangles miss.

   Run: node tools/coverage.mjs
   ========================================================================== */
import { FLOORS, FLOOR_ORDER, DIMS } from '../src/data/floors.js';
import { buildFloor } from '../src/lib/wallSolver.js';

const STEP = 0.5;
const X0 = -30, X1 = 1000, Y0 = -30, Y1 = 480;
const NX = Math.ceil((X1 - X0) / STEP);
const NY = Math.ceil((Y1 - Y0) / STEP);

function blank() { return new Uint8Array(NX * NY); }

/** Fill a convex polygon into a mask by scanning its bounding box. */
function fillPoly(mask, poly) {
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const p of poly) {
    minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x);
    miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y);
  }
  const i0 = Math.max(0, Math.floor((minx - X0) / STEP));
  const i1 = Math.min(NX - 1, Math.ceil((maxx - X0) / STEP));
  const j0 = Math.max(0, Math.floor((miny - Y0) / STEP));
  const j1 = Math.min(NY - 1, Math.ceil((maxy - Y0) / STEP));
  for (let j = j0; j <= j1; j++) {
    const y = Y0 + (j + 0.5) * STEP;
    for (let i = i0; i <= i1; i++) {
      const x = X0 + (i + 0.5) * STEP;
      if (inside(poly, x, y)) mask[j * NX + i] = 1;
    }
  }
}

function inside(poly, x, y) {
  let sign = 0;
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k];
    const b = poly[(k + 1) % poly.length];
    const c = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
    if (Math.abs(c) < 1e-9) continue;
    const s = c > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

/** The author's intent: each wall a plain rectangle over its full span. */
function naiveMask(walls) {
  const m = blank();
  for (const w of walls) {
    const t = w[4] || 4.5;
    let [x1, y1, x2, y2] = w;
    const dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
    if (dy <= 2 && dx > dy) { const y = (y1 + y2) / 2; y1 = y; y2 = y; }
    else if (dx <= 2 && dy > dx) { const x = (x1 + x2) / 2; x1 = x; x2 = x; }
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const nx = -uy * (t / 2), ny = ux * (t / 2);
    fillPoly(m, [
      { x: x1 + nx, y: y1 + ny }, { x: x2 + nx, y: y2 + ny },
      { x: x2 - nx, y: y2 - ny }, { x: x1 - nx, y: y1 - ny }
    ]);
  }
  return m;
}

let worst = 0;
for (const id of FLOOR_ORDER) {
  const floor = FLOORS[id];
  const built = buildFloor(floor, DIMS.wallHeight);

  const naive = naiveMask(floor.walls);
  const solved = blank();
  for (const p of built.pieces) fillPoly(solved, p.poly);

  let gap = 0, extra = 0, both = 0;
  const spots = [];
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      if (naive[k] && solved[k]) both++;
      else if (naive[k]) {
        gap++;
        if (spots.length < 4000) spots.push([X0 + i * STEP, Y0 + j * STEP]);
      } else if (solved[k]) extra++;
    }
  }

  const area = (n) => (n * STEP * STEP / 144).toFixed(2);
  console.log(`\n=== ${floor.name} ===`);
  console.log(`  covered ${area(both)} sq ft | GAPS ${area(gap)} sq ft | mitre fill ${area(extra)} sq ft`);
  worst = Math.max(worst, gap);

  if (gap) {
    // cluster the gap cells so the report names places, not pixels
    const clusters = [];
    for (const [x, y] of spots) {
      const c = clusters.find((q) => Math.abs(q.x - x) < 14 && Math.abs(q.y - y) < 14);
      if (c) { c.n++; c.x = (c.x * (c.n - 1) + x) / c.n; c.y = (c.y * (c.n - 1) + y) / c.n; }
      else clusters.push({ x, y, n: 1 });
    }
    clusters.sort((a, b) => b.n - a.n);
    for (const c of clusters.slice(0, 12)) {
      console.log(`    gap near (${Math.round(c.x)}, ${Math.round(c.y)}) — ${area(c.n)} sq ft`);
    }
    if (clusters.length > 12) console.log(`    ... and ${clusters.length - 12} more`);
  }
}

console.log(worst ? '\nFAIL: the solved solid has holes.' : '\nOK: no holes — every junction is closed.');
process.exitCode = worst ? 1 : 0;
