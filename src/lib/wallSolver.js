/* ============================================================================
   wallSolver.js — turns a list of wall CENTRELINES into a clean planar solid.
   ----------------------------------------------------------------------------
   THE PROBLEM THIS SOLVES

   floors.js authors walls the way an architect thinks about them: a centreline
   and a thickness.  The old renderer extruded each one independently as a box
   spanning `centreline ± t/2` over its whole length.  At every junction that
   gives you one of two wrong answers:

       overlap                       notch
       ┌─────┬───┐                   ┌─────┐   ┌───
       │     │   │  <- corner        │     │   │
       ├─────┼───┤     filled        ├─────┘   │   <- corner
       │     │   │     twice         │      ▒▒ │      left empty
                                             ^^^

   Neither is visible as a bug on an opaque grey box from far away, but up
   close, in the walkthrough, and any time a wall is glass or ghosted, it reads
   as broken.  The previous fix was to hand-tune end coordinates wall by wall
   (extending one to y=-4.5 so it reached its neighbour's outer face, etc.).
   That is not a fix, it is 40 special cases waiting to drift.

   THE FIX
   Build the real thing a CAD package builds:

     1. NORMALISE   snap near-axis walls to the axis; keep genuinely raking
                    walls (the slanted rear boundary) as they are.
     2. JUNCTIONS   find every place two centrelines meet or nearly meet.
     3. HEAL        a wall end that stops a few inches short of a junction is
                    stretched to reach it — and REPORTED, so the underlying
                    data can be corrected rather than silently patched.
     4. SPLIT       cut every wall at its junctions into edges.
     5. MITRE       at each junction, sort the outgoing edges by angle and
                    intersect each edge's side line with its neighbour's.  That
                    is the exact corner: no overlap, no gap, and a change of
                    thickness produces a clean step instead of a ragged lip.
     6. OPENINGS    doors/windows are matched to an EDGE and clipped to it, so
                    an opening can no longer float free of the wall it belongs
                    to, and the jamb reveal is the wall's true thickness.

   Everything is pure and in inches.  No three.js in here.
   ========================================================================== */

/** Two centrelines closer than this are the same junction. */
const TOL = 1.6;
/** How far a dangling wall end may be stretched to reach a junction.
    Kept tight (about half a 9" wall) so that a genuine gap between two blocks
    is not silently welded shut — at 14" this was fusing the yoga hall to the
    servants' block across a real 7½" break. */
const HEAL = 5.5;
/** Below this a wall is discarded as a leftover. */
const MIN_LEN = 0.75;

const v = (x, y) => ({ x, y });
const sub = (a, b) => v(a.x - b.x, a.y - b.y);
const add = (a, b) => v(a.x + b.x, a.y + b.y);
const mul = (a, s) => v(a.x * s, a.y * s);
const dot = (a, b) => a.x * b.x + a.y * b.y;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const norm = (a) => { const l = Math.hypot(a.x, a.y) || 1; return v(a.x / l, a.y / l); };
/** Left normal: rotate +90° in plan space. */
const rot90 = (a) => v(-a.y, a.x);

function lineIntersect(p1, d1, p2, d2) {
  const den = cross(d1, d2);
  if (Math.abs(den) < 1e-7) return null;         // parallel
  const t = cross(sub(p2, p1), d2) / den;
  return add(p1, mul(d1, t));
}

/* ============================================================================
   1. NORMALISE
   ========================================================================== */

function normalise(walls, diag) {
  const out = [];
  walls.forEach((w, i) => {
    const [x1, y1, x2, y2] = w;
    const t = w[4] || 4.5;
    let a = v(x1, y1);
    let b = v(x2, y2);
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);

    if (dx < 0.4 && dy < 0.4) {
      diag.push({ level: 'error', code: 'zero-length', wall: i,
        msg: `wall ${i} [${w.join(', ')}] has no length — delete it` });
      return;
    }
    // A wall within 2" of an axis over its length was meant to be axis-aligned;
    // anything more (the raking boundary wall) is genuinely diagonal.
    if (dy <= 2 && dx > dy) {
      const y = (y1 + y2) / 2;
      a = v(x1, y); b = v(x2, y);
    } else if (dx <= 2 && dy > dx) {
      const x = (x1 + x2) / 2;
      a = v(x, y1); b = v(x, y2);
    }
    // optional 6th element: this wall's own height (a counter-height
    // partition between the kitchen and the dining, a parapet, etc.)
    out.push({ src: i, a, b, t, h: w[5] || null, raw: w });
  });
  return out;
}

/* ============================================================================
   2 + 3. JUNCTIONS AND HEALING
   ========================================================================== */

/** Closest point parameter of `p` projected onto segment a->b, unclamped. */
function paramOn(seg, p) {
  const d = sub(seg.b, seg.a);
  const L2 = dot(d, d) || 1;
  return dot(sub(p, seg.a), d) / L2;
}

function perpDist(seg, p) {
  const d = norm(sub(seg.b, seg.a));
  const r = sub(p, seg.a);
  return Math.abs(cross(d, r));
}

function findJunctions(segs, diag) {
  const pts = [];

  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      const A = segs[i];
      const B = segs[j];
      const dA = norm(sub(A.b, A.a));
      const dB = norm(sub(B.b, B.a));
      const p = lineIntersect(A.a, dA, B.a, dB);
      if (!p) {
        // parallel: only interesting if they are collinear and overlapping,
        // which is a data error worth reporting
        if (perpDist(A, B.a) < TOL) {
          const s0 = paramOn(A, B.a) * lenOf(A);
          const s1 = paramOn(A, B.b) * lenOf(A);
          const lo = Math.max(0, Math.min(s0, s1));
          const hi = Math.min(lenOf(A), Math.max(s0, s1));
          if (hi - lo > 2) {
            diag.push({ level: 'warn', code: 'collinear-overlap', wall: A.src, other: B.src,
              msg: `walls ${A.src} and ${B.src} lie on the same line and overlap for ${(hi - lo).toFixed(1)}"` });
          }
        }
        continue;
      }
      const la = lenOf(A);
      const lb = lenOf(B);
      const sa = paramOn(A, p) * la;
      const sb = paramOn(B, p) * lb;

      const insideA = sa >= -TOL && sa <= la + TOL;
      const insideB = sb >= -TOL && sb <= lb + TOL;
      const nearA = sa >= -HEAL && sa <= la + HEAL;
      const nearB = sb >= -HEAL && sb <= lb + HEAL;

      // Accept the junction if at least one wall genuinely reaches it and the
      // other is close enough to be stretched.  Two walls that merely *would*
      // cross if both were extended are not a junction.
      if (!((insideA && nearB) || (insideB && nearA))) continue;

      pts.push(p);
      if (!insideA) healEnd(A, sa, la, diag, B.src);
      if (!insideB) healEnd(B, sb, lb, diag, A.src);
    }
  }
  return pts;
}

const lenOf = (s) => Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);

function healEnd(seg, s, L, diag, otherSrc) {
  const d = norm(sub(seg.b, seg.a));
  if (s < 0) {
    seg.a = add(seg.a, mul(d, s));
    diag.push({ level: 'info', code: 'healed', wall: seg.src,
      msg: `wall ${seg.src} start stretched ${(-s).toFixed(2)}" to meet wall ${otherSrc}` });
  } else if (s > L) {
    seg.b = add(seg.a, mul(d, s));
    diag.push({ level: 'info', code: 'healed', wall: seg.src,
      msg: `wall ${seg.src} end stretched ${(s - L).toFixed(2)}" to meet wall ${otherSrc}` });
  }
}

/* ============================================================================
   4. SPLIT INTO EDGES
   ========================================================================== */

function clusterNodes() {
  const nodes = [];
  const idOf = (p) => {
    for (let i = 0; i < nodes.length; i++) {
      if (Math.abs(nodes[i].x - p.x) < TOL && Math.abs(nodes[i].y - p.y) < TOL) return i;
    }
    nodes.push({ x: p.x, y: p.y, half: [] });
    return nodes.length - 1;
  };
  return { nodes, idOf };
}

/* ============================================================================
   5. MITRE
   ========================================================================== */

/**
 * For every half-edge leaving a node, compute the two corner points where its
 * side faces meet its angular neighbours' side faces.
 */
function mitreNode(node) {
  const hs = node.half;
  hs.sort((p, q) => p.ang - q.ang);
  const n = hs.length;

  for (let i = 0; i < n; i++) {
    const h = hs[i];
    const nL = rot90(h.dir);
    const N = v(node.x, node.y);
    const Lp = add(N, mul(nL, h.t / 2));      // point on this edge's left face
    const Rp = add(N, mul(nL, -h.t / 2));     // point on its right face

    if (n === 1) {                             // dead end: square cap
      h.left = Lp;
      h.right = Rp;
      continue;
    }

    const nx = hs[(i + 1) % n];                // next counter-clockwise
    const pv = hs[(i - 1 + n) % n];            // next clockwise

    // left face of h meets the RIGHT face of the next CCW edge
    const nxL = rot90(nx.dir);
    const nxR = add(N, mul(nxL, -nx.t / 2));
    h.left = clampMitre(lineIntersect(Lp, h.dir, nxR, nx.dir), N, h, Lp);

    // right face of h meets the LEFT face of the next CW edge
    const pvL = rot90(pv.dir);
    const pvLp = add(N, mul(pvL, pv.t / 2));
    h.right = clampMitre(lineIntersect(Rp, h.dir, pvLp, pv.dir), N, h, Rp);
  }
}

/**
 * A mitre between two nearly-parallel walls shoots off to infinity.  Fall back
 * to a square cut, which is what actually gets built on site.  This also covers
 * the collinear case, where a change of thickness makes a clean step.
 */
function clampMitre(p, N, h, fallback) {
  if (!p) return fallback;
  const reach = Math.hypot(p.x - N.x, p.y - N.y);
  if (!Number.isFinite(reach) || reach > Math.max(h.t, 12) * 3) return fallback;
  return p;
}

/* ============================================================================
   PUBLIC: solve one floor's walls
   ========================================================================== */

/**
 * @param {number[][]} walls  [x1,y1,x2,y2,thickness][]
 * @returns {{edges:Array, nodes:Array, diagnostics:Array}}
 *   edge = { a, b, dir, nL, len, t, src, aL, aR, bL, bR }
 *   where aL/aR/bL/bR are the four mitred corners, `L` being the side toward
 *   the edge's left normal when travelling a -> b.
 */
export function solveWalls(walls) {
  const diagnostics = [];
  const segs = normalise(walls || [], diagnostics);

  const junctions = findJunctions(segs, diagnostics);
  const { nodes, idOf } = clusterNodes();

  // Every crossing is a node — including one in the MIDDLE of a run, where
  // neither wall has an endpoint.  (Missing these was silently dropping the
  // junctions that matter most: a partition landing on an unbroken outer wall.)
  for (const p of junctions) idOf(p);
  // and every wall's own ends
  for (const s of segs) { idOf(s.a); idOf(s.b); }

  /* ---- split ---- */
  const edges = [];
  for (const s of segs) {
    const L = lenOf(s);
    if (L < MIN_LEN) continue;
    const d = norm(sub(s.b, s.a));

    const cuts = [];
    for (let i = 0; i < nodes.length; i++) {
      const nd = nodes[i];
      if (perpDist(s, nd) > TOL) continue;
      const t = paramOn(s, nd) * L;
      if (t < -TOL || t > L + TOL) continue;
      cuts.push({ t: Math.max(0, Math.min(L, t)), id: i });
    }
    cuts.sort((p, q) => p.t - q.t);

    for (let i = 0; i + 1 < cuts.length; i++) {
      const c0 = cuts[i];
      const c1 = cuts[i + 1];
      if (c1.t - c0.t < MIN_LEN) continue;
      if (c0.id === c1.id) continue;
      edges.push({
        src: s.src,
        na: c0.id,
        nb: c1.id,
        a: add(s.a, mul(d, c0.t)),
        b: add(s.a, mul(d, c1.t)),
        dir: d,
        nL: rot90(d),
        len: c1.t - c0.t,
        t: s.t,
        h: s.h,
        // Distance from the START of the authored wall.  Texture UVs are keyed
        // off this so the finish runs continuously along a wall instead of
        // restarting at every junction — restarting drew a visible vertical
        // seam down the wall at each crossing.
        runOffset: c0.t
      });
    }
  }

  /* ---- drop duplicate edges (same node pair) ---- */
  const seen = new Map();
  const kept = [];
  for (const e of edges) {
    const key = e.na < e.nb ? `${e.na}-${e.nb}` : `${e.nb}-${e.na}`;
    const prev = seen.get(key);
    if (prev) {
      diagnostics.push({ level: 'warn', code: 'duplicate-edge', wall: e.src, other: prev.src,
        msg: `walls ${prev.src} and ${e.src} both build the same run — the thicker one wins` });
      if (e.t > prev.t) { prev.t = e.t; prev.src = e.src; }
      continue;
    }
    seen.set(key, e);
    kept.push(e);
  }

  /* ---- half-edges + mitres ---- */
  for (const e of kept) {
    const ha = { edge: e, end: 'a', dir: e.dir, t: e.t, ang: Math.atan2(e.dir.y, e.dir.x) };
    const rev = v(-e.dir.x, -e.dir.y);
    const hb = { edge: e, end: 'b', dir: rev, t: e.t, ang: Math.atan2(rev.y, rev.x) };
    nodes[e.na].half.push(ha);
    nodes[e.nb].half.push(hb);
    e.ha = ha;
    e.hb = hb;
  }
  for (const nd of nodes) if (nd.half.length) mitreNode(nd);

  for (const e of kept) {
    e.aL = e.ha.left;
    e.aR = e.ha.right;
    // At end b the half-edge points backwards, so ITS left is the edge's right.
    e.bR = e.hb.left;
    e.bL = e.hb.right;
  }

  /* ---- junction caps -------------------------------------------------------
     Mitring tells each wall where to STOP.  At a corner (two walls) the two
     stop-lines are the same line, so the corner closes itself.  At a T or a
     cross they are not: the walls stop on a ring of mitre points and leave the
     node itself hollow — a triangle of nothing at every T-junction, which is
     exactly the "walls stop where they touch" gap.

     The mitre points already form that ring: consecutive half-edges share one
     (h[i].left IS h[i+1].right, by construction), so the ring is simply each
     half-edge's left corner taken in angular order.  Fill it. */
  for (const nd of nodes) {
    const hs = nd.half;
    if (hs.length < 3) continue;              // a 2-way node closes itself
    let degenerate = false;
    for (let i = 0; i < hs.length; i++) {
      const a = hs[i].ang;
      const b = hs[(i + 1) % hs.length].ang;
      let d = Math.abs(b - a) % (Math.PI * 2);
      if (d > Math.PI) d = Math.PI * 2 - d;
      if (d < 0.02) degenerate = true;
    }
    if (degenerate) {
      diagnostics.push({ level: 'warn', code: 'stacked-walls', x: Math.round(nd.x), y: Math.round(nd.y),
        msg: `two walls leave (${Math.round(nd.x)}, ${Math.round(nd.y)}) in the same direction` });
      continue;
    }
    const ring = hs.map((h) => h.left).filter(Boolean);
    if (ring.length >= 3) nd.cap = ring;
  }

  /* ---- classify loose ends -------------------------------------------------
     A wall that simply stops in open space is fine — a kitchen opening, a
     balcony edge.  A wall that pokes a few inches PAST a junction is not: it is
     the tell-tale of hand-fudged coordinates written to fake a corner before
     mitring existed, and it shows up in the render as a stub sticking out of a
     wall face.  Those two cases deserve very different noise levels. */
  for (const nd of nodes) {
    if (nd.half.length !== 1) continue;
    const h = nd.half[0];
    const e = h.edge;
    const farId = h.end === 'a' ? e.nb : e.na;
    const far = nodes[farId];
    const at = `(${Math.round(nd.x)}, ${Math.round(nd.y)})`;

    if (far && far.half.length >= 3 && e.len < 14) {
      diagnostics.push({ level: 'warn', code: 'overshoot', wall: e.src,
        x: Math.round(nd.x), y: Math.round(nd.y), over: e.len,
        msg: `wall ${e.src} overshoots the junction at (${Math.round(far.x)}, ${Math.round(far.y)}) ` +
             `by ${e.len.toFixed(2)}" — trim it back to the junction` });
    } else {
      diagnostics.push({ level: 'detail', code: 'free-end', wall: e.src,
        x: Math.round(nd.x), y: Math.round(nd.y),
        msg: `wall ${e.src} ends in open space at ${at}` });
    }
  }

  return { edges: kept, nodes, diagnostics };
}

/** The junction-cap polygons, as extrudable pieces. */
export function capPieces(nodes, fullHeight) {
  const out = [];
  for (const nd of nodes) {
    if (!nd.cap) continue;
    // the cap is only as tall as the SHORTEST wall meeting here, plus a full
    // -height block where the taller ones actually are — taking the shortest
    // keeps a low partition from growing a full-height post at its junction
    const hs = nd.half.map((h) => (h.edge.h ? Math.min(h.edge.h, fullHeight) : fullHeight));
    const wallHeight = Math.min(...hs);
    out.push({
      poly: nd.cap, z0: 0, z1: wallHeight, kind: 'wall', s0: 0, s1: 0,
      fan: { x: nd.x, y: nd.y }, cap: true
    });
  }
  return out;
}

/* ============================================================================
   OPENINGS
   ========================================================================== */

/** Default vertical extents per opening kind, inches above finished floor. */
export const OPENING_PROFILE = {
  door:    { sill: 0,  head: 84,  leaf: 'swing'  },
  double:  { sill: 0,  head: 90,  leaf: 'double' },
  opening: { sill: 0,  head: 90,  leaf: 'none'   },
  arch:    { sill: 0,  head: 90,  leaf: 'arch'   },
  window:  { sill: 36, head: 84,  leaf: 'glass'  },
  slider:  { sill: 0,  head: 96,  leaf: 'slide'  }
};

/**
 * Flatten a floor's doors/windows/sliders into one list.  An entry may carry a
 * 5th element of options: [x1,y1,x2,y2,{ type, hinge, swing, sill, head }].
 *   hinge: 'a' | 'b'   which end the leaf is hung from (a = lower coordinate)
 *   swing: +1 | -1     which side of the wall it opens toward (+1 = left normal)
 */
export function normalizeOpenings(floor) {
  const out = [];
  const take = (list, kind) => {
    (list || []).forEach((o, i) => {
      const opt = o.length > 4 && typeof o[4] === 'object' ? o[4] : {};
      const type = opt.type || kind;
      const prof = OPENING_PROFILE[type] || OPENING_PROFILE.door;
      out.push({
        key: `${kind}${i}`,
        kind: type,
        a: v(o[0], o[1]),
        b: v(o[2], o[3]),
        sill: opt.sill ?? prof.sill,
        head: opt.head ?? prof.head,
        leaf: opt.leaf ?? prof.leaf,
        hinge: opt.hinge ?? 'a',
        swing: opt.swing ?? 1,
        explicitHinge: opt.hinge !== undefined,
        explicitSwing: opt.swing !== undefined,
        note: opt.note
      });
    });
  };
  take(floor.doors, 'door');
  take(floor.windows, 'window');
  take(floor.sliders, 'slider');
  return out;
}

/** Minimum wall left between an opening and the mitre zone at a wall end. */
const MIN_JAMB = 2;

/**
 * How far into an edge its own mitre reaches at each end.  At an inside corner
 * the mitre cuts BACK into the run, so the wall does not really start at s=0 —
 * it starts at s=reachA.  An opening that begins before that leaves a sliver of
 * "wall" whose two long sides run in opposite directions: a self-intersecting
 * footprint that renders as a hole.  (This is what put a gap beside the
 * servants' room door, whose jamb landed 1¼" from a 9" wall's corner.)
 */
function mitreReach(e) {
  const sOf = (p) => (p.x - e.a.x) * e.dir.x + (p.y - e.a.y) * e.dir.y;
  const reachA = Math.max(0, sOf(e.aL), sOf(e.aR));
  const reachB = Math.max(0, e.len - Math.min(sOf(e.bL), sOf(e.bR)));
  return { reachA, reachB };
}

function clampToJambs(e, s0, s1, o, diagnostics) {
  const { reachA, reachB } = mitreReach(e);
  const lo = reachA + MIN_JAMB;
  const hi = e.len - reachB - MIN_JAMB;
  if (hi - lo < 6) {
    diagnostics.push({ level: 'error', code: 'opening-no-room', key: o.key,
      msg: `${o.kind} ${o.key} is on a wall run only ${(hi - lo).toFixed(1)}" wide between its corners — move it` });
    return null;
  }
  let a = s0;
  let b = s1;
  const width = b - a;
  if (a < lo) { a = lo; b = Math.min(hi, a + width); }
  if (b > hi) { b = hi; a = Math.max(lo, b - width); }
  if (Math.abs(a - s0) > 0.5 || Math.abs(b - s1) > 0.5) {
    diagnostics.push({ level: 'warn', code: 'opening-near-corner', key: o.key,
      msg: `${o.kind} ${o.key} came within ${MIN_JAMB}" of a wall corner and was slid ` +
           `${Math.max(Math.abs(a - s0), Math.abs(b - s1)).toFixed(1)}" clear — fix it in the plan data` });
  }
  if (b - a < 6) return null;
  return { s0: a, s1: b };
}

/**
 * Attach every opening to the edge it cuts.  Returns the openings decorated
 * with { edge, s0, s1 } in edge-local inches, plus diagnostics for any that
 * match no wall or that straddle a junction.
 */
export function placeOpenings(openings, edges) {
  const diagnostics = [];
  const placed = [];

  for (const o of openings) {
    const mid = v((o.a.x + o.b.x) / 2, (o.a.y + o.b.y) / 2);
    const oLen = Math.hypot(o.b.x - o.a.x, o.b.y - o.a.y);
    const oDir = norm(sub(o.b, o.a));

    let hits = [];
    for (const e of edges) {
      // must be roughly parallel
      if (Math.abs(cross(oDir, e.dir)) > 0.08) continue;
      const seg = { a: e.a, b: e.b };
      if (perpDist(seg, mid) > e.t / 2 + TOL) continue;
      let s0 = paramOn(seg, o.a) * e.len;
      let s1 = paramOn(seg, o.b) * e.len;
      if (s0 > s1) { const tmp = s0; s0 = s1; s1 = tmp; }
      const lo = Math.max(0, s0);
      const hi = Math.min(e.len, s1);
      if (hi - lo < 1) continue;
      hits.push({ e, s0: lo, s1: hi, full: hi - lo });
    }

    if (!hits.length) {
      diagnostics.push({ level: 'error', code: 'orphan-opening', key: o.key,
        msg: `${o.kind} ${o.key} at (${Math.round(mid.x)}, ${Math.round(mid.y)}) sits on no wall` });
      continue;
    }

    const covered = hits.reduce((s, h) => s + h.full, 0);
    if (covered < oLen - 2 && hits.length === 1) {
      diagnostics.push({ level: 'warn', code: 'opening-overruns', key: o.key,
        msg: `${o.kind} ${o.key} is ${oLen.toFixed(0)}" wide but only ${covered.toFixed(0)}" of it lands on a wall` });
    }
    if (hits.length > 1) {
      diagnostics.push({ level: 'info', code: 'opening-straddles', key: o.key,
        msg: `${o.kind} ${o.key} spans ${hits.length} wall runs — check it is not crossing a corner` });
    }

    // widest hit owns the leaf/frame; the others just get cut out
    hits.sort((p, q) => q.full - p.full);
    hits.forEach((h, i) => {
      const c = clampToJambs(h.e, h.s0, h.s1, o, diagnostics);
      if (c) placed.push({ ...o, edge: h.e, s0: c.s0, s1: c.s1, primary: i === 0 });
    });
  }

  return { placed, diagnostics };
}

/* ============================================================================
   BUILD: edge + its openings -> extrudable polygons
   ========================================================================== */

/**
 * Point on one side of an edge at distance `s` from its start.  Within a few
 * hundredths of an end the mitred corner is used; elsewhere the cut is square.
 */
function sidePoint(e, side, s) {
  const L = side === 'L' ? e.aL : e.aR;
  const R = side === 'L' ? e.bL : e.bR;
  if (s <= 0.02) return L;
  if (s >= e.len - 0.02) return R;
  const off = side === 'L' ? e.t / 2 : -e.t / 2;
  return add(add(e.a, mul(e.dir, s)), mul(e.nL, off));
}

/** Quad footprint of the span [s0, s1] of an edge, wound CCW-ish. */
export function spanPoly(e, s0, s1) {
  return [
    sidePoint(e, 'R', s0),
    sidePoint(e, 'R', s1),
    sidePoint(e, 'L', s1),
    sidePoint(e, 'L', s0)
  ];
}

/**
 * Every solid piece of one edge once its openings are subtracted.
 * piece = { poly, z0, z1, kind, s0, s1, edge }
 *   kind: 'wall' (opaque) | 'glass'
 */
export function edgePieces(edge, openings, fullHeight) {
  // a wall may be shorter than the storey (see `h` in floors.js)
  const wallHeight = edge.h ? Math.min(edge.h, fullHeight) : fullHeight;
  const ops = openings
    .filter((o) => o.edge === edge)
    .map((o) => ({
      s0: Math.max(0, o.s0),
      s1: Math.min(edge.len, o.s1),
      sill: Math.min(o.sill, wallHeight),
      head: Math.min(o.head, wallHeight),
      kind: o.kind
    }))
    .filter((o) => o.s1 - o.s0 > 0.5)
    .sort((p, q) => p.s0 - q.s0);

  const out = [];
  const push = (s0, s1, z0, z1, kind) => {
    if (s1 - s0 < 0.4 || z1 - z0 < 0.4) return;
    out.push({ poly: spanPoly(edge, s0, s1), z0, z1, kind, s0, s1, edge });
  };

  let cursor = 0;
  for (const o of ops) {
    const s0 = Math.max(cursor, o.s0);
    if (s0 > cursor + 0.4) push(cursor, s0, 0, wallHeight, 'wall');
    if (o.s1 <= cursor) continue;

    if (o.sill > 0.4) push(s0, o.s1, 0, o.sill, 'wall');
    if (o.kind === 'window' || o.kind === 'slider') {
      push(s0, o.s1, o.sill, o.head, 'glass');
    }
    if (wallHeight > o.head) push(s0, o.s1, o.head, wallHeight, 'wall');
    cursor = Math.max(cursor, o.s1);
  }
  if (cursor < edge.len - 0.4) push(cursor, edge.len, 0, wallHeight, 'wall');

  return out;
}

/* ============================================================================
   COLLISION — axis-aligned boxes for the walkthrough
   ========================================================================== */

export function pieceColliders(pieces, headClear = 70) {
  const out = [];
  for (const p of pieces) {
    if (p.kind !== 'wall' || p.z0 >= headClear) continue;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const q of p.poly) {
      x1 = Math.min(x1, q.x); x2 = Math.max(x2, q.x);
      y1 = Math.min(y1, q.y); y2 = Math.max(y2, q.y);
    }
    out.push({ x1, y1, x2, y2 });
  }
  return out;
}

/* ============================================================================
   DOOR SWING
   ----------------------------------------------------------------------------
   Every door used to be hung on its lower jamb and swung the same way relative
   to its wall, so half of them opened into a wall or out into a corridor.  A
   door's swing is not arbitrary, it follows two rules any architect applies:

     * it opens INTO the room being entered, not into the circulation space,
     * it is hinged on the jamb nearer a corner, so the open leaf folds back
       against a wall instead of standing in the middle of the doorway.

   Both are derivable from the plan, so derive them — and let the data override
   with { hinge, swing } where the drawing says otherwise.
   ========================================================================== */

const CIRCULATION = /corridor|lobby|foyer|landing|passage|stair|entry|terrace|balcony|lawn|drive|parking|deck|setback|verandah|cut-?out/i;

function roomAtPoint(floor, x, y) {
  let best = null;
  for (const r of floor.rooms || []) {
    const [rx, ry, rw, rd] = r.r;
    if (x < rx || x > rx + rw || y < ry || y > ry + rd) continue;
    const area = rw * rd;
    if (!best || area < best.area) best = { room: r, area };
  }
  return best;
}

function resolveSwings(openings, floor) {
  /* Work out which side of every opening is INSIDE, and what room is there.
     Doors use it to decide their swing; windows use it to know which face to
     hang a curtain on, and what kind — a bedroom gets curtains, a WC gets a
     blind. */
  for (const o of openings) {
    const e0 = o.edge;
    const sMid = (o.s0 + o.s1) / 2;
    const mx = e0.a.x + e0.dir.x * sMid;
    const my = e0.a.y + e0.dir.y * sMid;
    const reach0 = e0.t / 2 + 16;
    const plusRoom = roomAtPoint(floor, mx + e0.nL.x * reach0, my + e0.nL.y * reach0);
    const minusRoom = roomAtPoint(floor, mx - e0.nL.x * reach0, my - e0.nL.y * reach0);
    const rank = (hit) => (!hit ? -1 : hit.room.outdoor ? 0 : 1);
    o.inside = rank(plusRoom) >= rank(minusRoom) ? 1 : -1;
    o.insideRoom = (o.inside > 0 ? plusRoom : minusRoom)?.room?.n || null;
    o.insideWet = !!(o.inside > 0 ? plusRoom : minusRoom)?.room?.wet;

    if (o.leaf !== 'swing' && o.leaf !== 'double') continue;
    const e = o.edge;

    if (!o.explicitSwing) {
      const plus = plusRoom;
      const minus = minusRoom;
      const score = (hit) => {
        if (!hit) return -1;
        if (hit.room.outdoor) return 0;
        if (CIRCULATION.test(hit.room.n)) return 1;
        return 2 + 1 / (1 + hit.area / 10000);   // prefer the smaller private room
      };
      const sp = score(plus);
      const sm = score(minus);
      if (sp !== sm) o.swing = sp > sm ? 1 : -1;
    }

    if (!o.explicitHinge) {
      // hinge on whichever jamb is nearer the end of the wall run
      o.hinge = o.s0 <= e.len - o.s1 ? 'a' : 'b';
    }
  }
}

/* ============================================================================
   ONE CALL PER FLOOR
   ========================================================================== */

/* Keyed on the floor OBJECT, not its id: with enhancements switched on there
   are several distinct "first floors" alive at once, and an id-keyed cache
   would hand the wrong geometry back for whichever was built second. */
let cache = new WeakMap();

/** Solve a floor once and memoise on (floor object, wall height). */
export function buildFloor(floor, wallHeight) {
  let perFloor = cache.get(floor);
  if (!perFloor) { perFloor = new Map(); cache.set(floor, perFloor); }
  const key = wallHeight;
  const hit = perFloor.get(key);
  if (hit) return hit;

  const solved = solveWalls(floor.walls);
  const openings = normalizeOpenings(floor);
  const { placed, diagnostics } = placeOpenings(openings, solved.edges);

  resolveSwings(placed, floor);

  const pieces = [];
  for (const e of solved.edges) pieces.push(...edgePieces(e, placed, wallHeight));
  pieces.push(...capPieces(solved.nodes, wallHeight));

  const result = {
    edges: solved.edges,
    nodes: solved.nodes,
    openings: placed,
    pieces,
    colliders: pieceColliders(pieces),
    diagnostics: [...solved.diagnostics, ...diagnostics]
  };
  perFloor.set(key, result);
  return result;
}

/** A WeakMap cannot be cleared; drop the whole thing instead. */
export function clearWallCache() { cache = new WeakMap(); }
