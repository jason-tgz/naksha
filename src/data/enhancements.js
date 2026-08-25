/* ============================================================================
   enhancements.js — PROPOSED CHANGES to the house, each independently
   switchable on or off.
   ----------------------------------------------------------------------------
   These are not bug fixes and they are not what the architect drew.  They are
   ideas we want to see built before deciding whether to ask for them: "what if
   the yoga hall reached the lift", "what if you could get to the terrace
   without walking through somebody's room".

   HOW IT WORKS
   An enhancement is a PATCH over the plan data.  It never edits floors.js; it
   receives a deep copy and returns it changed.  That means:
     * the drawn design stays the single source of truth,
     * any combination of enhancements can be switched on together,
     * turning one off restores exactly what the architect drew,
     * adding the next idea is one entry in this file and nothing else.

   Each entry:
     id      stable key, also what gets stored in the URL and localStorage
     name    the label in the panel
     floor   which storey it affects (for the badge)
     summary one line: what changes
     why     one line: what problem it solves
     apply(model)   mutate and return { floors, stairs, site, lift }
   ========================================================================== */

/** Remove walls matching a predicate, and report how many went. */
function dropWalls(floor, pred) {
  const before = floor.walls.length;
  floor.walls = floor.walls.filter((w) => !pred(w));
  return before - floor.walls.length;
}

const near = (a, b, tol = 1.5) => Math.abs(a - b) < tol;

/** Does this wall run between these two points (either direction)? */
function isWall(w, x1, y1, x2, y2) {
  return (near(w[0], x1) && near(w[1], y1) && near(w[2], x2) && near(w[3], y2)) ||
         (near(w[0], x2) && near(w[1], y2) && near(w[2], x1) && near(w[3], y1));
}

export const ENHANCEMENTS = [
  /* ---------------------------------------------------------------------- */
  {
    id: 'yoga-to-lift',
    name: 'Yoga hall reaches the lift',
    floor: 'T',
    summary: 'Extends the yoga hall east to enclose the lift core, and runs the lift up to the terrace so you step straight out of it into the hall.',
    why: 'As drawn the lift stops at the first floor, so the terrace is a stair-only trip — awkward for anyone carrying mats, and for the people the lift was put in for.',
    apply(m) {
      const T = m.floors.T;

      // the hall's east wall moves from grid x=364 out past the lift shaft
      const EAST = 521;
      dropWalls(T, (w) => isWall(w, 364, 159.25, 364, 372.75));
      T.walls.push([EAST, 159.25, EAST, 372.75, 9]);

      // north and south walls stretch to meet it.  The north wall is the one
      // shared with the servants' block, so it just runs on further east.
      for (const w of T.walls) {
        if (isWall(w, 75, 159.25, 364, 159.25)) w[2] = EAST;
        if (isWall(w, 147, 372.75, 364, 372.75)) w[2] = EAST;
      }

      // the slider that used to open east onto the terrace moves to the new wall
      T.sliders = (T.sliders || []).map((s) =>
        near(s[0], 364) && near(s[2], 364) ? [EAST, 210, EAST, 330] : s
      );

      // No lift door is needed: the shaft now stands INSIDE the hall, so the
      // car opens straight onto the yoga floor.

      /* The old terrace-edge railing now stands INSIDE the enlarged hall.
         Drop the runs that fall within the new footprint and push the terrace
         boundary out to the hall's new east wall. */
      T.rails = (T.rails || [])
        .filter((r) => {
          const inHall = (x, y) => x > 140 && x < EAST + 6 && y > 160 && y < 378;
          return !(inHall(r[0], r[1]) && inHall(r[2], r[3]));
        })
        .map((r) => {
          // the north-south terrace edge moves from x=514.75 out to the new wall
          if (near(r[0], 514.75) && near(r[2], 514.75)) return [EAST, Math.max(r[1], 372.75), EAST, r[3]];
          if (near(r[1], 375) && near(r[3], 375)) return [r[0], 375, Math.max(r[2], EAST), 375];
          return r;
        });

      // the hall grows; the open terrace starts further east
      for (const r of T.rooms) {
        if (r.n === 'Yoga Hall') { r.r = [151.5, 163.75, EAST - 155.5, 204.5]; r.d = '30\'-5" × 17\'-1"'; }
        if (r.n === 'Open Terrace') { r.r = [EAST + 4.5, 4.5, 849 - EAST - 4.5, 455]; }
      }
      T.roofs = (T.roofs || []).map((rf) =>
        near(rf[0], 142.5) ? [142.5, 154.75, EAST + 4.5, 377.25] : rf
      );

      // the shaft itself now serves the terrace
      m.lift.topLevel = 'T';
      m.lift.servesTerrace = true;
      return m;
    }
  },

  /* ---------------------------------------------------------------------- */
  {
    id: 'terrace-direct',
    name: 'Direct terrace access',
    floor: 'T',
    summary: 'Squares off the west side — the rear balcony and the terrace above it run straight down to row A instead of stopping short — and moves the terrace WC up under the servants\' block, so the walk from the service stair to the open terrace never enters a room. The yoga hall is not touched.',
    why: 'Every route onto the terrace currently goes through somebody else\'s room — the servants\' quarters or the yoga hall. Anyone using the terrace has to interrupt whoever is in there.',
    apply(m) {
      const T = m.floors.T;

      /* THE MOVE IS ON THE WEST SIDE, NOT THE HALL.
         As drawn, the west edge steps in at y=311: the rear balcony below and
         the terrace above both stop there, so the walk from the stair runs out
         of floor.  Straighten that edge — carry both down to row A (y=390.5)
         — and the whole west strip becomes a 5'-11" walkway.  Nothing is taken
         from the yoga hall.

         The terrace WC still sat across the middle of that strip, so it moves
         up under the servants' block where it blocks nothing. */

      const F = m.floors.F;

      // 1. straighten the west edge: rear balcony and the terrace above it
      for (const sl of F.slabs) {
        const r = Array.isArray(sl) ? sl : sl.r;
        if (r && r[0] === 0 && r[1] === 0 && r[3] === 311) r[3] = 390.5;
      }
      F.rails = (F.rails || []).map((r) =>
        (r[0] === 0 && r[2] === 0 && r[3] === 311) ? [0, 0, 0, 390.5] : r
      ).filter((r) => !(r[1] === 311 && r[3] === 311));
      F.rails.push([0, 390.5, 75, 390.5]);
      for (const r of F.rooms) {
        if (r.n === 'Rear Balcony') { r.r = [0, 0, 75, 390.5]; r.d = 'planters, full depth'; }
      }

      T.slabs.push([4, 311, 75, 390.5, 'terr']);
      T.rails = (T.rails || [])
        .map((r) => (near(r[0], 4) && near(r[2], 4) ? [4, 85, 4, 390.5] : r))
        .filter((r) => !(near(r[0], 75) && near(r[2], 75) && r[1] > 300));
      for (const r of T.rooms) {
        if (r.n === 'Terrace Balcony') r.r = [4, 85, 71, 305];
      }

      // 2. relocate the WC to the head of the west strip
      dropWalls(T, (w) =>
        isWall(w, 75, 332.75, 147, 332.75) ||
        isWall(w, 75, 372.75, 147, 372.75) ||
        isWall(w, 75, 332.75, 75, 372.75));
      T.walls.push(
        [75, 163.75, 147, 163.75, 4.5],
        [75, 203.75, 147, 203.75, 4.5],
        [75, 163.75, 75, 203.75, 4.5]
      );
      T.doors = (T.doors || []).map((d) =>
        near(d[1], 332.75) && near(d[3], 332.75) ? [86, 203.75, 118, 203.75] : d
      );
      for (const r of T.rooms) {
        if (r.n === 'Terrace Toilet') r.r = [77.25, 166, 67.5, 35.5];
      }

      /* The yoga hall is deliberately NOT touched.  Note the one pinch that
         remains: between the hall's south face (y=372.75) and the terrace edge
         (y=390.5) the walk narrows to 17¾".  Widening it means either taking
         depth off the hall or carrying the first floor further south — a
         decision for the client, not something to assume. */
      T.rooms.push({
        n: 'Terrace Walk', d: 'stair → terrace, no room crossed',
        r: [8, 208, 64, 178], outdoor: true
      });
      return m;
    }
  }
];

export const ENHANCEMENT_IDS = ENHANCEMENTS.map((e) => e.id);

/** Default state: everything off, i.e. exactly what the architect drew. */
export const DEFAULT_ENHANCEMENTS = Object.fromEntries(ENHANCEMENT_IDS.map((id) => [id, false]));
