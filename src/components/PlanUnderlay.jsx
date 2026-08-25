/* ============================================================================
   PlanUnderlay.jsx — the architect's sheet laid under the model, to scale.
   ----------------------------------------------------------------------------
   WHY THIS EXISTS
   Almost every review round on this project has been some version of "is this
   wall in the right place".  Answering it meant reading coordinates out of
   floors.js and comparing them to a drawing by eye, which is slow and is how
   several walls stayed wrong for weeks.

   With the sheet lying on the floor plane at true scale, the answer is a
   glance: anything that does not sit on its printed line is wrong.  The
   calibration lives in data/sheets.js and can be nudged live, so a sheet that
   is a little off can be walked into place instead of re-measured.
   ========================================================================== */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { SHEETS, sheetExtent } from '../data/sheets';
import { LEVELS } from '../data/floors';
import { CX, CZ } from '../lib/geometry';
import { useStore } from '../store';

function Sheet({ id, cal, opacity }) {
  const tex = useTexture(SHEETS[id].file);

  useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
  }, [tex]);

  const { geom, mid } = useMemo(() => {
    const e = sheetExtent(cal);
    const w = e.x1 - e.x0;
    const d = e.y1 - e.y0;
    const g = new THREE.PlaneGeometry(w, d);
    /* Lay the plane flat.  rotateX(-90) sends the plane's +Y to world -Z,
       i.e. to plan -y, which is the TOP of a plan view (row F).  Texture v=1 is
       the top of the image, so the two already agree — flipping v here put the
       sheet on upside down. */
    g.rotateX(-Math.PI / 2);
    return {
      geom: g,
      mid: [(e.x0 + e.x1) / 2 - CX, 0, (e.y0 + e.y1) / 2 - CZ]
    };
  }, [cal]);

  const level = LEVELS[id] ?? 0;

  return (
    <mesh
      geometry={geom}
      position={[mid[0], level + 0.9, mid[2]]}
      renderOrder={999}
      raycast={() => null}
    >
      {/* depthTest off so the sheet draws OVER the model.  The whole point is
          to compare lines against it, and a drawing hidden under the floor
          compares nothing. */}
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={opacity}
        depthWrite={false}
        depthTest={false}
        toneMapped={false}
      />
    </mesh>
  );
}

export default function PlanUnderlay() {
  const on = useStore((s) => s.underlay);
  const opacity = useStore((s) => s.underlayOpacity);
  const nudge = useStore((s) => s.underlayNudge);
  const floorSel = useStore((s) => s.floor);

  const id = floorSel === 'ALL' || floorSel === 'EXT' ? 'G' : floorSel;
  const cal = useMemo(() => {
    const base = SHEETS[id];
    const n = nudge[id] || { dx: 0, dy: 0, ds: 0 };
    return { ax: base.ax + n.dx, ay: base.ay + n.dy, s: base.s + n.ds };
  }, [id, nudge]);

  if (!on) return null;
  return (
    <React.Suspense fallback={null}>
      <Sheet id={id} cal={cal} opacity={opacity} />
    </React.Suspense>
  );
}
