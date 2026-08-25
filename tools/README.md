# tools

Validation runs against the plan data, not the render. A picture that looks
right is not evidence; the errors that matter are geometric and most of them
are invisible until someone stands in the wrong place.

Plain Node scripts, no framework, no test runner. Each imports the model and
prints what is wrong.

---

## Checkers

```
node tools/walls.mjs
```
Runs the wall solver over every floor and reports junctions that fail to close,
openings that match no wall, degenerate segments, and dead space between
parallel walls. Prints a per-floor summary of edges, junctions, solid pieces
and openings placed.

```
node tools/coverage.mjs
```
Rasterises the solved wall polygons and measures the area of any hole left at a
junction, in square feet. A mitre bug shows up here as a non-zero gap figure
long before it is visible on screen.

```
node tools/support.mjs
```
Every slab must rest on something. Reports slab area unsupported by the storey
below, skipping slabs that declare an `overhang` reason, so a deliberate
cantilever is documented rather than silenced. Also checks stair landings
arrive on real floor, and that no railing lies inside a wall.

```
node tools/furniture.mjs
```
Resolves the anchored layout and checks nothing sits in a door swing, on a
stair at the relevant height, off the slab, or overlapping something else.

```
node tools/check.mjs
```
Compares modelled room areas against the architect's figured dimensions.
Tolerance is 9.5 inches, because the schedule is dimensioned to structural
centrelines while modelled rectangles are clear-inside. Deviations that are
intentional are recorded as `ACCEPTED` with a reason, so a client-directed
change stops being reported as a failure.

Also reports rooms whose rectangle is not enclosed by walls. Open-plan edges
are legitimately in that list; the point is that the list is short and each
entry is understood.

## Adding a checker

Copy `support.mjs`, which is the shortest. Import the model, walk the data,
print. The only convention is that a clean run says so and a failure says which
element, on which floor, and by how much.

## Capture

```
powershell -f tools/shot.ps1 "floor=EXT&ui=0" out.png [width] [height] [budget]
```
Headless screenshot of the running dev server. Takes the same URL parameters
the app does, so any view is reproducible from a command line: `?cam=` places
the camera in plan inches, `?tourAt=` freezes the guided tour at a millisecond.

```
powershell -f tools/stills.ps1 shots x
```
Exports one still per tour beat. Presets: `x` at 1600x900, `li` at 1200x1200,
`hero` at 2048x1152. Frames come from the same storyboard as the video, so a
thread image cannot drift out of sync with the clip.

Two things about headless Chromium worth knowing. It resolves `--screenshot`
against its own working directory, so a relative path writes nowhere while the
script reports success; pass absolute paths. And it needs
`--use-angle=swiftshader --enable-unsafe-swiftshader` plus its own
`--user-data-dir` to render WebGL at all.

Keep `.ps1` files ASCII. PowerShell 5.1 parses them as ANSI unless the file has
a BOM, and one em-dash in a comment will break a script before it runs.
