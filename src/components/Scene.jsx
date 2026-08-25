/* ============================================================================
   Scene.jsx — the contents of the <Canvas>: structure, site, furniture,
   lighting, controls, room picking and the measure tool.
   ========================================================================== */
import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Line, OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Structure from './Structure';
import Site from './Site';
import FurnitureLayer from './FurnitureLayer';
import Lighting from './Lighting';
import WalkControls from './WalkControls';
import FlyControls from './FlyControls';
import Comments from './Comments';
import { CompassTracker } from './Compass';
import PlanUnderlay from './PlanUnderlay';
import FovRig from './FovRig';
import Facade from './Facade';
import Tour from './Tour';
import { FLOOR_ORDER, LEVELS } from '../data/floors';
import { useFloors } from '../lib/useModel';
import { CX, CZ, ftin, sqft, roomAt, slabBounds } from '../lib/geometry';
import { useStore } from '../store';

/* Invisible planes over each slab so a click can resolve which room it hit. */
function RoomPicker() {
  const floors = useFloors();
  const floorSel = useStore((s) => s.floor);
  const mode = useStore((s) => s.mode);
  const roof = useStore((s) => s.roof);
  const setRoomInfo = useStore((s) => s.setRoomInfo);
  const select = useStore((s) => s.select);
  const focusRoom = useStore((s) => s.focusRoom);

  const active = useMemo(() => {
    if (floorSel === 'ALL' || floorSel === 'EXT') return FLOOR_ORDER;
    const list = [floorSel];
    if (roof && floorSel === 'G') list.push('F');
    if (roof && floorSel === 'F') list.push('T');
    return list;
  }, [floorSel, roof]);

  if (mode !== 'orbit' && mode !== 'roomfocus') return null;

  return (
    <group>
      {active.map((id) =>
        (floors[id].slabs || []).map((s, i) => {
          const b = slabBounds(s);
          return (
          <mesh
            key={`${id}-${i}`}
            position={[(b.x1 + b.x2) / 2 - CX, LEVELS[id] + 0.6, (b.y1 + b.y2) / 2 - CZ]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              const x = e.point.x + CX;
              const y = e.point.z + CZ;
              const room = roomAt(floors[id], x, y);
              select(null);
              setRoomInfo(
                room
                  ? { name: room.n, dims: room.d, area: sqft(room.r[2], room.r[3]), floor: id }
                  : null
              );
              if (room && mode === 'roomfocus') focusRoom({ floor: id, name: room.n });
            }}
          >
            <planeGeometry args={[b.x2 - b.x1, b.y2 - b.y1]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          );
        })
      )}
    </group>
  );
}

/* The dimension label, drawn as a SPRITE rather than a drei <Html> overlay.
   Html is a DOM node positioned over the canvas, so it is invisible to
   canvas.captureStream() and never appeared in the recorded video. A sprite
   is real scene content and records like everything else. */
function MeasureTag({ position, text }) {
  const map = useMemo(() => {
    const pad = 18;
    const fs = 52;
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    g.font = `600 ${fs}px ui-sans-serif, system-ui, sans-serif`;
    const w = Math.ceil(g.measureText(text).width) + pad * 2;
    const h = fs + pad * 2;
    c.width = w; c.height = h;
    const g2 = c.getContext('2d');
    g2.fillStyle = '#c2542f';
    if (g2.roundRect) { g2.beginPath(); g2.roundRect(0, 0, w, h, 14); g2.fill(); }
    else g2.fillRect(0, 0, w, h);
    g2.font = `600 ${fs}px ui-sans-serif, system-ui, sans-serif`;
    g2.fillStyle = '#fff';
    g2.textAlign = 'center';
    g2.textBaseline = 'middle';
    g2.fillText(text, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [text]);

  const aspect = map.image.width / map.image.height;
  const H = 15;                       // inches tall in world space
  return (
    <sprite position={position} scale={[H * aspect, H, 1]}>
      <spriteMaterial map={map} transparent depthTest={false} />
    </sprite>
  );
}

/* Two-click measure tool. */
function MeasureTool() {
  const mode = useStore((s) => s.mode);
  const setMeasureText = useStore((s) => s.setMeasureText);
  const [pts, setPts] = useState([]);
  const pins = useStore((s) => s.measurePins);
  const { scene, camera, gl } = useThree();
  const ray = useMemo(() => new THREE.Raycaster(), []);

  useEffect(() => {
    if (mode !== 'measure') { setPts([]); setMeasureText(''); }
  }, [mode, setMeasureText]);

  useEffect(() => {
    if (mode !== 'measure') return;
    const el = gl.domElement;
    const onClick = (ev) => {
      const r = el.getBoundingClientRect();
      const v = new THREE.Vector2(
        ((ev.clientX - r.left) / r.width) * 2 - 1,
        -((ev.clientY - r.top) / r.height) * 2 + 1
      );
      ray.setFromCamera(v, camera);
      const hits = ray.intersectObjects(scene.children, true)
        .filter((hi) => hi.object.visible && hi.object.type === 'Mesh');
      if (!hits.length) return;
      const p = hits[0].point.clone();
      setPts((prev) => {
        if (prev.length >= 2) return [p];
        const next = [...prev, p];
        if (next.length === 2) {
          const d3 = next[0].distanceTo(next[1]);
          const dh = Math.hypot(next[0].x - next[1].x, next[0].z - next[1].z);
          setMeasureText(`Distance ${ftin(d3)}   ·   horizontal ${ftin(dh)}`);
        } else {
          setMeasureText('First point set — click the second point.');
        }
        return next;
      });
    };
    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [mode, camera, gl, scene, ray, setMeasureText]);

  /* A scripted dimension, for the tour.  The interactive tool needs two
     clicks, which a recording cannot make, so the storyboard can hand it the
     two points directly and it draws the same line with the same readout. */
  if (pins && pins.length === 2) {
    const a = new THREE.Vector3(pins[0][0] - CX, pins[0][1], pins[0][2] - CZ);
    const b = new THREE.Vector3(pins[1][0] - CX, pins[1][1], pins[1][2] - CZ);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    return (
      <group>
        {[a, b].map((p2, i) => (
          <mesh key={i} position={p2}>
            <sphereGeometry args={[3.4, 14, 14]} />
            <meshBasicMaterial color="#d07040" />
          </mesh>
        ))}
        <Line points={[a, b]} color="#d07040" lineWidth={3} />
        <MeasureTag position={[mid.x, mid.y + 14, mid.z]} text={ftin(a.distanceTo(b))} />
      </group>
    );
  }

  if (mode !== 'measure') return null;
  return (
    <group>
      {pts.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[4, 14, 14]} />
          <meshBasicMaterial color="#d07040" />
        </mesh>
      ))}
      {pts.length === 2 && (
        <Line points={[pts[0], pts[1]]} color="#d07040" lineWidth={2} />
      )}
    </group>
  );
}

export default function Scene({ orbitRef }) {
  const mode = useStore((s) => s.mode);
  const { scene } = useThree();

  useEffect(() => {
    scene.fog = new THREE.Fog('#dfe8ef', 4200, 17000);
  }, [scene]);

  return (
    <group>
      <Lighting />
      <Site />
      <Structure />
      <FurnitureLayer />
      <RoomPicker />
      <MeasureTool />
      <Comments />
      <CompassTracker />
      <PlanUnderlay />
      <FovRig />
      <Facade />
      <Tour />

      <OrbitControls
        ref={orbitRef}
        makeDefault
        enabled={mode !== 'walk' && mode !== 'fly'}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        panSpeed={0.9}
        zoomSpeed={0.9}
        minDistance={90}
        maxDistance={7000}
        maxPolarAngle={Math.PI / 2 - 0.02}
        target={[0, 70, 0]}
      />
      <WalkControls enabled={mode === 'walk'} />
      <FlyControls enabled={mode === 'fly'} />
    </group>
  );
}
