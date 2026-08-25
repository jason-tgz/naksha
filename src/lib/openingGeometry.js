/* ============================================================================
   openingGeometry.js — real doors, windows and sliding screens.
   ----------------------------------------------------------------------------
   The old builder drew a 5"-thick rectangular "lining" round every hole, at the
   same size whether the wall was 4½" or 9".  On a 9" wall that left the reveal
   open and the frame floating inside it; there was no leaf that related to the
   opening, no sill, no threshold, and every door hung at the same fixed angle
   regardless of which way the room it served actually opened.

   Everything here is built in the opening's own frame:

        u  along the wall, 0 at the centre of the opening
        v  across the wall, 0 on the centreline, +v toward the wall's LEFT
           normal (i.e. rot90 of its direction)
        z  height above the finished floor

   which means the same code produces a correct assembly on a wall running in
   any direction — including the raking rear boundary wall, which no
   axis-aligned box builder could ever have handled.
   ========================================================================== */
import { prism } from './prism';

/* Joinery sizes, inches. */
const JAMB = 1.25;      // lining board thickness
const CASING_W = 2.5;   // architrave width
const CASING_P = 0.6;   // how proud of the wall face the architrave stands
const LEAF_T = 1.4;     // door leaf thickness
const GLASS_T = 0.4;
const SILL_P = 1.6;     // window sill projection
const OPEN_ANGLE = 1.15; // ~66°, enough to read as a door and to walk through

/** Centre of an opening in plan coordinates. */
function centreOf(o) {
  const s = (o.s0 + o.s1) / 2;
  return { x: o.edge.a.x + o.edge.dir.x * s, y: o.edge.a.y + o.edge.dir.y * s };
}

/** Map a point from the opening's (u, v) frame into plan coordinates. */
function toPlan(o, c, u, v) {
  const d = o.edge.dir;
  const n = o.edge.nL;
  return { x: c.x + d.x * u + n.x * v, y: c.y + d.y * u + n.y * v };
}

/** A box in the opening's local frame. */
function localBox(o, c, u0, u1, v0, v1, z0, z1) {
  if (u1 - u0 < 0.05 || v1 - v0 < 0.05 || z1 - z0 < 0.05) return null;
  return prism(
    [toPlan(o, c, u0, v0), toPlan(o, c, u1, v0), toPlan(o, c, u1, v1), toPlan(o, c, u0, v1)],
    z0, z1
  );
}

/**
 * A box in the LEAF's own frame: `t` runs along the leaf from its hinge, `off`
 * runs across its thickness.  Lets the stiles, rails and panels be described
 * the way a joiner would, on a leaf that is standing at an angle.
 */
function leafBox(o, c, hingeU, dirU, dirV, t0, t1, off0, off1, z0, z1) {
  if (t1 - t0 < 0.05 || off1 - off0 < 0.02 || z1 - z0 < 0.05) return null;
  const p = (t, off) => toPlan(o, c, hingeU + dirU * t - dirV * off, dirV * t + dirU * off);
  return prism([p(t0, off0), p(t1, off0), p(t1, off1), p(t0, off1)], z0, z1);
}

/** A rectangle in the local frame, rotated about a hinge — the swinging leaf. */
function localLeaf(o, c, hingeU, along, swing, w, thick, angle, z0, z1) {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const dirU = along * ca;
  const dirV = swing * sa;
  // perpendicular to the leaf, giving it thickness
  const perpU = -dirV;
  const perpV = dirU;
  const p = (t, s) => toPlan(o, c, hingeU + dirU * t + perpU * s, dirV * t + perpV * s);
  return prism([p(0, 0), p(w, 0), p(w, thick), p(0, thick)], z0, z1);
}

/**
 * Curtains, as a zigzag of pleats.  Each pleat is its own parallelogram, which
 * keeps every footprint simple and convex — a single wavy ribbon would be
 * neither, and its end caps would tear under a fan triangulation.
 */
function curtainPanel(o, c, u0, u1, vBase, z0, z1, add) {
  const span = u1 - u0;
  if (span < 4) return;
  const pleats = Math.max(3, Math.round(span / 4.5));
  const amp = 1.5;
  const th = 0.7;
  for (let i = 0; i < pleats; i++) {
    const ua = u0 + (span * i) / pleats;
    const ub = u0 + (span * (i + 1)) / pleats;
    const va = vBase + (i % 2 ? amp : -amp);
    const vb = vBase + (i % 2 ? -amp : amp);
    add('curtain', prism([
      toPlan(o, c, ua, va), toPlan(o, c, ub, vb),
      toPlan(o, c, ub, vb + th), toPlan(o, c, ua, va + th)
    ], z0, z1));
  }
}

/** Everything that dresses an opening: a rod and curtains, or a roller blind. */
function dressOpening(o, c, add, opts) {
  const { u0, u1, sill, head, half, wallHeight } = opts;
  const side = o.inside >= 0 ? 1 : -1;
  const v = side * (half + 2.6);
  const top = Math.min(wallHeight - 1.5, head + 7);
  const lo = (a, b) => Math.min(a, b);
  const hi = (a, b) => Math.max(a, b);

  // a wet room or a kitchen gets a blind, not curtains
  const blind = o.insideWet || /kitchen|utility|store|toilet|bath/i.test(o.insideRoom || '');

  if (blind) {
    const drop = sill + (head - sill) * 0.45;
    add('metal', localBox(o, c, u0 - 1, u1 + 1,
      lo(v, v + side * 1.6), hi(v, v + side * 1.6), top - 2, top));
    add('curtain', localBox(o, c, u0, u1,
      lo(v, v + side * 0.6), hi(v, v + side * 0.6), drop, top - 2));
    return;
  }

  // rod with a finial each end, and a panel gathered at each side
  add('metal', localBox(o, c, u0 - 5, u1 + 5, lo(v - 0.7, v + 0.7), hi(v - 0.7, v + 0.7),
    top - 1.4, top));
  for (const e of [-1, 1]) {
    const fu = e < 0 ? u0 - 5.6 : u1 + 4.4;
    add('metal', localBox(o, c, fu, fu + 1.2, lo(v - 1.4, v + 1.4), hi(v - 1.4, v + 1.4),
      top - 2.1, top + 0.7));
  }
  const bottom = sill > 12 ? sill - 6 : 1.5;   // to the sill, or to the floor
  const gather = Math.max(9, (u1 - u0) * 0.24);
  curtainPanel(o, c, u0 - 5, u0 - 5 + gather, v, bottom, top - 1.6, add);
  curtainPanel(o, c, u1 + 5 - gather, u1 + 5, v, bottom, top - 1.6, add);
}

/* ========================================================================== */

/**
 * Build every joinery piece for one floor's openings.
 * @returns {{frame:[], leaf:[], glass:[], metal:[], sill:[]}} arrays of geometry
 */
export function buildOpenings(openings, wallHeight, dress = true) {
  const out = { frame: [], leaf: [], glass: [], metal: [], sill: [], curtain: [] };
  const add = (bucket, g) => { if (g) out[bucket].push(g); };

  for (const o of openings) {
    if (!o.primary) continue;
    const c = centreOf(o);
    const t = o.edge.t;
    const half = t / 2;
    const w = o.s1 - o.s0;
    if (w < 6) continue;
    const head = Math.min(o.head, wallHeight);
    const sill = Math.min(o.sill, wallHeight);
    if (head - sill < 6) continue;
    const u0 = -w / 2;
    const u1 = w / 2;

    /* ---- lining: fills the reveal on both jambs and the head ---- */
    add('frame', localBox(o, c, u0, u0 + JAMB, -half, half, sill, head));
    add('frame', localBox(o, c, u1 - JAMB, u1, -half, half, sill, head));
    add('frame', localBox(o, c, u0, u1, -half, half, head - JAMB, head));
    if (sill > 0.5) add('frame', localBox(o, c, u0, u1, -half, half, sill, sill + JAMB));

    /* ---- architrave on both faces ---- */
    for (const side of [-1, 1]) {
      const v0 = side > 0 ? half : -half - CASING_P;
      const v1 = side > 0 ? half + CASING_P : -half;
      add('frame', localBox(o, c, u0 - CASING_W, u0, v0, v1, sill, head + CASING_W));
      add('frame', localBox(o, c, u1, u1 + CASING_W, v0, v1, sill, head + CASING_W));
      add('frame', localBox(o, c, u0 - CASING_W, u1 + CASING_W, v0, v1, head, head + CASING_W));
    }

    const clearU0 = u0 + JAMB;
    const clearU1 = u1 - JAMB;
    const clearW = clearU1 - clearU0;

    switch (o.leaf) {
      /* ---------------------------------------------------------------- */
      case 'swing': {
        const hingeU = o.hinge === 'b' ? clearU1 : clearU0;
        const along = o.hinge === 'b' ? -1 : 1;
        const swing = o.swing >= 0 ? 1 : -1;
        const leafW = clearW - 0.3;
        const leafTop = head - JAMB - 0.3;
        add('leaf', localLeaf(o, c, hingeU, along, swing, leafW, LEAF_T,
          OPEN_ANGLE, 0.6, leafTop));

        /* Stiles and rails standing 3/8" proud on both faces, which reads as a
           two-panel door.  A flat slab is the giveaway on any door you stand
           close to. */
        const dU = along * Math.cos(OPEN_ANGLE);
        const dV = swing * Math.sin(OPEN_ANGLE);
        const RAIL = 4.5;
        const P = 0.38;
        const midZ = 0.6 + (leafTop - 0.6) * 0.42;
        for (const face of [-1, 1]) {
          const o0 = face > 0 ? LEAF_T : -P;
          const o1 = face > 0 ? LEAF_T + P : 0;
          const bars = [
            [0, RAIL, 0.6, leafTop],                       // hanging stile
            [leafW - RAIL, leafW, 0.6, leafTop],           // closing stile
            [0, leafW, 0.6, 0.6 + RAIL],                   // bottom rail
            [0, leafW, leafTop - RAIL, leafTop],           // top rail
            [0, leafW, midZ - RAIL / 2, midZ + RAIL / 2]   // mid rail
          ];
          for (const [t0, t1, z0, z1] of bars) {
            add('leaf', leafBox(o, c, hingeU, dU, dV, t0, t1, o0, o1, z0, z1));
          }
        }
        /* Ironmongery.  A door with no hinges and a cube for a handle is one of
           those things you do not notice until you stand next to it, and then
           you cannot stop noticing it. */
        const ca = Math.cos(OPEN_ANGLE);
        const sa = Math.sin(OPEN_ANGLE);
        const leafDirU = along * ca;
        const leafDirV = swing * sa;
        const atLeaf = (t, off) => ({
          u: hingeU + leafDirU * t - leafDirV * off,
          v: leafDirV * t + leafDirU * off
        });

        // lever: a round rose on each face, and a bar reaching back toward the hinge
        for (const side of [-1, 1]) {
          const rose = atLeaf(clearW - 5, side * (LEAF_T / 2 + 0.35));
          add('metal', prism([
            toPlan(o, c, rose.u - 1.5, rose.v - 1.5), toPlan(o, c, rose.u + 1.5, rose.v - 1.5),
            toPlan(o, c, rose.u + 1.5, rose.v + 1.5), toPlan(o, c, rose.u - 1.5, rose.v + 1.5)
          ], 34.6, 37.4));
          const a0 = atLeaf(clearW - 5, side * (LEAF_T / 2 + 0.7));
          const a1 = atLeaf(clearW - 9.5, side * (LEAF_T / 2 + 0.7));
          add('metal', prism([
            toPlan(o, c, a0.u, a0.v - 0.55), toPlan(o, c, a1.u, a1.v - 0.55),
            toPlan(o, c, a1.u, a1.v + 0.55), toPlan(o, c, a0.u, a0.v + 0.55)
          ], 35.4, 36.6));
        }

        // three knuckle hinges down the hanging stile
        for (const hz of [12, (head - JAMB) / 2, head - JAMB - 12]) {
          const k = atLeaf(1.2, 0);
          add('metal', prism([
            toPlan(o, c, k.u - 0.8, k.v - 0.8), toPlan(o, c, k.u + 0.8, k.v - 0.8),
            toPlan(o, c, k.u + 0.8, k.v + 0.8), toPlan(o, c, k.u - 0.8, k.v + 0.8)
          ], hz - 2.2, hz + 2.2));
        }
        // threshold strip
        add('sill', localBox(o, c, clearU0, clearU1, -half, half, 0, 0.5));
        break;
      }

      /* ---------------------------------------------------------------- */
      case 'double': {
        const dLeafW = clearW / 2 - 0.3;
        const dTop = head - JAMB - 0.3;
        for (const [hu, al, sw] of [[clearU0, 1, 1], [clearU1, -1, -1]]) {
          add('leaf', localLeaf(o, c, hu, al, sw, dLeafW, LEAF_T, OPEN_ANGLE, 0.6, dTop));
          const du = al * Math.cos(OPEN_ANGLE);
          const dv = sw * Math.sin(OPEN_ANGLE);
          for (const face of [-1, 1]) {
            const o0 = face > 0 ? LEAF_T : -0.38;
            const o1 = face > 0 ? LEAF_T + 0.38 : 0;
            for (const [t0, t1, z0, z1] of [
              [0, 4.5, 0.6, dTop], [dLeafW - 4.5, dLeafW, 0.6, dTop],
              [0, dLeafW, 0.6, 5.1], [0, dLeafW, dTop - 4.5, dTop]
            ]) add('leaf', leafBox(o, c, hu, du, dv, t0, t1, o0, o1, z0, z1));
          }
        }
        add('sill', localBox(o, c, clearU0, clearU1, -half, half, 0, 0.5));
        break;
      }

      /* ---------------------------------------------------------------- */
      case 'arch': {
        // a cased opening with a shallow arched head — no leaf
        const steps = 9;
        const rise = 9;
        for (let i = 0; i < steps; i++) {
          const f0 = i / steps;
          const f1 = (i + 1) / steps;
          const uu0 = clearU0 + clearW * f0;
          const uu1 = clearU0 + clearW * f1;
          const drop = (f) => rise * Math.sin(Math.PI * f);
          const z = head - JAMB - Math.max(drop(f0), drop(f1));
          add('frame', localBox(o, c, uu0, uu1, -half, half, z, head - JAMB));
        }
        add('sill', localBox(o, c, clearU0, clearU1, -half, half, 0, 0.4));
        break;
      }

      /* ---------------------------------------------------------------- */
      case 'glass': {
        // window: sash frame, mullions, glazing, sill board inside and out
        const panes = Math.max(1, Math.round(clearW / 34));
        const paneW = clearW / panes;
        add('glass', localBox(o, c, clearU0, clearU1, -GLASS_T / 2, GLASS_T / 2,
          sill + JAMB, head - JAMB));
        for (let i = 1; i < panes; i++) {
          const uu = clearU0 + paneW * i;
          add('frame', localBox(o, c, uu - 0.8, uu + 0.8, -1.2, 1.2, sill + JAMB, head - JAMB));
        }
        // horizontal transom on tall windows
        if (head - sill > 60) {
          const zt = sill + (head - sill) * 0.62;
          add('frame', localBox(o, c, clearU0, clearU1, -1.2, 1.2, zt - 0.8, zt + 0.8));
        }
        for (const side of [-1, 1]) {
          const v0 = side > 0 ? half : -half - SILL_P;
          const v1 = side > 0 ? half + SILL_P : -half;
          add('sill', localBox(o, c, u0 - CASING_W, u1 + CASING_W, v0, v1, sill - 1.4, sill));
        }
        if (dress) dressOpening(o, c, add, { u0, u1, sill, head, half, wallHeight });
        // a casement handle, on the room side, at a hand's height up the sash
        const hz = sill + (head - sill) * 0.42;
        add('metal', localBox(o, c, clearU1 - 3.2, clearU1 - 1.2, 1.2, 2.6, hz - 1.1, hz + 1.1));
        add('metal', localBox(o, c, clearU1 - 3.0, clearU1 - 2.0, 2.6, 3.4, hz - 3.4, hz + 1.1));
        break;
      }

      /* ---------------------------------------------------------------- */
      case 'slide': {
        // two sliding leaves on separate tracks, one parked over the other
        const panelW = clearW / 2;
        const overlap = 2;
        add('metal', localBox(o, c, clearU0, clearU1, -2.2, 2.2, sill, sill + 1.2));
        add('metal', localBox(o, c, clearU0, clearU1, -2.2, 2.2, head - JAMB - 1.2, head - JAMB));
        const panel = (pu0, pu1, v) => {
          add('glass', localBox(o, c, pu0 + 1.2, pu1 - 1.2, v - GLASS_T / 2, v + GLASS_T / 2,
            sill + 2.4, head - JAMB - 2.4));
          add('frame', localBox(o, c, pu0, pu0 + 1.2, v - 1, v + 1, sill + 1.2, head - JAMB - 1.2));
          add('frame', localBox(o, c, pu1 - 1.2, pu1, v - 1, v + 1, sill + 1.2, head - JAMB - 1.2));
          add('frame', localBox(o, c, pu0, pu1, v - 1, v + 1, sill + 1.2, sill + 2.4));
          add('frame', localBox(o, c, pu0, pu1, v - 1, v + 1, head - JAMB - 2.4, head - JAMB - 1.2));
        };
        panel(clearU0, clearU0 + panelW + overlap, -1.3);
        panel(clearU1 - panelW - overlap, clearU1, 1.3);
        add('metal', localBox(o, c, clearU0 + panelW - 1, clearU0 + panelW + 1, -2.6, -1.3, 36, 48));
        if (dress) dressOpening(o, c, add, { u0, u1, sill, head, half, wallHeight });
        break;
      }

      /* ---------------------------------------------------------------- */
      default:
        // plain cased opening
        add('sill', localBox(o, c, clearU0, clearU1, -half, half, 0, 0.4));
        break;
    }
  }

  return out;
}
