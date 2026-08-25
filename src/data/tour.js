/* ============================================================================
   tour.js — THE SCRIPTED WALKTHROUGH.
   ----------------------------------------------------------------------------
   An 18-second guided run through what this thing does, for screen-recording.
   It is data, not code: reorder the beats, retime them, change what each one
   says, and the tour changes.  Nothing here knows about three.js.

   A BEAT:
     ms       how long it lasts
     cam      where the camera ENDS UP: [px, py, pz, tx, ty, tz] in plan inches
              (py/ty are heights).  The camera flies here from wherever the
              previous beat left it, along an arc about the target — a straight
              lerp cuts corners through the building.
     set      store patch applied at the START of the beat (a hard cut)
     during   (p, set) called every frame with progress 0..1, for the things
              that have to animate rather than cut — the sun sweep
     caption  the line shown at the bottom of the frame
     hold     true = do not move the camera, just sit there

   TIMING.  Twitter autoplays and Reddit loops, so the whole thing has to read
   without sound and without a scrubber.  Roughly 2 seconds a beat is the floor
   for "the viewer understood what changed"; the facade flicks get away with
   less because the camera is still and only the material moves.
   ========================================================================== */

/** Everything the tour touches, so it can be put back exactly as it was. */
export const TOUR_KEYS = [
  'floor', 'facade', 'roof', 'furnished', 'labels', 'compound',
  'interiorLights', 'sunTime', 'sunDay', 'style', 'floorFinish', 'curtains', 'mode',
  'enhancements', 'skyDome', 'underlay', 'underlayOpacity'
];

/** Eased 0->1 ramp between two progress points, for hand-animated moves. */
export const smoothstep = (a, b, t) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

const PLAN_G = [470, 980, 620, 470, 6, 232];

export const TOUR = [
  /* ---- 0. THE THUMBNAIL ----------------------------------------------------
     Whatever is on screen at t=0 is the poster frame every platform picks, so
     the run opens on a composed shot rather than easing into one: full house,
     elevated three-quarter, the arched scheme on the front. */
  {
    ms: 2200,
    set: { floor: 'EXT', facade: 'brick-light', roof: true, compound: true,
           furnished: true, labels: false, interiorLights: false, underlay: false,
           style: 'Modern Indian', floorFinish: 'preset',
           sunTime: 9.4, sunDay: 80, mode: 'orbit', curtains: true,
           /* Poster frame shows the app, not just the model: control panel on
              the left, reconstructed drawings open on the right. The camera
              aims right of the house so it sits clear of the drawings pane. */
           hideUi: false, plansView: 'html' },
    from: [1500, 450, 640, 880, 168, 150],
    cam:  [1330, 395, 500, 880, 162, 155],
    caption: 'Architecture plans — Visualized'
  },

  /* ---- 1. GROUND FLOOR, SLICED -------------------------------------------- */
  { ms: 2200, fade: true,
    set: { floor: 'G', facade: 'none', roof: false, compound: false, interiorLights: true,
           hideUi: true, plansView: null },
    from: [980, 700, 760, 400, 10, 150],
    cam: PLAN_G,
    caption: 'Ground floor, sliced' },

  /* ---- 2. THE ARCHITECT'S SHEET ------------------------------------------- */
  { ms: 2200, hold: true,
    /* Shifted up and to the right of the stock calibration in sheets.js.
       Provisional: the real alignment is the one measured by hand with the
       nudge sliders — press "Bake alignment" and it can replace this. */
    set: { underlay: true, underlayNudge: { G: { dx: -40, dy: 320, ds: -0.08 } } },
    during: (p, set) => set({ underlayOpacity: 0.04 + Math.min(1, p * 1.25) * 0.76 }),
    caption: 'Laid over the architect’s original drawing' },

  /* ---- 3. FURNITURE OFF / ON ----------------------------------------------
     No dip on these two: the camera is dead still and the ONLY thing that
     changes is the furniture, which is the whole point of showing it. */
  { ms: 1100, hold: true, set: { underlay: false, furnished: false }, caption: 'Furniture off…' },
  { ms: 1100, hold: true, set: { furnished: true }, caption: '…and on' },

  /* ---- 4. FIRST PERSON ----------------------------------------------------- */
  { ms: 3800, fade: true,
    set: { mode: 'walk', floor: 'G' },
    walk: {
      from: [388, 448, 0], to: [388, 232, 0],
      /* Walk in, then turn a long way LEFT — about 80 degrees — which is what
         it takes to bring the dining area and the kitchen beyond it properly
         into frame; a polite 30-degree glance just swept the wall. Slow, too:
         the first pass turned the head in a third of a second and read as a
         flinch rather than a look. */
      look: (p) =>  1.42 * smoothstep(0.40, 0.68, p)
                 -  1.80 * smoothstep(0.68, 0.90, p)
                 +  0.48 * smoothstep(0.90, 1.00, p)
    },
    cam: PLAN_G,
    caption: 'Walk it in first person' },

  /* Measure: the interactive tool needs two clicks, so the storyboard hands it
     the two points. Across the lounge, which is the span that decides whether
     a three-seater and a coffee table both fit. */
  /* Across the lounge — the span that decides whether a three-seater and a
     coffee table both fit. */
  { ms: 2200, fade: true,
    set: { mode: 'orbit', floor: 'G', interiorLights: true,
           measurePins: [[238, 4, 92], [432, 4, 92]] },
    from: [900, 430, 470, 335, 20, 92],
    cam: [700, 320, 340, 335, 20, 92],
    caption: 'Measure the space before you buy the furniture' },

  /* ---- 5. FIRST FLOOR ------------------------------------------------------ */
  /* Ground floor with its ceiling ON rather than the first floor on its own:
     selecting F alone draws a storey hanging in mid-air, which reads as a bug.
     With G selected and ceilings on, Structure also draws F, so the first
     floor sits on the house it belongs to. */
  { ms: 2400, fade: true,
    set: { mode: 'orbit', floor: 'G', roof: true, furnished: true,
           interiorLights: true, measurePins: null },
    from: [980, 820, 800, 420, 150, 160],
    cam: [470, 1120, 640, 470, 150, 232],
    caption: 'First floor' },

  /* ---- 6. SUNLIGHT BY TIME -------------------------------------------------
     Worth naming the coordinates: the shadows come from a NOAA solar-position
     model run for this latitude and longitude on the chosen day, mapped
     through the plan's true north (grid-derived, checked against the north
     arrow on the architect's title block).  It is a real solar study, not a
     light that swings across the sky, and the caption should say so. */
  { ms: 2600, set: { floor: 'G', roof: true, interiorLights: false, sunDay: 355 },
    cam: [1010, 560, 380, 430, 150, 210],
    during: (p, set) => set({ sunTime: 7.3 + p * 9.8 }),
    caption: 'Real sun path, computed to the site’s exact latitude and longitude' },

  /* ---- 7. THE CONTROLS ----------------------------------------------------- */
  /* Three schemes back to back on a held camera.  One switch and a two second
     hold read as a still frame — the claim is that they change, so it has to
     visibly change more than once. */
  { ms: 900, fade: true, hold: true,
    set: { hideUi: false, sunTime: 10.5, sunDay: 80, style: 'Heritage Haveli' },
    caption: 'Five interior schemes, switched live' },
  { ms: 750, hold: true, set: { style: 'Coastal Calm' },        caption: 'Coastal Calm' },
  { ms: 750, hold: true, set: { style: 'Contemporary Mono' },   caption: 'Contemporary Mono' },

  /* ---- 8. TERRACE ---------------------------------------------------------- */
  { ms: 2200, fade: true,
    /* roof OFF: the enhancement puts a roof over the enlarged yoga hall, and
       with ceilings on you are looking at the top of that roof instead of at
       the lift arriving inside it. */
    set: { hideUi: true, floor: 'T', roof: false, interiorLights: false, style: 'Modern Indian' },
    /* Steep. With the enhancement on, the yoga hall grows to enclose the lift,
       and the lift's overrun tops out BELOW the hall's 11-foot walls - from a
       low angle the only visible change is a wall moving. You have to look
       down into the hall to see the lift arrive. */
    from: [960, 860, 780, 430, 288, 232],
    cam: [760, 690, 570, 430, 288, 235],
    caption: 'Terrace' },

  /* ---- 9. THE PROPOSED CHANGE ---------------------------------------------
     Held on the same frame so the geometry visibly rebuilds — dipping here
     would hide the one thing worth seeing. */
  { ms: 2000, hold: true,
    set: { enhancements: { 'yoga-to-lift': true, 'terrace-direct': true } },
    caption: 'Preview & compare changes to the plan in real time' },

  /* ---- 9b. ELEVATIONS ------------------------------------------------------
     Four schemes on one held camera. Only the material moves, so short beats
     still read — and back to back like this the point lands, which is that
     these are alternatives you flick between, not renders you commission. */
  { ms: 850, fade: true,
    set: { floor: 'EXT', roof: true, compound: true, interiorLights: false,
           facade: 'brick-light',
           enhancements: { 'yoga-to-lift': false, 'terrace-direct': false } },
    from: [1500, 215, 250, 760, 150, 250],
    cam:  [1500, 215, 250, 760, 150, 250],
    caption: 'Ideate elevation designs instantly' },
  { ms: 650, hold: true, set: { facade: 'kota-jaali' },      caption: 'Kota & Jaali' },
  { ms: 650, hold: true, set: { facade: 'corten-concrete' }, caption: 'Corten & Concrete' },
  { ms: 650, hold: true, set: { facade: 'timber-ribbon' },   caption: 'Timber Ribbon' },

  /* ---- 10. OUT ------------------------------------------------------------- */
  { ms: 1800, fade: true,
    set: { floor: 'EXT', roof: true, compound: true, facade: 'brick-light',
           enhancements: { 'yoga-to-lift': false, 'terrace-direct': false },
           sunTime: 17.4 },
    from: [1300, 380, 660, 700, 162, 236],
    cam: [1640, 460, 940, 700, 160, 240],
    caption: 'Naksha — built with Claude Code'
  }
];

/* How dark the screen is at `ms`.
   A dip that only TOUCHES full black at the instant of the cut does not cover
   it: swapping from the whole house to a single sliced floor changes which
   storeys draw, drops the facade and the compound, and rebuilds geometry, and
   that takes longer than one frame. The screen was already coming back up
   while the scene was still assembling, which is the glitch.
   So the dip holds at full black for PLATEAU either side of the cut, and ramps
   over the remainder. */
export const FADE_HALF = 460;
const PLATEAU = 130;
export function fadeAt(ms) {
  let f = 0;
  let start = 0;
  for (const b of TOUR) {
    if (b.fade && start > 0) {
      const d = Math.abs(ms - start);
      const v = (FADE_HALF - d) / (FADE_HALF - PLATEAU);
      f = Math.max(f, Math.max(0, Math.min(1, v)));
    }
    start += b.ms;
  }
  return f;
}

export const TOUR_MS = TOUR.reduce((a, b) => a + b.ms, 0);

/* Resolve every beat's start and end camera up front.  A beat inherits the
   previous beat's end unless it declares `from`, and a `hold` beat does not
   move at all.  Doing this as a pure function (rather than reading the live
   camera when a beat starts) is what lets the tour be SEEKED — jumped to an
   arbitrary millisecond and rendered — which is how the stills get made and
   how the thing is testable at all.  Camera moves are otherwise invisible to
   everything except a human watching. */
export function resolveBeats() {
  const out = [];
  let prev = null;
  let startMs = 0;
  for (const b of TOUR) {
    const from = b.from || prev || b.cam;
    const to = b.hold ? from : (b.cam || from);
    out.push({ ...b, from, to, startMs });
    prev = to;
    startMs += b.ms;
  }
  return out;
}

/** Cumulative store patch for everything up to and including beat `index`. */
export function stateAt(index) {
  const patch = {};
  let enh = null;
  for (let i = 0; i <= index && i < TOUR.length; i++) {
    const set = TOUR[i].set;
    if (!set) continue;
    for (const [k, v] of Object.entries(set)) {
      if (k === 'enhancements') enh = { ...(enh || {}), ...v };
      else patch[k] = v;
    }
  }
  return { patch, enh };
}

/* Editing the storyboard changes module-level derived state in the component
   that consumes it, so a partial hot update leaves the two out of step.  Force
   a full reload instead. */
if (import.meta.hot) import.meta.hot.accept(() => import.meta.hot.invalidate());
