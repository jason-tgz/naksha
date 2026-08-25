/* ============================================================================
   Comments.jsx — click anywhere in the model to pin a note to that exact spot.
   The note records the floor, the plan coordinates in inches, and the room it
   landed in, then the dev server writes the list to comments.json.
   ========================================================================== */
import React, { useEffect, useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVELS } from '../data/floors';
import { useFloors } from '../lib/useModel';
import { CX, CZ, roomAt, ftin } from '../lib/geometry';
import { useStore } from '../store';

export default function Comments() {
  const floors = useFloors();
  const mode = useStore((s) => s.mode);
  const floorSel = useStore((s) => s.floor);
  const comments = useStore((s) => s.comments);
  const addComment = useStore((s) => s.addComment);
  const removeComment = useStore((s) => s.removeComment);
  const loadComments = useStore((s) => s.loadComments);

  const { scene, camera, gl } = useThree();
  const ray = useMemo(() => new THREE.Raycaster(), []);

  useEffect(() => { loadComments(); }, [loadComments]);

  useEffect(() => {
    if (mode !== 'comment') return;
    const el = gl.domElement;
    const onClick = (ev) => {
      const r = el.getBoundingClientRect();
      const v = new THREE.Vector2(
        ((ev.clientX - r.left) / r.width) * 2 - 1,
        -((ev.clientY - r.top) / r.height) * 2 + 1
      );
      ray.setFromCamera(v, camera);
      const hit = ray
        .intersectObjects(scene.children, true)
        .find((h) => h.object.visible && h.object.type === 'Mesh');
      if (!hit) return;

      const floor = floorSel === 'ALL' || floorSel === 'EXT' ? 'G' : floorSel;
      const x = Math.round(hit.point.x + CX);
      const y = Math.round(hit.point.z + CZ);
      const room = roomAt(floors[floor], x, y);
      const where = room ? room.n : 'outside any room';

      // eslint-disable-next-line no-alert
      const text = window.prompt(`Note about ${where}  (${ftin(x)} , ${ftin(y)})`, '');
      if (!text) return;
      addComment({
        floor,
        x,
        y,
        z: Math.round(hit.point.y - LEVELS[floor]),
        room: where,
        text
      });
    };
    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [mode, floorSel, scene, camera, gl, ray, addComment]);

  const visible = comments.filter(
    (c) => !c.done && (floorSel === 'ALL' || floorSel === 'EXT' || c.floor === floorSel)
  );

  return (
    <group>
      {visible.map((c, i) => (
        <group key={c.id} position={[c.x - CX, LEVELS[c.floor] + (c.z || 0) + 6, c.y - CZ]}>
          <mesh>
            <sphereGeometry args={[5, 16, 16]} />
            <meshBasicMaterial color="#d7263d" />
          </mesh>
          <Html center distanceFactor={520} zIndexRange={[20, 0]}>
            <div className="comment-pin" title={c.text}>
              <b>{i + 1}</b>
              <span>{c.text}</span>
              <button
                onClick={(e) => { e.stopPropagation(); removeComment(c.id); }}
                title="delete this note"
              >
                ×
              </button>
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}
