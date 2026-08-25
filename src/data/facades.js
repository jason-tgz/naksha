/* ============================================================================
   facades.js — FRONT ELEVATION SCHEMES.
   ----------------------------------------------------------------------------
   The house fronts south-east: the gate side, grid 8, high x.  As drawn it is
   a plain rendered box — good bones, no treatment.  These are dress options
   for that face, written as data so they can be switched, compared and argued
   about without touching the plan.

   Two of them are the architect's own presentation options, rebuilt on the
   real geometry so they can be walked round and seen at any hour rather than
   judged from a single dusk render.  The rest are alternatives.

   The plan itself is never altered.  A scheme only ADDS to the front, so
   turning it off gives back exactly what the architect drew.

   VOCABULARY.  Every element sits on a face plane and runs along it:
     axis   'x' -> the plane is x = at, the run is measured in y
            'y' -> the plane is y = at, the run is measured in x
     at     the face it is fixed to (an OUTER wall face, listed below)
     from   start of the run          to     end of the run
     dir    which way is outward, +1 or -1 (default +1)
     lvl    'G' 'F' 'T' storey, or 'S' for site (follows the compound toggle)

     panel    cladding skin `thick` proud of the face, punched by the openings
     band     horizontal projecting slab `depth` deep: chajja, canopy, coping,
              and — in mat 'led' — a cove light strip
     fins     vertical blades at `pitch` centres: brise-soleil, screens, and
              with a short z range, eave brackets
     slats    horizontal boards stacked up the face: gates, timber ribbons
     jaali    perforated screen — bars both ways at `cell` centres, `bar` thick
     posts    free-standing columns at the given positions
     frame    picture-frame surround: two jambs, a head and a sill
     arch     a true struck arc of width `w`, springing at `springZ`, `rise`
              high; `legs` carries jambs down to `z0`
     lattice  ornamental ironwork: diamonds between a top and bottom rail

   OUTER FACES OF THE HOUSE, read off floors.js (centreline + half thickness):
     GROUND   walls 0 -> 132, first-floor slab soffit 132, grade -8
       x 745.5    living-room front,       y  -4.5 .. 159.5
       y 159.5    bay return facing north, x 745.5 .. 782.25
       x 782.25   parents' bay front,      y 159.5 .. 344   (projects 3'-0")
       y 344      south face,              x 445.75 .. 782.25
     FIRST    level 138, walls 138 -> 270
       x 738.5    front behind the north balcony, y -4.5 .. 174.5
       x 810      north balcony edge,      y 0 .. 170
       x 774.5    front behind the main balcony,  y 165.5 .. 459.5
       x 846      front balcony edge,      y 170 .. 459.5
       y -4.5     north flank,             y 464  south flank
     TERRACE  level 276, parapets to ~318
       x 737      main terrace east edge,  y 0 .. 170
       x 846      deck edge,               y 170 .. 459.5
     SITE     compound wall centreline x 961, height 78, grade -8;
              gates at y 270-294, 316-378, 380-441
   ========================================================================== */

export const FACADE_MATERIALS = {
  /* Coursed brick, for flat wall surfaces you read up close — the balcony
     back walls.  brickPlain is the same clay without the courses drawn, for
     anything already carrying its own pattern: mapping brickwork onto the
     little bars of a jaali screen just makes a muddle of two grids. */
  brick:      { color: '#a4553c', roughness: 0.95, metalness: 0.02, texture: 'brick' },
  brickPlain: { color: '#a4553c', roughness: 0.95, metalness: 0.02 },
  brickGrey:  { color: '#a2937f', roughness: 0.93, metalness: 0.02, texture: 'brick' },
  stucco:     { color: '#e4d9c2', roughness: 0.94, metalness: 0 },
  plaster:    { color: '#d6d3cc', roughness: 0.92, metalness: 0 },
  white:      { color: '#f2efe8', roughness: 0.90, metalness: 0 },
  concrete:   { color: '#9b9994', roughness: 0.88, metalness: 0.02 },
  kota:       { color: '#6d7a73', roughness: 0.80, metalness: 0.03 },
  stone:      { color: '#b9a893', roughness: 0.88, metalness: 0.02 },
  corten:     { color: '#8b4a2b', roughness: 0.70, metalness: 0.35 },
  terracotta: { color: '#b0603c', roughness: 0.90, metalness: 0.02 },
  teak:       { color: '#7a5533', roughness: 0.70, metalness: 0.02 },
  walnut:     { color: '#5b3f28', roughness: 0.68, metalness: 0.02 },
  charcoal:   { color: '#35383b', roughness: 0.70, metalness: 0.08 },
  bronze:     { color: '#4a4034', roughness: 0.45, metalness: 0.70 },
  steel:      { color: '#8d949a', roughness: 0.34, metalness: 0.80 },
  led:        { color: '#fff4dc', emissive: '#ffce86', emissiveIntensity: 2.4, roughness: 0.5 }
};

export const FACADES = {
  none: {
    name: 'As drawn',
    blurb: 'The elevation exactly as the architect drew it — flat render, glass balustrades, no added treatment.',
    parts: []
  }
};


/* ==========================================================================
   OPTION 1 — the architect's contemporary scheme.
   Exposed brick behind a deep balcony, grey plaster boxes, and a continuous
   LED cove at every slab edge.  The coves are the idea: at dusk the house
   reads as stacked lines of light, which is why it was presented at dusk.
   ========================================================================== */
FACADES['brick-light'] = {
  name: 'Option 1 · Brick & Light',
  blurb:
    "The architect's contemporary option. Exposed brick behind a deep-set " +
    'balcony, grey plaster volumes, charcoal railings, and a continuous LED ' +
    'cove at every slab edge — drag the sun down past dusk to see what it is ' +
    'really doing. Warm, current, and the brick ages well in Delhi dust.',
  parts: [
    /* ---- ground floor: grey plaster, cove under the first-floor slab ---- */
    { kind: 'panel', lvl: 'G', axis: 'x', at: 745.5,  from: -4.5,  to: 159.5, z0: 0, z1: 138, thick: 2, mat: 'plaster' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 159.5,  from: 745.5, to: 782.25, z0: 0, z1: 138, thick: 2, dir: -1, mat: 'plaster' },
    { kind: 'panel', lvl: 'G', axis: 'x', at: 782.25, from: 159.5, to: 344,   z0: 0, z1: 138, thick: 2, mat: 'plaster' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 344,    from: 660,   to: 782.25, z0: 0, z1: 138, thick: 2, mat: 'plaster' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 782.25, from: 200,   to: 330,   z: 100, depth: 26, thick: 6, mat: 'charcoal' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 745.5,  from: -8,    to: 162,   z: 128, depth: 3, thick: 2, mat: 'led' },
    { kind: 'band',  lvl: 'G', axis: 'y', at: 159.5,  from: 741,   to: 786,   z: 128, depth: 3, thick: 2, dir: -1, mat: 'led' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 782.25, from: 156,   to: 348,   z: 128, depth: 3, thick: 2, mat: 'led' },

    /* ---- first floor: brick is the back wall of the balcony ---- */
    { kind: 'panel', lvl: 'F', axis: 'x', at: 738.5, from: -4.5, to: 170,   z0: 138, z1: 272, thick: 3, mat: 'brick' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 774.5, from: 170,  to: 459.5, z0: 138, z1: 272, thick: 3, mat: 'brick' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: -4.5,  from: 640,  to: 812,   z0: 138, z1: 276, thick: 3, dir: -1, mat: 'plaster' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: 464,   from: 640,  to: 848,   z0: 138, z1: 276, thick: 3, mat: 'plaster' },

    /* ---- charcoal balustrade: solid apron, slim balusters, flat cap ---- */
    { kind: 'panel', lvl: 'F', axis: 'x', at: 810, from: 0,   to: 170, z0: 138, z1: 164, thick: 3, mat: 'charcoal' },
    { kind: 'fins',  lvl: 'F', axis: 'x', at: 810, from: 3,   to: 167, z0: 164, z1: 182, pitch: 5, w: 1.2, depth: 1.2, mat: 'charcoal' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 810, from: -3,  to: 173, z: 182, depth: 3.5, thick: 2.5, mat: 'charcoal' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 810, from: -3,  to: 173, z: 134, depth: 4, thick: 2, mat: 'led' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 846, from: 170, to: 459.5, z0: 138, z1: 164, thick: 3, mat: 'charcoal' },
    { kind: 'fins',  lvl: 'F', axis: 'x', at: 846, from: 173, to: 457, z0: 164, z1: 182, pitch: 5, w: 1.2, depth: 1.2, mat: 'charcoal' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 846, from: 167, to: 462, z: 182, depth: 3.5, thick: 2.5, mat: 'charcoal' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 846, from: 167, to: 462, z: 134, depth: 4, thick: 2, mat: 'led' },

    /* ---- terrace: the deep hood over the balcony, lit along its edge ---- */
    { kind: 'band',  lvl: 'T', axis: 'x', at: 810, from: -5,  to: 174, z: 268, depth: 28, thick: 9, mat: 'plaster' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 835, from: -5,  to: 174, z: 265, depth: 3, thick: 2.5, mat: 'led' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 846, from: 165, to: 462, z: 268, depth: 28, thick: 9, mat: 'plaster' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 871, from: 165, to: 462, z: 265, depth: 3, thick: 2.5, mat: 'led' },
    { kind: 'panel', lvl: 'T', axis: 'x', at: 737, from: -4.5, to: 170,   z0: 276, z1: 316, thick: 4, mat: 'plaster' },
    { kind: 'panel', lvl: 'T', axis: 'x', at: 846, from: 170,  to: 459.5, z0: 276, z1: 316, thick: 4, mat: 'plaster' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 735, from: -7,   to: 172,   z: 316, depth: 8, thick: 3, mat: 'charcoal' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 844, from: 167,  to: 462,   z: 316, depth: 8, thick: 3, mat: 'charcoal' },

    /* ---- street: timber slat gate, brick jaali screen, plaster piers ---- */
    { kind: 'jaali', lvl: 'S', axis: 'x', at: 965.5, from: 40,  to: 244, z0: -8, z1: 74, cell: 9, bar: 4, depth: 4.5, mat: 'brickPlain' },
    { kind: 'band',  lvl: 'S', axis: 'x', at: 965.5, from: 36,  to: 248, z: 74, depth: 6, thick: 4, mat: 'charcoal' },
    { kind: 'slats', lvl: 'S', axis: 'x', at: 964.5, from: 318, to: 376, z0: -8, z1: 74, pitch: 7, h: 5, depth: 3, mat: 'walnut' },
    { kind: 'slats', lvl: 'S', axis: 'x', at: 964.5, from: 382, to: 439, z0: -8, z1: 74, pitch: 7, h: 5, depth: 3, mat: 'walnut' },
    { kind: 'posts', lvl: 'S', x: 963, ys: [259, 305, 451], size: 18, z0: -8, z1: 84, mat: 'plaster' }
  ]
};

/* ==========================================================================
   OPTION 2 — the architect's classical-transitional scheme.
   Cream stucco, a grey brick tower carrying a tall round arch, mullioned
   glazing, wrought-iron diamond railings and a timber-bracketed eave.
   ========================================================================== */
FACADES['arch-classic'] = {
  name: 'Option 2 · Arched Classic',
  blurb:
    "The architect's transitional option. Cream stucco with a grey brick " +
    'tower and a tall round arch, a shallow arch over the front glazing, ' +
    'wrought-iron diamond railings and a timber-bracketed eave with a ' +
    'terracotta edge. Softer and more formal; more joints to detail and keep.',
  parts: [
    /* ---- ground floor: stucco under a brick sill band, arched opening ---- */
    { kind: 'panel', lvl: 'G', axis: 'x', at: 745.5,  from: -4.5,  to: 159.5, z0: 0, z1: 132, thick: 2.5, mat: 'stucco' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 159.5,  from: 745.5, to: 782.25, z0: 0, z1: 132, thick: 2.5, dir: -1, mat: 'stucco' },
    { kind: 'panel', lvl: 'G', axis: 'x', at: 782.25, from: 159.5, to: 344,   z0: 0, z1: 132, thick: 2.5, mat: 'stucco' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 344,    from: 660,   to: 782.25, z0: 0, z1: 132, thick: 2.5, mat: 'stucco' },
    { kind: 'arch',  lvl: 'G', axis: 'x', at: 782.25, from: 196, to: 334, springZ: 100, rise: 24, w: 11, depth: 9, mat: 'stucco' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 745.5,  from: -8,  to: 162, z: 128, depth: 8, thick: 6, mat: 'brickGrey' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 782.25, from: 156, to: 348, z: 128, depth: 8, thick: 6, mat: 'brickGrey' },

    /* ---- first floor: stucco, with the brick tower at the north end ---- */
    { kind: 'panel', lvl: 'F', axis: 'x', at: 738.5, from: -4.5, to: 170,   z0: 138, z1: 270, thick: 3, mat: 'stucco' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 774.5, from: 170,  to: 459.5, z0: 138, z1: 270, thick: 3, mat: 'stucco' },
    /* The tower is sized round the arch, not the other way about: a 5'-10"
       half-round springing at 7'-5" leaves the opening nearly the full height
       of the storey, with a course and a half of brick over the crown.  The
       first pass left four feet of blank brick above it, which read as a small
       arch punched into a big wall rather than as an arched tower. */
    /* The tower is sized round the arch, not the other way about.  An 8'-6"
       half-round springing at 5'-10" fills the tower face edge to edge, with
       slim reveals either side and a course over the crown.  The first pass
       had a 5'-10" arch sitting in a 8'-0" wall, which read as a small hole
       punched in brick rather than as an arched opening. */
    /* The tower takes the WHOLE of the younger son's balcony — that balcony is
       y 0 to 160 — and the arch fills the tower, 12'-2" between slim reveals
       with a course over the crown.  Sized to anything less it read as a hole
       punched in brick instead of an arched loggia. */
    { kind: 'panel', lvl: 'F', axis: 'x', at: 810, from: -4.5, to: 6,   z0: 138, z1: 278, thick: 5, mat: 'brickGrey' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 810, from: 152,  to: 164, z0: 138, z1: 278, thick: 5, mat: 'brickGrey' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 810, from: 6,    to: 152, z0: 264, z1: 278, thick: 5, mat: 'brickGrey' },
    { kind: 'arch',  lvl: 'F', axis: 'x', at: 810, from: 6, to: 152, springZ: 194, rise: 66, w: 10, depth: 6, mat: 'brickGrey' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: -4.5, from: 700, to: 815, z0: 138, z1: 278, thick: 5, dir: -1, mat: 'brickGrey' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 846, from: 168, to: 462, z: 128, depth: 8, thick: 8, mat: 'brickGrey' },
    { kind: 'lattice', lvl: 'F', axis: 'x', at: 846, from: 174, to: 456, z0: 140, z1: 180, cell: 26, bar: 1.2, depth: 1.3, mat: 'bronze' },

    /* ---- terrace: bracketed eave, terracotta edge, iron roof railing ---- */
    { kind: 'fins',  lvl: 'T', axis: 'x', at: 846, from: 176, to: 456, z0: 256, z1: 270, pitch: 34, w: 5, depth: 20, mat: 'teak' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 846, from: 165, to: 462, z: 270, depth: 22, thick: 7, mat: 'stucco' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 864, from: 165, to: 462, z: 277, depth: 5, thick: 4, mat: 'terracotta' },
    { kind: 'lattice', lvl: 'T', axis: 'x', at: 846, from: 174, to: 456, z0: 282, z1: 318, cell: 26, bar: 1.3, depth: 1.3, mat: 'bronze' },
    { kind: 'fins',  lvl: 'T', axis: 'x', at: 737, from: -2, to: 168, z0: 262, z1: 276, pitch: 34, w: 5, depth: 18, mat: 'teak' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 737, from: -6, to: 172, z: 276, depth: 20, thick: 7, mat: 'stucco' },
    { kind: 'lattice', lvl: 'T', axis: 'x', at: 737, from: -2, to: 168, z0: 288, z1: 324, cell: 26, bar: 1.3, depth: 1.3, mat: 'bronze' },

    /* ---- street: rendered piers with caps, ornate iron gates ---- */
    { kind: 'panel', lvl: 'S', axis: 'x', at: 965.5, from: 40, to: 244, z0: -8, z1: 74, thick: 2.5, mat: 'stucco' },
    { kind: 'band',  lvl: 'S', axis: 'x', at: 965.5, from: 36, to: 248, z: 74, depth: 6, thick: 5, mat: 'white' },
    { kind: 'lattice', lvl: 'S', axis: 'x', at: 964.5, from: 318, to: 376, z0: -8, z1: 74, cell: 15, bar: 1.5, depth: 1.5, mat: 'bronze' },
    { kind: 'lattice', lvl: 'S', axis: 'x', at: 964.5, from: 382, to: 439, z0: -8, z1: 74, cell: 15, bar: 1.5, depth: 1.5, mat: 'bronze' },
    { kind: 'posts', lvl: 'S', x: 963, ys: [259, 305, 451], size: 20, z0: -8, z1: 98, mat: 'white' }
  ]
};

/* ==========================================================================
   C — regional modern.  Kota stone base, concrete floor bands, and deep
   terracotta jaali screening the balcony.  The jaali is not decoration: a
   south-east face in Delhi wants a screen in front of its glass in May, and
   this is the version of that idea that belongs to the place.
   ========================================================================== */
FACADES['kota-jaali'] = {
  name: 'C · Kota & Jaali',
  blurb:
    'Kota stone base, board-marked concrete floor bands, and a deep terracotta ' +
    'jaali screening the whole balcony. The most climate-literate of the set — ' +
    'the screen actually cuts the May sun on this south-east face — and the ' +
    'materials are all local, so it stays cheap and ages honestly.',
  parts: [
    { kind: 'panel', lvl: 'G', axis: 'x', at: 745.5,  from: -4.5,  to: 159.5, z0: 0, z1: 128, thick: 3, mat: 'kota' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 159.5,  from: 745.5, to: 782.25, z0: 0, z1: 128, thick: 3, dir: -1, mat: 'kota' },
    { kind: 'panel', lvl: 'G', axis: 'x', at: 782.25, from: 159.5, to: 344,   z0: 0, z1: 128, thick: 3, mat: 'kota' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 344,    from: 660,   to: 782.25, z0: 0, z1: 128, thick: 3, mat: 'kota' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 745.5,  from: -9, to: 163, z: 128, depth: 20, thick: 10, mat: 'concrete' },
    { kind: 'band',  lvl: 'G', axis: 'y', at: 159.5,  from: 740, to: 803, z: 128, depth: 20, thick: 10, dir: -1, mat: 'concrete' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 782.25, from: 155, to: 349, z: 128, depth: 20, thick: 10, mat: 'concrete' },

    { kind: 'panel', lvl: 'F', axis: 'x', at: 738.5, from: -4.5, to: 170,   z0: 138, z1: 270, thick: 2.5, mat: 'concrete' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 774.5, from: 170,  to: 459.5, z0: 138, z1: 270, thick: 2.5, mat: 'concrete' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: -4.5,  from: 640, to: 812, z0: 138, z1: 272, thick: 2.5, dir: -1, mat: 'kota' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: 464,   from: 640, to: 848, z0: 138, z1: 272, thick: 2.5, mat: 'kota' },
    { kind: 'jaali', lvl: 'F', axis: 'x', at: 846, from: 172, to: 458, z0: 138, z1: 268, cell: 13, bar: 3.4, depth: 6, mat: 'terracotta' },
    { kind: 'jaali', lvl: 'F', axis: 'x', at: 810, from: 2,   to: 168, z0: 138, z1: 268, cell: 13, bar: 3.4, depth: 6, mat: 'terracotta' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 846, from: 166, to: 463, z: 130, depth: 16, thick: 9, mat: 'concrete' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 810, from: -4,  to: 174, z: 130, depth: 16, thick: 9, mat: 'concrete' },

    { kind: 'band',  lvl: 'T', axis: 'x', at: 846, from: 166, to: 463, z: 268, depth: 16, thick: 9, mat: 'concrete' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 810, from: -4,  to: 174, z: 268, depth: 16, thick: 9, mat: 'concrete' },
    { kind: 'panel', lvl: 'T', axis: 'x', at: 737, from: -4.5, to: 170,   z0: 276, z1: 314, thick: 4, mat: 'concrete' },
    { kind: 'panel', lvl: 'T', axis: 'x', at: 846, from: 170,  to: 459.5, z0: 276, z1: 314, thick: 4, mat: 'concrete' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 735, from: -7,  to: 172, z: 314, depth: 9, thick: 3.5, mat: 'kota' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 844, from: 167, to: 463, z: 314, depth: 9, thick: 3.5, mat: 'kota' },

    { kind: 'panel', lvl: 'S', axis: 'x', at: 965.5, from: 40, to: 148, z0: -8, z1: 74, thick: 3, mat: 'kota' },
    { kind: 'jaali', lvl: 'S', axis: 'x', at: 965.5, from: 150, to: 244, z0: 22, z1: 74, cell: 11, bar: 3.4, depth: 5, mat: 'terracotta' },
    { kind: 'panel', lvl: 'S', axis: 'x', at: 965.5, from: 150, to: 244, z0: -8, z1: 22, thick: 3, mat: 'kota' },
    { kind: 'band',  lvl: 'S', axis: 'x', at: 965.5, from: 36, to: 248, z: 74, depth: 7, thick: 4, mat: 'concrete' },
    { kind: 'fins',  lvl: 'S', axis: 'x', at: 964.5, from: 318, to: 439, z0: -8, z1: 74, pitch: 4.5, w: 1.6, depth: 2.2, mat: 'charcoal' },
    { kind: 'posts', lvl: 'S', x: 963, ys: [259, 305, 451], size: 16, z0: -8, z1: 82, mat: 'kota' }
  ]
};

/* ==========================================================================
   D — the sharp one.  Board-marked concrete with weathering steel, and a
   single deep portal thrown round the balcony so the front reads as one
   framed void rather than a stack of railings.
   ========================================================================== */
FACADES['corten-concrete'] = {
  name: 'D · Corten & Concrete',
  blurb:
    'Board-marked concrete with weathering steel, and one deep corten portal ' +
    'thrown round the whole balcony so the front reads as a single framed ' +
    'void. Hardest-edged of the set and the least forgiving to build — every ' +
    'joint shows — but nothing else here has this much presence.',
  parts: [
    { kind: 'panel', lvl: 'G', axis: 'x', at: 745.5,  from: -4.5,  to: 159.5, z0: 0, z1: 132, thick: 2.5, mat: 'concrete' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 159.5,  from: 745.5, to: 782.25, z0: 0, z1: 132, thick: 2.5, dir: -1, mat: 'concrete' },
    { kind: 'panel', lvl: 'G', axis: 'x', at: 782.25, from: 159.5, to: 344,   z0: 0, z1: 132, thick: 2.5, mat: 'concrete' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 344,    from: 660,   to: 782.25, z0: 0, z1: 132, thick: 2.5, mat: 'concrete' },
    { kind: 'frame', lvl: 'G', axis: 'x', at: 784.75, from: 196, to: 334, z0: 0, z1: 116, w: 13, depth: 11, mat: 'corten' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 745.5,  from: -9, to: 163, z: 132, depth: 14, thick: 6, mat: 'concrete' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 782.25, from: 155, to: 349, z: 132, depth: 14, thick: 6, mat: 'concrete' },

    { kind: 'panel', lvl: 'F', axis: 'x', at: 738.5, from: -4.5, to: 170,   z0: 138, z1: 270, thick: 3, mat: 'corten' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 774.5, from: 170,  to: 459.5, z0: 138, z1: 270, thick: 3, mat: 'corten' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: -4.5,  from: 640, to: 812, z0: 138, z1: 274, thick: 3, dir: -1, mat: 'concrete' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: 464,   from: 640, to: 848, z0: 138, z1: 274, thick: 3, mat: 'concrete' },
    /* the portal: one frame round the front balcony, and one round the north */
    { kind: 'frame', lvl: 'F', axis: 'x', at: 846, from: 164, to: 464, z0: 130, z1: 278, w: 16, depth: 15, mat: 'corten' },
    { kind: 'frame', lvl: 'F', axis: 'x', at: 810, from: -8,  to: 176, z0: 130, z1: 278, w: 16, depth: 15, mat: 'corten' },
    { kind: 'fins',  lvl: 'F', axis: 'x', at: 846, from: 184, to: 446, z0: 138, z1: 178, pitch: 5.5, w: 1.1, depth: 1.1, mat: 'charcoal' },
    { kind: 'fins',  lvl: 'F', axis: 'x', at: 810, from: 12,  to: 158, z0: 138, z1: 178, pitch: 5.5, w: 1.1, depth: 1.1, mat: 'charcoal' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 846, from: 180, to: 450, z: 177, depth: 3, thick: 2.4, mat: 'charcoal' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 810, from: 8,   to: 162, z: 177, depth: 3, thick: 2.4, mat: 'charcoal' },

    { kind: 'panel', lvl: 'T', axis: 'x', at: 737, from: -4.5, to: 170,   z0: 276, z1: 312, thick: 5, mat: 'concrete' },
    { kind: 'panel', lvl: 'T', axis: 'x', at: 846, from: 170,  to: 459.5, z0: 276, z1: 312, thick: 5, mat: 'concrete' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 735, from: -7,  to: 172, z: 312, depth: 10, thick: 3, mat: 'corten' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 844, from: 167, to: 463, z: 312, depth: 10, thick: 3, mat: 'corten' },

    { kind: 'panel', lvl: 'S', axis: 'x', at: 965.5, from: 40, to: 244, z0: -8, z1: 74, thick: 3, mat: 'concrete' },
    { kind: 'band',  lvl: 'S', axis: 'x', at: 965.5, from: 36, to: 248, z: 74, depth: 7, thick: 4, mat: 'corten' },
    { kind: 'panel', lvl: 'S', axis: 'x', at: 964.5, from: 318, to: 439, z0: -8, z1: 74, thick: 3, mat: 'corten' },
    { kind: 'posts', lvl: 'S', x: 963, ys: [259, 305, 451], size: 15, z0: -8, z1: 84, mat: 'concrete' }
  ]
};


/* ==========================================================================
   E — the quiet one.  All white, no material change anywhere; every opening
   given a thick reveal so the whole elevation is drawn in shadow instead of
   in colour.  Cheapest to build and the easiest to get wrong, because with
   nothing else going on the proportions have to carry it.
   ========================================================================== */
FACADES['white-cubist'] = {
  name: 'E · White Cubist',
  blurb:
    'One material, no contrast: white render throughout, with every opening ' +
    'set in a thick reveal so the elevation is drawn in shadow rather than in ' +
    'colour. Cheapest to build and the most timeless — but it needs the ' +
    'proportions to carry it, and it needs repainting.',
  parts: [
    { kind: 'panel', lvl: 'G', axis: 'x', at: 745.5,  from: -4.5,  to: 159.5, z0: 0, z1: 138, thick: 3, mat: 'white' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 159.5,  from: 745.5, to: 782.25, z0: 0, z1: 138, thick: 3, dir: -1, mat: 'white' },
    { kind: 'panel', lvl: 'G', axis: 'x', at: 782.25, from: 159.5, to: 344,   z0: 0, z1: 138, thick: 3, mat: 'white' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 344,    from: 660,   to: 782.25, z0: 0, z1: 138, thick: 3, mat: 'white' },
    { kind: 'frame', lvl: 'G', axis: 'x', at: 748.5,  from: 10, to: 158, z0: 0, z1: 102, w: 11, depth: 10, mat: 'white' },
    { kind: 'frame', lvl: 'G', axis: 'x', at: 785.25, from: 204, to: 326, z0: 0, z1: 102, w: 11, depth: 10, mat: 'white' },

    { kind: 'panel', lvl: 'F', axis: 'x', at: 738.5, from: -4.5, to: 170,   z0: 138, z1: 272, thick: 3, mat: 'white' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 774.5, from: 170,  to: 459.5, z0: 138, z1: 272, thick: 3, mat: 'white' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: -4.5,  from: 640, to: 812, z0: 138, z1: 276, thick: 3, dir: -1, mat: 'white' },
    { kind: 'panel', lvl: 'F', axis: 'y', at: 464,   from: 640, to: 848, z0: 138, z1: 276, thick: 3, mat: 'white' },
    /* one charcoal line in the whole scheme: the frame round the upper void */
    { kind: 'frame', lvl: 'F', axis: 'x', at: 846, from: 162, to: 466, z0: 128, z1: 280, w: 12, depth: 9, mat: 'charcoal' },
    { kind: 'frame', lvl: 'F', axis: 'x', at: 810, from: -10, to: 178, z0: 128, z1: 280, w: 12, depth: 9, mat: 'charcoal' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 846, from: 176, to: 452, z0: 138, z1: 178, thick: 4, mat: 'white' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 810, from: 4,   to: 164, z0: 138, z1: 178, thick: 4, mat: 'white' },

    { kind: 'panel', lvl: 'T', axis: 'x', at: 737, from: -4.5, to: 170,   z0: 292, z1: 316, thick: 5, mat: 'white' },
    { kind: 'panel', lvl: 'T', axis: 'x', at: 846, from: 170,  to: 459.5, z0: 292, z1: 316, thick: 5, mat: 'white' },
    { kind: 'posts', lvl: 'T', x: 739.5, ys: [8, 62, 116, 166], size: 2.4, z0: 276, z1: 294, mat: 'steel' },
    { kind: 'posts', lvl: 'T', x: 848.5, ys: [180, 250, 320, 390, 452], size: 2.4, z0: 276, z1: 294, mat: 'steel' },

    { kind: 'panel', lvl: 'S', axis: 'x', at: 965.5, from: 40, to: 244, z0: -8, z1: 74, thick: 3, mat: 'white' },
    { kind: 'slats', lvl: 'S', axis: 'x', at: 964.5, from: 318, to: 439, z0: -8, z1: 74, pitch: 6, h: 4.2, depth: 2.5, mat: 'charcoal' },
    { kind: 'posts', lvl: 'S', x: 963, ys: [259, 305, 451], size: 14, z0: -8, z1: 80, mat: 'white' }
  ]
};


/* ==========================================================================
   F — the warm one.  A single teak ribbon wrapped right round the first
   floor and returned on both flanks, so the upper storey reads as one band
   of timber floating over a white base.
   ========================================================================== */
FACADES['timber-ribbon'] = {
  name: 'F · Timber Ribbon',
  blurb:
    'A single teak slat ribbon wrapped round the whole first floor and ' +
    'returned on both flanks, floating over a white base and under a thin ' +
    'steel parapet. The friendliest of the set, and the ribbon hides the ' +
    'balcony rails — but timber on a south-east face is a maintenance promise.',
  parts: [
    { kind: 'panel', lvl: 'G', axis: 'x', at: 745.5,  from: -4.5,  to: 159.5, z0: 0, z1: 132, thick: 2.5, mat: 'white' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 159.5,  from: 745.5, to: 782.25, z0: 0, z1: 132, thick: 2.5, dir: -1, mat: 'white' },
    { kind: 'panel', lvl: 'G', axis: 'x', at: 782.25, from: 159.5, to: 344,   z0: 0, z1: 132, thick: 2.5, mat: 'white' },
    { kind: 'panel', lvl: 'G', axis: 'y', at: 344,    from: 660,   to: 782.25, z0: 0, z1: 132, thick: 2.5, mat: 'white' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 745.5,  from: -9, to: 163, z: 132, depth: 12, thick: 6, mat: 'white' },
    { kind: 'band',  lvl: 'G', axis: 'x', at: 782.25, from: 155, to: 349, z: 132, depth: 12, thick: 6, mat: 'white' },

    /* the ribbon: front, both balcony edges, and the returns on each flank */
    { kind: 'slats', lvl: 'F', axis: 'x', at: 846, from: 168, to: 462, z0: 138, z1: 268, pitch: 8, h: 5.6, depth: 4, mat: 'teak' },
    { kind: 'slats', lvl: 'F', axis: 'x', at: 810, from: -4,  to: 174, z0: 138, z1: 268, pitch: 8, h: 5.6, depth: 4, mat: 'teak' },
    { kind: 'slats', lvl: 'F', axis: 'y', at: -4.5, from: 700, to: 814, z0: 138, z1: 268, pitch: 8, h: 5.6, depth: 4, dir: -1, mat: 'teak' },
    { kind: 'slats', lvl: 'F', axis: 'y', at: 464,  from: 700, to: 850, z0: 138, z1: 268, pitch: 8, h: 5.6, depth: 4, mat: 'teak' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 774.5, from: 170, to: 459.5, z0: 138, z1: 270, thick: 2.5, mat: 'white' },
    { kind: 'panel', lvl: 'F', axis: 'x', at: 738.5, from: -4.5, to: 170,  z0: 138, z1: 270, thick: 2.5, mat: 'white' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 846, from: 166, to: 464, z: 268, depth: 10, thick: 5, mat: 'white' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 810, from: -6,  to: 176, z: 268, depth: 10, thick: 5, mat: 'white' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 846, from: 166, to: 464, z: 132, depth: 10, thick: 6, mat: 'white' },
    { kind: 'band',  lvl: 'F', axis: 'x', at: 810, from: -6,  to: 176, z: 132, depth: 10, thick: 6, mat: 'white' },

    { kind: 'fins',  lvl: 'T', axis: 'x', at: 737, from: -2, to: 168, z0: 276, z1: 310, pitch: 6, w: 1.2, depth: 1.2, mat: 'steel' },
    { kind: 'fins',  lvl: 'T', axis: 'x', at: 846, from: 174, to: 456, z0: 276, z1: 310, pitch: 6, w: 1.2, depth: 1.2, mat: 'steel' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 737, from: -6, to: 172, z: 310, depth: 4, thick: 3, mat: 'steel' },
    { kind: 'band',  lvl: 'T', axis: 'x', at: 846, from: 168, to: 462, z: 310, depth: 4, thick: 3, mat: 'steel' },

    { kind: 'panel', lvl: 'S', axis: 'x', at: 965.5, from: 40, to: 244, z0: -8, z1: 74, thick: 3, mat: 'white' },
    { kind: 'slats', lvl: 'S', axis: 'x', at: 964.5, from: 318, to: 439, z0: -8, z1: 74, pitch: 8, h: 5.6, depth: 3, mat: 'teak' },
    { kind: 'band',  lvl: 'S', axis: 'x', at: 965.5, from: 36, to: 248, z: 74, depth: 6, thick: 4, mat: 'teak' },
    { kind: 'posts', lvl: 'S', x: 963, ys: [259, 305, 451], size: 14, z0: -8, z1: 80, mat: 'white' }
  ]
};

export const FACADE_KEYS = Object.keys(FACADES);
