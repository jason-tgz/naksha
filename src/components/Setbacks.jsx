/* ============================================================================
   Setbacks.jsx — the statutory no-build strip along the front boundary.
   ----------------------------------------------------------------------------
   The client's note: the government mandates a 7'-0" gap between the road
   boundary and the house.  That is a constraint you cannot see in a render
   unless it is drawn, and "is there enough room at the front?" is exactly the
   sort of question that gets argued about instead of measured.

   So this draws it: the no-build strip shaded on the ground, a solid building
   line at its inner edge, and — because the design clears the rule by a good
   margin — a second band showing the slack actually left over.
   ========================================================================== */
import React, { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { CX, CZ, ftin, frontSetback } from '../lib/geometry';
import { useModel } from '../lib/useModel';
import { useStore } from '../store';

const GROUND = -7.4;      // just above the site pads, which sit at -8

function Band({ x0, x1, y0, y1, color, opacity, lift = 0 }) {
  return (
    <mesh
      position={[(x0 + x1) / 2 - CX, GROUND + lift, (y0 + y1) / 2 - CZ]}
      rotation={[-Math.PI / 2, 0, 0]}
      raycast={() => null}
    >
      <planeGeometry args={[x1 - x0, y1 - y0]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

export default function Setbacks() {
  const on = useStore((s) => s.setbacks);
  const { floors, site } = useModel();

  const info = useMemo(() => frontSetback(floors, site), [floors, site]);
  if (!on || !info || info.required == null) return null;

  const { boundaryInner, buildingLine, buildingFace, actual, required, complies } = info;
  const y0 = 0;
  const y1 = site.plot ? site.plot[3] : 459.5;

  return (
    <group>
      {/* the mandated no-build strip, hard against the boundary */}
      <Band x0={buildingLine} x1={boundaryInner} y0={y0} y1={y1}
            color="#c2542f" opacity={0.20} />

      {/* what the design actually leaves beyond the minimum */}
      {buildingFace < buildingLine && (
        <Band x0={buildingFace} x1={buildingLine} y0={y0} y1={y1}
              color="#3f7a4a" opacity={0.13} lift={0.05} />
      )}

      {/* the building line itself */}
      <Band x0={buildingLine - 1.6} x1={buildingLine + 1.6} y0={y0} y1={y1}
            color="#a03a1c" opacity={0.9} lift={0.1} />

      {/* and the face the house actually presents */}
      <Band x0={buildingFace - 1.2} x1={buildingFace + 1.2} y0={y0} y1={y1}
            color="#2f6b3c" opacity={0.85} lift={0.1} />

      <Html
        position={[(buildingFace + boundaryInner) / 2 - CX, 30, y1 * 0.22 - CZ]}
        center
        distanceFactor={760}
        zIndexRange={[12, 0]}
      >
        <div className="setback-tag">
          <b>Front setback</b>
          <span>{ftin(required)} required</span>
          <span className={complies ? 'ok' : 'bad'}>{ftin(actual)} built</span>
        </div>
      </Html>
    </group>
  );
}
