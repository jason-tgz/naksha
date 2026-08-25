/* ============================================================================
   Facade.jsx — draws whichever front-elevation scheme is selected.
   ----------------------------------------------------------------------------
   Schemes only ADD to the house (see data/facades.js), so "As drawn" gives
   back exactly the architect's elevation.  Rules that make the result usable
   rather than merely decorative:

     · every part carries the storey it belongs to, so it appears and hides
       with that storey instead of floating in mid-air on a single-floor view.
       lvl 'S' means site — the compound wall and gates — and follows the
       Compound wall toggle;
     · a cladding panel is PUNCHED by the openings in the wall behind it.
       Without that, a stone base simply bricks up the living-room slider;
     · cove lighting comes on as the sun goes down, because a scheme built
       around LED coves has to be judged at dusk, which is when the architect
       rendered it.

   Parts that are boxes go through boxPrism, which emits world coordinates
   directly.  Parts with curves or diagonals — arches and ornamental iron —
   are built flat in the plane of the face and mapped out by faceMatrix().
   ========================================================================== */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FACADES, FACADE_MATERIALS } from '../data/facades';
import { boxPrism, mergeAndDispose } from '../lib/prism';
import { FLOOR_ORDER, LEVELS, DIMS } from '../data/floors';
import { CX, CZ } from '../lib/geometry';
import { useFloors } from '../lib/useModel';
import { useStore } from '../store';
import { brickTexture } from '../textures';

const FACE_TOL = 8;     // an opening is on a face if its centreline is this close
const REVEAL = 1;       // let the cladding stop just clear of the joinery

/* Openings on one storey, as intervals along their wall, in absolute heights.
   Openings are authored on the wall CENTRELINE and a facade panel sits on the
   wall's outer FACE, so they are matched by proximity, not equality. */
function storeyHoles(floor, level) {
  const out = [];
  const add = (arr, z0, z1) => {
    for (const o of arr || []) {
      const horiz = Math.abs(o[3] - o[1]) < Math.abs(o[2] - o[0]);
      out.push({
        axis: horiz ? 'y' : 'x',
        at: horiz ? o[1] : o[0],
        a0: horiz ? Math.min(o[0], o[2]) : Math.min(o[1], o[3]),
        a1: horiz ? Math.max(o[0], o[2]) : Math.max(o[1], o[3]),
        z1: level + z1,
        sill: level + z0
      });
    }
  };
  add(floor.doors, 0, DIMS.headHeight);
  add(floor.windows, DIMS.sillHeight, DIMS.headHeight);
  add(floor.sliders, 0, DIMS.sliderHeight);
  return out;
}

/* Local (along, height, outward) -> world, for the curved and diagonal parts.
   Materials are DoubleSide, so the handedness of this map does not matter. */
function faceMatrix(p, dir) {
  if (p.axis === 'y') {
    // face plane y = at; the run is measured in x; outward is +/- y
    return new THREE.Matrix4().set(
      1, 0, 0, -CX,
      0, 1, 0, 0,
      0, 0, dir, p.at - CZ,
      0, 0, 0, 1
    );
  }
  // face plane x = at; the run is measured in y; outward is +/- x
  return new THREE.Matrix4().set(
    0, 0, dir, p.at - CX,
    0, 1, 0, 0,
    1, 0, 0, -CZ,
    0, 0, 0, 1
  );
}

/** One bar of ironwork, from (u0,v0) to (u1,v1) in the plane of the face.
    Non-indexed on the way out: mergeGeometries silently returns null when
    handed a mix of indexed and non-indexed geometry, and everything else
    here comes from prism(), which is non-indexed.  That mismatch is what
    made a whole material's worth of ironwork vanish. */
function bar(u0, v0, u1, v1, t, depth) {
  const L = Math.hypot(u1 - u0, v1 - v0);
  if (L < 0.2) return null;
  const g = new THREE.BoxGeometry(L, t, depth).toNonIndexed();
  g.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.atan2(v1 - v0, u1 - u0)));
  g.translate((u0 + u1) / 2, (v0 + v1) / 2, depth / 2);
  return g;
}

/* One part -> a list of geometries, in world coordinates.
   `along` runs down the face, `across` is the outward direction. */
function partGeometry(p, holes) {
  const out = [];
  const dir = p.dir ?? 1;
  const outward = (d) => p.at + dir * d;

  // box in (along, across) face coordinates
  const box = (a0, a1, c0, c1, z0, z1) => {
    if (Math.abs(a1 - a0) < 0.3 || z1 - z0 < 0.3) return;
    const g = p.axis === 'y'
      ? boxPrism(Math.min(a0, a1), Math.min(c0, c1), Math.max(a0, a1), Math.max(c0, c1), z0, z1)
      : boxPrism(Math.min(c0, c1), Math.min(a0, a1), Math.max(c0, c1), Math.max(a0, a1), z0, z1);
    if (g) out.push(g);
  };
  // geometry built flat in the face plane, then mapped out
  const flat = (g) => { if (g) { g.applyMatrix4(faceMatrix(p, dir)); out.push(g); } };

  switch (p.kind) {
    case 'panel': {
      const c0 = p.at;
      const c1 = outward(p.thick);
      const cuts = holes
        .filter((h) => h.axis === p.axis && Math.abs(h.at - p.at) <= FACE_TOL
                    && h.a1 > p.from && h.a0 < p.to && h.z1 > p.z0 && h.sill < p.z1)
        .map((h) => ({
          a0: Math.max(h.a0 - REVEAL, p.from),
          a1: Math.min(h.a1 + REVEAL, p.to),
          sill: h.sill,
          head: h.z1
        }))
        .sort((a, b) => a.a0 - b.a0);

      if (!cuts.length) { box(p.from, p.to, c0, c1, p.z0, p.z1); break; }

      let cur = p.from;                       // solid piers either side
      for (const h of cuts) {
        if (h.a0 > cur) box(cur, h.a0, c0, c1, p.z0, p.z1);
        cur = Math.max(cur, h.a1);
      }
      if (cur < p.to) box(cur, p.to, c0, c1, p.z0, p.z1);
      for (const h of cuts) {                 // lintel above, apron below
        box(h.a0, h.a1, c0, c1, Math.max(p.z0, h.head), p.z1);
        box(h.a0, h.a1, c0, c1, p.z0, Math.min(p.z1, h.sill));
      }
      break;
    }

    case 'band':
      // reaches an inch back into the wall so no hairline shows at the joint
      box(p.from, p.to, outward(-1), outward(p.depth), p.z, p.z + p.thick);
      break;

    case 'fins': {                            // vertical blades, or eave brackets
      const span = p.to - p.from;
      const n = Math.max(1, Math.round(span / p.pitch));
      for (let i = 0; i <= n; i++) {
        const a = p.from + (span * i) / n;
        box(a - p.w / 2, a + p.w / 2, p.at, outward(p.depth), p.z0, p.z1);
      }
      break;
    }

    case 'slats': {                           // horizontal boards: gates, ribbons
      const n = Math.max(1, Math.floor((p.z1 - p.z0) / p.pitch));
      for (let i = 0; i <= n; i++) {
        const z = p.z0 + i * p.pitch;
        if (z + p.h > p.z1 + 0.5) break;
        box(p.from, p.to, p.at, outward(p.depth), z, z + p.h);
      }
      break;
    }

    case 'jaali': {                           // perforated screen: bars both ways
      const span = p.to - p.from;
      const nc = Math.max(1, Math.round(span / p.cell));
      for (let i = 0; i <= nc; i++) {
        const a = p.from + (span * i) / nc;
        box(a - p.bar / 2, a + p.bar / 2, p.at, outward(p.depth), p.z0, p.z1);
      }
      const nr = Math.max(1, Math.round((p.z1 - p.z0) / p.cell));
      for (let j = 0; j <= nr; j++) {
        const z = p.z0 + ((p.z1 - p.z0) * j) / nr;
        box(p.from, p.to, p.at, outward(p.depth),
            z - p.bar / 2, z + p.bar / 2);
      }
      break;
    }

    case 'posts':
      for (const y of p.ys) {
        const g = boxPrism(p.x - p.size / 2, y - p.size / 2,
                           p.x + p.size / 2, y + p.size / 2, p.z0, p.z1);
        if (g) out.push(g);
      }
      break;

    case 'frame':
      box(p.from, p.from + p.w, p.at, outward(p.depth), p.z0, p.z1);   // jamb
      box(p.to - p.w, p.to, p.at, outward(p.depth), p.z0, p.z1);       // jamb
      box(p.from, p.to, p.at, outward(p.depth), p.z1 - p.w, p.z1);     // head
      box(p.from, p.to, p.at, outward(p.depth), p.z0, p.z0 + p.w);     // sill
      break;

    case 'arch': {
      /* A true arc, not a staircase of boxes.  radius from span and rise:
         R^2 + rise^2 = 2*r*rise, which is the same relation a mason uses to
         strike a segmental arch from a centre below the springing. */
      const span = p.to - p.from;
      const R = span / 2;
      const a = (p.from + p.to) / 2;
      const rise = Math.max(2, p.rise);
      const r = (R * R + rise * rise) / (2 * rise);
      const cz = p.springZ + rise - r;
      const half = Math.atan2(R, r - rise);
      const N = 40;
      const sh = new THREE.Shape();
      for (let i = 0; i <= N; i++) {                     // outer edge
        const t = -half + (2 * half * i) / N;
        sh[i ? 'lineTo' : 'moveTo'](a + (r + p.w) * Math.sin(t), cz + (r + p.w) * Math.cos(t));
      }
      for (let i = N; i >= 0; i--) {                     // and back along the soffit
        const t = -half + (2 * half * i) / N;
        sh.lineTo(a + r * Math.sin(t), cz + r * Math.cos(t));
      }
      flat(new THREE.ExtrudeGeometry(sh, { depth: p.depth, bevelEnabled: false }).toNonIndexed());
      if (p.legs) {                                      // jambs down to the ground
        box(p.from - p.w, p.from, p.at, outward(p.depth), p.z0, p.springZ);
        box(p.to, p.to + p.w, p.at, outward(p.depth), p.z0, p.springZ);
      }
      break;
    }

    case 'lattice': {
      /* Ornamental ironwork: a run of diamonds between a top and bottom rail.
         Diagonals cannot come out of a plan extrusion, so these are rotated
         bars built in the plane of the face. */
      const span = p.to - p.from;
      const n = Math.max(1, Math.round(span / p.cell));
      const t = p.bar;
      const zm = (p.z0 + p.z1) / 2;
      for (let i = 0; i < n; i++) {
        const u0 = p.from + (span * i) / n;
        const u1 = p.from + (span * (i + 1)) / n;
        const um = (u0 + u1) / 2;
        flat(bar(u0, zm, um, p.z1, t, p.depth));
        flat(bar(um, p.z1, u1, zm, t, p.depth));
        flat(bar(u0, zm, um, p.z0, t, p.depth));
        flat(bar(um, p.z0, u1, zm, t, p.depth));
      }
      for (let i = 0; i <= n; i++) {                     // uprights at the divisions
        const u = p.from + (span * i) / n;
        box(u - t / 2, u + t / 2, p.at, outward(p.depth), p.z0, p.z1);
      }
      box(p.from, p.to, p.at, outward(p.depth), p.z0, p.z0 + t * 1.6);      // rails
      box(p.from, p.to, p.at, outward(p.depth), p.z1 - t * 1.6, p.z1);
      break;
    }

    default:
      break;
  }
  return out;
}

/* Same rule Structure.jsx uses to decide which storeys are drawn. */
function visibleStoreys(floorSel, roof) {
  const all = floorSel === 'ALL' || floorSel === 'EXT';
  const shows = {};
  for (const id of FLOOR_ORDER) shows[id] = all || floorSel === id;
  if (!all && roof) {
    if (floorSel === 'G') shows.F = true;
    if (floorSel === 'F') shows.T = true;
  }
  return shows;
}

export default function Facade() {
  const key = useStore((s) => s.facade);
  const floorSel = useStore((s) => s.floor);
  const roof = useStore((s) => s.roof);
  const compound = useStore((s) => s.compound);
  const altitude = useStore((s) => s.sunInfo.altitude);
  const floors = useFloors();
  const scheme = FACADES[key] || FACADES.none;

  const shows = visibleStoreys(floorSel, roof);
  shows.S = compound;

  /* Cove lighting is the whole point of some of these schemes and it only
     reads at dusk, so it follows the sun rather than a switch. */
  const night = Math.max(0, Math.min(1, 1 - altitude / 14));

  const materials = useMemo(() => {
    const out = {};
    for (const [name, spec] of Object.entries(FACADE_MATERIALS)) {
      const { texture, ...rest } = spec;
      const m = new THREE.MeshStandardMaterial({ ...rest, side: THREE.DoubleSide });
      /* Brick gets real courses.  prism() lays world-inch UVs at UV_SCALE, so
         a repeat of 1 puts one tile every 48 inches — 8 courses to the four
         feet, which is about right for a modular brick. */
      if (texture === 'brick') {
        const t = brickTexture(rest.color, '#cfc6b6').clone();
        t.needsUpdate = true;
        t.repeat.set(1, 1);
        m.map = t;
        m.color = new THREE.Color('#ffffff');
      }
      out[name] = m;
    }
    return out;
  }, []);

  for (const [name, spec] of Object.entries(FACADE_MATERIALS)) {
    if (spec.emissiveIntensity != null) {
      materials[name].emissiveIntensity = spec.emissiveIntensity * (0.12 + 0.88 * night);
    }
  }

  const groups = useMemo(() => {
    const holes = {};
    for (const id of FLOOR_ORDER) holes[id] = storeyHoles(floors[id], LEVELS[id]);
    const byMat = {};
    for (const p of scheme.parts) {
      if (p.lvl && !shows[p.lvl]) continue;
      (byMat[p.mat] ||= []).push(...partGeometry(p, holes[p.lvl] || []));
    }
    return Object.entries(byMat)
      .map(([mat, list]) => ({ mat, geometry: mergeAndDispose(list, mergeGeometries) }))
      .filter((g) => g.geometry);
  }, [scheme, floors, shows.G, shows.F, shows.T, shows.S]);

  if (!groups.length) return null;
  return (
    <group>
      {groups.map((g) => (
        <mesh key={g.mat} geometry={g.geometry} material={materials[g.mat]} castShadow receiveShadow />
      ))}
    </group>
  );
}
