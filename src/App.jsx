import React, { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import Scene from './components/Scene';
import ViewDirector from './components/ViewDirector';
import TourOverlay from './components/TourOverlay';
import Ui from './components/Ui';
import ErrorBoundary from './components/ErrorBoundary';
import Resizer from './components/Resizer';
import { useStore } from './store';
import { validateGeometry } from './data/floors';
import { getModel } from './data/model';
import { ENHANCEMENT_IDS } from './data/enhancements';
import { validateLayout } from './lib/layout';

export default function App() {
  const mode = useStore((s) => s.mode);
  const items = useStore((s) => s.items);
  const orbitRef = useRef();
  const tourRunning = useStore((s) => s.tourRunning);
  const checked = useRef(false);

  /* Optional URL overrides, handy for screenshots and bug reports:
       ?floor=G|F|T|ALL|EXT   ?view=reset|front|plan   ?sun=9.5
       ?ui=0                  hide the control panel
       ?furnished=0 ?labels=1 ?roof=1
       ?facade=brick-light     front-elevation scheme (see data/facades.js)
       ?tour=1[&rec=1]         play the guided tour, optionally recording it
       ?tourAt=9000            freeze the tour at that millisecond (stills)
       ?cam=px,py,pz,tx,ty,tz  camera and target in PLAN inches
     The camera override in particular lets a close-up of any junction be
     reproduced exactly, which is how the wall joins get checked. */
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const st = useStore.getState();
    const flag = (k) => (q.has(k) ? q.get(k) !== '0' : null);

    const f = q.get('floor');
    if (f) st.setFloor(f);
    if (q.get('sun')) st.setSunTime(parseFloat(q.get('sun')));
    if (q.get('wallh')) st.setWallHeight(parseFloat(q.get('wallh')));
    if (q.get('day')) st.setSunDay(parseInt(q.get('day'), 10));
    if (q.get('facade')) st.setFacade(q.get('facade'));   // none | screen-stone | framed-volume
    if (flag('ui') !== null) st.setHideUi(!flag('ui'));
    for (const k of ['furnished', 'labels', 'roof', 'compound', 'interiorLights', 'underlay', 'curtains', 'doorLeaves', 'skyDome']) {
      const val = flag(k);
      if (val !== null && useStore.getState()[k] !== val) st.toggle(k);
    }

    // ?enh=yoga-to-lift,terrace-direct   (or ?enh=all / ?enh=none)
    const enh = q.get('enh');
    if (enh !== null) {
      const wanted = enh.split(',').map((x) => x.trim()).filter(Boolean);
      const patch = {};
      for (const id of ENHANCEMENT_IDS) {
        patch[id] = enh === 'all' || wanted.includes(id);
      }
      st.setEnhancements(patch);
      if (q.get('enhlist') === '1' && !useStore.getState().showEnhancements) {
        st.toggle('showEnhancements');
      }
    }

    // ?tour=1 plays the guided run on load; &rec=1 also records the canvas
    if (q.get('tour') === '1') {
      setTimeout(() => st.startTour({ record: q.get('rec') === '1' }), 400);
    }
    // ?tourAt=9000 freezes the tour at that millisecond — one exact frame
    if (q.get('tourAt')) {
      const at = parseInt(q.get('tourAt'), 10);
      if (Number.isFinite(at)) setTimeout(() => st.startTour({ seek: at }), 300);
    }

    const cam = q.get('cam');
    if (cam) {
      const n = cam.split(',').map(Number);
      if (n.length === 6 && n.every(Number.isFinite)) st.setCam(n);
      setTimeout(() => st.requestView('cam'), 80);
    } else if (q.get('view')) {
      setTimeout(() => st.requestView(q.get('view')), 80);
    }
  }, []);

  // one-off sanity check of the plan data and the furniture placement
  useEffect(() => {
    if (checked.current || !import.meta.env.DEV) return;
    checked.current = true;
    validateGeometry();
    const m = getModel(useStore.getState().enhancements);
    const problems = validateLayout(items, m.floors, m.stairs);
    if (problems.length) {
      console.warn('[layout] placement problems:\n  ' + problems.join('\n  '));
    }
  }, [items]);

  return (
    <div id="lock-target" className="app">
      {/* A 2x device-pixel ratio quadruples shaded pixels.  Demand rendering
          keeps plan inspection idle; first-person movement still needs a loop —
          and so does the guided tour, which is driven from useFrame and would
          otherwise sit on its countdown forever. */}
      <Canvas
        shadows
        dpr={[1, 1.5]}
        frameloop={mode === 'walk' || mode === 'fly' || tourRunning ? 'always' : 'demand'}
        resize={{ debounce: 0, scroll: false }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        camera={{ fov: 52, near: 4, far: 30000, position: [-980, 780, 900] }}
        /* preserveDrawingBuffer so the tour recorder can copy finished
            frames out of the canvas; without it the buffer is already
            cleared by the time a compositor gets to read it. */
        gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          // PointerLockControls locks on a click on this element only, so
          // clicking the control panel never requests the lock.
          gl.domElement.id = 'r3f-canvas';
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        <ErrorBoundary>
          <Resizer />
          <Scene orbitRef={orbitRef} />
          <ViewDirector />
        </ErrorBoundary>
      </Canvas>
      <Ui />
      <TourOverlay />
      {mode === 'walk' && <div className="crosshair" />}
    </div>
  );
}
