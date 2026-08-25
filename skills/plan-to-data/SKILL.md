---
name: plan-to-data
description: Use when extracting measurements from architectural drawings into structured data: transcribing a floor plan, blueprint, PDF or scanned sheet into walls, openings, rooms, levels and a structural grid, choosing how to encode them, and validating the result against the drawing. Renderer-agnostic, so it applies whether the target is 3D geometry, an IFC export, a take-off or a redraw. Not for reading CAD files that already contain vector geometry, where no transcription is needed.
---

# Architectural drawings to structured data

Getting measurements off a drawing and into a form a program can use, so that
everything downstream derives from one description of the building rather than
from repeated re-reading.

This is renderer-agnostic. The same data feeds a three.js model, an IFC export,
a quantity take-off or a 2D redraw.

## The rule everything rests on

> **Every dimension is written down exactly once.**

If a room's width appears both in a room record and implicitly in the wall
coordinates that bound it, the two will diverge, and nothing will tell you
which one is right. Store one, derive the other, and make the derivation
checkable.

The corollary is that the transcription is not a one-time import. It is the
artifact you maintain, and correcting it is how the model becomes accurate.

## Do the reading in a separate session

Have one model instance read the drawings and emit measurements, and a
different one build with the result.

- A session that has already started building accumulates assumptions about
  where walls run and what rooms are for, and then reads the drawing to confirm
  them. A reader that has never seen the model reads it as drawn.
- Careful reading of a scan rewards high reasoning effort. Downstream
  construction largely does not. Pay for effort where it converts.
- Two independent readings can disagree, which is the only cheap way errors
  surface at all.

Give the reader the sheets and nothing else. No code, no existing data file, no
description of what you expect to find. Priming it with the answer defeats the
purpose.

## Do not try to extract automatically

Thresholding the image, detecting long dark runs and matching them against the
structural grid works on the sheet it was tuned for and fails on the next.

- Grid lines are thin and usually chain-dashed, so run-length detection misses
  them while finding every hatch band.
- A wall is a filled or hatched region, not a line, and its width carries
  meaning.
- Dimension strings sit at angles, in fragments, with the figure above the line.
- Every practice draws differently, and the same practice differs between
  projects.

A model reading the drawing the way a person does is more robust, because it
uses the figured dimensions and the room labels, not just the pixels. Ask for
the numbers that are *written on the drawing*, and only fall back to measuring
when a dimension is genuinely absent.

## What to ask the reader for

In roughly this order, because each depends on the last.

1. **The structural grid.** Grid line positions along both axes, with the
   labels used on the sheet (1..8, A..F). Everything else can be located
   relative to these, and they are the most reliably dimensioned thing on any
   drawing.
2. **Overall plot and building extents**, and the dimension chain along each
   edge. A chain that does not sum to the overall figure means one figure has
   been misread; catching that first saves everything after it.
3. **Levels.** Finished floor level of each storey, floor-to-floor height, and
   any split levels. Drawings state these as `+2'-0"` style annotations.
4. **Wall thicknesses.** Usually two values, external and internal. State them
   explicitly rather than measuring each wall.
5. **Walls**, as centrelines, per storey.
6. **Openings** - doors, windows, sliding doors - with position, width, and
   which way doors swing if the drawing shows it.
7. **Rooms**, with the name and the figured dimension string as printed.
8. **Slabs, stairs, and open edges** - balconies, voids, railings.
9. **Anything annotated**: skylights, projections above, level changes,
   setbacks.

Ask for uncertainty to be flagged rather than resolved. A reader that guesses
silently is worse than one that says the dimension chain does not close.

## The encoding

### Units

One unit, everywhere, converted only for display. For drawings dimensioned in
feet and inches, use inches: every figure on the sheet becomes an integer or a
simple fraction, and no code ever converts. For metric drawings use
millimetres, for the same reason.

Never store a display string as the source of a number. Keep `227` and format
it as `18'-11"` when showing it.

### Walls as centrelines

```js
[x1, y1, x2, y2, thickness]
```

Not as rectangles, and not as inner and outer faces. Centrelines are what the
drawing is dimensioned to, they make junctions solvable, and they let thickness
change without moving anything else.

Allow an optional height for partitions that stop short of the ceiling.

### Openings on the centreline

```js
doors:   [[x1, y1, x2, y2]]
windows: [[x1, y1, x2, y2]]
```

An opening lies **on** the wall's centreline and gets matched to whichever wall
run contains it, by proximity rather than exact equality. This means moving a
door is editing two numbers and never touching the wall array, and it means the
wall list stays readable.

Keep sill and head heights as global constants unless a specific opening
differs. Most drawings do not dimension them per window.

### Rooms carry the drawing's own figures

```js
{ n: 'Living Room', d: "13'-3\" x 18'-4\"", r: [x, y, w, d] }
```

Store the printed dimension string alongside the modelled rectangle. It is what
makes validation possible: the rectangle is what you built, the string is what
the architect said, and a checker can compare them.

Expect a systematic offset between the two. Figured dimensions are usually to
structural centrelines while a modelled room rectangle is clear-inside, so the
difference is about one wall thickness. Set the tolerance accordingly and write
down why.

### Slabs need more than rectangles

At least one floor plate will follow a boundary that is not square. Support a
polygon form from the start:

```js
[x1, y1, x2, y2, surface]              // rectangle
{ poly: [[x, y], ...], surface }       // anything else
{ r: [...], surface, overhang: 'why' } // intentional cantilever
```

The `overhang` field matters: a slab that oversails the storey below is either
a design feature or a mistake, and only the person reading the drawing knows
which. Recording the reason turns a permanent validation failure into a
documented decision.

### Coordinates

Pick an origin on the grid and a direction for each axis, write it at the top
of the data file, and never deviate. Store heights per storey as an offset from
that storey's own floor level, with a separate table of level heights.
Otherwise every upper-floor coordinate silently carries a magic number.

## Validate against the drawing, not against itself

Two independent checks, both necessary.

**Numeric checks** compare the data to the drawing's own figures: do room areas
match the printed dimensions within tolerance, does each dimension chain sum to
its overall, does every opening land on a wall, does every slab rest on
something.

**A visual overlay** puts the scanned sheet under the model at true scale. This
is the only check that catches a whole-plan error - a misplaced grid line, a
mirrored wing, a storey transcribed from the wrong sheet - because numeric
checks only compare the data against other data that came from the same
reading.

Calibrating the overlay needs a scale and offset per sheet:

```
px = ax + s * x
py = ay + s * y
```

Sheets drawn at the same scale still sit differently on their pages, so give
each its own values. Align by hand with a slider. Automatic registration by
line detection or cross-correlation performs worse than a person doing it in
thirty seconds, because a person is matching linework to geometry using
information the correlation does not have.

## Record deviations rather than suppressing them

A model will diverge from the drawing deliberately: the client changed
something, or the drawing is internally inconsistent and you picked a reading.

Encode those as accepted deviations with a reason attached, so they stop being
reported as failures. The goal is that a validation run produces a short list
where every entry is either new or understood. A run that always prints twenty
known problems is a run nobody reads.

## Iterate, do not import

```
    transcribe
        |
        v
    build enough to look at  <----------------+
        |                                     |
        v                                     |
    numeric checks + visual overlay           |
        |                                     |
    discrepancy                               |
        |                                     |
        v                                     |
    re-read the sheet, or measure the         |
    building, and correct THE DATA -----------+
```

Correct the data, never the output. A fix applied downstream to make a result
look right is invisible to the checkers and will be undone by the next change.

Expect three passes. Errors that survive to the third are usually the drawing
being read too quickly rather than the code being wrong: an outline that steps
once being modelled as stepping twice, or two spaces that connect being
modelled as separate because the connection is drawn as a symbol rather than a
gap.

## Checklist

- [ ] One unit, display formatting separate
- [ ] Origin and axis directions written at the top of the data file
- [ ] Structural grid captured first
- [ ] Dimension chains checked against overall figures
- [ ] Walls as centrelines with thickness
- [ ] Openings on centrelines, matched by proximity
- [ ] Rooms carry the drawing's printed dimension string
- [ ] Polygon slab form supported from the start
- [ ] Levels per storey, heights stored as offsets
- [ ] Numeric checks with a stated tolerance and a reason for it
- [ ] Visual overlay against the original sheet
- [ ] Deviations recorded with reasons, not suppressed
- [ ] Transcription treated as maintained data, not a one-time import
