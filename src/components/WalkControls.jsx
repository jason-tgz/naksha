/* ============================================================================
   WalkControls.jsx — first-person walkthrough.
   ----------------------------------------------------------------------------
   WHY THIS IS SMOOTH (the previous hand-rolled version was not):
     * drei's PointerLockControls owns the mouse look.  It applies raw pointer
       deltas to a Euler once per event and never calls lookAt, so there is no
       per-frame re-aiming and therefore no jitter.
     * movement runs on a FIXED 120 Hz accumulator, so a dropped frame can no
       longer produce a large jump; velocity is damped rather than snapped.
     * the eye height eases toward its target (including up the stairs), so
       steps read as a smooth climb instead of a stutter.
   ========================================================================== */
import React, { useRef, useEffect, useMemo } from 'react';
import { PointerLockControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_ORDER, LEVELS } from '../data/floors';
import { useModel } from '../lib/useModel';
import { CX, CZ, collidersFor, stairHeightAt } from '../lib/geometry';
import { useStore } from '../store';

const WALK_SPEED = 58;    // in/s  (~4.8 ft/s, a relaxed indoor pace)
const RUN_SPEED = 116;
const ACCEL = 12;         // how fast we reach target velocity
const RADIUS = 10;        // the walker's shoulder radius, inches
const STEP = 1 / 120;     // fixed physics step

/** Shared walker state so the minimap can read it without re-rendering React. */
export const walker = { x: 900, y: 300, rel: 0, yaw: 0 };

export default function WalkControls({ enabled }) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const { floors, stairs } = useModel();

  const floorSel = useStore((s) => s.floor);
  const eyeHeight = useStore((s) => s.eyeHeight);
  const lookSpeed = useStore((s) => s.lookSpeed);
  const wallHeight = useStore((s) => s.wallHeight);
  const compound = useStore((s) => s.compound);
  const setFloor = useStore((s) => s.setFloor);

  const keys = useRef({});
  const vel = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const acc = useRef(0);
  const eased = useRef(0);

  const activeFloor = floorSel === 'ALL' || floorSel === 'EXT' ? 'G' : floorSel;

  const colliders = useMemo(() => {
    const out = {};
    for (const id of FLOOR_ORDER) out[id] = collidersFor(floors[id], wallHeight);
    return out;
  }, [wallHeight, floors]);

  /* keyboard */
  useEffect(() => {
    const down = (e) => { keys.current[e.key.toLowerCase()] = true; };
    const up = (e) => { keys.current[e.key.toLowerCase()] = false; };
    const blur = () => { keys.current = {}; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  /* Place the camera when walk mode starts or the floor is changed FROM THE UI.
     A floor change caused by walking up the stairs must not reset the walker —
     doing so dropped you back to the floor below halfway up. */
  const climbing = useRef(false);
  useEffect(() => {
    if (!enabled) return;
    if (climbing.current) { climbing.current = false; return; }
    walker.rel = 0;
    eased.current = 0;
    vel.current.set(0, 0, 0);
    camera.position.set(walker.x - CX, LEVELS[activeFloor] + eyeHeight, walker.y - CZ);
  }, [enabled, activeFloor, camera, eyeHeight]);

  const blocked = (nx, ny, onStair) => {
    if (compound) {
      if (nx < 12 || nx > 955 || ny < 8 || ny > 452) return true;
    } else if (nx < -160 || nx > 1240 || ny < -260 || ny > 700) return true;

    // the double-height void: you cannot walk on air
    const hole = floors[activeFloor].hole;
    if (hole && !onStair && walker.rel < 6 &&
        nx > hole[0] && nx < hole[2] && ny > hole[1] && ny < hole[3]) return true;

    if (onStair || walker.rel > 20) return false;
    for (const c of colliders[activeFloor]) {
      if (nx > c.x1 - RADIUS && nx < c.x2 + RADIUS &&
          ny > c.y1 - RADIUS && ny < c.y2 + RADIUS) return true;
    }
    return false;
  };

  useFrame((_, delta) => {
    if (!enabled) return;

    acc.current = Math.min(acc.current + delta, 0.25);
    const k = keys.current;
    const forward = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0);
    const strafe = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
    const speed = k.shift ? RUN_SPEED : WALK_SPEED;

    // camera yaw, taken from the controls rather than tracked separately
    camera.getWorldDirection(direction.current);
    const yaw = Math.atan2(direction.current.x, direction.current.z);
    walker.yaw = yaw;

    while (acc.current >= STEP) {
      acc.current -= STEP;

      // desired velocity in plan space
      const sy = Math.sin(yaw);
      const cy = Math.cos(yaw);
      let tx = 0;
      let ty = 0;
      if (forward || strafe) {
        // In plan space forward = (sin yaw, cos yaw).  The right-hand vector is
        // cross(forward, up) = (-cos yaw, sin yaw) — getting this sign wrong is
        // what made A and D swap in the earlier build.
        tx = sy * forward - cy * strafe;
        ty = cy * forward + sy * strafe;
        const len = Math.hypot(tx, ty) || 1;
        tx = (tx / len) * speed;
        ty = (ty / len) * speed;
      }

      vel.current.x += (tx - vel.current.x) * Math.min(1, ACCEL * STEP);
      vel.current.z += (ty - vel.current.z) * Math.min(1, ACCEL * STEP);

      const nx = walker.x + vel.current.x * STEP;
      const ny = walker.y + vel.current.z * STEP;

      const onStairX = stairHeightAt(stairs, nx, walker.y, activeFloor, walker.rel);
      if (!blocked(nx, walker.y, !!onStairX)) walker.x = nx;
      else vel.current.x = 0;

      const onStairY = stairHeightAt(stairs, walker.x, ny, activeFloor, walker.rel);
      if (!blocked(walker.x, ny, !!onStairY)) walker.y = ny;
      else vel.current.z = 0;

      // height: stairs or flat floor
      const onStair = stairHeightAt(stairs, walker.x, walker.y, activeFloor, walker.rel);
      const targetRel = onStair ? onStair.rel : 0;
      walker.rel += (targetRel - walker.rel) * Math.min(1, 10 * STEP);

      // crossing a whole storey moves you to the next floor
      const storey = LEVELS.F - LEVELS.G;
      if (onStair) {
        if (walker.rel > storey - 12 && onStair.stair.to !== activeFloor) {
          walker.rel -= storey;
          eased.current -= 0;          // keep the eye height continuous
          climbing.current = true;
          setFloor(onStair.stair.to);
        } else if (walker.rel < -storey + 12 && onStair.stair.from !== activeFloor) {
          walker.rel += storey;
          climbing.current = true;
          setFloor(onStair.stair.from);
        }
      }
    }

    // ease the eye height so stair treads do not pop
    const targetY = LEVELS[activeFloor] + walker.rel + eyeHeight;
    eased.current = eased.current || targetY;
    eased.current += (targetY - eased.current) * Math.min(1, 14 * delta);

    camera.position.set(walker.x - CX, eased.current, walker.y - CZ);
  });

  if (!enabled) return null;

  /* No `selector`: the panel lives inside the app container, so a selector would
     make every button click request the lock and the browser rejects a request
     made too soon after an exit ("cannot be immediately acquired"). Instead the
     canvas itself asks for the lock, guarded by a short cool-down. */
  return <PointerLockControls ref={controlsRef} pointerSpeed={lookSpeed} selector="#r3f-canvas" />;
}
