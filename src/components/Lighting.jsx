/* ============================================================================
   Lighting.jsx — sun simulation plus the interior lamps.
   The sun follows a real solar path for the site and the date (data/site.js),
   mapped through the plan's true north.  The house fronts south-east, so in
   summer the sun clears the ridge behind and rakes across the front; in
   December it sits low enough to reach well into the south-facing rooms.
   ========================================================================== */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_ORDER, LEVELS, DIMS } from '../data/floors';
import { useFloors } from '../lib/useModel';
import { CX, CZ } from '../lib/geometry';
import { useStore } from '../store';
import { solarPosition, planFromBearing } from '../data/site';

/**
 * Sun direction, intensity and sky colour for a clock hour and a day of year.
 * The angles come from a REAL solar model for the site (see data/site.js) and
 * are mapped through the plan's true north, so "how does the light fall in
 * this room at 4pm in December" is an actual answer rather than a look.
 * The arc used to be a hardcoded sweep in plan coordinates that had no
 * relationship to north at all.
 */
export function sunState(hour, doy) {
  const { altitude, azimuth } = solarPosition(doy, hour);
  const plan = planFromBearing(azimuth);

  const altR = (altitude * Math.PI) / 180;
  const R = 2600;
  const horiz = Math.cos(altR) * R;
  const dir = new THREE.Vector3(plan.x * horiz, Math.sin(altR) * R, plan.y * horiz);

  // brightness ramps in over the first 30 degrees, as it does in life
  const day = Math.max(0, Math.min(1, altitude / 30));
  const warmth = 1 - Math.min(1, Math.max(0, altitude) / 28);
  const color = new THREE.Color(1, 0.93 - 0.24 * warmth, 0.84 - 0.42 * warmth);
  const sky = new THREE.Color().setHSL(0.58, 0.5, day < 0.03 ? 0.08 : 0.18 + 0.55 * day);

  return { dir, day, color, sky, intensity: 2.6 * day + 0.04, altitude, azimuth };
}

/* A coarse sample of the sky dome.  Five directions is enough to separate
   "under an opening" from "deep in the plan" without a shadow map per degree;
   the weights sum to about one hemisphere light's worth of illuminance. */
const SKY_RAYS = [
  { d: [0, 1, 0], w: 0.30 },                                 // zenith — this is the one the rooflight needs
  { d: [0.283, 0.743, 0.606], w: 0.15 },
  { d: [0.606, 0.743, -0.283], w: 0.15 },
  { d: [-0.283, 0.743, -0.606], w: 0.15 },
  { d: [-0.606, 0.743, 0.283], w: 0.15 }
];

/* One sample of the sky dome.  Split out purely so its shadow map can be
   released the moment the toggle goes off — an unmounted light keeps its
   render target alive otherwise, and five 1024x1024 depth buffers is not
   something to leave lying around on a machine that just asked for them to
   stop. */
function SkyRay({ ray, day }) {
  const ref = useRef();
  useEffect(() => () => {
    const sh = ref.current && ref.current.shadow;
    if (sh && sh.map) { sh.map.dispose(); sh.map = null; }
  }, []);
  return (
    <directionalLight
      ref={ref}
      position={[ray.d[0] * 2400, ray.d[1] * 2400, ray.d[2] * 2400]}
      intensity={ray.w * (0.35 + 0.95 * day)}
      color="#cfe0f5"
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-bias={-0.0006}
      shadow-normalBias={2}
      shadow-camera-left={-950}
      shadow-camera-right={950}
      shadow-camera-top={950}
      shadow-camera-bottom={-950}
      shadow-camera-near={100}
      shadow-camera-far={5600}
    />
  );
}

export default function Lighting() {
  const floors = useFloors();
  const sunTime = useStore((s) => s.sunTime);
  const sunDay = useStore((s) => s.sunDay);
  const interiorLights = useStore((s) => s.interiorLights);
  const floorSel = useStore((s) => s.floor);
  const roof = useStore((s) => s.roof);
  const mode = useStore((s) => s.mode);

  const sunRef = useRef();
  const { scene, gl } = useThree();

  const state = useMemo(() => sunState(sunTime, sunDay), [sunTime, sunDay]);

  /* Publish the angles so the panel can show them.  This used to run inside a
     useMemo — i.e. a store write DURING render — which schedules an extra
     render pass every time it fires.  Harmless at one change per slider drag;
     a stutter when the tour sweeps the sun sixty times a second. */
  const setSunInfo = useStore((s) => s.setSunInfo);
  useEffect(() => {
    setSunInfo({ altitude: state.altitude, azimuth: state.azimuth });
  }, [state, setSunInfo]);

  useFrame(() => {
    if (sunRef.current) {
      sunRef.current.position.copy(state.dir);
      sunRef.current.color.copy(state.color);
      sunRef.current.intensity = state.intensity;
    }
    scene.background = state.sky;
    if (scene.fog) scene.fog.color.copy(state.sky);
    gl.toneMappingExposure = state.day > 0.05 ? 1 : 1.3;
  });

  const enclosed = roof || mode === 'walk';
  const skyDome = useStore((st) => st.skyDome);

  const lampsVisible = (id) => {
    if (!interiorLights) return false;
    if (floorSel === 'ALL' || floorSel === 'EXT') return true;
    if (id === floorSel) return true;
    if ((roof || mode === 'walk') && floorSel === 'G' && id === 'F') return true;
    if ((roof || mode === 'walk') && floorSel === 'F' && id === 'T') return true;
    return false;
  };

  return (
    <group>
      <hemisphereLight
        args={['#cfe4ff', '#9c8f78', (interiorLights ? 0.12 : 0) + (skyDome ? 0.17 : 0.24) + (skyDome ? 0.36 : 0.55) * state.day]}
      />
      {/* With a ceiling overhead nothing bounces, so interiors fall to almost
          flat shadow.  Lift the fill only when the model is actually enclosed,
          which keeps the exterior views from washing out. */}
      {/* "Lights" is a gentle lift, not a flood.  The thing that actually makes
          the inside readable with it on is Structure dropping the shadow
          casters overhead, so daylight falls straight in — washing the rooms
          with flat white ambient instead just killed every shadow in them. */}
      <ambientLight
        intensity={(interiorLights ? 0.22 : 0) + (enclosed ? 0.24 : 0.07) + 0.11 * state.day}
      />

      {/* DIFFUSE SKY.  A hemisphere light is uniform: it lights the inside of a
          sealed box exactly as brightly as the garden, so the stair void got no
          credit for being open and a deep room got no penalty for being deep.
          These few dim directionals sample the sky dome and each casts a
          shadow, so daylight gains where the building is open to sky.

          It is NOT global illumination.  It models occlusion, not bounce:
          nothing here carries light off a lit floor and back onto a shaded
          wall, which is the effect that actually fills a real room.  So it is
          deliberately ADDITIVE over the flat ambient rather than replacing it
          — subtracting instead just made the house dark.  Bounce needs the
          path tracer. */}
      {skyDome && SKY_RAYS.map((r, i) => (
        <SkyRay key={i} ray={r} day={state.day} />
      ))}
      <directionalLight
        ref={sunRef}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={2}
        shadow-camera-left={-950}
        shadow-camera-right={950}
        shadow-camera-top={950}
        shadow-camera-bottom={-950}
        shadow-camera-near={100}
        shadow-camera-far={5600}
      />
      {FLOOR_ORDER.map((id) =>
        lampsVisible(id)
          ? (floors[id].lights || []).map((p, i) => (
              <pointLight
                key={`${id}${i}`}
                position={[p[0] - CX, LEVELS[id] + DIMS.wallHeight - 16, p[1] - CZ]}
                intensity={1.1}
                distance={420}
                decay={2}
                color="#ffd9a6"
              />
            ))
          : null
      )}
    </group>
  );
}
