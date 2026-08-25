/* ============================================================================
   validateSchedule.js — reconciles the 3D model against the dimension schedule.
   ----------------------------------------------------------------------------
   roomSchedule.js says how big each room IS (the architect's figures).
   floors.js says where each room SITS (the modelled rectangle).
   This compares the two and reports every disagreement, so a mis-drawn wall is
   caught here rather than in the render.  Console only; it never throws.
   ========================================================================== */
import { FLOORS, FLOOR_ORDER } from '../data/floors.js';
import { SCHEDULE } from '../data/roomSchedule.js';
import { parseSize, formatLength } from './units.js';

/* Inches.  The band has to cover the WALL-THICKNESS CONVENTION: a figure taken
   to structural centrelines is up to half a wall wider on each side than the
   clear-inside rectangle we model, which is 4.5" a side for a 9" wall — so 9"
   total.  Anything beyond that is a real disagreement. */
const TOLERANCE = 9.5;

export function validateSchedule(log = console.warn) {
  const rows = [];

  for (const id of FLOOR_ORDER) {
    const floor = FLOORS[id];
    const sched = SCHEDULE[id];
    if (!sched) continue;

    const modelled = new Map();
    for (const r of floor.rooms || []) modelled.set(r.n, r);

    for (const [name, entry] of Object.entries(sched.rooms)) {
      const room = modelled.get(name);
      if (!room) {
        if (entry.dim) rows.push({ id, name, status: 'MISSING', detail: 'scheduled but not modelled' });
        continue;
      }
      if (!entry.dim) continue;      // undimensioned on the sheet — nothing to check
      if (entry.accepted) {           // client has overridden the figure on purpose
        rows.push({ id, name, status: 'ACCEPTED', detail: entry.accepted });
        continue;
      }
      if (entry.irregular) continue; // figured as an envelope round an irregular shape

      const want = parseSize(entry.dim);
      if (!want) continue;
      const [, , w, d] = room.r;

      // a room may be modelled in either orientation
      const optA = Math.abs(w - want.a) + Math.abs(d - want.b);
      const optB = Math.abs(w - want.b) + Math.abs(d - want.a);
      const flipped = optB < optA;
      const dw = flipped ? w - want.b : w - want.a;
      const dd = flipped ? d - want.a : d - want.b;

      if (Math.abs(dw) > TOLERANCE || Math.abs(dd) > TOLERANCE) {
        rows.push({
          id,
          name,
          status: 'SIZE',
          detail:
            `figured ${entry.dim} -> modelled ${formatLength(w)} x ${formatLength(d)} ` +
            `(off by ${formatLength(dw)} and ${formatLength(dd)})`
        });
      }
    }

    // rooms in the model that the schedule has never heard of
    for (const r of floor.rooms || []) {
      if (!sched.rooms[r.n]) {
        rows.push({ id, name: r.n, status: 'UNSCHEDULED', detail: 'modelled but not in the schedule' });
      }
    }
  }

  if (rows.length) {
    log(
      '[schedule] ' + rows.length + ' room(s) disagree with the figured dimensions:\n' +
        rows.map((r) => `  ${r.id}  ${r.status.padEnd(12)} ${r.name} — ${r.detail}`).join('\n')
    );
  } else {
    log('[schedule] every dimensioned room matches its figure.');
  }
  return rows;
}
