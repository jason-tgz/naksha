/* ============================================================================
   ViewDirector.jsx — the camera presets (Reset / Front / Plan) and the
   "walk me back to the gate" rescue.  Lives inside the Canvas so it can reach
   the camera and the default OrbitControls.
   ========================================================================== */
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { LEVELS } from '../data/floors';
import { CX, CZ } from '../lib/geometry';
import { useFloors } from '../lib/useModel';
import { useStore } from '../store';
import { walker } from './WalkControls';

export default function ViewDirector() {
  const { camera, controls } = useThree();
  const view = useStore((s) => s.view);
  const floorSel = useStore((s) => s.floor);
  const mode = useStore((s) => s.mode);
  const roomFocus = useStore((s) => s.roomFocus);
  const floors = useFloors();

  useEffect(() => {
    if (!view.name) return;
    const level = LEVELS[floorSel === 'ALL' || floorSel === 'EXT' ? 'G' : floorSel] || 0;

    if (mode === 'walk') {
      // rescue moves for the walkthrough
      if (view.name === 'gate') { walker.x = 900; walker.y = 300; walker.rel = 0; }
      if (view.name === 'reset') { walker.x = 900; walker.y = 300; walker.rel = 0; }
      return;
    }
    if (!controls) return;

    if (view.name === 'room' && roomFocus) {
      const room = (floors[roomFocus.floor]?.rooms || []).find((r) => r.n === roomFocus.name);
      if (!room) return;
      const [x, y, w, d] = room.r;
      const distance = Math.max(190, Math.max(w, d) * 1.15);
      controls.target.set(x + w / 2 - CX, LEVELS[roomFocus.floor] + 54, y + d / 2 - CZ);
      camera.position.set(
        x + w / 2 + distance * 0.72 - CX,
        LEVELS[roomFocus.floor] + Math.max(150, distance * 0.64),
        y + d / 2 + distance * 0.72 - CZ
      );
      camera.up.set(0, 1, 0);
    } else if (view.name === 'cam') {
      const c = useStore.getState().cam;
      if (c) {
        camera.position.set(c[0] - CX, c[1], c[2] - CZ);
        controls.target.set(c[3] - CX, c[4], c[5] - CZ);
        camera.up.set(0, 1, 0);
      }
    } else if (view.name === 'reset') {
      controls.target.set(0, level + 70, 0);
      camera.position.set(-980, level + 780, 900);
      camera.up.set(0, 1, 0);
    } else if (view.name === 'front') {
      controls.target.set(480 - CX, 120, 160 - CZ);
      camera.position.set(1250 - CX, 300, 620 - CZ);
      camera.up.set(0, 1, 0);
    } else if (view.name === 'plan') {
      controls.target.set(0, level, 0);
      camera.position.set(0, level + 1750, 0.5);
      camera.up.set(0, 0, -1);   // row F at the top, exactly like the sheets
    }
    camera.updateProjectionMatrix();
    controls.update();
  }, [view, camera, controls, floorSel, mode, roomFocus, floors]);

  return null;
}
