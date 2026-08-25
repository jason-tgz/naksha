/* ============================================================================
   support.mjs — two structural sanity checks the eye keeps catching first:

   1. FLOATING SLAB   a piece of floor above the ground with no floor, and no
                      wall, holding it up from the storey below.
   2. STAIR LANDING   a stair that arrives at a level where there is no floor to
                      step onto — you climb it and there is nothing there.

   Both are things that look obviously wrong in the render and are invisible in
   the data, which is exactly the combination that wastes review rounds.

   Run: node tools/support.mjs [--enh=id,id]
   ========================================================================== */
import { getModel } from '../src/data/model.js';
import { LEVELS, FLOOR_ORDER, DIMS } from '../src/data/floors.js';
import { buildFloor } from '../src/lib/wallSolver.js';

const arg = process.argv.find((a) => a.startsWith('--enh='));
const enabled = {};
if (arg) for (const id of arg.slice(6).split(',').filter(Boolean)) enabled[id] = true;
const model = getModel(enabled);

const STEP = 3;                       // inches
const X0 = -40, X1 = 1000, Y0 = -40, Y1 = 480;
const NX = Math.ceil((X1 - X0) / STEP);
const NY = Math.ceil((Y1 - Y0) / STEP);
const idx = (i, j) => j * NX + i;

const rectOf = (s) => (Array.isArray(s) ? s : s.r);
function slabPoly(s) {
  if (s.poly) return s.poly.map(([x, y]) => ({ x, y }));
  const r = rectOf(s);
  return [{ x: r[0], y: r[1] }, { x: r[2], y: r[1] }, { x: r[2], y: r[3] }, { x: r[0], y: r[3] }];
}
const slabOverhang = (s) => (Array.isArray(s) ? null : s.overhang || null);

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

function maskOf(floor, keep = () => true) {
  const m = new Uint8Array(NX * NY);
  for (const s of (floor.slabs || []).filter(keep)) {
    const poly = slabPoly(s);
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
      for (let i = i0; i <= i1; i++) {
        if (inside(poly, X0 + (i + 0.5) * STEP, Y0 + (j + 0.5) * STEP)) m[idx(i, j)] = 1;
      }
    }
  }
  return m;
}

/** Grow a mask by `n` cells so a slab supported by a wall right at its edge counts. */
function dilate(m, n) {
  let cur = m;
  for (let pass = 0; pass < n; pass++) {
    const next = new Uint8Array(cur.length);
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        if (!cur[idx(i, j)]) continue;
        for (let dj = -1; dj <= 1; dj++) {
          for (let di = -1; di <= 1; di++) {
            const ii = i + di, jj = j + dj;
            if (ii >= 0 && ii < NX && jj >= 0 && jj < NY) next[idx(ii, jj)] = 1;
          }
        }
      }
    }
    cur = next;
  }
  return cur;
}

function cluster(cells) {
  const out = [];
  for (const [x, y] of cells) {
    const c = out.find((q) => Math.abs(q.cx - x) < 60 && Math.abs(q.cy - y) < 60);
    if (c) {
      c.n++;
      c.x1 = Math.min(c.x1, x); c.x2 = Math.max(c.x2, x);
      c.y1 = Math.min(c.y1, y); c.y2 = Math.max(c.y2, y);
      c.cx = (c.x1 + c.x2) / 2; c.cy = (c.y1 + c.y2) / 2;
    } else out.push({ cx: x, cy: y, x1: x, x2: x, y1: y, y2: y, n: 1 });
  }
  return out.sort((a, b) => b.n - a.n);
}

let problems = 0;
console.log(`model: ${model.key}\n`);

/* ---------------- 1. floating slab ---------------- */
const masks = {};
for (const id of FLOOR_ORDER) masks[id] = maskOf(model.floors[id]);
// slabs explicitly marked as deliberate cantilevers are not "floating"
const solidMask = {};
for (const id of FLOOR_ORDER) solidMask[id] = maskOf(model.floors[id], (sl) => !slabOverhang(sl));

for (const id of ['F', 'T']) {
  const below = FLOOR_ORDER[FLOOR_ORDER.indexOf(id) - 1];
  const support = dilate(masks[below], 3);          // 9" of tolerance
  const cells = [];
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      if (solidMask[id][idx(i, j)] && !support[idx(i, j)]) {
        cells.push([X0 + i * STEP, Y0 + j * STEP]);
      }
    }
  }
  const area = (n) => ((n * STEP * STEP) / 144).toFixed(1);
  console.log(`=== ${model.floors[id].name}: slab unsupported by ${model.floors[below].name} ===`);
  if (!cells.length) { console.log('  none\n'); continue; }
  for (const c of cluster(cells).filter((c) => c.n * STEP * STEP > 1000)) {
    problems++;
    console.log(`  ${area(c.n)} sq ft floating over x ${Math.round(c.x1)}-${Math.round(c.x2)}, ` +
                `y ${Math.round(c.y1)}-${Math.round(c.y2)}`);
  }
  console.log('');
}

/* ---------------- 2. stair landings ---------------- */
console.log('=== stair landings ===');
for (const st of model.stairs) {
  const top = st.flights.reduce((a, f) => (Math.max(f.h1, f.h2) > Math.max(a.h1, a.h2) ? f : a));
  const rise = LEVELS[st.to] - LEVELS[st.from];
  // the point you actually step off at, and the direction you are walking
  const atEnd = top.h2 > top.h1;
  let ex, ey, dx = 0, dy = 0;
  if (top.axis === 'y') {
    ex = (top.x1 + top.x2) / 2;
    ey = (top.dir > 0) === atEnd ? top.y2 : top.y1;
    dy = (top.dir > 0) === atEnd ? 1 : -1;
  } else {
    ey = (top.y1 + top.y2) / 2;
    ex = (top.dir > 0) === atEnd ? top.x2 : top.x1;
    dx = (top.dir > 0) === atEnd ? 1 : -1;
  }

  // is there floor on the destination storey just beyond the last tread?
  const m = masks[st.to];
  let landed = false;
  for (let step = 2; step <= 12; step++) {
    const px = ex + dx * step * STEP;
    const py = ey + dy * step * STEP;
    const i = Math.round((px - X0) / STEP);
    const j = Math.round((py - Y0) / STEP);
    if (i >= 0 && i < NX && j >= 0 && j < NY && m[idx(i, j)]) { landed = true; break; }
  }

  const label = `${st.from}->${st.to} top at (${Math.round(ex)}, ${Math.round(ey)}) heading ` +
                `${dx ? (dx > 0 ? '+x' : '-x') : (dy > 0 ? '+y' : '-y')}`;
  if (landed) console.log(`  ok    ${label}`);
  else { problems++; console.log(`  NO FLOOR  ${label} — you arrive at ${st.to} with nothing to step onto`); }

  // a railing sitting exactly across the arrival is just as bad
  for (const r of model.floors[st.to].rails || []) {
    const horiz = Math.abs(r[3] - r[1]) < Math.abs(r[2] - r[0]);
    const c = horiz ? r[1] : r[0];
    const along = horiz ? ex : ey;
    const a0 = horiz ? Math.min(r[0], r[2]) : Math.min(r[1], r[3]);
    const a1 = horiz ? Math.max(r[0], r[2]) : Math.max(r[1], r[3]);
    const across = horiz ? ey : ex;
    if (Math.abs(c - across) < 18 && along > a0 - 6 && along < a1 + 6) {
      problems++;
      console.log(`  BLOCKED   ${label} — railing ${JSON.stringify(r)} runs across the landing`);
    }
  }
}

/* ---------------- 3. railings buried in walls ---------------- */
console.log('\n=== railings inside walls ===');
for (const id of FLOOR_ORDER) {
  const floor = model.floors[id];
  const built = buildFloor(floor, DIMS.wallHeight);
  for (const r of floor.rails || []) {
    const rHoriz = Math.abs(r[3] - r[1]) < Math.abs(r[2] - r[0]);
    for (const e of built.edges) {
      const eHoriz = Math.abs(e.dir.y) < Math.abs(e.dir.x);
      if (eHoriz !== rHoriz) continue;
      const rc = rHoriz ? r[1] : r[0];
      const ec = eHoriz ? e.a.y : e.a.x;
      if (Math.abs(rc - ec) > e.t / 2 + 1) continue;
      const r0 = rHoriz ? Math.min(r[0], r[2]) : Math.min(r[1], r[3]);
      const r1 = rHoriz ? Math.max(r[0], r[2]) : Math.max(r[1], r[3]);
      const e0 = eHoriz ? Math.min(e.a.x, e.b.x) : Math.min(e.a.y, e.b.y);
      const e1 = eHoriz ? Math.max(e.a.x, e.b.x) : Math.max(e.a.y, e.b.y);
      const overlap = Math.min(r1, e1) - Math.max(r0, e0);
      if (overlap > 12) {
        problems++;
        console.log(`  ${id}: railing ${JSON.stringify(r)} is buried in wall ${e.src} for ${overlap.toFixed(0)}"`);
        break;
      }
    }
  }
}

console.log(problems ? `\n${problems} problem(s)` : '\nall clear');
process.exitCode = problems ? 1 : 0;
