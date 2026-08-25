/* ============================================================================
   Structure.jsx — walls, slabs, ceilings, stairs, railings, doors, the lift
   shaft and the skylight, built from the data in floors.js.
   Geometry is merged per material so the whole house is a handful of draw calls.
   ========================================================================== */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Html } from '@react-three/drei';
import { FLOOR_ORDER, LEVELS, DIMS } from '../data/floors';
import { useModel } from '../lib/useModel';
import { DESIGN_STYLES, floorFinishFor } from '../data/designStyles';
import { stairTreads, CX, CZ, ftin, sqft, slabPoly, slabSurface } from '../lib/geometry';
import { buildFloor } from '../lib/wallSolver';
import { buildOpenings } from '../lib/openingGeometry';
import { prism, boxPrism, outsetPoly, UV_SCALE } from '../lib/prism';
import { wallTexture, floorTexture, terracottaTexture } from '../textures';
import { useStore } from '../store';

/* --- helpers ------------------------------------------------------------- */

/** Axis-aligned box with world-inch UVs (see prism.js for why not BoxGeometry). */
function boxAt(x1, y1, x2, y2, z0, z1) {
  return boxPrism(x1, y1, x2, y2, z0, z1);
}

function merged(list) {
  const good = list.filter(Boolean);
  if (!good.length) return null;
  const g = mergeGeometries(good, false);
  good.forEach((x) => x.dispose());
  return g;
}

/** Lift a solved plan polygon to a storey. */
function pieceGeo(p, level) {
  return prism(p.poly, level + p.z0, level + p.z1, { uvOffset: p.s0 });
}

/* --- one storey ---------------------------------------------------------- */

function Storey({ id, visible, ghost, showRoof, shadowOnly }) {
  const { floors } = useModel();
  const wallHeight = useStore((s) => s.wallHeight);
  const styleName = useStore((s) => s.style);
  const labels = useStore((s) => s.labels);
  const mode = useStore((s) => s.mode);
  const doorLeaves = useStore((s) => s.doorLeaves);
  const curtains = useStore((s) => s.curtains);
  const floorFinish = useStore((s) => s.floorFinish);
  const interiorLights = useStore((s) => s.interiorLights);
  const style = DESIGN_STYLES[styleName];
  const floor = floors[id];
  const level = LEVELS[id];

  /* ---- materials ---- */
  const mats = useMemo(() => {
    /* UVs are in world inches divided by UV_SCALE (see prism.js), so a repeat
       of 1 lays one tile of the map every UV_SCALE inches everywhere in the
       model.  The old code set repeat to 0.02 against BoxGeometry's 0..1 UVs,
       which showed 2% of the map — i.e. all this texture work was invisible. */
    const wallMap = wallTexture(style.wall, style.wallFinish);
    const wm = wallMap.clone(); wm.needsUpdate = true; wm.repeat.set(1, 1);
    const accentMap = style.accent ? wallTexture(style.accent, style.wallFinish) : null;
    const am = accentMap ? accentMap.clone() : null;
    if (am) { am.needsUpdate = true; am.repeat.set(1, 1); }
    return {
      wall: new THREE.MeshStandardMaterial({
        map: wm, color: '#ffffff', roughness: 0.92, metalness: 0,
        transparent: ghost, opacity: ghost ? 0.3 : 1
      }),
      accent: am
        ? new THREE.MeshStandardMaterial({ map: am, roughness: 0.9, transparent: ghost, opacity: ghost ? 0.3 : 1 })
        : null,
      ceiling: new THREE.MeshStandardMaterial({
        color: style.ceiling, roughness: 0.95,
        transparent: ghost, opacity: ghost ? 0.4 : 1
      }),
      edge: new THREE.MeshStandardMaterial({ color: '#cfc9bd', roughness: 0.9 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#bcd7e6', roughness: 0.08, metalness: 0, transmission: 0.55,
        transparent: true, opacity: 0.42, thickness: 2
      }),
      frame: new THREE.MeshStandardMaterial({ color: style.trim, roughness: 0.5, metalness: 0.15 }),
      door: new THREE.MeshStandardMaterial({ color: style.door, roughness: 0.6 }),
      stone: new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.45, metalness: 0.05 }),
      skirt: new THREE.MeshStandardMaterial({
        color: style.trim, roughness: 0.55, metalness: 0.05,
        transparent: ghost, opacity: ghost ? 0.3 : 1
      }),
      cornice: new THREE.MeshStandardMaterial({
        color: style.ceiling, roughness: 0.9,
        transparent: ghost, opacity: ghost ? 0.3 : 1
      }),
      curtain: new THREE.MeshStandardMaterial({
        color: style.upholstery[1], roughness: 0.97, metalness: 0,
        side: THREE.DoubleSide, transparent: ghost, opacity: ghost ? 0.3 : 1
      }),
      /* Writes no colour and no depth, so it is invisible in the main pass —
         but the shadow pass still renders it, which is exactly what we want. */
      shadowOnly: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
      /* A lamp lens is only bright when the lamp is ON.  Left permanently
         emissive, every ceiling fitting in the house glowed faintly in broad
         daylight, which read as "the lights are on, dimly". */
      lens: new THREE.MeshStandardMaterial({
        color: '#fff6e4',
        emissive: '#ffdfae',
        emissiveIntensity: interiorLights ? 0.85 : 0,
        roughness: 0.6
      }),
      metal: new THREE.MeshStandardMaterial({ color: style.metal, roughness: 0.35, metalness: 0.7 }),
      stair: new THREE.MeshStandardMaterial({ color: '#cbbfa8', roughness: 0.85 }),
      rail: new THREE.MeshStandardMaterial({ color: '#5a6066', roughness: 0.4, metalness: 0.5 }),
      railGlass: new THREE.MeshPhysicalMaterial({
        color: '#cfe2ec', roughness: 0.06, transmission: 0.6, transparent: true, opacity: 0.35, thickness: 1
      })
    };
  }, [style, ghost, interiorLights]);

  /* ---- floor finish materials ---- */
  const floorMats = useMemo(() => {
    const mk = (kind, tone, rep) => {
      const t = floorTexture(kind, tone).clone();
      t.needsUpdate = true;
      t.repeat.set(rep, rep);
      return new THREE.MeshStandardMaterial({
        map: t, roughness: kind === 'marble' ? 0.35 : 0.8, metalness: 0,
        transparent: ghost, opacity: ghost ? 0.5 : 1
      });
    };
    const outdoor = terracottaTexture().clone();
    outdoor.needsUpdate = true;
    outdoor.repeat.set(1, 1);
    return {
      /* One material per FINISH, so each room can take its own.  Repeat is per
         finish: planks want a long stretch, tile and terrazzo want small units. */
      wood:     mk('wood', style.floorTone, 0.75),
      marble:   mk('marble', style.floorTone, 0.5),
      tile:     mk('tile', style.floorTone, 1.6),
      terrazzo: mk('terrazzo', style.floorTone, 1.1),
      interior: mk(style.floor, style.floorTone, 0.75),
      outdoor: new THREE.MeshStandardMaterial({
        map: outdoor, roughness: 0.9, transparent: ghost, opacity: ghost ? 0.5 : 1
      })
    };
  }, [style, ghost]);

  /* ---- merged geometry ---- */
  const geo = useMemo(() => {
    const wallG = [];
    const glassG = [];
    const frameG = [];
    const leafG = [];
    const metalG = [];
    const sillG = [];
    const curtainG = [];

    /* Walls come from the mitre solver: every junction is a true corner, the
       node itself is capped, and every opening has been matched to the wall run
       it actually cuts.  See lib/wallSolver.js. */
    const built = buildFloor(floor, wallHeight);
    for (const p of built.pieces) {
      const g = prism(p.poly, level + p.z0, level + p.z1, {
        uvOffset: (p.edge?.runOffset || 0) + (p.s0 || 0),
        fan: p.fan || null
      });
      if (!g) continue;
      (p.kind === 'glass' ? glassG : wallG).push(g);
    }

    /* SKIRTING — a 4½" band round the base of every wall, standing ⅝" proud.
       This is the cheapest scale cue in the building: with nothing of known
       size on a wall, a 19-foot room and a 10-foot room read the same in a
       first-person view.  It follows the solved wall polygons, so it mitres
       round every corner for free. */
    const skirtG = [];
    for (const p of built.pieces) {
      if (p.kind !== 'wall' || p.z0 > 0.5) continue;
      const g = prism(outsetPoly(p.poly, 0.62), level + 0.3, level + 4.8,
        { fan: p.fan || null, uvScale: 24 });
      if (g) skirtG.push(g);
    }

    /* CORNICE — a 3" plaster band where the walls meet the ceiling, on the
       pieces that actually reach the top.  With the skirting it gives a room
       two horizontal reference lines at known heights, which is most of what
       tells your eye how big it is. */
    const corniceG = [];
    for (const p of built.pieces) {
      if (p.kind !== 'wall') continue;
      if (Math.abs(p.z1 - wallHeight) > 0.5) continue;
      const g = prism(outsetPoly(p.poly, 0.5), level + wallHeight - 3.2, level + wallHeight,
        { fan: p.fan || null, uvScale: 24 });
      if (g) corniceG.push(g);
    }

    /* Joinery: linings sized to the wall's real thickness, architraves on both
       faces, leaves hung on the correct jamb, sills, tracks. */
    const joinery = buildOpenings(built.openings, wallHeight, curtains);
    const lift = (arr, into) => {
      for (const g of arr) { g.translate(0, level, 0); into.push(g); }
    };
    lift(joinery.frame, frameG);
    lift(joinery.leaf, leafG);
    lift(joinery.glass, glassG);
    lift(joinery.metal, metalG);
    lift(joinery.sill, sillG);
    lift(joinery.curtain, curtainG);

    /* Slabs — split by surface so wet rooms can take a different finish.
       A slab may be a rectangle [x1,y1,x2,y2,surface] OR { poly, surface }.
       The polygon form exists because not every floor plate is rectangular:
       the guest-toilet annex is a TRAPEZOID following the raking boundary
       wall, and a rectangle there left the slab short of the wall so you could
       see daylight under it from outside. */
    const interiorG = [];
    const outdoorG = [];
    const ceilingG = [];
    for (const s of floor.slabs || []) {
      const poly = slabPoly(s);
      const surface = slabSurface(s);
      const g = prism(poly, level - DIMS.slabThickness, level - 0.5);
      if (g) (surface === 'terr' ? outdoorG : interiorG).push(g);
      ceilingG.push(prism(poly, level - 0.5, level));
    }

    /* Floor finishes, laid room by room over the structural slab.  Which
       finish a room gets comes from the active scheme's floor schedule (see
       designStyles.js) unless the UI forces one. */
    const finishG = { wood: [], marble: [], tile: [], terrazzo: [] };
    for (const r of floor.rooms || []) {
      if (r.outdoor) continue;
      const kind = floorFinishFor(style, r.n, floorFinish);
      const bucket = finishG[kind] || finishG.tile;
      const [x, y, w, d] = r.r;
      bucket.push(boxAt(x, y, x + w, y + d, level - 0.4, level + 0.3));
    }

    // Accent feature walls: a thin panel on the inside face of a room's north
    // wall. It must only appear where a real wall exists — painting one across
    // an open edge produced a slab of colour floating in mid-air.
    const accentG = [];
    if (style.accent) {
      const backedByWall = (y, x0, x1) =>
        (floor.walls || []).some((w) => {
          const horiz = Math.abs(w[3] - w[1]) < Math.abs(w[2] - w[0]);
          if (!horiz) return false;
          if (Math.abs(w[1] - y) > (w[4] || 4.5) / 2 + 2) return false;
          const a0 = Math.min(w[0], w[2]);
          const a1 = Math.max(w[0], w[2]);
          const overlap = Math.min(a1, x1) - Math.max(a0, x0);
          return overlap > (x1 - x0) * 0.6;
        });
      for (const r of floor.rooms || []) {
        if (!style.accentRooms.includes(r.n)) continue;
        const [x, y, w] = r.r;
        if (!backedByWall(y, x + 2, x + w - 2)) continue;
        accentG.push(boxAt(x + 2, y - 0.6, x + w - 2, y + 1.2, level, level + wallHeight));
      }
    }

    /* CEILING FIXTURES.  floor.lights carries the lamp positions, but until now
       they were invisible point lights — so every ceiling was a blank plane
       with light arriving from nowhere.  A slim flush disc reads correctly and
       gives the ceiling something of known size on it. */
    const fixtureG = [];
    const lensG = [];
    for (const [lx, ly] of floor.lights || []) {
      const zc = level + wallHeight;
      const ring = new THREE.CylinderGeometry(5.6, 6.4, 1.6, 20);
      ring.translate(lx - CX, zc - 0.9, ly - CZ);
      fixtureG.push(ring);
      const lens = new THREE.CylinderGeometry(4.6, 4.6, 0.5, 20);
      lens.translate(lx - CX, zc - 1.8, ly - CZ);
      lensG.push(lens);
    }

    // railings
    const railG = [];
    const railGlassG = [];
    for (const r of floor.rails || []) {
      const horiz = Math.abs(r[3] - r[1]) < Math.abs(r[2] - r[0]);
      const a0 = horiz ? Math.min(r[0], r[2]) : Math.min(r[1], r[3]);
      const a1 = horiz ? Math.max(r[0], r[2]) : Math.max(r[1], r[3]);
      const c = horiz ? r[1] : r[0];
      const put = (arr, z0, z1, t) =>
        arr.push(horiz
          ? boxAt(a0, c - t / 2, a1, c + t / 2, level + z0, level + z1)
          : boxAt(c - t / 2, a0, c + t / 2, a1, level + z0, level + z1));
      put(railG, 0, 5, 7);
      put(railGlassG, 5, DIMS.parapetHeight - 3, 2);
      put(railG, DIMS.parapetHeight - 3, DIMS.parapetHeight, 3);
      const n = Math.max(1, Math.round((a1 - a0) / 54));
      for (let i = 0; i <= n; i++) {
        const p = a0 + ((a1 - a0) * i) / n;
        railG.push(horiz
          ? boxAt(p - 1.5, c - 1.5, p + 1.5, c + 1.5, level, level + DIMS.parapetHeight)
          : boxAt(c - 1.5, p - 1.5, c + 1.5, p + 1.5, level, level + DIMS.parapetHeight));
      }
    }

    // Roofs over the enclosed terrace rooms — these are a SEPARATE mesh so the
    // Ceilings toggle can hide them; merged into the ceiling they used to cover
    // the plan view no matter what the toggle said.
    const roofG = [];
    if (floor.roofs) {
      for (const r of floor.roofs) {
        roofG.push(boxAt(r[0], r[1], r[2], r[3],
          level + wallHeight, level + wallHeight + DIMS.slabThickness));
      }
    }

    return {
      wall: merged(wallG),
      skirt: merged(skirtG),
      cornice: merged(corniceG),
      fixture: merged(fixtureG),
      lens: merged(lensG),
      glass: merged(glassG),
      frame: merged(frameG),
      leaf: merged(leafG),
      metal: merged(metalG),
      sill: merged(sillG),
      curtain: merged(curtainG),
      interior: merged(interiorG),
      outdoor: merged(outdoorG),
      ceiling: merged(ceilingG),
      wood: merged(finishG.wood),
      marble: merged(finishG.marble),
      tile: merged(finishG.tile),
      terrazzo: merged(finishG.terrazzo),
      roof: merged(roofG),
      accent: merged(accentG),
      rail: merged(railG),
      railGlass: merged(railGlassG)
    };
  }, [floor, level, wallHeight, style, floorFinish, curtains]);

  /* SHADOW-ONLY STOREY.
     With the ceilings toggled off, the storey above is not drawn at all — so
     there is nothing between the sun and the floor you are looking at, and the
     whole room lights up as if the roof were missing.  In the render, it is.
     Draw that storey's slab and walls as an invisible shadow caster instead:
     the sun is then blocked everywhere it would really be blocked, and light
     arrives only through the openings and down the stair void, which is the
     entire point of having a sun study. */
  if (shadowOnly) {
    return (
      <group>
        {geo.ceiling && <mesh geometry={geo.ceiling} material={mats.shadowOnly} castShadow />}
        {geo.interior && <mesh geometry={geo.interior} material={mats.shadowOnly} castShadow />}
        {geo.outdoor && <mesh geometry={geo.outdoor} material={mats.shadowOnly} castShadow />}
        {geo.wall && <mesh geometry={geo.wall} material={mats.shadowOnly} castShadow />}
        {geo.roof && <mesh geometry={geo.roof} material={mats.shadowOnly} castShadow />}
      </group>
    );
  }

  if (!visible) return null;

  return (
    <group>
      {geo.wall && <mesh geometry={geo.wall} material={mats.wall} castShadow receiveShadow />}
      {geo.skirt && <mesh geometry={geo.skirt} material={mats.skirt} castShadow receiveShadow />}
      {geo.cornice && showRoof && <mesh geometry={geo.cornice} material={mats.cornice} castShadow receiveShadow />}
      {geo.fixture && showRoof && <mesh geometry={geo.fixture} material={mats.metal} />}
      {geo.lens && showRoof && <mesh geometry={geo.lens} material={mats.lens} />}
      {geo.accent && mats.accent && <mesh geometry={geo.accent} material={mats.accent} receiveShadow />}
      {geo.glass && <mesh geometry={geo.glass} material={mats.glass} />}
      {geo.frame && <mesh geometry={geo.frame} material={mats.frame} castShadow />}
      {geo.interior && <mesh geometry={geo.interior} material={floorMats.interior} receiveShadow />}
      {['wood', 'marble', 'tile', 'terrazzo'].map((k) =>
        geo[k] ? <mesh key={k} geometry={geo[k]} material={floorMats[k]} receiveShadow /> : null
      )}
      {geo.outdoor && <mesh geometry={geo.outdoor} material={floorMats.outdoor} receiveShadow />}
      {geo.ceiling && <mesh geometry={geo.ceiling} material={mats.ceiling} castShadow receiveShadow />}
      {geo.roof && showRoof && <mesh geometry={geo.roof} material={mats.ceiling} castShadow receiveShadow />}
      {id === 'T' && showRoof && <RoofEquipment level={level} wallHeight={wallHeight} />}
      {geo.rail && <mesh geometry={geo.rail} material={mats.rail} castShadow />}
      {geo.railGlass && <mesh geometry={geo.railGlass} material={mats.railGlass} />}
      {geo.leaf && doorLeaves && <mesh geometry={geo.leaf} material={mats.door} castShadow receiveShadow />}
      {geo.metal && <mesh geometry={geo.metal} material={mats.metal} castShadow />}
      {geo.sill && <mesh geometry={geo.sill} material={mats.stone} castShadow receiveShadow />}
      {geo.curtain && <mesh geometry={geo.curtain} material={mats.curtain} castShadow receiveShadow />}

      {/* skylight over the stair void */}
      {floor.skylight && (
        <mesh
          position={[
            (floor.skylight[0] + floor.skylight[2]) / 2 - CX,
            level + 6,
            (floor.skylight[1] + floor.skylight[3]) / 2 - CZ
          ]}
          material={mats.glass}
        >
          <boxGeometry args={[
            floor.skylight[2] - floor.skylight[0], 4, floor.skylight[3] - floor.skylight[1]
          ]} />
        </mesh>
      )}

      {labels && mode === 'orbit' && (floor.rooms || []).map((r) => (
        <Html
          key={r.n}
          position={[r.r[0] + r.r[2] / 2 - CX, level + wallHeight + 22, r.r[1] + r.r[3] / 2 - CZ]}
          center
          distanceFactor={620}
          zIndexRange={[10, 0]}
        >
          <div className="room-tag">
            <b>{r.n}</b>
            <span>{sqft(r.r[2], r.r[3])} sq ft</span>
          </div>
        </Html>
      ))}
    </group>
  );
}

/* --- roof-top services: solar array and the water tanks ------------------- */

function RoofEquipment({ level, wallHeight }) {
  const top = level + wallHeight + DIMS.slabThickness;

  // Solar array over the yoga-hall roof, tilted south to catch the sun.
  const rows = 3;
  const cols = 4;
  const panelW = 46;
  const panelD = 30;
  const originX = 168;
  const originY = 190;

  return (
    <group>
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          const px = originX + c * (panelW + 8);
          const py = originY + r * (panelD + 26);
          return (
            <group key={`${r}-${c}`} position={[px + panelW / 2 - CX, top, py + panelD / 2 - CZ]}>
              {/* frame legs */}
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * (panelW / 2 - 3), 5, panelD / 2 - 2]} castShadow>
                  <boxGeometry args={[2, 10, 2]} />
                  <meshStandardMaterial color="#9aa1a7" roughness={0.4} metalness={0.7} />
                </mesh>
              ))}
              {[-1, 1].map((s) => (
                <mesh key={`b${s}`} position={[s * (panelW / 2 - 3), 11, -panelD / 2 + 2]} castShadow>
                  <boxGeometry args={[2, 22, 2]} />
                  <meshStandardMaterial color="#9aa1a7" roughness={0.4} metalness={0.7} />
                </mesh>
              ))}
              {/* the panel itself, tilted */}
              <mesh position={[0, 15, 0]} rotation={[-0.42, 0, 0]} castShadow>
                <boxGeometry args={[panelW, 1.8, panelD]} />
                <meshStandardMaterial color="#1b2740" roughness={0.18} metalness={0.55} />
              </mesh>
              <mesh position={[0, 15.9, 0]} rotation={[-0.42, 0, 0]}>
                <boxGeometry args={[panelW - 3, 0.4, panelD - 3]} />
                <meshStandardMaterial color="#2c4a7a" roughness={0.12} metalness={0.4} />
              </mesh>
            </group>
          );
        })
      )}

      {/* two water tanks on the servant-block roof */}
      {[[62, 54], [62, 116]].map(([tx, ty], i) => (
        <group key={i} position={[tx - CX, top, ty - CZ]}>
          <mesh position={[0, 3, 0]} receiveShadow>
            <boxGeometry args={[40, 6, 40]} />
            <meshStandardMaterial color="#b8b2a6" roughness={0.9} />
          </mesh>
          <mesh position={[0, 24, 0]} castShadow>
            <cylinderGeometry args={[17, 19, 36, 20]} />
            <meshStandardMaterial color={i ? '#2f4f6d' : '#1f4f3f'} roughness={0.55} />
          </mesh>
          <mesh position={[0, 43, 0]} castShadow>
            <cylinderGeometry args={[7, 9, 4, 16]} />
            <meshStandardMaterial color="#2c2e30" roughness={0.6} />
          </mesh>
          <mesh position={[13, 12, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.6, 1.6, 14, 10]} />
            <meshStandardMaterial color="#9aa1a7" roughness={0.4} metalness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* --- stairs and lift, drawn once and shown on the floors they serve ------- */

function StairRun({ stair, show }) {
  const styleName = useStore((s) => s.style);
  const style = DESIGN_STYLES[styleName];

  const geo = useMemo(() => {
    const base = LEVELS[stair.from];
    // Floating treads: the client wants the space under the flight usable, so
    // there are no risers and no closed spandrel — just cantilevered slabs.
    const treads = [];
    const risers = [];
    for (const t of stairTreads(stair, base)) {
      treads.push(boxAt(t.x1, t.y1, t.x2, t.y2, t.top - 3, t.top));
    }
    const rails = [];
    for (const r of stair.rails || []) {
      const [x1, y1, x2, , h1, h2] = r;
      const n = 10;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x1 + (x2 - x1) * t;
        const hh = base + h1 + (h2 - h1) * t;
        rails.push(boxAt(x - 1.2, y1 - 1.2, x + 1.2, y1 + 1.2, hh, hh + 34));
      }
    }
    return { treads: merged(treads), risers: merged(risers), rails: merged(rails) };
  }, [stair]);

  if (!show) return null;
  return (
    <group>
      {geo.treads && (
        <mesh geometry={geo.treads} castShadow receiveShadow>
          <meshStandardMaterial color={style.floorTone} roughness={0.7} />
        </mesh>
      )}
      {geo.risers && (
        <mesh geometry={geo.risers} castShadow receiveShadow>
          <meshStandardMaterial color="#e6e0d3" roughness={0.9} />
        </mesh>
      )}
      {geo.rails && (
        <mesh geometry={geo.rails} castShadow>
          <meshStandardMaterial color="#5a6066" roughness={0.4} metalness={0.5} />
        </mesh>
      )}
    </group>
  );
}

/** A glass lift: clear panels in a slim metal frame, with the car inside. */
function LiftShaft({ show }) {
  const lampsOn = useStore((s) => s.interiorLights);
  const { lift: LIFT } = useModel();
  const styleName = useStore((s) => s.style);
  const style = DESIGN_STYLES[styleName];
  const w = LIFT.x2 - LIFT.x1;
  const d = LIFT.y2 - LIFT.y1;
  // Normally the shaft stops at the terrace slab rather than shooting a storey
  // above it.  With the "yoga hall reaches the lift" enhancement on, the lift
  // actually serves the terrace, so it needs headroom above the landing.
  const h = LIFT.servesTerrace ? LEVELS.T + 92 : LEVELS.T;
  const cx = (LIFT.x1 + LIFT.x2) / 2 - CX;
  const cz = (LIFT.y1 + LIFT.y2) / 2 - CZ;

  const M = 1.6;          // slim mullion, not a chunky post
  const doorW = 26;       // clear opening on the north face
  const sideW = (w - doorW) / 2;
  const carH = 90;

  const glass = (
    <meshPhysicalMaterial
      color="#e6f1f6" roughness={0.02} metalness={0}
      transmission={0.94} transparent opacity={0.14} thickness={1} ior={1.45}
    />
  );

  if (!show) return null;
  return (
    <group position={[cx, 0, cz]}>
      {/* glazing: three clear faces, and a north face split by the doorway */}
      <mesh position={[0, h / 2, d / 2 - 1]}>
        <boxGeometry args={[w - 2, h, 1.2]} />{glass}
      </mesh>
      <mesh position={[-w / 2 + 1, h / 2, 0]}>
        <boxGeometry args={[1.2, h, d - 2]} />{glass}
      </mesh>
      <mesh position={[w / 2 - 1, h / 2, 0]}>
        <boxGeometry args={[1.2, h, d - 2]} />{glass}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - sideW / 2), h / 2, -d / 2 + 1]}>
          <boxGeometry args={[sideW, h, 1.2]} />{glass}
        </mesh>
      ))}

      {/* slim corner mullions in brushed steel — NOT the scheme's warm metal,
          which read as dark timber and made the shaft look like a bookcase */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (w / 2 - M), h / 2, sz * (d / 2 - M)]} castShadow>
          <boxGeometry args={[M * 2, h, M * 2]} />
          <meshStandardMaterial color="#b7bec4" roughness={0.3} metalness={0.9} />
        </mesh>
      ))}

      {/* At each landing, a thin frame OUTLINE only. Full-width horizontal
          slabs here looked like shelves stacked up the shaft. */}
      {[LEVELS.G, LEVELS.F, LEVELS.T].map((lv) =>
        [
          [0, -d / 2 + M, w - M * 2, M * 1.6],
          [0, d / 2 - M, w - M * 2, M * 1.6],
          [-w / 2 + M, 0, M * 1.6, d - M * 2],
          [w / 2 - M, 0, M * 1.6, d - M * 2]
        ].map(([px, pz, bw, bd], i) => (
          <mesh key={`${lv}-${i}`} position={[px, lv + 2, pz]}>
            <boxGeometry args={[bw, M * 1.6, bd]} />
            <meshStandardMaterial color="#b7bec4" roughness={0.3} metalness={0.9} />
          </mesh>
        ))
      )}

      {/* the car, parked at the ground floor: floor, ceiling, rail, downlight */}
      <group position={[0, LEVELS.G, 0]}>
        <mesh position={[0, 1.5, 0]} receiveShadow>
          <boxGeometry args={[w - 8, 3, d - 8]} />
          <meshStandardMaterial color={style.floorTone} roughness={0.5} />
        </mesh>
        <mesh position={[0, carH, 0]} castShadow>
          <boxGeometry args={[w - 8, 3, d - 8]} />
          <meshStandardMaterial color="#f2f0ec" roughness={0.6} />
        </mesh>
        <mesh position={[0, carH - 4, 0]}>
          <cylinderGeometry args={[5, 5, 1.2, 16]} />
          <meshStandardMaterial
            color="#fff6e0" emissive="#ffd9a6"
            emissiveIntensity={lampsOn ? 0.7 : 0}
          />
        </mesh>
        <mesh position={[0, 32, d / 2 - 6]}>
          <boxGeometry args={[w - 18, 1.6, 1.6]} />
          <meshStandardMaterial color={style.metal} roughness={0.3} metalness={0.85} />
        </mesh>
      </group>

      {/* When the lift serves the terrace it needs a proper head: an overrun
          enclosure and a capped roof, otherwise it reads as an unfinished tube
          poking through the terrace slab. */}
      {LIFT.servesTerrace && (
        <group>
          <mesh position={[0, h + 3, 0]} castShadow receiveShadow>
            <boxGeometry args={[w + 4, 6, d + 4]} />
            <meshStandardMaterial color="#cfc9bd" roughness={0.85} />
          </mesh>
          <mesh position={[0, h + 7.5, 0]} castShadow>
            <boxGeometry args={[w + 9, 3, d + 9]} />
            <meshStandardMaterial color="#b7bec4" roughness={0.35} metalness={0.7} />
          </mesh>
          {/* landing threshold on the terrace floor, so the car reads as arriving */}
          <mesh position={[0, LEVELS.T + 1, -d / 2 + 2]} receiveShadow>
            <boxGeometry args={[w - 4, 2, 5]} />
            <meshStandardMaterial color="#b7bec4" roughness={0.3} metalness={0.85} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* --- what the floor selector shows --------------------------------------- */

export default function Structure() {
  const { stairs } = useModel();
  const floorSel = useStore((s) => s.floor);
  const lampsOn = useStore((s) => s.interiorLights);
  const roof = useStore((s) => s.roof);
  const mode = useStore((s) => s.mode);

  const ghost = floorSel === 'ALL';
  const all = floorSel === 'ALL' || floorSel === 'EXT';
  const ceilingOn = roof || mode === 'walk';

  const shows = {};
  for (const id of FLOOR_ORDER) shows[id] = all || floorSel === id;
  // when a ceiling is wanted, also draw the storey above so you see its underside
  if (!all && ceilingOn) {
    if (floorSel === 'G') shows.F = true;
    if (floorSel === 'F') shows.T = true;
  }

  /* Anything above a visible storey that is NOT being drawn still has to block
     the sun, or the daylight study is meaningless.

     Except with the Lights on.  That switch means "I am looking at the design,
     not studying the daylight", and the honest answer there is the open
     dollhouse: let the sun fall straight in from above.  It also costs less
     than the realistic version rather than more, because these extra shadow
     casters simply stop being drawn. */
  const casters = {};
  if (!lampsOn) {
    for (let i = 0; i < FLOOR_ORDER.length; i++) {
      const id = FLOOR_ORDER[i];
      if (shows[id]) continue;
      casters[id] = FLOOR_ORDER.slice(0, i).some((below) => shows[below]);
    }
  }

  return (
    <group>
      {FLOOR_ORDER.map((id) => (
        /* Do not mount floors that are neither shown nor needed as a shadow
           caster.  Storey builds its merged geometry before it can return
           null, so mounting all three here made a single-floor edit pay the
           CPU and GPU-memory cost of the entire house. */
        (shows[id] || casters[id]) && (
          <Storey key={id} id={id} visible={shows[id]} ghost={ghost} showRoof={ceilingOn}
                  shadowOnly={!shows[id] && casters[id]} />
        )
      ))}
      {stairs.map((st, i) => (
        <StairRun key={i} stair={st} show={shows[st.from] || shows[st.to]} />
      ))}
      <LiftShaft show={all || floorSel === 'G' || floorSel === 'F' || floorSel === 'T'} />
    </group>
  );
}
