/* ============================================================================
   FlyControls.jsx — free camera.
   ----------------------------------------------------------------------------
   Walk mode is deliberately constrained: it keeps you at eye height, stops you
   at walls and carries you up stairs, which is what you want when the question
   is "what does this feel like to live in".  It is the wrong tool when the
   question is "let me get above that corner and look down at the roof".

   So this is the unconstrained one.  Mouse looks, WASD moves along whatever
   the camera is actually pointing at (pitch included, so you fly where you
   look), R and F lift and drop on the world vertical, Shift is faster.  No
   collision, no floor, no gravity.

   Look is PointerLockControls for the same reason walk mode uses it: raw
   pointer deltas applied to a Euler once per event, no per-frame re-aiming,
   no jitter.  Movement runs on the same fixed 120 Hz accumulator so a dropped
   frame cannot turn into a lurch.
   ========================================================================== */
import React, { useRef, useEffect } from 'react';
import { PointerLockControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';

const SPEED = 150;        // in/s, a shade over 12 ft/s
const BOOST = 460;        // with Shift held
const ACCEL = 9;          // how fast velocity reaches its target
const STEP = 1 / 120;     // fixed physics step

export default function FlyControls({ enabled }) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const flySpeed = useStore((s) => s.flySpeed);
  const lookSpeed = useStore((s) => s.lookSpeed);

  const keys = useRef({});
  const vel = useRef(new THREE.Vector3());
  const acc = useRef(0);
  const fwd = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());
  const want = useRef(new THREE.Vector3());

  useEffect(() => {
    if (!enabled) return;
    const down = (e) => {
      const k = e.key.toLowerCase();
      keys.current[k] = true;
      // stop the page scrolling out from under a pointer-locked view
      if ([' ', 'w', 'a', 's', 'd', 'r', 'f'].includes(k)) e.preventDefault();
    };
    const up = (e) => { keys.current[e.key.toLowerCase()] = false; };
    const blur = () => { keys.current = {}; };
    window.addEventListener('keydown', down, { passive: false });
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      keys.current = {};
      vel.current.set(0, 0, 0);
    };
  }, [enabled]);

  useFrame((_, delta) => {
    if (!enabled) return;
    acc.current += Math.min(delta, 0.25);

    while (acc.current >= STEP) {
      acc.current -= STEP;
      const k = keys.current;

      camera.getWorldDirection(fwd.current);
      right.current.crossVectors(fwd.current, camera.up).normalize();

      want.current.set(0, 0, 0);
      if (k.w || k.arrowup)    want.current.add(fwd.current);
      if (k.s || k.arrowdown)  want.current.sub(fwd.current);
      if (k.d || k.arrowright) want.current.add(right.current);
      if (k.a || k.arrowleft)  want.current.sub(right.current);
      if (k.r || k[' '])       want.current.y += 1;
      if (k.f)                 want.current.y -= 1;

      const top = (k.shift ? BOOST : SPEED) * flySpeed;
      if (want.current.lengthSq() > 0) want.current.normalize().multiplyScalar(top);

      vel.current.lerp(want.current, Math.min(1, ACCEL * STEP));
      camera.position.addScaledVector(vel.current, STEP);
    }
  });

  if (!enabled) return null;
  return <PointerLockControls ref={controlsRef} pointerSpeed={lookSpeed} selector="#r3f-canvas" />;
}
