/* ============================================================================
   Tour.jsx — drives the scripted walkthrough (see data/tour.js).
   ----------------------------------------------------------------------------
   Lives inside the Canvas so it can move the camera directly.  Two things make
   it look like a camera move rather than a teleport:

     · the position is interpolated in SPHERICAL coordinates about the target,
       so a move from one side of the house to the other arcs around it instead
       of driving through the dining room;
     · every beat is eased in and out, and the beat boundaries are the only
       places state cuts, so the cuts land on a still frame.

   OrbitControls is switched off for the duration and handed back afterwards,
   and every setting the storyboard touches is snapshotted and restored, so
   running the tour never costs you the view you had set up.

   SEEK.  With ?tourAt=<ms> the whole thing is placed at one instant and held
   there.  That is how the frames get checked and how the stills for a thread
   are exported: an animation nobody can pause is an animation nobody can
   verify.  Note the Canvas runs frameloop="demand" outside walk mode, so the
   tour also forces the loop on — see App.jsx.
   ========================================================================== */
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TOUR_KEYS, TOUR_MS, fadeAt, resolveBeats, stateAt } from '../data/tour';
import { CX, CZ } from '../lib/geometry';
import { useStore } from '../store';
import { walker } from './WalkControls';
import { useTexture } from '@react-three/drei';
import { getModel } from '../data/model';
import { SHEETS } from '../data/sheets';

/* NOT resolved at module scope.  Vite hot-swaps data/tour.js on its own, and a
   storyboard cached up here then goes stale while TOUR_MS (a live binding)
   updates — so the tour runs an old, shorter beat list and stops halfway with
   whole scenes missing.  Resolve per render instead; it is seventeen objects. */
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

const split = (c) => ({
  pos: new THREE.Vector3(c[0] - CX, c[1], c[2] - CZ),
  tgt: new THREE.Vector3(c[3] - CX, c[4], c[5] - CZ)
});

/** Camera position as radius / azimuth / elevation about its target. */
function toOrbit(pos, tgt) {
  const d = pos.clone().sub(tgt);
  const r = Math.max(1e-3, d.length());
  return { r, az: Math.atan2(d.z, d.x), el: Math.asin(THREE.MathUtils.clamp(d.y / r, -1, 1)) };
}

function fromOrbit(o, tgt) {
  const ch = Math.cos(o.el) * o.r;
  return new THREE.Vector3(
    tgt.x + Math.cos(o.az) * ch,
    tgt.y + Math.sin(o.el) * o.r,
    tgt.z + Math.sin(o.az) * ch
  );
}

const shortAngle = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Which beat covers time `ms`, and how far through it we are. */
function locate(ms, BEATS) {
  for (let i = 0; i < BEATS.length; i++) {
    const b = BEATS[i];
    if (ms < b.startMs + b.ms || i === BEATS.length - 1) {
      return { i, p: THREE.MathUtils.clamp((ms - b.startMs) / b.ms, 0, 1) };
    }
  }
  return { i: BEATS.length - 1, p: 1 };
}

export default function Tour() {
  const { camera, controls, invalidate } = useThree();
  const BEATS = resolveBeats();
  const nonce = useStore((s) => s.tourNonce);
  const run = useRef(null);

  useEffect(() => {
    if (!nonce) return;
    const st = useStore.getState();
    const before = {};
    for (const k of TOUR_KEYS) before[k] = st[k];

    run.current = {
      before,
      elapsed: 0,
      lastBeat: -1,
      prevTarget: controls ? controls.target.clone() : new THREE.Vector3(),
      prevPos: camera.position.clone(),
      prevUp: camera.up.clone()
    };
    if (controls) controls.enabled = false;
    camera.up.set(0, 1, 0);

    /* WARM UP while the countdown runs.  Three things in this storyboard cost
       a visible stall the first time they are asked for, and all three can be
       paid for before the recording starts:
         - the underlay sheet is a 4963x3509 JPEG: decode plus GPU upload;
         - switching the enhancements on rebuilds the whole model;
         - so does coming back off them.
       Without this the tour hitches exactly on the two beats worth watching. */
    try {
      useTexture.preload(SHEETS.G.file);
      const enh = st.enhancements;
      getModel({ ...enh, 'yoga-to-lift': true, 'terrace-direct': true });
      getModel({ ...enh, 'yoga-to-lift': false, 'terrace-direct': false });
    } catch { /* warmup is best-effort; never let it stop the tour */ }

    return () => { if (controls) controls.enabled = true; };
  }, [nonce, camera, controls]);

  /* SEEK state is applied from an effect, not from useFrame.  Pushing a large
     store patch from inside the r3f render loop on the very first frame gets
     dropped by the Canvas's own reconciler root — the store said floor 'T'
     while the scene went on drawing the ground floor.  An effect goes through
     the normal React path and lands every time. */
  const seek = useStore((s) => s.tourSeek);
  useEffect(() => {
    if (seek == null || !nonce) return;
    const { i } = locate(seek, BEATS);
    const { patch, enh } = stateAt(i);
    const st = useStore.getState();
    if (enh) st.setEnhancements(enh);
    st.setTourState(patch);
  }, [seek, nonce]);   // eslint-disable-line react-hooks/exhaustive-deps

  /** Put the camera and the store where they belong at time `ms`. */
  const place = (ms, store) => {
    const { i, p } = locate(ms, BEATS);
    const beat = BEATS[i];

    /* Only write the overlay fields when they actually change.  Setting
       zustand state every frame re-renders every subscriber sixty times a
       second for no reason. */
    const cap = beat.caption || '';
    const fade = fadeAt(ms);
    const prog = ms / TOUR_MS;
    /* One store write per frame re-renders every subscriber sixty times a
       second and lands DOM work in the middle of the render loop.  Only write
       when something visibly moved. */
    if (store.tourCaption !== cap
        || Math.abs(store.tourFade - fade) > 0.01
        || Math.abs(store.tourProgress - prog) > 0.006) {
      store.setTourState({ tourCaption: cap, tourFade: fade, tourProgress: prog });
    }
    const e0 = easeInOut(p);

    /* A walk beat drives the first-person rig instead of the orbit camera.
       WalkControls reads walker{} every frame and places the camera from it,
       so setting x/y here is enough; the look direction is ours because
       nothing has the pointer lock during a tour. */
    if (beat.walk) {
      const { from: w0, to: w1, look } = beat.walk;
      // the feet arrive at 55% of the beat; the head uses what is left
      const ew = easeInOut(Math.min(1, p / 0.55));
      walker.x = THREE.MathUtils.lerp(w0[0], w1[0], ew);
      walker.y = THREE.MathUtils.lerp(w0[1], w1[1], ew);
      walker.yaw = look ? look(p) : THREE.MathUtils.lerp(w0[2], w1[2], ew);
      walker.rel = 0;
      camera.rotation.set(0, walker.yaw, 0, 'YXZ');
      if (beat.during) beat.during(p, (patch) => store.setTourState(patch));
      return i;
    }

    const a = split(beat.from);
    const c = split(beat.to);
    const e = e0;
    const tgt = a.tgt.clone().lerp(c.tgt, e);
    const oa = toOrbit(a.pos, a.tgt);
    const oc = toOrbit(c.pos, c.tgt);
    camera.position.copy(fromOrbit({
      r: THREE.MathUtils.lerp(oa.r, oc.r, e),
      az: THREE.MathUtils.lerp(oa.az, shortAngle(oa.az, oc.az), e),
      el: THREE.MathUtils.lerp(oa.el, oc.el, e)
    }, tgt));
    if (controls) controls.target.copy(tgt);
    camera.lookAt(tgt);

    if (beat.during) beat.during(p, (patch) => store.setTourState(patch));
    return i;
  };

  useFrame((_, delta) => {
    const r = run.current;
    if (!r) return;
    const store = useStore.getState();
    if (!store.tourRunning) return;

    /* ---- frozen at one instant, for stills and for checking frames ----
       The cumulative cut is applied ONCE per seek target.  Re-applying it
       every frame calls setEnhancements() every frame, which rebuilds the
       entire model sixty times a second and leaves the renderer permanently
       half-built — which is exactly what a screenshot then captures. */
    if (store.tourSeek != null) {
      place(store.tourSeek, store);
      invalidate();
      return;
    }

    if (store.tourCountdown > 0) {
      store.setTourState({ tourCountdown: Math.max(0, store.tourCountdown - delta) });
      return;
    }

    r.elapsed += delta * 1000;

    if (r.elapsed >= TOUR_MS) {            // finished — hand everything back
      const b = r.before;
      if (b.enhancements) store.setEnhancements(b.enhancements);
      const rest = { ...b };
      delete rest.enhancements;
      store.setTourState(rest);
      store.endTour();
      if (controls) {
        controls.enabled = true;
        controls.target.copy(r.prevTarget);
        camera.position.copy(r.prevPos);
        camera.up.copy(r.prevUp);
        controls.update();
      }
      run.current = null;
      return;
    }

    // apply a beat's cut exactly once, when we cross into it
    const { i } = locate(r.elapsed, BEATS);
    const crossed = i !== r.lastBeat;
    if (crossed) {
      r.lastBeat = i;
      const set = BEATS[i].set;
      if (set) {
        const patch = { ...set };
        if (patch.enhancements) { store.setEnhancements(patch.enhancements); delete patch.enhancements; }
        store.setTourState(patch);
      }
    }
    place(r.elapsed, store);
  });

  return null;
}
