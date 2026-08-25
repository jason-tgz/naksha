/* ============================================================================
   designStyles.js — INTERIOR DESIGN DIRECTIONS.
   Each entry is a whole scheme, not a single colour: wall finish and texture,
   an accent colour applied only to the rooms listed in `accentRooms`, trim and
   joinery tones, floor material, and an upholstery palette that the furniture
   draws from.  Pick a direction in the UI and the whole house changes together.
   ========================================================================== */

export const DESIGN_STYLES = {
  'Modern Indian': {
    blurb: 'Warm off-white plaster, teak joinery, one terracotta accent wall per living space, brass details.',
    wall:        '#efe7d9',
    wallFinish:  'plaster',      // plaster | limewash | smooth | lime-plaster
    accent:      '#b4644a',
    accentRooms: ['Living Room', 'Master Bedroom', 'Lounge', 'Mandir'],
    ceiling:     '#f6f2ea',
    trim:        '#6b4a2f',
    door:        '#7d5233',
    metal:       '#c9a24b',      // brass
    floor:       'wood',
    floorTone:   '#a8815a',
    wetFloor:    'marble',
    floors:      { living: 'marble', bedroom: 'wood', kitchen: 'tile', wet: 'marble', service: 'terrazzo' },
    upholstery:  ['#9a7f63', '#7d8b76', '#b9a68b', '#5e6b70'],
    rug:         ['#a4694f', '#d8c8ae'],
    counter:     '#3a3d3f'
  },

  'Warm Minimal': {
    blurb: 'Soft sand walls, pale oak floors, no accent walls, matte black hardware. Quiet and uncluttered.',
    wall:        '#e9e2d5',
    wallFinish:  'smooth',
    accent:      null,
    accentRooms: [],
    ceiling:     '#f7f4ee',
    trim:        '#8c7d6a',
    door:        '#b0997c',
    metal:       '#3c3c3e',
    floor:       'wood',
    floorTone:   '#cbb08a',
    wetFloor:    'tile',
    floors:      { living: 'wood', bedroom: 'wood', kitchen: 'tile', wet: 'tile', service: 'tile' },
    upholstery:  ['#c3b6a3', '#a9a396', '#8f8778', '#d5cbb8'],
    rug:         ['#cfc3ac', '#e5ddcd'],
    counter:     '#5a5750'
  },

  'Coastal Calm': {
    blurb: 'Chalky limewash in cool white, muted blue accents in the bedrooms, bleached timber, linen upholstery.',
    wall:        '#eef0ef',
    wallFinish:  'limewash',
    accent:      '#6d8ea3',
    accentRooms: ["Master Bedroom", "Younger Son's Bedroom", "Elder Son's Bedroom", "Guest Bedroom"],
    ceiling:     '#fbfcfc',
    trim:        '#5d7080',
    door:        '#cdd6d8',
    metal:       '#9fa9ad',
    floor:       'wood',
    floorTone:   '#d9cdba',
    wetFloor:    'tile',
    floors:      { living: 'wood', bedroom: 'wood', kitchen: 'tile', wet: 'tile', service: 'terrazzo' },
    upholstery:  ['#93a7b3', '#c8cfd2', '#7d8f93', '#e0e3e2'],
    rug:         ['#9fb1bb', '#e6e9ea'],
    counter:     '#4e5a60'
  },

  'Heritage Haveli': {
    blurb: 'Deep lime-plaster walls, jade and ochre accents, dark rosewood joinery, patterned stone in the wet rooms.',
    wall:        '#e6dcc4',
    wallFinish:  'lime-plaster',
    accent:      '#4f6f5a',
    accentRooms: ['Mandir', 'Living Room', 'Dining Area', 'Yoga Hall', 'Master Bedroom'],
    ceiling:     '#f2ecdc',
    trim:        '#4a2f22',
    door:        '#5a3524',
    metal:       '#b98b3a',
    floor:       'terrazzo',
    floorTone:   '#c9b79a',
    wetFloor:    'terrazzo',
    floors:      { living: 'marble', bedroom: 'wood', kitchen: 'terrazzo', wet: 'terrazzo', service: 'terrazzo' },
    upholstery:  ['#8a5a3c', '#5f7a63', '#b08a4e', '#7a4a44'],
    rug:         ['#8d4f3a', '#d3bb8e'],
    counter:     '#33302b'
  },

  'Contemporary Mono': {
    blurb: 'Cool greys, a single charcoal feature wall behind each bed, large-format grey tile, steel hardware.',
    wall:        '#e4e6e8',
    wallFinish:  'smooth',
    accent:      '#4a4f55',
    accentRooms: ['Master Bedroom', "Younger Son's Bedroom", "Elder Son's Bedroom",
                  "Parents' Bedroom", 'Guest Bedroom'],
    ceiling:     '#f4f6f7',
    trim:        '#5e6469',
    door:        '#7c8288',
    metal:       '#8d949a',
    floor:       'tile',
    floorTone:   '#cfd2d5',
    wetFloor:    'tile',
    floors:      { living: 'tile', bedroom: 'wood', kitchen: 'tile', wet: 'tile', service: 'tile' },
    upholstery:  ['#8b9197', '#b6bbc0', '#6b7176', '#d3d7da'],
    rug:         ['#9aa0a6', '#dcdfe2'],
    counter:     '#2f3336'
  }
};

export const STYLE_NAMES = Object.keys(DESIGN_STYLES);
export const DEFAULT_STYLE = 'Modern Indian';


/* ============================================================================
   FLOOR SCHEDULE — which finish goes in which kind of room.
   Each preset carries a `floors` map keyed by these categories, so the finish
   follows the scheme rather than being one material for the whole house.
   ========================================================================== */

const CATEGORY = [
  [/toilet|bath|wc|utility/i, 'wet'],
  [/kitchen|pantry|store/i, 'kitchen'],
  [/bedroom|study|closet|dress|servant/i, 'bedroom'],
  [/living|dining|lounge|foyer|mandir|yoga/i, 'living'],
  [/corridor|lobby|entry|hall|lift/i, 'service']
];

export function roomCategory(name) {
  for (const [re_, cat] of CATEGORY) if (re_.test(name)) return cat;
  return 'service';
}

/** All finishes a user can force from the UI. */
export const FLOOR_FINISHES = ['preset', 'wood', 'marble', 'tile', 'terrazzo'];

/**
 * The finish for one room.  `override` of anything but 'preset' wins, so the
 * whole house can be seen in a single material.
 */
export function floorFinishFor(style, roomName, override = 'preset') {
  if (override && override !== 'preset') return override;
  const plan = style.floors;
  if (!plan) return style.floor;
  return plan[roomCategory(roomName)] || style.floor;
}
