/* ============================================================================
   validateEnclosure.js — does each room's rectangle actually match the walls
   that enclose it?
   ----------------------------------------------------------------------------
   validateSchedule.js proves a room's RECTANGLE matches the architect's figure.
   That is not enough: if the rectangle does not line up with the real walls,
   the label says 13'-0" over a space that is not 13'-0".  This walks each
   room edge and looks for a wall (or a railing, or the slab edge) along it.
   Console only; never throws.
   ========================================================================== */
import { FLOORS, FLOOR_ORDER } from '../data/floors.js';
import { formatLength } from './units.js';

const TOL = 7;        // inches an edge may sit off a wall centre line
const COVERAGE = 0.6; // fraction of the edge that must be backed by wall

/** Every wall-like line on a floor, as {horiz, c, a0, a1}. */
function linesFor(floor) {
  const out = [];
  const add = (w) => {
    const horiz = Math.abs(w[3] - w[1]) < Math.abs(w[2] - w[0]);
    out.push({
      horiz,
      c: horiz ? w[1] : w[0],
      a0: horiz ? Math.min(w[0], w[2]) : Math.min(w[1], w[3]),
      a1: horiz ? Math.max(w[0], w[2]) : Math.max(w[1], w[3])
    });
  };
  for (const w of floor.walls || []) add(w);
  for (const r of floor.rails || []) add(r);
  // slab boundaries count as an edge you can stand at
  for (const s of floor.slabs || []) {
    add([s[0], s[1], s[2], s[1]]);
    add([s[0], s[3], s[2], s[3]]);
    add([s[0], s[1], s[0], s[3]]);
    add([s[2], s[1], s[2], s[3]]);
  }
  return out;
}

/** How much of [b0,b1] on line c is covered by a matching wall? */
function coverage(lines, horiz, c, b0, b1) {
  const spans = lines
    .filter((l) => l.horiz === horiz && Math.abs(l.c - c) <= TOL)
    .map((l) => [Math.max(l.a0, b0), Math.min(l.a1, b1)])
    .filter(([s, e]) => e > s)
    .sort((p, q) => p[0] - q[0]);
  let covered = 0;
  let cursor = -Infinity;
  for (const [s, e] of spans) {
    const start = Math.max(s, cursor);
    if (e > start) { covered += e - start; cursor = e; }
  }
  return (b1 - b0) > 0 ? covered / (b1 - b0) : 1;
}

export function validateEnclosure(log = console.warn) {
  const rows = [];

  for (const id of FLOOR_ORDER) {
    const floor = FLOORS[id];
    const lines = linesFor(floor);

    for (const room of floor.rooms || []) {
      if (room.outdoor) continue;
      const [x, y, w, d] = room.r;
      const edges = [
        ['north', true,  y,     x, x + w],
        ['south', true,  y + d, x, x + w],
        ['west',  false, x,     y, y + d],
        ['east',  false, x + w, y, y + d]
      ];
      const open = [];
      for (const [name, horiz, c, b0, b1] of edges) {
        const cov = coverage(lines, horiz, c, b0, b1);
        if (cov < COVERAGE) open.push(`${name} ${Math.round(cov * 100)}%`);
      }
      if (open.length) {
        rows.push(
          `  ${id}  ${room.n} (${formatLength(w)} x ${formatLength(d)}) — ` +
          `no wall along: ${open.join(', ')}`
        );
      }
    }
  }

  if (rows.length) {
    log(`[enclosure] ${rows.length} room(s) whose rectangle does not match the walls:\n` + rows.join('\n'));
  } else {
    log('[enclosure] every room rectangle is backed by real walls.');
  }
  return rows;
}
