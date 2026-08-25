# src/lib

Geometry. No React, no scene graph, no knowledge of any particular building.
These are the parts worth lifting into another project.

---

## wallSolver.js

Centrelines in, mitred wall polygons out. The reason this exists: rendering
each wall as a box leaves a triangular notch at every corner, because neither
box extends into the other's width, and a wall crossing another mid-run stops
dead at its face.

```js
buildFloor(floor, wallHeight) -> { pieces, openings }
```

What it does, in order:

1. Splits walls into half-edges and clusters near-coincident endpoints into
   nodes. `HEAL = 5.5` inches. Keep this small: at 14 it welded two blocks
   across a real 7.5 inch gap.
2. Registers **crossings**, not just shared endpoints. A partition landing in
   the middle of an unbroken wall has to create a node there or the junction is
   invisible.
3. At each node, sorts half-edges by angle and intersects each edge's left
   offset line against the next edge's right offset line. That point is the
   mitre.
4. Emits a **cap polygon** for nodes with three or more arms, fan-triangulated
   about the node. Without it a T-junction has a hole in the middle.
5. Matches openings to the wall run they cut, and clamps their jambs out of
   mitre zones. An opening an inch from a corner otherwise produces a
   self-intersecting sliver.
6. `resolveSwings()` derives which way a door opens and which jamb it hangs on
   from the rooms either side, and marks whether an opening faces a wet room,
   which is what the curtain pass reads.

Results are cached in a `WeakMap` keyed on the floor object, so a proposal that
produces a new model gets a new entry rather than a stale one.

## prism.js

Polygon extrusion with world-scale UVs.

```js
prism(poly, z0, z1, { caps, uvScale, uvOffset, fan })
boxPrism(x1, y1, x2, y2, z0, z1)
outsetPoly(poly, d)      // grow a polygon, keeping corners sharp
mergeAndDispose(list, mergeGeometries)
```

`u` is distance along the run and `v` is height, both divided by `UV_SCALE`
(48 inches). A texture then repeats at the same physical size on a 3-foot panel
and a 30-foot wall. `BoxGeometry` gives 0..1 UVs per face, which stretches
every texture differently.

`uvOffset` continues a texture across a wall interrupted by a door. `fan`
triangulates a cap about an interior point, needed for junction caps, which are
star-shaped about their node but not always convex and tear under a vertex-0
fan.

Output is in **world** coordinates; this is one of the two places the plan-to-
world conversion happens.

`outsetPoly` is what skirting, cornices and copings are built from: push each
edge out along its normal and re-intersect consecutive edges, so a band mitres
round every corner for free.

Everything here is non-indexed. `mergeGeometries` silently returns `null` when
handed a mix of indexed and non-indexed geometry, so anything joining these
must be `.toNonIndexed()` first.

## layout.js

Resolves anchored furniture against room rectangles.

```js
{ t: 'bed', wall: 'N', along: 0.34, w: 60, d: 80 }
```

`resolveSpec` turns that into a position and rotation from the room's
rectangle, so moving a wall moves the furniture. `validateLayout` then checks
nothing sits in a door swing (respecting the hand the door is hung on), on a
stair at the relevant height, off the slab, or inside something else.

## geometry.js

Shared helpers: `CX` / `CZ`, `ftin()` for display, slab handling that accepts
all three slab forms, `collidersFor()` for walk-mode collision, stair sampling
and height lookup, `roomAt()` for click-to-identify, and `clearanceTo()`.

## openingGeometry.js

Door, window and slider assemblies built in the opening's own `(u, v, z)`
frame, then lifted into place. Panelled leaves with stiles and rails, three
hinges, lever and rose, casement handles, sliding tracks, sills, and curtains
that read whether the opening faces a wet room.
