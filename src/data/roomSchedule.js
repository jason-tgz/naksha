/* ============================================================================
   roomSchedule.js — THE DIMENSION SCHEDULE.  This is the source of truth.
   ----------------------------------------------------------------------------
   Every figure here is copied from the architect's sheets exactly as written.
   Nothing is derived, scaled or guessed.  Write dimensions the way the drawing
   writes them — `13'-3" x 18'-4"` — and the app parses them into inches.

   The 3D geometry in floors.js carries the room SHAPES and positions; this file
   carries their SIZES.  `validateSchedule()` compares the two and reports any
   room whose modelled rectangle disagrees with its figured dimension, which is
   how a mis-drawn wall gets caught instead of shipping.

   Sheet note 2 says the drawings are NTS and only figured dimensions are to be
   followed, so where a space carries no figure it is marked `dim: null` with a
   note rather than being invented.

   TO ADD OR CORRECT A ROOM: edit the entry here.  `key` must match the room's
   `n` field in floors.js.
   ========================================================================== */

export const SCHEDULE = {
  G: {
    title: 'Ground Floor',
    level: "+2'-0\"",
    rooms: {
      'Living Room':       { dim: '13\'-3" x 18\'-4"' },
      "Parents' Bedroom":  { dim: '13\'-10" x 16\'-9"' },
      'Guest Bedroom':     { dim: '13\'-9" x 12\'-6"' },
      'Dining Area':       { dim: '16\'-11" x 10\'-0"' },
      'Kitchen':           { dim: '11\'-6" x 12\'-6"' },
      'Utility':           { dim: '5\'-9" x 10\'-6"' },
      'Guest Toilet':      { dim: '9\'-6" x 5\'-10"' },
      "Parents' Toilet":   { dim: '5\'-10" x 9\'-6"' },
      'Foyer':             { dim: '8\'-4" x 6\'-3"', accepted: "partition trimmed to screen the dining table only, by client instruction" },
      'Mandir':            { dim: '7\'-7" x 5\'-6"', accepted: "walls stopped level with the stair end, by client instruction" },
      'Lift':              { dim: '4\'-0" x 4\'-0"' },
      'Lounge':            { dim: null, note: 'not dimensioned on the sheet' },
      'Lift Lobby':        { dim: null, note: 'not dimensioned' },
      // the passage between the lift wall and the bedroom proper
      "Parents' Entry":     { dim: null, note: 'not dimensioned — modelled as the bedroom approach' },
      'Store':             { dim: null, note: 'not dimensioned' },
      // outdoor — only setback-type figures are given, so only those are recorded
      'Verandah':          { dim: null, depth: '3\'-10"', note: 'only the 3\'-10" depth is figured' },
      'Lawn':              { dim: null, note: '15\'-0" south, 10\'-5" north, 17\'-3" outer edge; front boundary skewed and the figures do not reconcile — query with the architect' },
      'Deck':              { dim: null, width: '6\'-6"', note: 'only the 6\'-6" width is figured; runs roughly grid 3 to 4/5' },
      'Parking':           { dim: null, width: '10\'-0"', note: '10\'-0" court, narrowing to 5\'-0" at the side entry' },
      'Side Entry':        { dim: null, width: '5\'-0"' },
      'Drive':             { dim: null, note: 'not dimensioned' },
      'Rear Setback':      { dim: null, depth: '5\'-6"' }
    }
  },

  F: {
    title: 'First Floor',
    level: "+13'-6\"",
    rooms: {
      'Lounge':                   { dim: '14\'-1" x 17\'-4"', irregular: true,
                                    note: 'the figure is the overall envelope; the space actually wraps the stair void, so the modelled rectangle is the open floor only' },
      'Master Lobby':             { dim: null, note: 'not dimensioned' },
      'Cut-out':                  { dim: null, note: 'cut-out in slab, skylight above' },
      'Master Bedroom':           { dim: '15\'-10" x 13\'-0"' },
      "Elder Son's Bedroom":      { dim: '12\'-7" x 16\'-1"' },
      "Younger Son's Bedroom":    { dim: '13\'-4" x 13\'-9"' },
      'Study':                    { dim: '13\'-9" x 12\'-6"', accepted: "east wall aligned to the elder son's bedroom wall by client instruction" },
      'Master Toilet':            { dim: '5\'-10" x 12\'-6"' },
      'Store':                    { dim: '10\'-1" x 7\'-2"', note: 'the store beside the stair' },
      'Master Closet':            { dim: '9\'-1" x 7\'-9"' },
      'Dress':                    { dim: '5\'-7" x 12\'-6"', note: 'drawn in the elder son\'s suite; labelled "Dress" on the sheet' },
      "Younger Son's Toilet":     { dim: '7\'-2" x 9\'-4"' },
      "Elder Son's Toilet":       { dim: '5\'-7" x 10\'-0"' },
      "Younger Son's Dress":      { dim: '7\'-2" x 7\'-0"' },
      'Store (small)':            { dim: '5\'-10" x 6\'-4"', accepted: "enclosed with a north wall at row C and a door off the lounge" },
      'Lift':                     { dim: '4\'-0" x 4\'-0"' },
      'Corridor':                 { dim: null, note: 'study nook / storage, not dimensioned' },
      'Stair Cut-out':            { dim: null, note: 'alias kept for older saved layouts' },
      'Balcony (north)':          { dim: null, width: '6\'-0"', note: 'off the younger son\'s room; length not figured' },
      'Balcony (south)':          { dim: null, width: '6\'-0"', note: 'off the master; length not figured' },
      'Rear Balcony':             { dim: null, note: 'balcony with planters at +14\'-6"; scales to roughly 10\' x 6\' between grids 1-2' },
      'Cut-out':                  { dim: null, note: 'cut-out in slab, skylight above' }
    }
  },

  T: {
    title: 'Terrace',
    level: "+25'-0\"",
    rooms: {
      'Yoga Hall':         { dim: '18\'-1" x 16\'-7"' },
      "Servant's Room":    { dim: '13\'-9" x 12\'-1"' },
      "Servant's Toilet":  { dim: '6\'-3" x 5\'-6"' },
      'Terrace Toilet':    { dim: null, note: 'the toilet by the stair carries NO figure on the sheet; modelled at about 4\'-3" x 6\'-5" by scaling' },
      'Open Terrace':      { dim: null, note: 'undimensioned; roughly grid 4 to the front edge across the 39\' width, on the order of 1,900 sq ft before the stepped edges' },
      'Terrace Balcony':   { dim: null, depth: '6\'-3"', note: 'runs along grid 1-2. The sheet draws a large rectangle with a diagonal cross inside it, which normally means a VOID in the slab rather than usable floor — if so the walkable strip is only the part nearer E-E\'. Confirm before relying on it.' },
      'Skylight':          { dim: null, note: 'over the stair void' }
    }
  }
};

/** Building envelope, as figured on each sheet. */
export const ENVELOPE = {
  G: { depth: '80\'-3"',   width: '39\'-0½"' },
  F: { depth: '80\'-1½"',  width: '39\'-0½"' },
  T: { depth: '80\'-3"',   width: '39\'-0½"' }
};

/** Vertical circulation, as figured. */
export const CIRCULATION = {
  staircase: { risers: 21, riserHeight: '6.57"', floorToFloor: '11\'-6"' },
  lift: { size: '4\'-0" x 4\'-0"', note: 'stacked on all three floors' }
};

/* ----------------------------------------------------------------------------
   GRID DISCREPANCY between the three sheets.  Grid lines are structural and
   must be identical on every floor, so one sheet carries stale dimension text.
   Resolved here by majority (2 sheets outvote 1); flagged for the architect.
   The values marked "used" are what GRID_X in floors.js is built from.
   -------------------------------------------------------------------------- */
export const GRID_DISCREPANCY = [
  { segment: '2-3',     ground: '12\'-11½"', first: '12\'-10½"', terrace: '12\'-10½"', used: '12\'-10½"' },
  { segment: '3-4',     ground: '10\'-8"',   first: '10\'-9½"',  terrace: '10\'-9½"',  used: '10\'-9½"' },
  { segment: 'past 8',  ground: '15\'-4½"',  first: '15\'-5½"',  terrace: '15\'-4½"',  used: '15\'-4½"' },
  { segment: 'overall', ground: '80\'-3"',   first: '80\'-1½"',  terrace: '80\'-3"',   used: '80\'-3"' }
];

/** Things the drawings do not settle — surfaced rather than invented. */
export const OPEN_QUERIES = [
  'Grid: the ground floor sheet looks stale on segments 2-3 and 3-4; the first floor sheet looks stale on the tail past grid 8 and the overall length. The model uses the majority values. The architect should confirm before anything is set out on site.',
  'Lawn: the 15\'-0" and 10\'-5" figures are drawn across what looks like the same depth and do not reconcile.',
  'Verandah, deck, parking and all three lower balconies carry no length x width figures — only setback widths.',
  'The toilet off the yoga hall carries no dimensions at all.',
  'Terrace balcony: the crossed rectangle on the terrace sheet may denote a slab void rather than usable floor.',
  'Balcony lengths are needed before any BOQ or FAR calculation, since balcony area often counts differently in the sanctioned plan.'
];
