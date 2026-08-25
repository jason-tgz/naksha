/* ============================================================================
   floors.js — THE FLOOR PLAN AS PURE DATA.  No rendering code lives here.
   ----------------------------------------------------------------------------
   EVERYTHING IS IN INCHES.  Display code converts to feet-inches.

   COORDINATE SYSTEM (matches the architect's sheets)
     x  runs along the 80'-3" depth: x=0 is grid line 1 (rear/NW),
        x increases toward grid 8 (front/SE, the gate + lawn side).
     y  runs across the 39'-0½" width: y=0 is row F (NE side),
        y increases toward row A' (SW side, the parking side).
     z  is height above that floor's own level (LEVELS below).

   STRUCTURAL GRID — measured off the sheets, confirmed by the client:
     bays:  6'-3" / 12'-10½" / 10'-9½" / 6'-11½" / 10'-6" / 14'-1½" / 3'-0" / 15'-5½"
     GRID_X = [0, 75, 229.5, 359, 442.5, 568.5, 738, 774, 963]   (lines 1..8 + boundary)
     GRID_Y = [0, 91, 123, 164, 260, 339.5, 390.5, 459.5]        (rows F,E',E,D,C,B,A,A')

   WALL THICKNESS: 9" external, 4½" internal (measured, confirmed).

   HOW TO EDIT A WALL
     Each wall is [x1, y1, x2, y2, thickness].  Walls are axis-aligned; the
     builder decides horizontal/vertical from which delta is larger.
     An opening (door/window/slider) is [x1, y1, x2, y2] lying ON a wall line —
     the builder subtracts it from whatever wall it touches.  So to move a door,
     just change its two x's (or two y's); you never touch the wall array.

   IMPORTANT: keep openings exactly on the wall's centre line, or they will not
   be matched to a wall (tolerance is half the wall thickness + 1").
   ========================================================================== */

export const GRID_X = [0, 75, 229.5, 359, 442.5, 568.5, 738, 774, 963];
export const GRID_Y = [0, 91, 123, 164, 260, 339.5, 390.5, 459.5];
export const GRID_X_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', ''];
export const GRID_Y_LABELS = ['F', "E'", 'E', 'D', 'C', 'B', 'A', "A'"];

/** Finished floor level of each storey, in inches above site datum. */
export const LEVELS = { G: 0, F: 138, T: 276 };

/** Vertical constants (inches). */
export const DIMS = {
  wallHeight: 132,   // 11'-0" clear; floor-to-floor is 11'-6" incl. the 6" slab
  slabThickness: 6,
  sillHeight: 36,    // window sill  (3'-0")
  headHeight: 84,    // door/window head (7'-0")
  sliderHeight: 96,  // full-height sliding doors (8'-0")
  parapetHeight: 42,
  eyeDefault: 66     // 5'-6"
};

/** The lift shaft — 4'-0" x 4'-0", stacked on all three floors. */
export const LIFT = { x1: 444.75, y1: 208.75, x2: 496.25, y2: 261.25 };

/* ============================================================================
   GROUND FLOOR   Lvl +2'-0"   (client-approved layout)
   ========================================================================== */
const GROUND = {
  id: 'G',
  name: 'Ground Floor',
  level: "+2'-0\"",

  walls: [
    // ---- external shell (9") ----
    [4, 0, 741, 0, 9],              // row F / NE face
    [4, 0, 12, 122, 9],             // slanted rear boundary wall (guest-toilet annex)
    [12, 122, 75, 122, 9],          // annex south wall
    [75, 0, 75, 390.5, 9],          // grid 2 — main west wall
    [741, 0, 741, 164, 9],          // living room east wall (slider onto verandah)
    [741, 164, 777.75, 164, 9],     // parents' bay north wall
    [777.75, 164, 777.75, 339.5, 9],// parents' bay east wall (projects 3'-0" to grid 8)
    [441.25, 339.5, 777.75, 339.5, 9], // row B — south face of the parents' block
    [75, 390.5, 356, 390.5, 9],     // row A — south face of the rear block
    [356, 317, 441.25, 317, 9],     // side-entry porch wall

    // ---- internal (4½") ----
    [229.5, 0, 229.5, 168.25, 4.5], // grid 3, north part (guest bedroom / lounge)
    // grid 3, middle: stops early so the kitchen opens to the dining as a wide
    // opening, and it is only COUNTER HEIGHT (the 6th value) — it screens the
    // worktop rather than dividing the two rooms
    [229.5, 168.25, 229.5, 250, 4.5, 40],

    [75, 168.25, 229.5, 168.25, 4.5], // guest bedroom | kitchen
    [75, 313.75, 229.5, 313.75, 4.5], // kitchen | utility
    [199.75, 313.75, 199.75, 390.5, 4.5], // utility | store
    // Foyer partition (3" — shoe rack on its EAST face).  ONE continuous run
    // from the south face, PAST the entrance, stopping level with the end of
    // the kitchen's counter-height wall at y=250.  North of that the dining
    // and the lounge are open to each other.
    [356, 250, 356, 317, 3],
    [356, 317, 356, 390.5, 4.5],      // side entry | dining
    [496.25, 164, 496.25, 265.75, 4.5],    // parents' bedroom west wall, at the lift
    [441.25, 265.75, 441.25, 339.5, 4.5],  // parents' toilet west wall
    [441.25, 265.75, 566.5, 265.75, 4.5],  // parents' toilet north wall
    [566.5, 265.75, 566.5, 339.5, 4.5],    // storage section only
    [441, 0, 441, 85, 4.5],           // mandir west wall (ends with the stair)
    [509.75, 0, 509.75, 85, 4.5],     // mandir east wall (ends with the stair)

    [496.25, 164, 741, 164, 4.5],     // living room | parents' block - runs to the corner
    // (lift shaft: the glass box in Structure.jsx is the enclosure)
  ],

  doors: [
    [75, 80, 75, 116],        // guest toilet
    [229.5, 106, 229.5, 142], // guest bedroom -> lounge
    [75, 340, 75, 372],       // utility -> rear setback (2'-8", opens out)
    // kitchen -> utility, at the WEST end of the wall (per the client's utility
    // sketch).  Centred, it split the south wall and left nowhere for the
    // pantry and fridge to stand.
    [88, 313.75, 124, 313.75],
    
    [496.25, 172, 496.25, 208], // parents' bedroom, beside the lift
    [566.5, 286, 566.5, 322], // parents' toilet, from the bedroom
    [370, 317, 406, 317],     // side entry -> foyer (main door)
  ],

  windows: [
    [748, 164, 770, 164],   // parents' bay window over the storage, onto the verandah
    [75, 190, 75, 255],     // kitchen, over the sink
    [20, 0, 58, 0],         // guest toilet
    [110, 0, 200, 0],       // guest bedroom
    [82, 390.5, 160, 390.5],// utility
    [478, 339.5, 528, 339.5]// ground-floor toilet, facing the driveway
  ],

  sliders: [
    [248, 390.5, 340, 390.5], // dining -> deck
    [741, 16, 741, 152],      // living room -> verandah (full width)
    [777.75, 210, 777.75, 320]// parents' bedroom -> front
  ],

  /** Slab pieces: [x1,y1,x2,y2,surface] or { poly:[[x,y],…], surface }.
      surface: 'in' interior | 'terr' outdoor.
      The annex is a TRAPEZOID — its west edge follows the raking boundary
      wall's outer face, so the slab reaches under the wall instead of
      stopping at x=4 and leaving a gap you could see through from outside. */
  slabs: [
    { poly: [[-0.5, -4.5], [75, -4.5], [75, 126.5], [7.6, 126.5]], surface: 'in' },
    [75, 0, 441, 395, 'in'],
    [441, 0, 745.5, 168, 'in'],
    [441, 168, 782, 344, 'in']
  ],

  /** Rooms: rect [x, y, width, depth]. Used for labels, click-info and areas. */
  rooms: [
    { n: 'Guest Toilet',      d: '9\'-6" × 5\'-10"',  r: [8, 4.5, 63, 113.5], wet: true },
    { n: 'Guest Bedroom',     d: '13\'-9" × 12\'-6"', r: [79.5, 4.5, 146, 160] },
    { n: 'Kitchen',           d: '11\'-6" × 12\'-6"', r: [79.5, 172, 146, 138] },
    { n: 'Utility',           d: '5\'-9" × 10\'-6"',  r: [79.5, 318, 118, 70], wet: true },
    
    { n: 'Dining Area',       d: '16\'-11" × 10\'-0"',r: [233.75, 183, 120, 203] },
    { n: 'Lounge',            d: 'double height',     r: [233.75, 4.5, 203, 176] },
    // bounded by the partition (from y=250) and the porch wall (y=317)
    { n: 'Foyer',             d: '6\'-8" × 5\'-3"',   r: [359, 252, 80, 63] },
    { n: 'Lift',              d: '4\'-0" × 4\'-0"',   r: [447, 211, 47, 47] },
    { n: 'Side Entry',        d: 'porch +2\'-0"',     r: [359, 319, 82, 78], outdoor: true },
    { n: 'Mandir',            d: '5\'-6" × 7\'-7"',   r: [443, 4.5, 65, 78] },
    { n: 'Living Room',       d: '13\'-3" × 18\'-4"', r: [511.5, 4.5, 227, 157] },
    { n: 'Lift Lobby',        d: '',                  r: [443.5, 166, 50.5, 97] },
    { n: "Parents' Entry",    d: '',                  r: [498.5, 168.25, 68, 95] },
    { n: "Parents' Bedroom",  d: '13\'-10" × 16\'-9"',r: [571, 168.25, 203, 169] },
    { n: "Parents' Toilet",   d: '5\'-10" × 9\'-6"',  r: [443.5, 268, 120, 71], wet: true },
    { n: 'Verandah',          d: '4\'-0" wide',       r: [745.5, 0, 45, 163.5], outdoor: true },
    { n: 'Lawn',              d: '',                  r: [790.5, 0, 166.5, 255], outdoor: true },
    { n: 'Drive',             d: "+1'-6\"",           r: [782, 255, 175, 135.5], outdoor: true },
    { n: 'Parking',           d: '3 cars',            r: [441, 344, 516, 115.5], outdoor: true },
    { n: 'Deck',              d: "flush +2'-0\"",     r: [212, 395, 145, 64.5], outdoor: true },
    { n: 'Rear Setback',      d: 'open space',        r: [0, 122, 70.5, 337.5], outdoor: true }
  ],

  /** Ceiling lamp positions [x, y]. */
  lights: [[620, 80], [320, 95], [293, 280], [150, 240], [399, 240], [670, 265], [155, 80], [474, 45]]
};

/* ============================================================================
   FIRST FLOOR   Lvl +13'-6"
   ----------------------------------------------------------------------------
   REBUILT from the marked-up sheet.  Fixes applied over the previous version:
     * the study and the elder son's bedroom now share ONE wall (y=160) with the
       book-storage unit on the study face and the tv unit on the bedroom face —
       previously there were two parallel walls with dead space between them.
     * the elder son's suite reads bedroom -> DRESS -> toilet.  There is NO
       direct bedroom-to-toilet door.
     * the master closet is an enclosed WALK-IN (its own four walls) instead of
       two loose wardrobe blocks standing in the bedroom.
     * the master toilet is an ensuite entered from the bedroom's west wall.

   NOTE FOR THE CLIENT — the one dimension I could not reconcile:
   the marked master bedroom 15'-10" × 13'-0" and the marked closet 9'-1" × 7'-9"
   do not both fit between the closet's west wall and the front line, given the
   A'-step position you measured (x 513 -> 779).  I have modelled the master as an
   L wrapping the walk-in, which matches the drawing's shape.  If the closet
   should instead be narrower, change CLOSET_EAST below and the master grows.
   ========================================================================== */

/* MEASURED off sheet 2 by `tools/detect.html`, which thresholds the drawing and
   reports every long dark run.  Calibration (verified against every grid line
   to within 4px):   x_px = 427.5 + 3.873 * x_in     y_px = 742 + 3.873 * y_in
   Grid check: 2→718px, 3→1317, 4→1817, 5→2144, 6→2630, 7→3287, 8→3425.
   Row check:  F→742px, E'→1094, D→1375, C→1748, B→2056, A→2254, A'→2536.
   Everything below comes from that mapping rather than from eyeballing. */
const CLOSET_EAST = 615;   // measured 2795-2805px -> 611-614"
const MASTER_EAST = 770;   // measured; the 6'-0" south balcony runs 774 -> 846

const FIRST = {
  id: 'F',
  name: 'First Floor',
  level: "+13'-6\"",

  walls: [
    // ---- external shell (9") ----
    [75, 0, 75, 390.5, 9],           // grid 2 - west wall
    [75, 0, 734, 0, 9],              // row F - north face
    [734, 0, 734, 170, 9],           // younger son's bedroom east wall
    [568.5, 170, 770, 170, 9],       // dress/toilet block north face
    [770, 170, 770, 260, 9],         // dress/toilet block east face (front line)
    [770, 260, 770, 459.5, 9],       // master east wall
    [75, 390.5, 359, 390.5, 9],      // row A - south face of the west block
    [513, 339, 513, 459.5, 9],       // master/closet west wall, down to A'
    [513, 459.5, 770, 459.5, 9],     // row A' - master south face

    // ---- internal (4.5") ----
    
    [75, 163, 273, 163, 4.5],        // study | elder son's bedroom (ONE wall)
    [273, 0, 273, 316, 4.5],         // study + elder son's bedroom east wall (one line)
    [75, 316, 359, 316, 4.5],        // elder suite: bedroom | toilet + dress band
    [202, 316, 202, 390.5, 4.5],     // elder toilet | dress
    // grid 4: starts at row C — it does NOT run on past the master bathroom
    // into the lounge, which is open on that side
    [359, 260, 359, 390.5, 4.5],
    [273, 260, 359, 260, 4.5],       // small store, north wall
    [442.5, 0, 442.5, 93, 4.5],      // grid 5: stair void | store
    [442.5, 93, 568.5, 93, 4.5],     // store south wall
    [568.5, 0, 568.5, 170, 4.5],     // grid 6: corridor | younger son's bedroom
    [568.5, 170, 568.5, 260, 4.5],   // younger son's dress west wall
    // Master bedroom entrance — ON THE LIFT LINE.  It used to sit at y=170,
    // 38 3/4" north of the shaft, with a return down to it; that L protruded
    // into the lobby.  One wall, level with the lift front face, no return.
    [496.25, 208.75, 568.5, 208.75, 4.5],
    [656, 170, 656, 260, 4.5],       // dress | toilet
    // Row C — carried EAST past the lift so the master bathroom is closed off
    // from the shaft by a solid wall, not a sheet of glass.  Kept on the y=260
    // line: a separate wall on the lift's own face (y=261.25) sat 1.25" off
    // this one and made a near-degenerate junction that opened a hole.
    [359, 260, 496.25, 260, 4.5],
    [568.5, 260, 770, 260, 4.5],     // row C, east of the dress
    // the master bathroom is the only thing walled in on this side; the walls
    // stop there and the rest of the master zone is open to the lift lobby
    // (its west wall is the grid-4 wall above, which already runs 240 -> 390.5)
    [513, 260, 513, 339, 4.5],       // master bathroom east wall
    [359, 339, 513, 339, 9],         // master bathroom south wall = the outer wall
    [513, 339, 615, 339, 4.5],       // walk-in closet north wall
    [615, 339, 615, 459.5, 4.5],     // walk-in closet east wall
    // these two are room walls, not shaft walls, and must stay:
    [444.75, 208.75, 444.75, 260, 4.5], // master bathroom's lift-side wall
    [496.25, 208.75, 496.25, 260, 4.5], // master bedroom's lift-side wall
    // Closes the master BATHROOM off at its north-east corner, and forms the
    // south side of the storage recess beside the lift.  (Its north side is the
    // entrance wall above, which runs along the same y=208.75 line.)
    // The recess itself is x 496.25-513, open east into the master suite.
    [496.25, 260, 513, 260, 4.5]
  ],

  doors: [
    [273, 120, 273, 156],     // study -> stair hall
    [273, 176, 273, 212],     // lounge -> elder son's bedroom
    [300, 260, 336, 260],     // lounge -> small store (off the lounge, not the bedroom)
    [214, 316, 250, 316],     // elder son's bedroom -> dress
    [202, 334, 202, 370],     // dress -> elder toilet (no direct bedroom door)
    [488, 93, 524, 93],       // corridor -> store
    [568.5, 104, 568.5, 140], // corridor -> younger son's bedroom
    [592, 170, 628, 170],     // younger son's bedroom -> dress
    [676, 170, 712, 170],     // younger son's bedroom -> toilet
    
    [502, 208.75, 538, 208.75], // master bedroom entrance — in line with the lift
    [513, 284, 513, 320],     // master bedroom -> ensuite bathroom
    [615, 372, 615, 408],     // master bedroom -> walk-in closet
  ],

  windows: [
    [100, 390.5, 170, 390.5], // elder toilet
    [240, 390.5, 330, 390.5], // dress
    [612, 0, 700, 0],         // younger son's bedroom
    [636, 459.5, 724, 459.5]  // master bedroom, south
  ],

  sliders: [
    // the rear-balcony openings are SLIDING DOORS, like the ground floor front
    [75, 40, 75, 110],          // study -> rear balcony
    [75, 210, 75, 300],         // elder son's bedroom -> rear balcony
    [734, 56, 734, 136],        // younger son's bedroom -> north balcony
    [MASTER_EAST, 320, MASTER_EAST, 410] // master bedroom -> south balcony
  ],

  /** Open-edge railings (balconies, stair void). Rendered as glass + handrail. */
  rails: [
    // north balcony — starts where the dress/toilet block's wall ends at x=770,
    // otherwise the first 32" of it is buried inside that wall
    // The two front balconies are ONE continuous run: you can walk off the
    // north balcony straight onto the front one through the 3'-0" link at
    // x 774-810, which is the gap the terrace sheet marks in this parapet.
    // So there is no rail across y=170 between them — only the return where
    // the outer edge steps from x=810 out to x=846.
    [738, 0, 810, 0], [810, 0, 810, 170], [810, 170, 846, 170],
    [846, 170, 846, 459.5], [774, 459.5, 846, 459.5],                        // front balcony
    // rear balcony — carried down to y=311 so the service stair from the
    // ground floor has something to arrive on, with the run either side of the
    // stair opening (x 26-50) left clear
    [0, 0, 0, 311], [0, 0, 75, 0], [0, 311, 26, 311], [50, 311, 75, 311],
    [273, 85, 400, 85]                                                       // void edge - stops short of the stair head
  ],

  slabs: [
    [75, 0, 273, 390.5, 'in'],
    // The void edge is at y=85, not 93: the internal stair's top flight lands
    // at y=85, and with the slab starting at 93 you arrived at the top of the
    // stairs facing an 8" strip of nothing.
    [273, 85, 359, 390.5, 'in'],
    [359, 85, 442.5, 339, 'in'],
    [442.5, 0, 738, 339, 'in'],
    // `overhang` marks a slab that is MEANT to cantilever past the storey
    // below — the client confirmed the first floor oversails the whole car
    // park.  tools/support.mjs skips these instead of crying wolf.
    { r: [513, 339, 738, 390.5], surface: 'in', overhang: 'oversails the car park' },
    { r: [738, 170, 774, 390.5], surface: 'in', overhang: 'oversails the drive' },
    { r: [513, 390.5, 774, 459.5], surface: 'in', overhang: 'oversails the car park' },
    { r: [738, 0, 810, 170], surface: 'terr', overhang: 'north balcony' },
    // The link between the two balconies: 3'-0" of slab at row D, which is
    // what makes the front walkable end to end.
    { r: [774, 170, 846, 260], surface: 'terr', overhang: 'front balcony, over the parents bay' },
    { r: [774, 260, 846, 459.5], surface: 'terr', overhang: 'south balcony' },
    // The rear balcony reaches y=311 so the ground-floor service stair lands on
    // it.  It used to stop at 271 and you climbed to nothing.
    { r: [0, 0, 75, 311], surface: 'terr', overhang: 'rear balcony' }
  ],

  /** The double-height cut-out over the ground-floor lounge (no slab here). */
  hole: [273, 4.5, 442.5, 85],

  rooms: [
    { n: 'Study',                  d: '13\'-9" × 12\'-6"', r: [79.5, 4.5, 191, 156] },
    { n: "Elder Son's Bedroom",    d: '12\'-7" × 16\'-1"', r: [79.5, 165.25, 191.25, 148.5] },
    { n: "Elder Son's Toilet",     d: '5\'-7" × 10\'-0"',  r: [79.5, 318.25, 120.25, 68], wet: true },
    { n: 'Dress',                  d: '5\'-7" × 12\'-6"',  r: [204.25, 318.25, 152.5, 68], wet: true },
    { n: 'Store (small)',          d: '7\'-2" × 4\'-4"',   r: [275.25, 262.25, 81.5, 51.5] },
    // runs right up to the void rail at y=89 — the floor is continuous there
    { n: 'Lounge',                 d: '13\'-9" × 14\'-1"', r: [275.75, 89, 164.5, 168.75] },
    { n: 'Store',                  d: '10\'-1" × 7\'-2"',  r: [444.75, 4.5, 121.5, 86.25] },
    { n: 'Corridor',               d: '',                  r: [444.75, 95.25, 121.5, 72.5] },
    { n: "Younger Son's Bedroom",  d: '13\'-4" × 13\'-9"', r: [570.75, 4.5, 161, 163] },
    { n: "Younger Son's Dress",    d: '7\'-2" × 7\'-0"',   r: [570.75, 174.5, 83, 83.25], wet: true },
    { n: "Younger Son's Toilet",   d: '7\'-2" × 9\'-4"',   r: [658.25, 174.5, 109.5, 83.25], wet: true },
    { n: 'Master Toilet',          d: '5\'-10" × 12\'-6"', r: [361.25, 262.25, 149.5, 74.5], wet: true },
    { n: 'Master Closet',          d: '9\'-1" × 7\'-9"',   r: [515.25, 341.25, 97.5, 113.75] },
    { n: 'Master Bedroom',         d: '15\'-10" × 13\'-0"',r: [617.25, 262.25, 148.25, 192.75] },
    
    { n: 'Lift',                   d: '4\'-0" × 4\'-0"',   r: [447, 211, 47, 47] },
    { n: 'Balcony (north)',        d: '6\'-0" wide',       r: [741.5, 0, 72, 160], outdoor: true },
    { n: 'Balcony (south)',        d: '6\'-0" wide',       r: [737, 260, 72, 199], outdoor: true },
    { n: 'Rear Balcony',           d: 'planters +14\'-6"', r: [0, 0, 75, 271], outdoor: true },
    { n: 'Cut-out',                d: 'skylight above',    r: [273, 4.5, 169.5, 80.5], outdoor: true }
  ],

  lights: [[350, 160], [660, 360], [650, 80], [170, 240], [150, 75], [505, 120], [430, 300], [275, 355]]
};

/* ============================================================================
   TERRACE   Lvl +25'-0"
   ========================================================================== */
const TERRACE = {
  id: 'T',
  name: 'Terrace',
  level: "+25'-0\"",

  walls: [
    [4, 0, 741.5, 0, 9],
    [4, 0, 9.9, 85, 9],              // raking boundary, cut where it meets y=85
    [9.9, 85, 75, 85, 9],            // servants' toilet south wall
    [75, 0, 75, 159.25, 9],          // servants' block east... (grid 2)
    [242.25, 0, 242.25, 159.25, 9],  // servants' room east wall
    // ONE wall: the servants' block's south face simply carries on east to
    // become the yoga hall's north wall.  These used to be two parallel 9"
    // walls 7½" apart, which wasted the space between them for nothing.
    [75, 159.25, 364, 159.25, 9],
    [147, 159.25, 147, 372.75, 9],   // yoga hall west wall
    [364, 159.25, 364, 372.75, 9],   // yoga hall east wall (slider to open terrace)
    [147, 372.75, 364, 372.75, 9],   // yoga hall south wall
    // Terrace WC, tucked into the yoga hall's south-west outside corner.  It
    // SHARES the yoga hall's west wall rather than carrying its own — it used
    // to have a wall of its own 3" away, and to run 6½" past the yoga hall's
    // south face, which left two dead slots and a sliver of wall too short to
    // mitre at both ends.
    [75, 332.75, 147, 332.75, 4.5],    // WC north
    [75, 372.75, 147, 372.75, 4.5],    // WC south, flush with the yoga hall
    [75, 332.75, 75, 372.75, 4.5]      // WC west — on grid 2, where the slab actually starts
  ],

  doors: [
    [242.25, 114, 242.25, 150], // servant's room (kept clear of the corner)
    [75, 24, 75, 60],            // servant's toilet
    [147, 235, 147, 300],        // yoga hall double door (west)
    // terrace WC — opens OUTWARD onto the terrace; the room is 6'-0" x 3'-0"
    // and an inward leaf would fill it
    [84, 332.75, 116, 332.75, { swing: -1 }]
  ],

  windows: [[160, 0, 220, 0], [290, 159.25, 350, 159.25]],
  sliders: [[364, 210, 364, 330]],   // yoga hall -> open terrace

  /* Railings follow the ACTUAL slab edge.  Several of these used to trace an
     older terrace outline, which left them either standing in the middle of
     the floor or buried inside a wall — the run at y=375 was inside the yoga
     hall's south wall for 17'-10". */
  rails: [
    // The front ledge is a TWO-run L, not three: it holds x=737 down to row D
    // and then steps once, straight out to x=846, which it holds to the south
    // boundary.  Measured off the terrace sheet: upper run x 740.8, step at
    // y 165.1, lower run x 848.9 (see the fit in the note above SHEETS).
    [737, 0, 737, 170],            // east edge of the main terrace
    [737, 170, 846, 170],          // the single step out
    [846, 170, 846, 459.5],        // and the lower run, over the balcony below
    [513, 459.5, 846, 459.5],      // south edge
    [513, 390.5, 513, 459.5],      // west side of the step down to A'
    [75, 390.5, 513, 390.5],       // south edge of the main terrace slab
    // west edge below the balcony trapezoid, split around the terrace WC —
    // whose west wall now sits on grid 2, on the same line
    [75, 311, 75, 332.75],
    [75, 372.75, 75, 390.5],
    [4, 85, 4, 311]                // west edge, clear of the raking wall
  ],

  slabs: [
    [75, 0, 233, 390.5, 'terr'],
    { r: [233, 85, 441, 390.5], surface: 'terr', overhang: 'over the ground-floor dining' },
    { r: [441, 0, 737, 390.5], surface: 'terr', overhang: 'over the ground-floor dining' },
    [737, 170, 774, 459.5, 'terr'],
    // Runs the full depth from row D south.  It used to start at y=260 because
    // the first floor was modelled with a gap between its two balconies; the
    // client confirms the balcony is continuous, so the deck over it is too.
    { r: [774, 170, 846, 459.5], surface: 'terr', overhang: 'over the front balcony' },
    { r: [513, 390.5, 737, 459.5], surface: 'terr', overhang: 'oversails the car park' },
    // The raking west edge again — and it stops at y=311, where the service
    // stair arrives.  Running it on to y=335 put slab straight through the top
    // flight, so the stair appeared to clip into the balcony.
    { poly: [[-0.5, -4.5], [75, -4.5], [75, 311], [4, 311], [5.4, 85]], surface: 'terr' }
  ],

  /** Glazed rooflight sitting over the double-height stair void. */
  skylight: [233, 4.5, 441, 85],

  /** Flat roofs over the enclosed terrace rooms. */
  roofs: [[4, 0, 246.75, 164], [142.5, 154.75, 368.5, 377.25], [66, 328.25, 154.5, 383.75]],

  rooms: [
    { n: "Servant's Toilet", d: '6\'-3" × 5\'-6"',   r: [5, 4.5, 65.5, 80.5], wet: true },
    { n: "Servant's Room",   d: '13\'-9" × 12\'-1"', r: [79.5, 4.5, 158.5, 152] },
    { n: 'Yoga Hall',        d: '17\'-4" × 17\'-1"', r: [151.5, 163.75, 208, 204.5] },
    { n: 'Terrace Toilet',   d: '6\'-0" × 3\'-0"',   r: [77.25, 335, 67.5, 35.5], wet: true },
    { n: 'Open Terrace',     d: "Lvl +25'-0\"",      r: [368.5, 4.5, 480.5, 455], outdoor: true },
    { n: 'Terrace Balcony',  d: 'planters',          r: [4, 85, 71, 226], outdoor: true },
    { n: 'Skylight',         d: 'over the stair void', r: [233, 4.5, 208, 80], outdoor: true }
  ],

  lights: [[255, 270], [160, 90]]
};

export const FLOORS = { G: GROUND, F: FIRST, T: TERRACE };
export const FLOOR_ORDER = ['G', 'F', 'T'];

/* ============================================================================
   STAIRS — sampled as ramps so you can physically walk up them.
   Each flight: footprint + the height it climbs.  `axis` is the direction of
   travel, `dir` +1 means height increases with the coordinate.
   ========================================================================== */

/** Internal stair, ground -> first, wrapping the double-height void. 21R @ 6.57". */
export const STAIR_INTERNAL = {
  from: 'G', to: 'F',
  /* As drawn: a short entry flight, the long run along row F, then the turn
     down to the first floor. Only the ENTRY flight is shortened (it used to
     run y 85->124; it now starts at y 100), which is the change asked for. */
  /* Entry and exit flights are IDENTICAL: both 36" wide x 40" long, and both
     landings are 36" x 37". Only the middle run differs in length. */
  flights: [
    { x1: 238, y1: 45, x2: 274, y2: 85, axis: 'y', dir: -1, h1: 0,     h2: 26.3 },
    { x1: 274, y1: 8,  x2: 400, y2: 45, axis: 'x', dir: 1,  h1: 26.3,  h2: 111.7 },
    { x1: 400, y1: 45, x2: 436, y2: 85, axis: 'y', dir: 1,  h1: 111.7, h2: 138 }
  ],
  landings: [
    { x1: 238, y1: 8, x2: 274, y2: 45, h: 26.3 },
    { x1: 400, y1: 8, x2: 436, y2: 45, h: 111.7 }
  ],
  /** Handrail run: [x1,y1,x2,y2,h1,h2] */
  rails: [[274, 45, 400, 45, 26.3, 111.7]]
};

/** External service stair, ground -> first: along the south boundary, then up the west strip. */
export const STAIR_SERVICE_1 = {
  from: 'G', to: 'F',
  flights: [
    { x1: 85, y1: 417.5, x2: 195, y2: 450.5, axis: 'x', dir: -1, h1: 0,  h2: 72 },
    { x1: 26, y1: 311,   x2: 50,  y2: 417.5, axis: 'y', dir: -1, h1: 72, h2: 138 }
  ],
  landings: [{ x1: 26, y1: 417.5, x2: 85, y2: 459.5, h: 72 }],
  rails: []
};

/** External service stair, first -> terrace: the N-S double flight in the west strip. */
export const STAIR_SERVICE_2 = {
  from: 'F', to: 'T',
  flights: [
    { x1: 50, y1: 311, x2: 74, y2: 417.5, axis: 'y', dir: 1,  h1: 0,  h2: 66 },
    { x1: 26, y1: 311, x2: 50, y2: 417.5, axis: 'y', dir: -1, h1: 66, h2: 138 }
  ],
  landings: [{ x1: 26, y1: 417.5, x2: 74, y2: 459.5, h: 66 }],
  rails: []
};

export const STAIRS = [STAIR_INTERNAL, STAIR_SERVICE_1, STAIR_SERVICE_2];

/* ============================================================================
   SITE — everything outside the building shell.
   ========================================================================== */
export const SITE = {
  plot: [4, 0, 963, 459.5],
  /** [x1,y1,x2,y2,surface,levelOffset] */
  pads: [
    [745.5, 0, 790.5, 163.5, 'tile', 0],
    [790.5, 0, 961, 255, 'grass', -8],
    [782, 255, 961, 390.5, 'pave', -8],
    [441, 344, 782, 459.5, 'pave', -8],
    [782, 390.5, 961, 459.5, 'pave', -8],
    [212, 395, 357, 459.5, 'deckwood', 0],
    [358, 319, 441, 399, 'tile', -1.5],
    [0, 122, 70.5, 459.5, 'grass', -8],
    [0, 0, 4, 122, 'grass', -8],
    [973, -260, 1220, 720, 'road', -14],
    [961, -260, 973, 720, 'kerb', -10]
  ],
  steps: [
    [790.5, 60, 802.5, 150, -8, -2],
    [802.5, 70, 812.5, 140, -8, -5],
    [392, 399, 436, 411, -8, -3]
  ],
  trees: [[905, 60, 1.1], [880, 195, 0.85], [38, 255, 0.7], [1000, -140, 1], [1000, 600, 1]],
  hedges: [
    ...Array.from({ length: 7 }, (_, i) => [940, 20 + i * 34, 1]),
    ...Array.from({ length: 5 }, (_, i) => [800 + i * 36, 8, 0.8])
  ],
  /* Statutory setbacks — the strip along a boundary that must be left
     unbuilt.  Only the FRONT figure is confirmed by the client (7'-0" from the
     road boundary, mandated); the others are left null rather than invented,
     and the overlay simply does not draw them. */
  setbacks: {
    front: 84,       // 7'-0", confirmed
    rear: null,
    sideNE: null,
    sideSW: null
  },

  /** Cars in the parking apron — spaced so they do not overlap. */
  /* Centred in the parking apron (y 344 -> 459.5). The car body is 68" wide,
     so y=402 leaves about 2'-4" clear to the house wall and to the boundary. */
  cars: [[556, 402, 0], [764, 402, 1]],
  /* Compound wall runs, gate pillars and gate leaves.
     Runs are wall CENTRELINES [x1,y1,x2,y2,thickness] and go through the same
     mitre solver as the house, so the corners close instead of leaving a
     triangle of nothing where two box-shaped runs met.

     The north run starts at x=741, not x=4: the house is built right up to the
     boundary along row F, so its own 9" north wall IS the compound wall there.
     Running a second wall down the same centreline put one wall inside another
     and made the whole face shimmer. */
  boundary: {
    height: 78,
    runs: [
      [745.5, 0, 961, 0, 9],        // north, starting clear of the house's NE corner
      [961, 0, 961, 250, 9],        // east, down to the first gate pillar
      [26, 459.5, 961, 459.5, 9],   // south
      [12, 122, 26, 459.5, 9]       // west, carrying on from the annex's raking wall
    ],
    pillars: [[953, 250, 969, 268], [953, 296, 969, 314], [953, 442, 969, 459.5]],
    gates: [[958, 270, 964, 294, 72], [958, 316, 964, 378, 80], [958, 380, 964, 441, 80]]
  }
};

/* ============================================================================
   VALIDATION — run in dev to catch the classes of bug that plagued earlier
   versions: dead space between parallel walls, and openings that match no wall.
   Reports to the console; never throws.
   ========================================================================== */
export function validateGeometry(log = console.warn) {
  const issues = [];

  for (const id of FLOOR_ORDER) {
    const f = FLOORS[id];

    // 1. openings that do not sit on any wall
    const kinds = [['doors', f.doors], ['windows', f.windows], ['sliders', f.sliders]];
    for (const [kind, list] of kinds) {
      for (const o of list || []) {
        const oHoriz = o[1] === o[3];
        const matched = (f.walls || []).some((w) => {
          const wHoriz = Math.abs(w[3] - w[1]) < Math.abs(w[2] - w[0]);
          if (wHoriz !== oHoriz) return false;
          const t = w[4] || 4.5;
          const c = wHoriz ? w[1] : w[0];
          const oc = oHoriz ? o[1] : o[0];
          if (Math.abs(oc - c) > t / 2 + 1) return false;
          const a0 = wHoriz ? Math.min(w[0], w[2]) : Math.min(w[1], w[3]);
          const a1 = wHoriz ? Math.max(w[0], w[2]) : Math.max(w[1], w[3]);
          const b0 = oHoriz ? Math.min(o[0], o[2]) : Math.min(o[1], o[3]);
          const b1 = oHoriz ? Math.max(o[0], o[2]) : Math.max(o[1], o[3]);
          return b1 > a0 + 0.5 && b0 < a1 - 0.5;
        });
        if (!matched) issues.push(`${id}: ${kind} ${JSON.stringify(o)} sits on no wall`);
      }
    }

    // 2. near-parallel wall pairs that leave a useless slot between them
    const walls = f.walls || [];
    for (let i = 0; i < walls.length; i++) {
      for (let j = i + 1; j < walls.length; j++) {
        const a = walls[i], b = walls[j];
        const aH = Math.abs(a[3] - a[1]) < Math.abs(a[2] - a[0]);
        const bH = Math.abs(b[3] - b[1]) < Math.abs(b[2] - b[0]);
        if (aH !== bH) continue;
        const ac = aH ? a[1] : a[0], bc = bH ? b[1] : b[0];
        const gap = Math.abs(ac - bc);
        if (gap < 1 || gap > 30) continue;           // 30" = the dead-slot threshold
        const a0 = aH ? Math.min(a[0], a[2]) : Math.min(a[1], a[3]);
        const a1 = aH ? Math.max(a[0], a[2]) : Math.max(a[1], a[3]);
        const b0 = bH ? Math.min(b[0], b[2]) : Math.min(b[1], b[3]);
        const b1 = bH ? Math.max(b[0], b[2]) : Math.max(b[1], b[3]);
        const overlap = Math.min(a1, b1) - Math.max(a0, b0);
        if (overlap > 36) {
          issues.push(`${id}: walls ${i} and ${j} run parallel ${gap.toFixed(1)}" apart for ${overlap.toFixed(0)}" — dead slot?`);
        }
      }
    }
  }

  if (issues.length) log('[floors.js] geometry notes:\n  ' + issues.join('\n  '));
  return issues;
}
