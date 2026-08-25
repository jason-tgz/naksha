/* ============================================================================
   prism.js — turn a plan-space polygon into an extruded solid.
   ----------------------------------------------------------------------------
   WHY THIS EXISTS
   The old builder made every wall a THREE.BoxGeometry.  Two consequences:

     1. A box can only be an axis-aligned rectangle, so a wall could never have
        a mitred end.  Every junction was therefore either a double-covered
        overlap or a notch, and the floor plan data had hand-fudged end
        coordinates trying to paper over it.
     2. BoxGeometry's UVs run 0..1 per face, so a 20-foot wall and a 2-foot wall
        got the same texture stretch.  With map.repeat set to 0.02 the material
        was showing 2% of the texture — i.e. a flat colour.  All the procedural
        plaster/wood work was invisible.

   This module builds the prism by hand so that:
     * the footprint can be any convex-ish polygon (mitred ends, splayed walls),
     * UVs are in WORLD INCHES, so texture scale is constant everywhere and one
       `repeat` value means the same thing on every surface.

   WINDING (checked, not guessed):
     plan (x, y)  ->  world (x - CX, z, y - CZ)
     A polygon wound CCW in plan space needs its TOP face emitted in reverse to
     face +Y, its BOTTOM face in plan order to face -Y, and each side quad as
     [bottom_i, top_i, top_i+1, bottom_i+1] to face outward.
   ========================================================================== */
import * as THREE from 'three';
import { CX, CZ } from './geometry';

/** Texture tile size, inches. One repeat of a wall/floor map covers 4 feet. */
export const UV_SCALE = 48;

/** Signed area of a plan polygon; positive means counter-clockwise. */
export function signedArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

/** Drop points that repeat, which mitring can produce at a square-cut end. */
function dedupe(poly, eps = 0.02) {
  const out = [];
  for (const p of poly) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.x - p.x) < eps && Math.abs(last.y - p.y) < eps) continue;
    out.push(p);
  }
  while (out.length > 1) {
    const a = out[0];
    const b = out[out.length - 1];
    if (Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps) out.pop();
    else break;
  }
  return out;
}

/**
 * Extrude a plan polygon between two heights.
 *
 * @param {{x:number,y:number}[]} poly  footprint, any winding
 * @param {number} z0  bottom height (inches, absolute)
 * @param {number} z1  top height
 * @param {object} [opt]
 * @param {boolean} [opt.caps=true]     emit top and bottom faces
 * @param {number}  [opt.uvScale]       inches per texture repeat
 * @param {number}  [opt.uvOffset=0]    shifts the horizontal UV along the run,
 *                                      so pieces of one wall either side of a
 *                                      door keep a continuous texture
 * @param {{x,y}}   [opt.fan]           triangulate the caps around this point
 *                                      instead of vertex 0.  Needed for the
 *                                      junction caps, which are star-shaped
 *                                      about their node but not always convex,
 *                                      and would tear under a vertex-0 fan.
 * @returns {THREE.BufferGeometry|null}
 */
export function prism(poly, z0, z1, opt = {}) {
  const { caps = true, uvScale = UV_SCALE, uvOffset = 0, fan = null } = opt;
  let p = dedupe(poly);
  if (p.length < 3 || z1 - z0 < 0.05) return null;
  if (signedArea(p) < 0) p = p.slice().reverse();      // force CCW in plan

  const n = p.length;
  const pos = [];
  const nor = [];
  const uv = [];

  const vert = (x, y, z, nx, ny, nz, u, v) => {
    pos.push(x - CX, z, y - CZ);
    nor.push(nx, ny, nz);
    uv.push(u, v);
  };

  /* ---- sides ---- */
  let run = uvOffset;
  for (let i = 0; i < n; i++) {
    const a = p[i];
    const b = p[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = Math.hypot(dx, dy);
    if (L < 0.02) continue;
    // outward normal of a CCW polygon edge is (dy, -dx)
    const nx = dy / L;
    const nz = -dx / L;
    const u0 = run / uvScale;
    const u1 = (run + L) / uvScale;
    const v0 = z0 / uvScale;
    const v1 = z1 / uvScale;

    // [b_i, t_i, t_i+1] and [b_i, t_i+1, b_i+1]
    vert(a.x, a.y, z0, nx, 0, nz, u0, v0);
    vert(a.x, a.y, z1, nx, 0, nz, u0, v1);
    vert(b.x, b.y, z1, nx, 0, nz, u1, v1);

    vert(a.x, a.y, z0, nx, 0, nz, u0, v0);
    vert(b.x, b.y, z1, nx, 0, nz, u1, v1);
    vert(b.x, b.y, z0, nx, 0, nz, u1, v0);

    run += L;
  }

  /* ---- caps ---- */
  if (caps) {
    const cap = (z, ny, order) => {
      for (const tri of order) {
        for (const q of tri) vert(q.x, q.y, z, 0, ny, 0, q.x / uvScale, q.y / uvScale);
      }
    };
    const tops = [];
    const bots = [];
    if (fan) {
      // star fan about an interior point
      for (let i = 0; i < n; i++) {
        const a = p[i];
        const b = p[(i + 1) % n];
        tops.push([fan, b, a]);      // +Y wants reversed plan order
        bots.push([fan, a, b]);
      }
    } else {
      for (let i = 1; i < n - 1; i++) {
        tops.push([p[0], p[n - i], p[n - i - 1]]);
        bots.push([p[0], p[i], p[i + 1]]);
      }
    }
    cap(z1, 1, tops);
    cap(z0, -1, bots);
  }

  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/**
 * Axis-aligned box, kept for slabs and trim where mitring is meaningless.
 * Unlike the old boxAt() this still gets world-inch UVs.
 */
export function boxPrism(x1, y1, x2, y2, z0, z1, opt) {
  return prism(
    [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 }],
    z0, z1, opt
  );
}

/**
 * Grow a polygon outward by `d`, keeping its corners sharp.
 * Each edge is pushed out along its outward normal and consecutive edges are
 * re-intersected, so a capping course sits proud of the wall on every face
 * without rounding or clipping the corners.
 */
export function outsetPoly(poly, d) {
  let p = dedupe(poly);
  if (p.length < 3) return poly;
  if (signedArea(p) < 0) p = p.slice().reverse();
  const n = p.length;

  const lines = p.map((a, i) => {
    const b = p[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = Math.hypot(dx, dy) || 1;
    const nx = dy / L;          // outward normal of a CCW polygon
    const ny = -dx / L;
    return { px: a.x + nx * d, py: a.y + ny * d, dx: dx / L, dy: dy / L };
  });

  const out = [];
  for (let i = 0; i < n; i++) {
    const l0 = lines[(i - 1 + n) % n];
    const l1 = lines[i];
    const den = l0.dx * l1.dy - l0.dy * l1.dx;
    if (Math.abs(den) < 1e-7) {
      out.push({ x: l1.px, y: l1.py });     // parallel: square end
      continue;
    }
    const t = ((l1.px - l0.px) * l1.dy - (l1.py - l0.py) * l1.dx) / den;
    out.push({ x: l0.px + l0.dx * t, y: l0.py + l0.dy * t });
  }
  return out;
}

/** Merge helper that disposes the inputs; returns null for an empty list. */
export function mergeAndDispose(list, mergeGeometries) {
  const good = list.filter(Boolean);
  if (!good.length) return null;
  const g = mergeGeometries(good, false);
  good.forEach((x) => x.dispose());
  return g;
}
