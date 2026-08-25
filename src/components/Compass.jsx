/* ============================================================================
   Compass.jsx — a north arrow that tracks the camera.
   ----------------------------------------------------------------------------
   NORTH IS NOT ARBITRARY.  It is fixed by the plan's own coordinate system,
   stated at the top of floors.js:

       x = 0 is grid line 1, the REAR of the plot, which is NORTH-WEST
       x grows toward grid 8, the front and the gate, which is SOUTH-EAST
       y = 0 is row F, which is NORTH-EAST
       y grows toward row A', the parking side, which is SOUTH-WEST

   So the plan is a 45-degree rotated frame: +x runs on bearing 135 (SE) and
   +y on bearing 225 (SW).  True north is therefore the direction that is
   negative in BOTH — the corner where grid 1 meets row F.

       north (plan) = (-1, -1) / sqrt(2)

   which also agrees with the client's own note that the house fronts SE.
   ========================================================================== */
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/** Unit vector pointing at true north, in PLAN coordinates. */
export const NORTH_PLAN = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };

/** Shared with the DOM rose; updated every frame without re-rendering React. */
export const compass = { deg: 0 };

/**
 * Lives INSIDE the Canvas.  Works out where north lies on screen and writes the
 * angle out; the rose itself is plain DOM so this costs no React renders.
 */
export function CompassTracker() {
  const { camera } = useThree();
  const north = useRef(new THREE.Vector3(NORTH_PLAN.x, 0, NORTH_PLAN.y));
  const tmp = useRef(new THREE.Vector3());
  const q = useRef(new THREE.Quaternion());

  useFrame(() => {
    /* Rotate the north vector into CAMERA space.  There, +x is screen-right
       and +y is screen-up whatever the camera is doing — which matters because
       the plan view looks straight down, where a "flatten the forward vector
       onto the ground" approach degenerates and gives a meaningless answer. */
    q.current.copy(camera.quaternion).invert();
    tmp.current.copy(north.current).applyQuaternion(q.current);

    // CSS rotate() is clockwise from 12 o'clock
    compass.deg = (Math.atan2(tmp.current.x, tmp.current.y) * 180) / Math.PI;
  });

  return null;
}

/** The rose itself — plain DOM, outside the Canvas. */
export function CompassRose() {
  const ref = useRef();

  useEffect(() => {
    let raf;
    const tick = () => {
      const el = ref.current;
      if (el) el.style.transform = `rotate(${compass.deg.toFixed(1)}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="compass" title="True north — grid 1 is north-west, row F is north-east, so the house fronts south-east">
      <div className="compass-dial" ref={ref}>
        <svg viewBox="-50 -50 100 100" width="52" height="52">
          <circle cx="0" cy="0" r="46" className="c-ring" />
          {[0, 90, 180, 270].map((a) => (
            <line key={a} x1="0" y1="-46" x2="0" y2="-38"
                  className="c-tick" transform={`rotate(${a})`} />
          ))}
          {[45, 135, 225, 315].map((a) => (
            <line key={a} x1="0" y1="-46" x2="0" y2="-42"
                  className="c-tick minor" transform={`rotate(${a})`} />
          ))}
          {/* needle: filled half points north */}
          <polygon points="0,-34 10,10 0,2" className="c-north" />
          <polygon points="0,-34 -10,10 0,2" className="c-northlight" />
          <polygon points="0,34 10,-10 0,-2" className="c-south" />
          <polygon points="0,34 -10,-10 0,-2" className="c-southlight" />
          <circle cx="0" cy="0" r="3.4" className="c-hub" />
          <text x="0" y="-22" className="c-n">N</text>
        </svg>
      </div>
    </div>
  );
}
