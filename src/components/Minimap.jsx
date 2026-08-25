/* ============================================================================
   Minimap.jsx — a live 2D plan of the current floor with the walker's position.
   Drawn straight from floors.js, so it can never drift from the 3D model.
   ========================================================================== */
import React, { useRef, useEffect } from 'react';
import { useFloors } from '../lib/useModel';
import { slabPoly } from '../lib/geometry';
import { useStore } from '../store';
import { walker } from './WalkControls';

export default function Minimap() {
  const floors = useFloors();
  const ref = useRef();
  const floorSel = useStore((s) => s.floor);
  const mode = useStore((s) => s.mode);
  const id = floorSel === 'ALL' || floorSel === 'EXT' ? 'G' : floorSel;

  useEffect(() => {
    let raf;
    const draw = () => {
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      const floor = floors[id];
      const s = c.width / 990;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#f4f2ec';
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.fillStyle = '#e3ded2';
      for (const sl of floor.slabs || []) {
        const poly = slabPoly(sl);
        ctx.beginPath();
        poly.forEach((p, i) => (i ? ctx.lineTo(p.x * s, p.y * s) : ctx.moveTo(p.x * s, p.y * s)));
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#3a3d40';
      ctx.lineWidth = 1.5;
      for (const w of floor.walls || []) {
        ctx.beginPath();
        ctx.moveTo(w[0] * s, w[1] * s);
        ctx.lineTo(w[2] * s, w[3] * s);
        ctx.stroke();
      }
      ctx.strokeStyle = '#9dbccd';
      ctx.lineWidth = 1.2;
      for (const w of floor.rails || []) {
        ctx.beginPath();
        ctx.moveTo(w[0] * s, w[1] * s);
        ctx.lineTo(w[2] * s, w[3] * s);
        ctx.stroke();
      }
      if (mode === 'walk') {
        ctx.fillStyle = '#d07040';
        ctx.beginPath();
        ctx.arc(walker.x * s, walker.y * s, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d07040';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(walker.x * s, walker.y * s);
        ctx.lineTo(
          (walker.x + 24 * Math.sin(walker.yaw)) * s,
          (walker.y + 24 * Math.cos(walker.yaw)) * s
        );
        ctx.stroke();
      }
    };

    // The marker is the only animated part.  A static plan needs one paint,
    // not a 60 Hz canvas redraw while orbiting or editing furniture.
    const tick = () => {
      draw();
      if (mode === 'walk') raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [floors, id, mode]);

  return (
    <div className="mapbox">
      <canvas ref={ref} width={214} height={102} />
      <div className="maplabel">{floors[id].name}</div>
    </div>
  );
}
