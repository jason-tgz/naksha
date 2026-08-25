/* ============================================================================
   geometry.js — the bridge between plan coordinates (inches, from floors.js)
   and three.js world coordinates.  Pure functions; no React, no three objects.
   ========================================================================== */
import { DIMS, LEVELS } from '../data/floors.js';
import { buildFloor } from './wallSolver.js';

/** Plan-space centre of the building, so the model sits around the origin. */
export const CX = 480;
export const CZ = 230;

export const toWorldX = (x) => x - CX;
export const toWorldZ = (y) => y - CZ;
export const toPlanX = (wx) => wx + CX;
export const toPlanY = (wz) => wz + CZ;

/** "78" -> 6'-6" */
export function ftin(v) {
  const neg = v < 0;
  const a = Math.abs(v);
  let f = Math.floor(a / 12);
  let i = Math.round((a - f * 12) * 2) / 2;
  if (i === 12) { f += 1; i = 0; }
  const inches = i % 1 ? `${Math.floor(i)}½` : `${i}`;
  return `${neg ? '-' : ''}${f}'-${inches}"`;
}

export const sqft = (w, d) => Math.round((w * d) / 144);

/* ---------------------------------------------------------------- slabs ---
   A slab is written in one of three ways:
     [x1,y1,x2,y2,surface]                  the plain case
     { r:[x1,y1,x2,y2], surface, overhang } a rectangle that MEANS to cantilever
     { poly:[[x,y],…], surface, overhang }  a non-rectangular plate

   The polygon form exists because not every floor plate is rectangular — the
   guest-toilet annex follows the raking boundary wall.  `overhang` labels a
   deliberate cantilever (the first floor oversails the car park) so the
   structural check does not report it as floating.

   Anything that reads slabs must go through these helpers; reading s[0]
   directly silently yields undefined -> NaN on the object forms. */

const rectOf = (s) => (Array.isArray(s) ? s : s.r);

export function slabPoly(s) {
  if (s.poly) return s.poly.map(([x, y]) => ({ x, y }));
  const r = rectOf(s);
  return [{ x: r[0], y: r[1] }, { x: r[2], y: r[1] }, { x: r[2], y: r[3] }, { x: r[0], y: r[3] }];
}

export const slabSurface = (s) => (Array.isArray(s) ? s[4] : s.surface);
export const slabOverhang = (s) => (Array.isArray(s) ? null : s.overhang || null);

/** Axis-aligned bounds of a slab, for picking and for the minimap. */
export function slabBounds(s) {
  if (!s.poly) {
    const r = rectOf(s);
    return { x1: Math.min(r[0], r[2]), y1: Math.min(r[1], r[3]),
             x2: Math.max(r[0], r[2]), y2: Math.max(r[1], r[3]) };
  }
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of s.poly) {
    x1 = Math.min(x1, x); x2 = Math.max(x2, x);
    y1 = Math.min(y1, y); y2 = Math.max(y2, y);
  }
  return { x1, y1, x2, y2 };
}

/** Is this wall run horizontal (i.e. does it run along x)? */
export const isHorizontal = (w) => Math.abs(w[3] - w[1]) < Math.abs(w[2] - w[0]);

/**
 * Solid rectangles a walker cannot pass through, for one floor.
 * Walls come from the mitre solver, so a collider now matches exactly what is
 * drawn — including the corner blocks, which the old per-wall box version
 * either double-counted or left as a gap you could squeeze through.
 */
export function collidersFor(floor, wallHeight) {
  const out = buildFloor(floor, wallHeight).colliders.map((c) => ({ ...c }));
  for (const r of floor.rails || []) {
    const horiz = isHorizontal(r);
    out.push(horiz
      ? { x1: Math.min(r[0], r[2]), y1: r[1] - 4, x2: Math.max(r[0], r[2]), y2: r[1] + 4 }
      : { x1: r[0] - 4, y1: Math.min(r[1], r[3]), x2: r[0] + 4, y2: Math.max(r[1], r[3]) });
  }
  return out;
}

/** Steps of one stair flight, as boxes with their tread height. */
export function stairTreads(stair, base) {
  const out = [];
  for (const fl of stair.flights) {
    const n = Math.max(3, Math.round(Math.abs(fl.h2 - fl.h1) / 6.57));
    for (let i = 0; i < n; i++) {
      const t1 = (i + 1) / n;
      const t0 = i / n;
      const h = fl.h1 + (fl.h2 - fl.h1) * t1;
      let x1, y1, x2, y2;
      if (fl.axis === 'x') {
        const L = fl.x2 - fl.x1;
        if (fl.dir > 0) { x1 = fl.x1 + L * t0; x2 = fl.x1 + L * t1; }
        else { x1 = fl.x2 - L * t1; x2 = fl.x2 - L * t0; }
        y1 = fl.y1; y2 = fl.y2;
      } else {
        const L = fl.y2 - fl.y1;
        if (fl.dir > 0) { y1 = fl.y1 + L * t0; y2 = fl.y1 + L * t1; }
        else { y1 = fl.y2 - L * t1; y2 = fl.y2 - L * t0; }
        x1 = fl.x1; x2 = fl.x2;
      }
      out.push({ x1, y1, x2, y2, top: base + h });
    }
  }
  for (const l of stair.landings || []) {
    out.push({ x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2, top: base + l.h });
  }
  return out;
}

/**
 * Height of a stair surface at a plan point, or null if not on this stair.
 * `pad` widens the flight footprint: a walker whose shoulder strays an inch or
 * two off the tread should keep climbing, not drop back to the floor below.
 */
export function sampleStair(stair, x, y, pad = 9) {
  for (const fl of stair.flights) {
    if (x < fl.x1 - pad || x > fl.x2 + pad || y < fl.y1 - pad || y > fl.y2 + pad) continue;
    let t = fl.axis === 'x'
      ? (x - fl.x1) / (fl.x2 - fl.x1)
      : (y - fl.y1) / (fl.y2 - fl.y1);
    if (fl.dir < 0) t = 1 - t;
    t = Math.max(0, Math.min(1, t));
    return fl.h1 + (fl.h2 - fl.h1) * t;
  }
  for (const l of stair.landings || []) {
    if (x >= l.x1 - pad && x <= l.x2 + pad && y >= l.y1 - pad && y <= l.y2 + pad) return l.h;
  }
  return null;
}

/**
 * Height above the CURRENT floor at a plan point, considering every stair that
 * touches this floor.  Returns {rel, stair} or null when on flat floor.
 */
export function stairHeightAt(stairs, x, y, floorId, currentRel) {
  let best = null;
  for (const st of stairs) {
    if (st.from !== floorId && st.to !== floorId) continue;
    const s = sampleStair(st, x, y);
    if (s === null) continue;
    const storey = LEVELS[st.to] - LEVELS[st.from];
    const rel = st.from === floorId ? s : s - storey;
    if (best === null || Math.abs(rel - currentRel) < Math.abs(best.rel - currentRel)) {
      best = { rel, stair: st };
    }
  }
  return best;
}

/** Which room (if any) contains this plan point on this floor? */
export function roomAt(floor, x, y) {
  for (const r of floor.rooms || []) {
    const [rx, ry, rw, rd] = r.r;
    if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rd) return r;
  }
  return null;
}

/** Shortest distance from a footprint to the nearest wall on that floor. */
export function clearanceTo(colliders, fp) {
  let best = Infinity;
  for (const c of colliders) {
    const dx = Math.max(c.x1 - fp.x2, fp.x1 - c.x2, 0);
    const dy = Math.max(c.y1 - fp.y2, fp.y1 - c.y2, 0);
    const dist = Math.hypot(dx, dy);
    if (dist < best) best = dist;
  }
  return Number.isFinite(best) ? best : null;
}


/* ------------------------------------------------------------- setbacks ---
   The front boundary is the east edge of the plot (grid 8 side, toward the
   gate and the road).  "Built" is measured to the OUTER FACE of the
   front-most wall on any storey, and the boundary to the inner face of the
   compound wall, which is the line a bylaw actually cares about. */

export function frontSetback(floors, site) {
  const run = (site.boundary?.runs || []).find((r) => r[0] === r[2] && r[0] > 500);
  if (!run) return null;
  const bT = run[4] || 9;
  const boundaryInner = run[0] - bT / 2;

  let built = -Infinity;
  for (const id of Object.keys(floors)) {
    for (const w of floors[id].walls || []) {
      const t = w[4] || 4.5;
      const vertical = Math.abs(w[2] - w[0]) < 2;
      const edge = Math.max(w[0], w[2]) + (vertical ? t / 2 : 0);
      if (edge > built) built = edge;
    }
  }
  if (!Number.isFinite(built)) return null;

  const required = site.setbacks?.front ?? null;
  return {
    boundaryInner,
    buildingFace: built,
    actual: boundaryInner - built,
    required,
    buildingLine: required == null ? null : boundaryInner - required,
    complies: required == null ? null : boundaryInner - built >= required - 0.5
  };
}
