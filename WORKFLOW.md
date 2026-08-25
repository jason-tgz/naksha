# Building this for your own plans

A guide to turning architectural drawings into a navigable 3D model, and a
description of how this repository is put together so it can be extended or
stripped for parts.

The example is one house. The method is not specific to it.

---

## Contents

**Doing it**
- [What you need](#what-you-need)
- [The method](#the-method)
- [Step 1 — Transcribe the drawings](#step-1--transcribe-the-drawings)
- [Step 2 — Settle conventions before any code](#step-2--settle-conventions-before-any-code)
- [Step 3 — Load a skill](#step-3--load-a-skill)
- [Step 4 — Build the shell](#step-4--build-the-shell)
- [Step 5 — Put the drawing underneath it](#step-5--put-the-drawing-underneath-it)
- [Step 6 — Write the checkers](#step-6--write-the-checkers)
- [Step 7 — Run the correction loop](#step-7--run-the-correction-loop)
- [Step 8 — Everything after the shell](#step-8--everything-after-the-shell)

**Understanding the repository**
- [Design](#repository-design)
- [Extending it](#extending-it)
- [Code conventions](#code-conventions)

**Working effectively**
- [The comment loop](#the-comment-loop)
- [Prompting](#prompting)

**Reference**
- [Pitfalls](#pitfalls)
- [Cost and effort](#cost-and-effort)

---

## What you need

**The drawings, twice.** As PDF, and as high-resolution scans or exports of
each sheet as an image. The PDF is for reading dimensions; the images are for
laying underneath the model to check it. If you only have paper, photograph
each sheet square-on at the highest resolution you can.

**A dimensioned plan.** A drawing without figured dimensions can still be
traced, but every number then comes from measuring pixels, and errors compound
silently. Ask the architect for the dimensioned set.

**Claude Code**, or an equivalent agent with file access and the ability to run
commands. Nothing here needs MCP servers or plugins. One small dev-server
endpoint gets added along the way, about thirty lines.

**Node and a browser.** The stack is Vite, React, three.js and
react-three-fiber. No build-time asset pipeline, because there are no assets.

### What this produces

A model you can walk through, measure, check daylight in, and compare against
the original drawing. It is accurate to the drawing, which is a different claim
from accurate to the finished building.

### What it does not produce

An automatic pipeline. There is no step where a PDF goes in and a house comes
out. The plan is transcribed into data and that data is the thing you maintain.
Attempts to automate the extraction are discussed in Step 1 and did not survive
contact with a second sheet set.

---

## The method

One idea carries the whole thing:

> **The plan is data. Everything else derives from it. Nothing is measured
> twice.**

Geometry, room schedules, the minimap, click-to-identify, validation, the
drawing overlay and any 2D output all read the same arrays. A dimension appears
in exactly one place. Change a wall and everything downstream moves, including
the checks that tell you whether it is still correct.

The consequence worth internalising: **the model is not the deliverable, it is
an instrument for finding out what the drawing says.** Most of the errors this
process catches are errors in reading the drawing, not errors in the code.

```
    drawings (PDF + scans)
           |
           v
    [1] transcribe            separate session, high effort
           |
           v
    [2] conventions           units, coordinate spaces, levels
           |
           v
    [3] skill                 settle the three.js conventions once
           |
           v
    [4] shell                 walls -> solver -> slabs -> openings
           |                                                    |
           v                                                    |
    [5] drawing underlay  ------+                               |
    [6] checkers on data  ------+---> [7] discrepancies         |
                                          |                     |
                                          v                     |
                                   correct the DATA ------------+
                                          |
                                          v
                                   [8] furniture, materials,
                                       light, elevations
```

Steps 5 and 6 exist before anything decorative. Building furniture on top of an
unverified shell means unpicking both later.

---

## Step 1 — Transcribe the drawings

**Use a separate session, at high effort, whose only job is to read.**

Hand the PDF sheets to a fresh model instance and ask for the measurements:
walls, dimension chains, room sizes, levels, wall thicknesses. No rendering, no
code, no opinions about the building. Its output becomes the input to the
session that builds.

Three reasons the split pays:

- **A fresh session has not anchored.** The build session accumulates
  assumptions quickly, about where a wall runs, which way a door swings, what a
  room is for. A reader that has never seen the model reads the drawing as
  drawn.
- **Reading a scan rewards thinking time** in a way that scene boilerplate does
  not. Extra-high effort is worth paying for here and largely wasted later.
- **Two independent readings can disagree.** When the build session and the
  transcription conflict, one is wrong, and finding out which is how errors
  surface at all.

[`skills/plan-to-data`](skills/plan-to-data/SKILL.md) covers what to ask the
reader for, in what order, and how to encode the answers.

### On automating extraction

Thresholding the scan, detecting long dark runs and matching them against the
structural grid works on the sheet it was tuned for and fails on the next one.
Grid lines are thin and frequently dashed. A wall is a hatched band, not a
line. Dimension strings sit at angles. Every practice draws differently.

A model reading the drawing the way a person does is more robust, because it
uses the figured dimensions and the labels rather than only the pixels. Treat
its output as a first draft, which Step 7 then corrects.

---

## Step 2 — Settle conventions before any code

These three decisions are cheap now and expensive to change once a codebase
assumes them.

**One unit, everywhere.** Architectural drawings are dimensioned in feet and
inches, so inches is the natural internal unit: every figure on the sheet
becomes an integer or a simple fraction and no code converts. Convert only when
displaying.

**Two coordinate spaces, one conversion point.** Plan space is the drawing's:
`(x, y)` in inches from a grid origin. World space is three.js: `x` right, `y`
up, `z` toward the viewer.

```js
world = (plan.x - CX, height, plan.y - CZ)
```

Put that mapping in exactly one module. Every bug where something renders in
the wrong place traces back to a second place that also does it.

**Heights are per storey.** Store `z` as height above that storey's own floor
level and keep a `LEVELS` table. Otherwise every upper-floor coordinate carries
a magic offset and someone eventually forgets it.

Write these down where the model building the project will read them. In this
repository they are the invariants at the top of the main README and a comment
block at the head of `src/data/floors.js`.

---

## Step 3 — Load a skill

Give the build session the three.js conventions up front instead of letting it
reason about a large API from memory.

[`skills/threejs-architecture/SKILL.md`](skills/threejs-architecture/SKILL.md)
is that document, written from this build. It covers renderer setup, geometry
generation, the wall-solver approach, lighting and daylight, navigation,
recording, and the failure modes that produce silently wrong output. Copy it
into `.claude/skills/` and start from it.

Two more skills sit beside it, and
[`skills/README.md`](skills/README.md) says which to reach for when.

Without something like it, early sessions are spent correcting scene-graph
boilerplate rather than building. The original was researched and written by a
planning model before any code existed, which is the cheap way to do it.

---

## Step 4 — Build the shell

Order matters: **walls, then slabs, then openings, then everything else.**

### Walls are a solver, not boxes

Author walls as centrelines with a thickness:

```js
[x1, y1, x2, y2, thickness]
```

Rendering each as a box is the obvious first implementation and it is wrong in
a way that only appears on close inspection. Two boxes meeting at a corner
leave a triangular notch, because neither extends into the other's width. A
wall crossing another mid-run stops dead at its face.

The solver in [`src/lib/wallSolver.js`](src/lib/wallSolver.js) builds a planar
graph, finds every junction, and mitres the corner polygons. See
[src/lib/README.md](src/lib/README.md) for the algorithm.

This was not caught by looking at renders. It was caught by a reader refusing
to accept that the work was finished:

> Are you sure? I see a lot of points where the walls meet dont make clean
> corners still. they stop where the touch, instead of one wall extending to
> compensate for the width of the other wall

### Openings belong to walls

An opening sits on a wall centreline and is subtracted from whichever wall run
it touches, matched by proximity. Moving a door means changing two numbers; the
wall array is never edited. Clamp jambs out of mitre zones, or an opening near
a corner produces a self-intersecting sliver.

### Slabs are not always rectangles

At least one will follow a boundary that is not square. Support a polygon form
from the start rather than discovering it later, when a rectangular slab leaves
daylight visible under a raking wall.

---

## Step 5 — Put the drawing underneath it

Lay the scanned sheet on the floor plane, at true scale, beneath the model,
with an opacity control.

This is the only check that catches a whole-plan error, because everything else
validates the data against itself. If a wall is in the wrong place, it is
visible in about one second.

Calibration is a scale and an offset per sheet:

```js
px = ax + s * x_inches
py = ay + s * y_inches
```

Sheets drawn at the same scale still sit differently on their pages, so give
each floor its own values. Align by dragging a slider. Automatic registration
was attempted twice here, by line detection against the structural grid and by
cross-correlating rasterised wall geometry against the scan, and both performed
worse than thirty seconds of manual alignment. A person comparing linework to
geometry is using information the correlation is not.

Provide a way to write the aligned values back to disk. Otherwise the
calibration lives in one browser's local storage, invisible to every fresh
profile and to every headless screenshot.

**Build this before the model is finished, not after.** Everything downstream
goes faster once you can see the two together.

---

## Step 6 — Write the checkers

Validation runs against the plan data, not the render. A picture that looks
right is not evidence.

The five in [`tools/`](tools/README.md) cover:

| check | catches |
|---|---|
| junction closure | mitre failures, openings matching no wall |
| coverage | holes where walls meet, reported in square feet |
| support | slab unsupported from below, railings inside walls |
| furniture | pieces in a door swing, on stairs, off the slab |
| schedule | room areas against the architect's figured dimensions |

Two design points worth copying.

**Report in real units.** "0.79 sq ft of gap at junctions" is actionable;
"3 junction errors" is not.

**Record accepted deviations.** A model will diverge from the drawing
deliberately, because the client changed their mind. Encode those with a reason
so they stop being reported as failures forever, and so the list of genuine
problems stays short enough to read.

The schedule check needs a stated tolerance and a reason for it. Here it is 9.5
inches, because figured dimensions are to structural centrelines while modelled
room rectangles are clear-inside.

---

## Step 7 — Run the correction loop

The transcription is a first draft. What makes it correct is cycling it.

```
    build enough to look at
             |
             v
    +--------+---------+------------+
    |        |         |            |
 checkers  underlay  look at it   walk it
 on data   vs sheet  (screenshot)
    |        |         |            |
    +--------+---------+------------+
             |
        discrepancy
             |
             v
    re-read the sheet, or measure
    the building, and correct THE DATA
             |
             +---------------------> repeat
```

Three sources of discrepancy, in the order they fired here:

1. **A checker disagreed with the data.** Cheapest to find, cheapest to fix.
2. **The underlay disagreed with the model.** Catches whole-plan errors that
   checkers cannot, because a checker only knows what the data says.
3. **Direct measurement disagreed with both.** Most expensive, and the reason
   the accepted-deviation mechanism exists.

This ran three passes over the plan data here. Two errors surfaced only on the
third, both from re-reading the sheet closely enough to model it: a terrace
ledge that steps once in the drawing and twice in the model, and two balconies
that are continuous in the drawing with a gap symbol in the parapet between
them, modelled with a seven-foot hole.

Neither was visible in any render. Neither would have been found by looking
harder at the screen.

**Correct the data, never the geometry.** A fix applied to the renderer to make
a picture look right is a fix that the checkers cannot see and that the next
change will undo.

---

## Step 8 — Everything after the shell

Once the shell is verified, the rest is additive and none of it is load
bearing.

**Furniture, anchored not positioned.** A piece states which wall it is against
and how far along; the coordinate is derived from the room rectangle. Moving a
wall moves the furniture. Validate placements rather than trusting them.

**Materials, generated not downloaded.** Canvas 2D into `CanvasTexture` covers
plaster, brickwork, floor finishes, grass and paving convincingly at
architectural viewing distance. Nothing to fetch or license, and a material
becomes a function of its arguments.

**Scale cues matter more than material quality.** A room with no skirting,
cornice or architrave reads as the wrong size regardless of texture work,
because nothing in frame has a known dimension. This was diagnosed here as
"the rooms feel small" when the geometry was in fact correct to within an inch.

**Daylight, from a real solar model.** Latitude, longitude, date and hour into a
NOAA solar-position routine, mapped through the plan's north bearing. Derive
north from the structural grid, then check it against the north arrow on the
drawing.

Be honest about what shadow maps model. They give occlusion, not bounce. A room
lit only through a window reads as a cave because in reality most of its light
has bounced off the floor, and none of that exists. Sampling the sky dome with
several dim shadow-casting lights gives geometry-aware daylight but still adds
no bounce.

**Elevation schemes, as data.** A list of parts fixed to named faces of the
building, so proposing a new one is editing a file rather than modelling.

**Proposed changes, as patches on a clone.** Never mutate the drawn plan.
Turning every proposal off must return exactly what the architect drew, or the
distinction between what is drawn and what is suggested stops being trustworthy.

---

## Repository design

### Dependency direction

```
    data/  ->  lib/  ->  components/  ->  App
      ^                                    |
      |                                    |
      +------ tools/ (read-only) ----------+
                                     store.js (view state only)
```

Strictly one way. `data/` imports nothing from the application. `lib/` imports
`data/` and three.js and nothing else, so every geometry module is liftable.
`components/` reads both. `tools/` imports `data/` and `lib/` and never the
components, which is what lets validation run in Node with no browser.

`store.js` holds **view state only**: which floor is shown, what the sun time
is, which proposals are on. No geometry, no dimensions. Anything that describes
the building lives in `data/`.

### Layout

| path | contents | reference |
|---|---|---|
| `src/data/` | the plan, and the tables that extend it | [README](src/data/README.md) |
| `src/lib/` | wall solver, extrusion, layout resolution, geometry helpers | [README](src/lib/README.md) |
| `src/components/` | three.js scene and the control panel | |
| `src/textures.js` | every material, generated at runtime | |
| `tools/` | validation scripts and headless capture | [README](tools/README.md) |
| `skills/` | three transferable skills written from this build | [README](skills/README.md) |
| `public/sheets/` | redacted scans, for the drawing overlay | |

### Why data is separate

Because it is the thing that changes. Pointing this at a different building
means replacing `src/data/floors.js` and the three tables beside it. Nothing in
`lib/` or `components/` knows a room name or a dimension.

That separation is also what makes validation possible. `tools/check.mjs`
compares the model against the architect's figures because both are data in the
same file; if room sizes were baked into geometry there would be nothing to
compare.

---

## Extending it

Four things are tables you add rows to, not code you modify. Full formats in
[src/data/README.md](src/data/README.md).

**Elevation schemes** (`data/facades.js`). A scheme is a list of parts, each
fixed to a named outer face:

```js
{ kind: 'jaali', lvl: 'F', axis: 'x', at: 846, from: 172, to: 458,
  z0: 138, z1: 268, cell: 13, bar: 3.4, depth: 6, mat: 'terracotta' }
```

Nine part kinds ship. A new kind is one `case` in `partGeometry()`. Panels are
punched by the openings behind them, which matters: the first implementation
bricked up a slider.

**Proposed changes** (`data/enhancements.js`). Each is a function over a deep
clone of the model, so it can move walls, relocate doors and reroute railings
while the drawn plan stays untouched. They compose and toggle independently.

**Interior schemes** (`data/designStyles.js`). Wall and joinery colours,
upholstery, and a per-room floor finish schedule.

**The guided tour** (`data/tour.js`). Camera positions, captions, state patches
and durations. `?tourAt=<ms>` freezes it at any instant, which is how frames
get verified and stills get exported from the same source as the video.

**Adding a checker**: copy the shortest script in `tools/`, import the model,
walk the data, print what is wrong. There is no framework to learn.

---

## Code conventions

Worth knowing before reading or contributing.

**Comments explain why, not what.** The wall solver's healing tolerance carries
the reason it is 5.5 inches rather than 14 (at 14 it welded two blocks across a
real gap). That kind of comment survives; a comment restating the code does not.

**Magic numbers carry their derivation.** A tolerance of 9.5 inches appears
with the reason: figured dimensions are to centrelines, modelled rectangles are
clear-inside.

**Failure modes are documented at the site.** Where something silently returns
null or drops an update, the code says so, because the next person to touch it
will otherwise spend an afternoon rediscovering it.

**One conversion point per transformation.** Plan to world happens in two
modules and nowhere else. Feet-and-inches formatting happens in one function.

**Data files are readable as documents.** `floors.js` is grouped by storey with
a header block explaining the coordinate system and the wall format, because it
is edited far more often than the code that consumes it.

---

## The comment loop

Written up as a skill in
[`skills/spatial-feedback-loop`](skills/spatial-feedback-loop/SKILL.md), which
also carries the prompting patterns below and applies to any visual work, not
just buildings.

Prose is a poor encoding for geometry. The highest-leverage piece of tooling in
this project is about thirty lines of dev-server middleware that lets the
browser write to a file the agent reads.

```js
// vite.config.js
server.middlewares.use('/__comments', (req, res) => { /* GET and POST to disk */ });
```

Comment mode in the 3D view drops a pin wherever you click. The pin carries
coordinates, the floor, and which room it fell in, and lands in
`comments.json`. With a monitor watching that file, a note is picked up and
acted on without any round trip explaining where "here" is.

The difference is measurable. One door position took four written attempts and
one pin. The pin carried three facts the sentences could not.

The same principle applies to images. A photograph of a hand sketch settled a
kitchen layout that three written descriptions had not. A screenshot with a
line drawn on it settled a circulation route in one message.

Build this early.

---

## Prompting

Four things determined how fast a correction landed. None is about phrasing.

### Describe the symptom, not the remedy

By the third hour the agent holds more of the codebase than the person driving
it. Prescribing an implementation discards that and substitutes a worse guess.

> the couches in the living room are facing outwards they should be faicng
> inwards

Current state, desired state, nothing about how. Corrections written this way
landed first try. Corrections naming a file and a function usually needed a
second pass, because the guess about which file was wrong.

### Be specific about the object, not forceful about the request

The best predictor of a one-shot fix was how many facts the message carried
about the thing being changed.

> the wadrobe in parents bedroom is still horizontally aligned and way too big,
> it needs to be vertically aligned along the bathroom wall and as big as the
> bathroom wall

Element, room, wrong property, correct property, and a reference to size it
against. Five facts, fixed once.

A partition elsewhere took four attempts. The failures said it was cut in the
wrong place. The one that worked said which end it should extend past and which
element it should stop at. Tone varied across those attempts and made no
difference; information content did.

### Verify separately from building

An agent reports what it did. Whether the result is correct is a different
question and asking it explicitly is cheap. "Are you sure?" produced the mitre
solver, the largest structural change in the project. Nothing about the
preceding work had been reported as incomplete, because nothing about it was
known to be incomplete.

The same applies before work rather than after. Asking for a scope estimate

> how much work would be to add a plumbing view?

returned a specific answer, that the fixtures were already positioned and the
remaining work was stacks and a router, which was enough to defer the feature.
Several features were dropped this way.

### One change per message

Requests containing five changes reliably produced two good results, two
approximate ones, and one silent omission. Sequential single changes were
faster in wall-clock terms despite the extra round trips, and much easier to
verify, because a failed change was attributable.

### Let it disagree

Twice a proposed feature was argued against and the argument was correct: once
a facade element that would have been invisible from the street, once an
automatic calibration that measured worse than a person dragging a slider. Both
would have been built if the agent had simply complied.

---

## Pitfalls

Grouped by where they bite. Every one of these was hit here.

### Geometry

- **Boxes do not make walls.** Corners leave triangular notches; T-junctions
  stop at the face. Mitre with a solver.
- **Weld tolerance too generous fuses real gaps.** At 14 inches it joined two
  blocks across a genuine 7.5 inch separation.
- **Crossings must become nodes.** Registering only authored endpoints makes a
  partition landing mid-run invisible to the solver.
- **Openings near corners self-intersect** unless jambs are clamped out of the
  mitre zone.
- **`mergeGeometries` returns `null` on mixed indexing.** It does not throw, and
  a null geometry renders as nothing. `BoxGeometry` and `ExtrudeGeometry` are
  indexed; hand-built geometry usually is not. `.toNonIndexed()` everything.
- **A camera looking straight down is degenerate** against an up vector of
  `(0,1,0)`. Tilt off vertical or change `up`.

### Rendering

- **`BoxGeometry` UVs are 0..1 per face**, so every differently sized surface
  stretches its texture differently. Use world-scale UVs.
- **Omitting `SRGBColorSpace` on a `CanvasTexture`** washes everything out.
- **Thin geometry needs `DoubleSide`.** Cladding and screens are seen from both
  faces.
- **An oversized shadow camera wastes resolution** and closes narrow gaps. Size
  it to the model.
- **Hidden storeys must still cast shadows**, or a daylight study on one floor
  is meaningless. Render them with `colorWrite: false` and `castShadow` on.

### React and react-three-fiber

- **`frameloop="demand"` plus an imperative camera change renders nothing.**
  Moving the camera in an effect re-renders no component, so no frame is
  scheduled. A field-of-view slider will appear dead. Call `invalidate()`.
- **State written during render schedules an extra pass.** A store setter inside
  `useMemo` is harmless once per user action and a stutter at sixty times a
  second. Use an effect.
- **One store write per frame re-renders every subscriber** sixty times a
  second. Write only when a value visibly changes.
- **State pushed from inside the render loop can be dropped** on the first frame
  after mount. The store reads correctly while the scene draws something else.
- **Module-level derived state goes stale under hot reload.** A storyboard
  resolved once at import time ran an old beat list against a new duration,
  silently dropping scenes. Derive per render or force a full reload.
- **Stale `localStorage` hides your changes.** A saved arrangement shadowed
  every edit to the defaults for an hour. Version the key.

### Capture and tooling

- **`<Html>` labels do not appear in canvas recordings.** They are DOM. Use a
  sprite with a `CanvasTexture` for anything that must be captured.
- **`captureStream()` records only the canvas.** Composite overlays into a
  second 2D canvas and record that.
- **`preserveDrawingBuffer` must be set at context creation** or frames read
  back empty.
- **Headless Chromium resolves `--screenshot` against its own working
  directory.** A relative path writes nowhere while the script reports success.
- **PowerShell parses `.ps1` as ANSI without a BOM.** One em-dash in a comment
  breaks the script before it runs. Keep them ASCII.

---

## Cost and effort

About four dollars of planning-model credits to research and write the three.js
skill, then the build on a Claude Pro plan across two limit resets. A few
evenings of attention.

The distribution is worth knowing: the shell and the solver took a small
fraction of it. Most of the time went on the correction loop of Step 7 and on
the parts that had to look right rather than be right.

---

## Checklist

- [ ] Drawings obtained as PDF and as high-resolution images
- [ ] Transcription done by a separate session at high effort
- [ ] Unit, coordinate spaces and level convention written down first
- [ ] Skill loaded before the build session starts
- [ ] Walls authored as centrelines, mitred by a solver
- [ ] Openings on centrelines, clamped out of mitre zones
- [ ] Drawing underlay working before anything decorative
- [ ] Checkers written and clean
- [ ] Correction loop run to convergence, deviations recorded with reasons
- [ ] Comment pinning wired up
- [ ] Architect's title block redacted from anything published
