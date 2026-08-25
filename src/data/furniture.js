/* ============================================================================
   furniture.js - the furniture CATALOG and the DEFAULT ARRANGEMENT.
   All inches.  x,y is the north-west corner of the piece's footprint.
   rot is 0 / 90 / 180 / 270 degrees; at 0 a piece "faces" +y (south) and its
   back (headboard, wall side) is at -y (north).
   Rotating by 90 or 270 swaps the footprint's width and depth.
   ========================================================================== */

/** Default size and height of each kind of thing. */
export const CATALOG = {
  bed:        { w: 72,  d: 84,  h: 34, label: 'Bed' },
  bedSingle:  { w: 42,  d: 78,  h: 34, label: 'Single bed' },
  sofa:       { w: 84,  d: 36,  h: 30, label: 'Sofa' },
  sofaL:      { w: 100, d: 88,  h: 30, label: 'L-sofa' },
  armchair:   { w: 32,  d: 32,  h: 30, label: 'Armchair' },
  dining:     { w: 66,  d: 110, h: 30, label: 'Dining set' },
  coffee:     { w: 44,  d: 26,  h: 16, label: 'Coffee table' },
  wardrobe:   { w: 72,  d: 24,  h: 84, label: 'Wardrobe' },
  tv:         { w: 88,  d: 16,  h: 60, label: 'TV unit' },
  bookshelf:  { w: 72,  d: 13,  h: 78, label: 'Bookshelf' },
  desk:       { w: 60,  d: 28,  h: 30, label: 'Desk' },
  dresser:    { w: 42,  d: 20,  h: 52, label: 'Dresser' },
  bench:      { w: 44,  d: 14,  h: 18, label: 'Bench' },
  shoerack:   { w: 60,  d: 14,  h: 30, label: 'Shoe rack' },
  mandir:     { w: 48,  d: 18,  h: 70, label: 'Mandir unit' },
  kitchenRun: { w: 96,  d: 26,  h: 84, label: 'Kitchen run' },
  counter:    { w: 96,  d: 26,  h: 36, label: 'Counter' },
  fridge:     { w: 30,  d: 30,  h: 68, label: 'Fridge' },
  wc:         { w: 22,  d: 30,  h: 30, label: 'WC' },
  basin:      { w: 26,  d: 22,  h: 34, label: 'Basin' },
  shower:     { w: 36,  d: 36,  h: 84, label: 'Shower' },
  rug:        { w: 96,  d: 60,  h: 1,  label: 'Rug' },
  plant:      { w: 22,  d: 22,  h: 48, label: 'Plant' },
  pingpong:   { w: 108, d: 60,  h: 30, label: 'Table tennis' },
  yogamats:   { w: 140, d: 60,  h: 2,  label: 'Yoga mats' },
  garden:     { w: 104, d: 66,  h: 30, label: 'Garden bed' },

  /* --- added for the room-by-room pass ------------------------------------
     Mostly the pieces a room needs to stop looking like a showroom: things to
     put a lamp on, something on the walls, and built-in joinery rather than
     freestanding boxes pushed against a wall. */
  deskRun:    { w: 144, d: 26,  h: 30, label: 'Built-in desk run' },
  sinkRun:    { w: 84,  d: 26,  h: 36, label: 'Sink run' },
  hobRun:     { w: 96,  d: 26,  h: 84, label: 'Hob run' },
  pantry:     { w: 36,  d: 26,  h: 84, label: 'Pantry pull-out' },
  nightstand: { w: 20,  d: 18,  h: 24, label: 'Nightstand' },
  sideTable:  { w: 20,  d: 20,  h: 22, label: 'Side table' },
  sideboard:  { w: 66,  d: 18,  h: 32, label: 'Sideboard' },
  console:    { w: 48,  d: 14,  h: 30, label: 'Console table' },
  floorLamp:  { w: 16,  d: 16,  h: 62, label: 'Floor lamp' },
  art:        { w: 40,  d: 2,   h: 30, label: 'Artwork' },
  mirror:     { w: 30,  d: 2,   h: 54, label: 'Mirror' },
  ottoman:    { w: 26,  d: 26,  h: 17, label: 'Ottoman' },
  beanbag:    { w: 34,  d: 34,  h: 26, label: 'Beanbag' },
  chair:      { w: 19,  d: 20,  h: 33, label: 'Chair' },
  stool:      { w: 15,  d: 15,  h: 26, label: 'Stool' },
  wallShelf:  { w: 48,  d: 10,  h: 44, label: 'Wall shelving' },
  washer:     { w: 27,  d: 26,  h: 34, label: 'Washer' },
  dishSink:   { w: 50,  d: 24,  h: 36, label: 'Dish-wash sink' },
  storageTall:{ w: 60,  d: 20,  h: 84, label: 'Tall storage' },
  lounger:    { w: 26,  d: 70,  h: 16, label: 'Sun lounger' },
  outdoorSet: { w: 54,  d: 54,  h: 29, label: 'Outdoor table' },
  planter:    { w: 22,  d: 22,  h: 20, label: 'Planter' },
  bolsters:   { w: 30,  d: 18,  h: 16, label: 'Bolsters' },

  block:      { w: 36,  d: 36,  h: 36, label: 'Custom block' }
};


/* ============================================================================
   DEFAULT ARRANGEMENT - every piece is anchored to a wall, kept out of door
   swings, and kept off the stair footprints.  Grouped by room so it is easy
   to find and adjust.
   ========================================================================== */
/* Bump this whenever the default layout below changes.  A saved arrangement in
   localStorage completely shadows these defaults, so without a version stamp a
   fix made here is invisible to anyone who has ever dragged a chair — which is
   a very good way to be told "nothing I asked for was fixed" while looking at
   a build where it was. */
export const ARRANGEMENT_VERSION = 8;

/* The arrangement itself now lives in data/roomLayout.js as ANCHORED specs
   and is resolved by lib/layout.js — see data/defaultArrangement.js.
   Absolute coordinates went stale every time a wall moved, with nothing in
   the data to show which numbers had gone wrong. */


/** Footprint of a piece after rotation: {x1,y1,x2,y2}. */
export function footprint(item) {
  const c = CATALOG[item.type] || CATALOG.block;
  const bw = item.w ?? c.w;
  const bd = item.d ?? c.d;
  const turned = item.rot % 180 !== 0;
  const w = turned ? bd : bw;
  const d = turned ? bw : bd;
  return { x1: item.x, y1: item.y, x2: item.x + w, y2: item.y + d, w, d, h: item.h ?? c.h };
}

/* ----------------------------------------------------------------------------
   Placement validation - catches the "furniture standing in a doorway or on
   the stairs" class of bug.  Console warnings only.
   -------------------------------------------------------------------------- */
export function validateArrangement(items, floors, stairs, log = console.warn) {
  const issues = [];
  const overlaps = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

  for (const item of items) {
    const fp = footprint(item);
    const floor = floors[item.floor];
    if (!floor) continue;

    // 1. blocking a door (door rect widened into a swing zone)
    for (const dr of floor.doors || []) {
      const horiz = dr[1] === dr[3];
      const swing = horiz
        ? { x1: Math.min(dr[0], dr[2]), x2: Math.max(dr[0], dr[2]), y1: dr[1] - 34, y2: dr[1] + 34 }
        : { x1: dr[0] - 34, x2: dr[0] + 34, y1: Math.min(dr[1], dr[3]), y2: Math.max(dr[1], dr[3]) };
      if (overlaps(fp, swing) && item.type !== 'rug') {
        issues.push(`${item.floor}: ${item.type} at (${item.x},${item.y}) blocks the door ${JSON.stringify(dr)}`);
      }
    }

    // 2. sitting on a stair flight
    for (const st of stairs) {
      if (st.from !== item.floor && st.to !== item.floor) continue;
      for (const fl of st.flights) {
        if (overlaps(fp, { x1: fl.x1, y1: fl.y1, x2: fl.x2, y2: fl.y2 })) {
          issues.push(`${item.floor}: ${item.type} at (${item.x},${item.y}) sits on a stair flight`);
        }
      }
    }

    // 3. overlapping another piece (rugs and mats may sit under things)
    for (const other of items) {
      if (other === item) continue;
      if (other.floor !== item.floor) continue;
      if (item.type === 'rug' || other.type === 'rug') continue;
      if (item.type === 'yogamats' || other.type === 'yogamats') continue;
      const of = footprint(other);
      if (overlaps(fp, of)) {
        const key = [item.type, other.type].sort().join('/') + `@${item.floor}`;
        if (!issues.some((i) => i.includes(key))) {
          issues.push(`${item.floor}: ${item.type} overlaps ${other.type} (${key})`);
        }
      }
    }
  }

  if (issues.length) log('[furniture.js] placement notes:\n  ' + issues.join('\n  '));
  return issues;
}

