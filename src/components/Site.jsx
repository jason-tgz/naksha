/* ============================================================================
   Site.jsx — everything outside the building: ground, lawn, drive, parking,
   deck, road, trees, hedges, cars, the person at the gate, and the compound
   wall with its gates.
   ========================================================================== */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useModel } from '../lib/useModel';
import { CX, CZ } from '../lib/geometry';
import { solveWalls, spanPoly, capPieces } from '../lib/wallSolver';
import { prism, outsetPoly, mergeAndDispose } from '../lib/prism';
import { grassTexture, paveTexture, roadTexture, deckTexture, floorTexture } from '../textures';
import { useStore } from '../store';

const Pad = ({ x1, y1, x2, y2, top, material }) => (
  <mesh
    position={[(x1 + x2) / 2 - CX, top - 3, (y1 + y2) / 2 - CZ]}
    receiveShadow
    material={material}
  >
    <boxGeometry args={[x2 - x1, 6, y2 - y1]} />
  </mesh>
);

function Tree({ x, y, s }) {
  return (
    <group position={[x - CX, -8, y - CZ]}>
      <mesh position={[0, 30 * s, 0]} castShadow>
        <cylinderGeometry args={[3.4 * s, 4.4 * s, 60 * s, 8]} />
        <meshStandardMaterial color="#6d4f33" roughness={0.95} />
      </mesh>
      <mesh position={[0, 78 * s, 0]} castShadow>
        <icosahedronGeometry args={[34 * s, 1]} />
        <meshStandardMaterial color="#5f7f42" roughness={0.95} />
      </mesh>
      <mesh position={[16 * s, 96 * s, 8 * s]} castShadow>
        <icosahedronGeometry args={[24 * s, 1]} />
        <meshStandardMaterial color="#6f8f4a" roughness={0.95} />
      </mesh>
      <mesh position={[-14 * s, 92 * s, -10 * s]} castShadow>
        <icosahedronGeometry args={[20 * s, 1]} />
        <meshStandardMaterial color="#74954f" roughness={0.95} />
      </mesh>
    </group>
  );
}

function Car({ x, y, tone }) {
  const body = tone ? '#5c5148' : '#8492a2';
  return (
    <group position={[x - CX, -8, y - CZ]}>
      <mesh position={[0, 26, 0]} castShadow receiveShadow>
        <boxGeometry args={[176, 32, 68]} />
        <meshStandardMaterial color={body} roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[-8, 55, 0]} castShadow>
        <boxGeometry args={[92, 26, 62]} />
        <meshStandardMaterial color={body} roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[-8, 57, 0]}>
        <boxGeometry args={[86, 20, 58]} />
        <meshStandardMaterial color="#9fbdd0" roughness={0.1} metalness={0.2} transparent opacity={0.6} />
      </mesh>
      {[[-58, -35], [58, -35], [-58, 35], [58, 35]].map(([wx, wz], i) => (
        <mesh key={i} position={[wx, 13, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[13, 13, 9, 16]} />
          <meshStandardMaterial color="#2c2e30" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function Person({ x, y }) {
  return (
    <group position={[x - CX, -8, y - CZ]}>
      <mesh position={[0, 6, 0]}><cylinderGeometry args={[6, 6, 14, 10]} /><meshStandardMaterial color="#3a3f45" /></mesh>
      <mesh position={[0, 32, 0]} castShadow><cylinderGeometry args={[7, 8, 40, 10]} /><meshStandardMaterial color="#46586e" /></mesh>
      <mesh position={[0, 59, 0]} castShadow><sphereGeometry args={[6.5, 14, 14]} /><meshStandardMaterial color="#c9a582" /></mesh>
    </group>
  );
}

function Compound() {
  const { site } = useModel();
  const b = site.boundary;
  const H = b.height;
  const wallMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#d9d2c4', roughness: 0.92 }),
    []
  );
  const capMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#bfb8a8', roughness: 0.9 }),
    []
  );
  const gateMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5a4632', roughness: 0.5, metalness: 0.35 }),
    []
  );

  /* The boundary goes through the wall solver too — mitred corners, and a
     capping course that follows the same footprint 2" proud on each side. */
  const geo = useMemo(() => {
    const solved = solveWalls(b.runs);
    const body = [];
    const caps = [];
    for (const e of solved.edges) {
      const poly = spanPoly(e, 0, e.len);
      body.push(prism(poly, -8, H));
      caps.push(prism(outsetPoly(poly, 2), H, H + 4));
    }
    for (const p of capPieces(solved.nodes, H)) {
      body.push(prism(p.poly, -8, H, { fan: p.fan }));
      caps.push(prism(outsetPoly(p.poly, 2), H, H + 4, { fan: p.fan }));
    }
    return { body: mergeAndDispose(body, mergeGeometries), cap: mergeAndDispose(caps, mergeGeometries) };
  }, [b, H]);

  return (
    <group>
      {geo.body && <mesh geometry={geo.body} material={wallMat} castShadow receiveShadow />}
      {geo.cap && <mesh geometry={geo.cap} material={capMat} castShadow />}
      {b.pillars.map((p, i) => (
        <mesh key={i} position={[(p[0] + p[2]) / 2 - CX, 44, (p[1] + p[3]) / 2 - CZ]} castShadow material={wallMat}>
          <boxGeometry args={[p[2] - p[0], 104, p[3] - p[1]]} />
        </mesh>
      ))}
      {b.gates.map((g, i) => (
        <mesh key={i} position={[(g[0] + g[2]) / 2 - CX, g[4] / 2 - 6, (g[1] + g[3]) / 2 - CZ]} castShadow material={gateMat}>
          <boxGeometry args={[g[2] - g[0], g[4], g[3] - g[1]]} />
        </mesh>
      ))}
    </group>
  );
}

export default function Site() {
  const { site: SITE } = useModel();
  const compound = useStore((s) => s.compound);

  const mats = useMemo(() => {
    const mk = (tex, rep) => {
      const t = tex.clone();
      t.needsUpdate = true;
      t.repeat.set(rep, rep);
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 });
    };
    return {
      grass: mk(grassTexture(), 0.012),
      pave: mk(paveTexture(), 0.01),
      road: mk(roadTexture(), 0.006),
      deckwood: mk(deckTexture(), 0.012),
      tile: mk(floorTexture('tile', '#ded8cb'), 0.02),
      kerb: new THREE.MeshStandardMaterial({ color: '#a8a196', roughness: 0.9 })
    };
  }, []);

  return (
    <group>
      {/* base ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -22, 0]} receiveShadow>
        <planeGeometry args={[16000, 16000]} />
        <meshStandardMaterial color="#a9a294" roughness={1} />
      </mesh>

      {SITE.pads.map((p, i) => (
        <Pad key={i} x1={p[0]} y1={p[1]} x2={p[2]} y2={p[3]} top={p[5]} material={mats[p[4]] || mats.pave} />
      ))}

      {SITE.steps.map((s, i) => (
        <mesh key={i} position={[(s[0] + s[2]) / 2 - CX, (s[4] + s[5]) / 2, (s[1] + s[3]) / 2 - CZ]} castShadow receiveShadow>
          <boxGeometry args={[s[2] - s[0], s[5] - s[4], s[3] - s[1]]} />
          <meshStandardMaterial color="#cfc9bd" roughness={0.9} />
        </mesh>
      ))}

      {SITE.trees.map((t, i) => <Tree key={i} x={t[0]} y={t[1]} s={t[2]} />)}

      {SITE.hedges.map((hd, i) => (
        <mesh key={i} position={[hd[0] - CX, -2, hd[1] - CZ]} scale={[1, 0.75, 1]} castShadow>
          <icosahedronGeometry args={[13 * hd[2], 1]} />
          <meshStandardMaterial color="#6f8f4a" roughness={0.95} />
        </mesh>
      ))}

      {SITE.cars.map((c, i) => <Car key={i} x={c[0]} y={c[1]} tone={c[2]} />)}

      <Person x={915} y={300} />

      {compound && <Compound />}
    </group>
  );
}
