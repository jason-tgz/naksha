/* ============================================================================
   FurnitureLayer.jsx — places every piece, handles selection, and wires up
   drei's TransformControls (translate only, snapped to a 6" grid) for dragging.
   Live wall-clearance is reported while a piece moves.
   ========================================================================== */
import React, { useRef, useMemo, useState, useEffect } from 'react';
import { TransformControls } from '@react-three/drei';
import { useStore } from '../store';
import { CATALOG, footprint } from '../data/furniture';
import { DESIGN_STYLES } from '../data/designStyles';
import { LEVELS, FLOOR_ORDER } from '../data/floors';
import { useFloors } from '../lib/useModel';
import { CX, CZ, ftin, collidersFor, clearanceTo } from '../lib/geometry';
import Piece from './FurnitureModels';

function FurnitureItem({ item, selected, onSelect, style, registerRef }) {
  const c = CATALOG[item.type] || CATALOG.block;
  const fp = footprint(item);
  const bw = item.w ?? c.w;
  const bd = item.d ?? c.d;
  const ref = useRef();

  useEffect(() => {
    if (selected) registerRef(ref.current);
  }, [selected, registerRef]);

  return (
    <group
      ref={ref}
      position={[fp.x1 + fp.w / 2 - CX, LEVELS[item.floor], fp.y1 + fp.d / 2 - CZ]}
      rotation={[0, (-item.rot * Math.PI) / 180, 0]}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect(item.id);
      }}
    >
      <Piece type={item.type} w={bw} d={bd} h={item.h ?? c.h} style={style} />
      {selected && (
        <mesh position={[0, (item.h ?? c.h) / 2 + 1, 0]}>
          <boxGeometry args={[bw + 3, (item.h ?? c.h) + 3, bd + 3]} />
          <meshBasicMaterial color="#d07040" wireframe />
        </mesh>
      )}
    </group>
  );
}

export default function FurnitureLayer() {
  const floors = useFloors();
  const items = useStore((s) => s.items);
  const furnished = useStore((s) => s.furnished);
  const floorSel = useStore((s) => s.floor);
  const roof = useStore((s) => s.roof);
  const mode = useStore((s) => s.mode);
  const selectedId = useStore((s) => s.selectedId);
  const select = useStore((s) => s.select);
  const updateItem = useStore((s) => s.updateItem);
  const setClearanceText = useStore((s) => s.setClearanceText);
  const styleName = useStore((s) => s.style);
  const wallHeight = useStore((s) => s.wallHeight);
  const style = DESIGN_STYLES[styleName];

  const [target, setTarget] = useState(null);

  const colliders = useMemo(() => {
    const out = {};
    for (const id of FLOOR_ORDER) out[id] = collidersFor(floors[id], wallHeight);
    return out;
  }, [wallHeight, floors]);

  const ceilingOn = roof || mode === 'walk';
  const visibleOn = (fl) => {
    if (floorSel === 'ALL' || floorSel === 'EXT') return true;
    if (fl === floorSel) return true;
    if (ceilingOn && floorSel === 'G' && fl === 'F') return true;
    if (ceilingOn && floorSel === 'F' && fl === 'T') return true;
    return false;
  };

  const selected = items.find((i) => i.id === selectedId) || null;

  // keep the gizmo attached to whatever is selected
  useEffect(() => {
    if (!selectedId) setTarget(null);
  }, [selectedId]);

  const handleObjectChange = () => {
    if (!target || !selected) return;
    const fp = footprint(selected);
    const px = Math.round((target.position.x + CX - fp.w / 2) / 6) * 6;
    const py = Math.round((target.position.z + CZ - fp.d / 2) / 6) * 6;
    const moved = { ...selected, x: px, y: py };
    const mfp = footprint(moved);
    const cl = clearanceTo(colliders[selected.floor], mfp);
    setClearanceText(cl == null ? '' : `Clearance to nearest wall: ${ftin(cl)}`);
  };

  // TransformControls can emit dozens of object-change events per second.
  // Keeping the mesh live is free; committing each intermediate coordinate
  // rebuilt the store and serialised the complete arrangement to localStorage
  // on every pointer move.  Commit once when the user releases the gizmo.
  const commitObjectChange = () => {
    if (!target || !selected) return;
    const fp = footprint(selected);
    const x = Math.round((target.position.x + CX - fp.w / 2) / 6) * 6;
    const y = Math.round((target.position.z + CZ - fp.d / 2) / 6) * 6;
    updateItem(selected.id, { x, y });
  };

  if (!furnished) return null;

  return (
    <group>
      {items.map((item) =>
        visibleOn(item.floor) ? (
          <FurnitureItem
            key={item.id}
            item={item}
            style={style}
            selected={item.id === selectedId}
            onSelect={mode === 'orbit' ? select : () => {}}
            registerRef={setTarget}
          />
        ) : null
      )}

      {mode === 'orbit' && selected && target && (
        <TransformControls
          object={target}
          mode="translate"
          translationSnap={6}
          showY={false}
          size={0.8}
          onObjectChange={handleObjectChange}
          onMouseUp={() => {
            commitObjectChange();
            setClearanceText('');
          }}
        />
      )}
    </group>
  );
}
