/* ============================================================================
   roomLayout.js — the furniture, room by room, written as ANCHORS.
   ----------------------------------------------------------------------------
   Each piece says where it belongs relative to its ROOM, not where it sits in
   the plan:

       { t: 'bed', wall: 'S', along: 0.42 }   back to the south wall, a bit left
       { t: 'coffee', center: true }          middle of the room
       { t: 'plant', corner: 'SE', gap: 6 }   tucked into a corner
       { t: 'sofa', fx: 0.55, fy: 0.62 }      free-standing, fractions of the room

   `along` is 0..1 across the wall the piece backs onto, `gap` is clearance from
   that wall, `offset: [dx, dy]` is a final nudge in inches.  Rotation follows
   the wall automatically (a piece on the north wall faces south) unless `rot`
   is given.  For any piece against a wall, `w` runs ALONG the wall and `d` is
   its depth from it.

   WHY ANCHORS
   Absolute coordinates went stale every time a wall moved, and nothing in the
   data told you which numbers had gone wrong.  lib/layout.js resolves these
   against the room's real rectangle and then checks every piece against door
   swings, stair footprints and its neighbours — run `node tools/furniture.mjs`.
   ========================================================================== */

const R = (floor, room, pieces) => pieces.map((p) => ({ floor, room, ...p }));

export const ROOM_LAYOUT = [
  /* ======================================================================
     GROUND FLOOR
     ==================================================================== */

  ...R('G', 'Guest Toilet', [
    { t: 'shower', corner: 'NW' },
    { t: 'wc', wall: 'W', along: 0.58 },
    { t: 'basin', wall: 'W', along: 0.86 },
    { t: 'mirror', wall: 'W', along: 0.86, w: 24, h: 34 }
  ]),

  ...R('G', 'Guest Bedroom', [
    // toilet door on the west wall (y 80-116), room door east (y 106-142)
    { t: 'bed', wall: 'S', along: 0.42, w: 60, d: 80 },
    { t: 'nightstand', wall: 'S', along: 0.42, offset: [-42, 0] },
    { t: 'nightstand', wall: 'S', along: 0.42, offset: [42, 0] },
    { t: 'wardrobe', wall: 'E', along: 0.24, w: 84, d: 24 },
    { t: 'desk', wall: 'N', along: 0.3, w: 54, d: 26 },          // under the window
    { t: 'chair', fx: 0.3, fy: 0.26 },
    { t: 'rug', fx: 0.42, fy: 0.6, w: 96, d: 72 },
    { t: 'plant', fx: 0.62, fy: 0.14 },
    { t: 'art', wall: 'W', along: 0.87, w: 34, h: 26 }
  ]),

  /* Kitchen — to the client's sketch.  The worktop is a U, not an L:
       WEST run   sink, under the window (y 190-255)
       NORTH run  hob with the extractor over it
       EAST run   against the counter-height wall that screens the dining
     The tall units — pantry pull-out then fridge — stand on the SOUTH wall.
     The utility door moved to the west end of that wall, which is what makes
     room for them.  The wall at x=229.5 is the BACK of the east run, which is
     why it is only 40" tall. */
  ...R('G', 'Kitchen', [
    { t: 'sinkRun', wall: 'W', along: 0.36, w: 84, d: 26 },
    { t: 'hobRun', wall: 'N', along: 0.5, w: 94, d: 26 },
    { t: 'counter', wall: 'E', along: 0.28, w: 70, d: 24 },
    { t: 'pantry', wall: 'S', along: 0.5, w: 44, d: 26 },
    { t: 'fridge', wall: 'S', along: 0.815, w: 32, d: 30 }
  ]),

  /* Utility — to the client's sketch: tall storage down the east wall, the
     double dish-wash sink on the south run under the window, washer on the
     north wall clear of both doors. */
  ...R('G', 'Utility', [
    { t: 'storageTall', wall: 'E', along: 0.5, w: 60, d: 20 },
    { t: 'dishSink', wall: 'S', along: 0.58, w: 50, d: 24 },
    { t: 'washer', wall: 'N', along: 0.62, w: 27, d: 26 }
  ]),

  ...R('G', 'Dining Area', [
    { t: 'dining', fx: 0.46, fy: 0.42, w: 54, d: 92 },
    { t: 'rug', fx: 0.46, fy: 0.42, w: 108, d: 132 },
    { t: 'plant', corner: 'SW', gap: 8 }
  ]),

  /* Ground lounge — the stair is a floating flight over y 8-85, and the
     planted bed sits UNDER it (pinned there by the client).  Everything else
     lives in the strip south of the stair. */
  ...R('G', 'Lounge', [
    { t: 'garden', fx: 0.523, fy: 0.43, w: 104, d: 66, underStair: true }
  ]),

  // Foyer is small (6'-8" x 5'-3") and most of its south half is the main
  // door's swing, so it carries only what an entry needs.
  ...R('G', 'Foyer', [
    { t: 'shoerack', wall: 'W', along: 0.15, w: 28, d: 14 },
    { t: 'mirror', wall: 'E', along: 0.2, w: 26, h: 46 },
    { t: 'plant', corner: 'NE', gap: 4 }
  ]),

  ...R('G', 'Mandir', [
    { t: 'mandir', wall: 'N', along: 0.5, w: 46, d: 17 },
    { t: 'rug', fx: 0.5, fy: 0.68, w: 44, d: 34 }
  ]),

  /* TV on the LONG south wall with everything facing it.  It used to sit on the
     short west wall, which is the way IN from the lift lobby, so the screen
     stood in the entrance. */
  ...R('G', 'Living Room', [
    { t: 'tv', wall: 'S', along: 0.46, w: 88, d: 16 },
    { t: 'sofa', wall: 'N', along: 0.46, w: 96, d: 38 },
    { t: 'armchair', fx: 0.3, fy: 0.52, rot: 340 },
    { t: 'armchair', fx: 0.64, fy: 0.52, rot: 20 },
    { t: 'coffee', fx: 0.46, fy: 0.34, w: 48, d: 28 },
    { t: 'rug', fx: 0.46, fy: 0.5, w: 160, d: 116 },
    { t: 'sideTable', fx: 0.78, fy: 0.16 },
    { t: 'floorLamp', fx: 0.86, fy: 0.34 },
    { t: 'plant', corner: 'NE', gap: 10 },
    { t: 'art', wall: 'E', along: 0.86, w: 44, h: 28 }
  ]),

  /* The big wardrobe lives HERE, not out in the middle of the bedroom: on the
     east wall, running its full height and flush with the bathroom wall. */
  ...R('G', "Parents' Entry", [
    { t: 'wardrobe', wall: 'S', along: 0.5, w: 66, d: 24 }
  ]),

  ...R('G', "Parents' Bedroom", [
    { t: 'bed', wall: 'N', along: 0.34, w: 72, d: 84 },
    { t: 'nightstand', wall: 'N', along: 0.34, offset: [-48, 0] },
    { t: 'nightstand', wall: 'N', along: 0.34, offset: [48, 0] },
    { t: 'tv', wall: 'S', along: 0.36, w: 72, d: 16 },
    { t: 'armchair', fx: 0.86, fy: 0.72 },
    { t: 'sideTable', fx: 0.72, fy: 0.78 },
    { t: 'floorLamp', fx: 0.94, fy: 0.55 },
    { t: 'rug', fx: 0.34, fy: 0.44, w: 116, d: 116 },
    { t: 'plant', corner: 'NE', gap: 8 }
  ]),

  ...R('G', "Parents' Toilet", [
    { t: 'shower', corner: 'NW', gap: 1 },
    { t: 'wc', wall: 'S', along: 0.42 },
    { t: 'basin', wall: 'N', along: 0.5 },
    { t: 'mirror', wall: 'N', along: 0.5, w: 28, h: 34 }
  ]),

  /* ======================================================================
     FIRST FLOOR
     ==================================================================== */

  /* A WORKING study.  The desk is a BUILT-IN RUN the full length of the west
     wall under the window — joinery, not a table pushed against a wall — with
     books along both long walls and a reading corner in the north-east. */
  ...R('F', 'Study', [
    { t: 'deskRun', wall: 'W', along: 0.5, w: 142, d: 26 },
    { t: 'chair', fx: 0.196, fy: 0.34, rot: 90 },
    { t: 'chair', fx: 0.196, fy: 0.66, rot: 90 },
    { t: 'bookshelf', wall: 'N', along: 0.45, w: 110, d: 13 },
    { t: 'bookshelf', wall: 'S', along: 0.48, w: 110, d: 13 },
    { t: 'beanbag', fx: 0.8, fy: 0.3 },
    { t: 'floorLamp', fx: 0.94, fy: 0.1 },
    { t: 'rug', fx: 0.62, fy: 0.55, w: 108, d: 70 },
    { t: 'plant', fx: 0.88, fy: 0.62 }
  ]),

  ...R('F', "Elder Son's Bedroom", [
    { t: 'bed', wall: 'N', along: 0.34, w: 60, d: 80 },
    { t: 'nightstand', wall: 'N', along: 0.34, offset: [-40, 0] },
    { t: 'nightstand', wall: 'N', along: 0.34, offset: [40, 0] },
    { t: 'wardrobe', wall: 'S', along: 0.24, w: 80, d: 24 },
    { t: 'desk', wall: 'W', along: 0.62, w: 56, d: 26 },       // under the window
    { t: 'chair', fx: 0.24, fy: 0.62, rot: 270 },
    { t: 'tv', wall: 'E', along: 0.76, w: 52, d: 14 },
    { t: 'rug', fx: 0.36, fy: 0.42, w: 100, d: 76 },
    { t: 'plant', fx: 0.58, fy: 0.88 }
  ]),

  ...R('F', "Elder Son's Toilet", [
    { t: 'shower', corner: 'NW', gap: 1 },
    { t: 'wc', wall: 'N', along: 0.52 },
    { t: 'basin', wall: 'S', along: 0.3 },
    { t: 'mirror', wall: 'S', along: 0.3, w: 24, h: 32 }
  ]),

  ...R('F', 'Dress', [
    { t: 'wardrobe', wall: 'N', along: 0.72, w: 80, d: 24 },
    { t: 'bench', fx: 0.66, fy: 0.7, w: 40, d: 14 },
    { t: 'mirror', wall: 'E', along: 0.5, w: 26, h: 50 },
    { t: 'stool', fx: 0.45, fy: 0.72 }
  ]),

  ...R('F', 'Store (small)', [
    { t: 'wallShelf', wall: 'W', along: 0.5, w: 44, d: 10 },
    { t: 'wallShelf', wall: 'S', along: 0.62, w: 44, d: 10 }
  ]),

  /* An upstairs sitting room that looks INTO the double-height void, not a
     second living room.  The seating faces north, toward the void and the
     skylight over it, with the coffee table between it and the rail — the old
     arrangement had living-room sofas facing away from their own table. */
  /* Deliberately sparse.  One sofa facing NORTH into the double-height void, a
     table in front of it, one chair closing the group.  The previous version
     was four seats, a sideboard, a lamp and a plant in a 13'-9" room, with the
     seating facing away from its own table. */
  ...R('F', 'Lounge', [
    { t: 'sofa', fx: 0.55, fy: 0.68, rot: 180, w: 84, d: 36 },
    { t: 'coffee', fx: 0.55, fy: 0.42, w: 44, d: 26 },
    { t: 'rug', fx: 0.55, fy: 0.55, w: 132, d: 96 }
  ]),

  ...R('F', 'Store', [
    { t: 'wallShelf', wall: 'N', along: 0.3, w: 48, d: 10 },
    { t: 'wallShelf', wall: 'N', along: 0.72, w: 48, d: 10 },
    { t: 'wallShelf', wall: 'W', along: 0.6, w: 44, d: 10 }
  ]),

  // circulation — deliberately empty apart from something on the wall
  ...R('F', 'Corridor', [
    { t: 'art', wall: 'W', along: 0.5, w: 38, h: 26 }
  ]),

  ...R('F', "Younger Son's Bedroom", [
    { t: 'bed', wall: 'N', along: 0.5, w: 60, d: 80 },          // headboard under the window
    { t: 'nightstand', wall: 'N', along: 0.5, offset: [-42, 0] },
    { t: 'nightstand', wall: 'N', along: 0.5, offset: [42, 0] },
    { t: 'wardrobe', wall: 'W', along: 0.28, w: 80, d: 24 },
    { t: 'tv', wall: 'S', along: 0.5, w: 38, d: 14 },           // between the two doors
    { t: 'desk', wall: 'E', along: 0.32, w: 44, d: 24 },
    { t: 'rug', fx: 0.5, fy: 0.44, w: 104, d: 62 },
    { t: 'plant', corner: 'NE', gap: 6 }
  ]),

  ...R('F', "Younger Son's Dress", [
    { t: 'wardrobe', wall: 'S', along: 0.5, w: 72, d: 24 },
    { t: 'stool', fx: 0.34, fy: 0.5 },
    { t: 'mirror', wall: 'E', along: 0.4, w: 24, h: 48 }
  ]),

  ...R('F', "Younger Son's Toilet", [
    { t: 'shower', corner: 'NE', gap: 1 },
    { t: 'wc', wall: 'W', along: 0.68 },
    { t: 'basin', wall: 'S', along: 0.6 },
    { t: 'mirror', wall: 'S', along: 0.6, w: 26, h: 32 }
  ]),

  ...R('F', 'Master Toilet', [
    { t: 'shower', corner: 'NW', gap: 1 },
    { t: 'wc', wall: 'S', along: 0.44 },
    { t: 'basin', wall: 'N', along: 0.55 },
    { t: 'mirror', wall: 'N', along: 0.55, w: 30, h: 34 }
  ]),

  ...R('F', 'Master Closet', [
    { t: 'wardrobe', wall: 'W', along: 0.5, w: 92, d: 24 },
    { t: 'wardrobe', wall: 'N', along: 0.55, w: 60, d: 22 },
    { t: 'bench', fx: 0.45, fy: 0.78, w: 38, d: 16 },
    { t: 'mirror', wall: 'E', along: 0.12, w: 28, h: 54 }
  ]),

  ...R('F', 'Master Bedroom', [
    { t: 'bed', wall: 'N', along: 0.5, w: 76, d: 84 },
    { t: 'nightstand', wall: 'N', along: 0.5, offset: [-50, 0] },
    { t: 'nightstand', wall: 'N', along: 0.5, offset: [50, 0] },
    { t: 'tv', wall: 'S', along: 0.28, w: 72, d: 16 },
    { t: 'dresser', wall: 'E', along: 0.24, w: 54, d: 20 },
    // a sitting corner in the south-east: couch facing the bed, a small table,
    // and the lamp beside it rather than stranded in the middle of the room
    { t: 'armchair', corner: 'SE', gap: 8, rot: 135, w: 34, d: 34 },
    { t: 'coffee', fx: 0.82, fy: 0.72, w: 36, d: 22 },
    { t: 'floorLamp', fx: 0.93, fy: 0.62 },
    { t: 'rug', fx: 0.5, fy: 0.34, w: 124, d: 108 },
    { t: 'plant', fx: 0.1, fy: 0.42 }
  ]),

  /* ======================================================================
     TERRACE
     ==================================================================== */

  ...R('T', "Servant's Toilet", [
    { t: 'shower', corner: 'NW', gap: 1, w: 32, d: 32 },
    { t: 'wc', wall: 'W', along: 0.78 },
    { t: 'basin', corner: 'SE', gap: 2, w: 26, d: 20 }
  ]),

  ...R('T', "Servant's Room", [
    { t: 'bed', wall: 'W', along: 0.68, w: 42, d: 78 },
    { t: 'wardrobe', wall: 'N', along: 0.72, w: 62, d: 22 },
    { t: 'desk', wall: 'S', along: 0.62, w: 48, d: 24 },
    { t: 'chair', fx: 0.62, fy: 0.78 },
    { t: 'rug', fx: 0.48, fy: 0.5, w: 78, d: 56 }
  ]),

  // A yoga hall, not a games room — the table tennis has moved outside.
  ...R('T', 'Yoga Hall', [
    { t: 'yogamats', fx: 0.66, fy: 0.42, w: 140, d: 66 },
    { t: 'bolsters', wall: 'N', along: 0.2, w: 34, d: 18 },
    { t: 'sideboard', wall: 'N', along: 0.62, w: 66, d: 18 },
    { t: 'pingpong', fx: 0.55, fy: 0.85, w: 108, d: 60 },
    { t: 'plant', corner: 'NE', gap: 12 },
    { t: 'plant', corner: 'SE', gap: 12 },
    { t: 'planter', corner: 'SW', gap: 12 }
  ]),

  ...R('T', 'Terrace Toilet', [
    { t: 'wc', wall: 'W', along: 0.5 },
    { t: 'basin', wall: 'E', along: 0.5 }
  ]),

  ...R('T', 'Open Terrace', [
    { t: 'outdoorSet', fx: 0.36, fy: 0.2, w: 54, d: 54 },
    // vines and planters run the length of the north-east balcony rail
    // along the east balcony rail.  These were at fx 0.83 / fy 0.06-0.38,
    // which is past the terrace slab edge — they were standing on nothing.
    { t: 'planter', fx: 0.8, fy: 0.42 },
    { t: 'planter', fx: 0.8, fy: 0.5 },
    { t: 'planter', fx: 0.8, fy: 0.58 },
    { t: 'plant', fx: 0.8, fy: 0.66 },
    { t: 'planter', fx: 0.9, fy: 0.9 }
  ])
];
