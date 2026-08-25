/* ============================================================================
   layout.js — resolves ANCHORED furniture into absolute placements.
   ----------------------------------------------------------------------------
   WHY

   Furniture used to be written as absolute plan coordinates.  Every time a wall
   moved — and this model's walls have moved a lot — every piece in that room
   silently became wrong: floating an inch off the wall, half inside it, or
   standing in a doorway.  There was no way to tell by reading the data whether
   a number was still right.

   So the data now says what the designer actually means:

       { t: 'bed', wall: 'N', along: 0.5 }        back to the north wall, centred
       { t: 'wardrobe', wall: 'E', along: 0.25 }  against the east wall, upper quarter
       { t: 'coffee', center: true }              middle of the room

   and this module turns that into x / y / rot against the room's real rectangle.
   Move a wall and the furniture moves with it.

   ROTATION CONVENTION (matches FurnitureModels + FurnitureLayer):
       rot 0   back to NORTH (-y), faces +y
       rot 90  back to EAST  (+x), faces -x
       rot 180 back to SOUTH (+y), faces -y
       rot 270 back to WEST  (-x), faces +x
   ========================================================================== */
import { CATALOG, footprint } from '../data/furniture.js';
import { slabPoly } from './geometry.js';
import { LEVELS } from '../data/floors.js';

const BACK_ROT = { N: 0, E: 90, S: 180, W: 270 };

/** Room rectangle by name, for one floor. */
export function roomRect(floor, name) {
  const r = (floor.rooms || []).find((q) => q.n === name);
  return r ? { x: r.r[0], y: r.r[1], w: r.r[2], d: r.r[3] } : null;
}

const clamp = (v, lo, hi) => (hi < lo ? lo : Math.max(lo, Math.min(hi, v)));

/**
 * Resolve one anchored spec against a room.
 * @returns {{type,floor,x,y,rot,w,d,h}|null}
 */
export function resolveSpec(spec, floor) {
  const cat = CATALOG[spec.t] || CATALOG.block;
  const bw = spec.w ?? cat.w;
  const bd = spec.d ?? cat.d;

  const rect = spec.room ? roomRect(floor, spec.room) : null;
  if (!rect) return null;

  // explicit rotation wins; otherwise it follows the wall the piece backs onto
  const rot = spec.rot ?? (spec.wall ? BACK_ROT[spec.wall] : 0);
  const turned = rot % 180 !== 0;
  const fw = turned ? bd : bw;      // footprint width  (along x)
  const fd = turned ? bw : bd;      // footprint depth  (along y)

  const gap = spec.gap ?? 0;
  let x;
  let y;

  if (spec.center) {
    x = rect.x + (rect.w - fw) / 2;
    y = rect.y + (rect.d - fd) / 2;
  } else if (spec.corner) {
    const c = spec.corner.toUpperCase();
    x = c.includes('W') ? rect.x + gap : rect.x + rect.w - gap - fw;
    y = c.includes('N') ? rect.y + gap : rect.y + rect.d - gap - fd;
  } else if (spec.wall) {
    const along = spec.along ?? 0.5;
    if (spec.wall === 'N' || spec.wall === 'S') {
      x = clamp(rect.x + along * rect.w - fw / 2, rect.x, rect.x + rect.w - fw);
      y = spec.wall === 'N' ? rect.y + gap : rect.y + rect.d - gap - fd;
    } else {
      y = clamp(rect.y + along * rect.d - fd / 2, rect.y, rect.y + rect.d - fd);
      x = spec.wall === 'W' ? rect.x + gap : rect.x + rect.w - gap - fw;
    }
  } else {
    // free placement inside the room, as fractions
    x = rect.x + (spec.fx ?? 0.5) * rect.w - fw / 2;
    y = rect.y + (spec.fy ?? 0.5) * rect.d - fd / 2;
  }

  const [ox, oy] = spec.offset || [0, 0];
  return {
    id: spec.id,
    type: spec.t,
    floor: spec.floor,
    room: spec.room,
    x: Math.round((x + ox) * 4) / 4,
    y: Math.round((y + oy) * 4) / 4,
    rot,
    w: bw,
    d: bd,
    ...(spec.h ? { h: spec.h } : {}),
    ...(spec.underStair ? { underStair: true } : {})
  };
}

/** Resolve a whole layout against a set of floors. */
export function resolveLayout(specs, floors) {
  const out = [];
  const missing = [];
  specs.forEach((spec, i) => {
    const floor = floors[spec.floor];
    const item = floor ? resolveSpec(spec, floor) : null;
    if (!item) { missing.push(`${spec.floor}/${spec.room}: ${spec.t}`); return; }
    out.push({ ...item, id: item.id ?? `p${i}` });
  });
  if (missing.length && typeof console !== 'undefined') {
    console.warn('[layout] pieces whose room was not found:\n  ' + missing.join('\n  '));
  }
  return out;
}

/* ============================================================================
   VALIDATION — the four ways a placement goes wrong
   ========================================================================== */

const overlaps = (a, b, pad = 0) =>
  a.x1 < b.x2 - pad && a.x2 > b.x1 + pad && a.y1 < b.y2 - pad && a.y2 > b.y1 + pad;

/**
 * The floor area a door needs kept clear: the opening plus its swing.
 * By default the swing is assumed on BOTH sides, because the leaf could be
 * hung either way.  A door may declare `{ swing: 1 | -1 }` in its options to
 * say which side it actually opens toward — needed for small rooms like the
 * terrace WC, where a door opening inward would fill the room and nothing
 * could ever be placed in it.
 */
function doorZones(floor) {
  const zones = [];
  for (const d of floor.doors || []) {
    const opt = d.length > 4 && typeof d[4] === 'object' ? d[4] : {};
    const horiz = Math.abs(d[3] - d[1]) < Math.abs(d[2] - d[0]);
    const a0 = horiz ? Math.min(d[0], d[2]) : Math.min(d[1], d[3]);
    const a1 = horiz ? Math.max(d[0], d[2]) : Math.max(d[1], d[3]);
    const c = horiz ? d[1] : d[0];
    const reach = a1 - a0;                       // a leaf sweeps its own width
    // for a wall running +x the left normal is +y, so swing +1 is the +y side
    const lo = opt.swing === 1 ? 4 : reach;
    const hi = opt.swing === -1 ? 4 : reach;
    const label = horiz
      ? `door at (${Math.round((a0 + a1) / 2)}, ${Math.round(c)})`
      : `door at (${Math.round(c)}, ${Math.round((a0 + a1) / 2)})`;
    zones.push(horiz
      ? { x1: a0 - 3, y1: c - lo, x2: a1 + 3, y2: c + hi, label }
      : { x1: c - lo, y1: a0 - 3, x2: c + hi, y2: a1 + 3, label });
  }
  return zones;
}

/**
 * Stair footprints that matter ON THIS STOREY.
 * A stair passes through the whole double-height void, so its plan footprint
 * overlaps rooms on both floors — but the bottom flight is at ankle height on
 * the ground floor and 11 feet below the first.  Only the part of a stair near
 * this floor's own level can actually obstruct anything standing on it.
 */
function stairZones(stairs, floorId, levels) {
  const out = [];
  const NEAR = 42;                     // inches above/below the floor that count
  for (const st of stairs) {
    if (st.from !== floorId && st.to !== floorId) continue;
    const rel = (levels[floorId] ?? 0) - (levels[st.from] ?? 0);
    const near = (h1, h2) => Math.min(h1, h2) <= rel + NEAR && Math.max(h1, h2) >= rel - NEAR;
    for (const f of st.flights) {
      if (!near(f.h1, f.h2)) continue;
      out.push({ x1: f.x1, y1: f.y1, x2: f.x2, y2: f.y2, label: `${st.from}->${st.to} stair` });
    }
    for (const l of st.landings || []) {
      if (!near(l.h, l.h)) continue;
      out.push({ x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2, label: `${st.from}->${st.to} landing` });
    }
  }
  return out;
}

/** Is every corner of this footprint over a slab on this floor? */
function onSlab(floor, fp) {
  const pts = [
    [fp.x1 + 1, fp.y1 + 1], [fp.x2 - 1, fp.y1 + 1],
    [fp.x1 + 1, fp.y2 - 1], [fp.x2 - 1, fp.y2 - 1],
    [(fp.x1 + fp.x2) / 2, (fp.y1 + fp.y2) / 2]
  ];
  const polys = (floor.slabs || []).map(slabPoly);
  return pts.every(([x, y]) => polys.some((poly) => pointInPoly(poly, x, y)));
}

function pointInPoly(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

/**
 * @returns {string[]} human-readable problems, empty when the layout is sound.
 */
export function validateLayout(items, floors, stairs) {
  const issues = [];
  const byFloor = {};
  for (const it of items) (byFloor[it.floor] ||= []).push(it);

  for (const [id, list] of Object.entries(byFloor)) {
    const floor = floors[id];
    if (!floor) continue;
    const doors = doorZones(floor);
    const stairsZ = stairZones(stairs, id, LEVELS);

    list.forEach((it, i) => {
      const fp = footprint(it);
      const where = `${id} ${it.room || '?'} ${it.type}`;

      // 1. inside its own room
      if (it.room) {
        const r = roomRect(floor, it.room);
        if (r) {
          const slack = 1.5;
          if (fp.x1 < r.x - slack || fp.y1 < r.y - slack ||
              fp.x2 > r.x + r.w + slack || fp.y2 > r.y + r.d + slack) {
            issues.push(`${where}: sticks out of the room ` +
              `(piece ${Math.round(fp.x1)},${Math.round(fp.y1)}–${Math.round(fp.x2)},${Math.round(fp.y2)} ` +
              `vs room ${Math.round(r.x)},${Math.round(r.y)}–${Math.round(r.x + r.w)},${Math.round(r.y + r.d)})`);
          }
        }
      }

      // 2. standing in a doorway
      for (const z of doors) {
        if (it.type === 'rug') continue;                 // a rug under a door is fine
        if (overlaps(fp, z, 1)) issues.push(`${where}: blocks the ${z.label}`);
      }

      // 3. standing on the stairs.  `underStair` exempts a piece that is meant
      //    to live in the open space beneath a FLOATING flight — the planted
      //    bed under the lounge stair is the point of that stair.
      if (!it.underStair) {
        for (const z of stairsZ) {
          if (overlaps(fp, z, 1)) issues.push(`${where}: sits on the ${z.label}`);
        }
      }

      // 4. standing on nothing.  A room rectangle can reach past the slab —
      //    the open terrace's rect covers ground that has no floor under it —
      //    so "inside its room" is not the same as "on the floor".
      if (!onSlab(floor, fp)) {
        issues.push(`${where}: is standing off the slab ` +
          `(centre ${Math.round((fp.x1 + fp.x2) / 2)}, ${Math.round((fp.y1 + fp.y2) / 2)})`);
      }

      // 5. into another piece
      for (let j = i + 1; j < list.length; j++) {
        const other = list[j];
        if (it.type === 'rug' || other.type === 'rug') continue;   // things stand ON rugs
        const ofp = footprint(other);
        if (overlaps(fp, ofp, 2)) {
          issues.push(`${where} overlaps ${other.room || '?'} ${other.type}`);
        }
      }
    });
  }
  return issues;
}
