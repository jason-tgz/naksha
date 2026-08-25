/* ============================================================================
   furniture.mjs — resolve the anchored room layout and check every piece.

   Reports, per floor:
     * pieces whose room does not exist
     * pieces sticking out of their room
     * pieces standing in a doorway or its swing
     * pieces on a stair
     * pieces overlapping each other
     * rooms with no furniture at all

   Run: node tools/furniture.mjs [--list]
   ========================================================================== */
import { FLOORS, FLOOR_ORDER, STAIRS } from '../src/data/floors.js';
import { ROOM_LAYOUT } from '../src/data/roomLayout.js';
import { resolveLayout, validateLayout } from '../src/lib/layout.js';

const items = resolveLayout(ROOM_LAYOUT, FLOORS);
const issues = validateLayout(items, FLOORS, STAIRS);

const ft = (v) => {
  const f = Math.floor(Math.abs(v) / 12);
  const i = Math.round(Math.abs(v) - f * 12);
  return `${v < 0 ? '-' : ''}${f}'-${i}"`;
};

/* --- coverage: any room left empty? --- */
const placedRooms = new Set(items.map((i) => `${i.floor}|${i.room}`));
const empty = [];
for (const id of FLOOR_ORDER) {
  for (const r of FLOORS[id].rooms || []) {
    if (r.n === 'Lift') continue;
    if (!placedRooms.has(`${id}|${r.n}`)) empty.push(`${id} ${r.n}${r.outdoor ? ' (outdoor)' : ''}`);
  }
}

console.log(`${items.length} pieces resolved across ${placedRooms.size} rooms\n`);

if (process.argv.includes('--list')) {
  for (const id of FLOOR_ORDER) {
    const on = items.filter((i) => i.floor === id);
    if (!on.length) continue;
    console.log(`=== ${FLOORS[id].name} (${on.length}) ===`);
    let room = null;
    for (const it of on) {
      if (it.room !== room) { room = it.room; console.log(`  ${room}`); }
      console.log(`      ${it.type.padEnd(12)} at ${Math.round(it.x)},${Math.round(it.y)} ` +
                  `rot ${it.rot}  ${ft(it.w)} x ${ft(it.d)}`);
    }
    console.log('');
  }
}

if (empty.length) {
  console.log('=== rooms with no furniture ===');
  for (const e of empty) console.log('  ' + e);
  console.log('');
}

if (issues.length) {
  console.log('=== placement problems ===');
  for (const i of issues) console.log('  ' + i);
  console.log(`\n${issues.length} problem(s)`);
} else {
  console.log('all placements clear');
}
process.exitCode = issues.length ? 1 : 0;
