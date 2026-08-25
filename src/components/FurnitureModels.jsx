/* ============================================================================
   FurnitureModels.jsx — one multi-part model per catalog type.
   Every model is drawn in LOCAL space: origin at the centre of the footprint,
   y=0 on the floor, facing +z.  The layer above positions and rotates it.
   Colours come from the active design style, so furniture changes with the
   scheme rather than staying a fixed palette.
   ========================================================================== */
import React, { useMemo } from 'react';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const B = ({ args, position, color, roughness = 0.8, metalness = 0, ...rest }) => (
  <mesh position={position} castShadow receiveShadow {...rest}>
    <boxGeometry args={args} />
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
  </mesh>
);

/* Soft-edged box, for anything upholstered.  Sharp-cornered cushions and
   mattresses are the single most obviously fake thing in a first-person view;
   a couple of inches of corner radius fixes most of it for very little cost. */
const S = ({ args, position, rotation, color, radius = 2.2, roughness = 0.95 }) => {
  const [w, h, d] = args;
  const r = Math.max(0.4, Math.min(radius, Math.min(w, h, d) / 2 - 0.15));
  const geo = useMemo(() => new RoundedBoxGeometry(w, h, d, 3, r), [w, h, d, r]);
  return (
    <mesh geometry={geo} position={position} rotation={rotation} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
};

/** Nudge a hex colour lighter or darker, for carcass-vs-front contrast. */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const cl = (v) => Math.max(0, Math.min(255, v + amt));
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((v) => cl(v).toString(16).padStart(2, '0')).join('');
}

export default function Piece({ type, w, d, h, style }) {
  const wood = style.trim;
  const woodLight = style.door;
  const fab = style.upholstery;
  const metal = style.metal;
  const white = '#f5f3ef';
  const porcelain = '#f7f6f3';
  const chrome = '#b9c0c6';

  switch (type) {
    case 'bed':
    case 'bedSingle':
      return (
        <group>
          <B args={[w, 10, d]} position={[0, 5, 0]} color={wood} />
          <S args={[w - 6, 9, d - 8]} position={[0, 14.5, 2]} color={white} radius={2.6} />
          <S args={[w - 6, 5, d * 0.5]} position={[0, 19.5, d * 0.22]} color={fab[1]} radius={2} />
          <S args={[w * 0.36, 5.5, 15]} position={[-w * 0.21, 20.6, -d / 2 + 13]} color={white} radius={2.4} />
          {w > 50 && (
            <S args={[w * 0.36, 5.5, 15]} position={[w * 0.21, 20.6, -d / 2 + 13]} color={white} radius={2.4} />
          )}
          <B args={[w, Math.max(26, h), 4]} position={[0, Math.max(26, h) / 2, -d / 2 + 2]} color={woodLight} />
          <B args={[13, 15, 13]} position={[-w / 2 - 8, 7.5, -d / 2 + 9]} color={wood} />
          <B args={[13, 15, 13]} position={[w / 2 + 8, 7.5, -d / 2 + 9]} color={wood} />
        </group>
      );

    case 'sofa':
    case 'sofaL': {
      const n = Math.max(2, Math.round(w / 34));
      return (
        <group>
          <S args={[w, 12, d]} position={[0, 6, 0]} color={fab[0]} radius={2.4} />
          <S args={[w, 17, 7]} position={[0, 22, -d / 2 + 3.5]} color={fab[0]} radius={2.6} />
          <S args={[7, 15, d]} position={[-w / 2 + 3.5, 17.5, 0]} color={fab[0]} radius={2.6} />
          <S args={[7, 15, d]} position={[w / 2 - 3.5, 17.5, 0]} color={fab[0]} radius={2.6} />
          {Array.from({ length: n }, (_, i) => (
            <S key={i} args={[w / n - 5, 6, d - 16]}
               position={[-w / 2 + (w / n) * (i + 0.5), 15, 2]}
               color={i % 2 ? fab[3] : white} radius={2} />
          ))}
          {type === 'sofaL' && (
            <B args={[34, 12, d * 0.66]} position={[w / 2 - 17, 6, d / 2 + d * 0.3]}
               color={fab[0]} roughness={0.95} />
          )}
          {[-1, 1].map((s) => (
            <B key={s} args={[5, 5, 5]} position={[s * (w / 2 - 6), 2.5, d / 2 - 6]} color={wood} />
          ))}
        </group>
      );
    }

    case 'armchair':
      return (
        <group>
          <S args={[w, 12, d]} position={[0, 8, 0]} color={fab[2]} radius={2.4} />
          <S args={[w, 20, 6]} position={[0, 24, -d / 2 + 3]} color={fab[2]} radius={2.4} />
          <S args={[6, 12, d]} position={[-w / 2 + 3, 20, 0]} color={fab[2]} radius={2.2} />
          <S args={[6, 12, d]} position={[w / 2 - 3, 20, 0]} color={fab[2]} radius={2.2} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={i} args={[2.5, 8, 2.5]} position={[sx * (w / 2 - 4), 4, sz * (d / 2 - 4)]} color={wood} />
          ))}
        </group>
      );

    case 'dining': {
      const rows = Math.max(2, Math.round(d / 38));
      return (
        <group>
          <B args={[w, 3, d]} position={[0, 29, 0]} color={woodLight} roughness={0.5} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={i} args={[3.5, 28, 3.5]} position={[sx * (w / 2 - 5), 14, sz * (d / 2 - 5)]} color={wood} />
          ))}
          {Array.from({ length: rows }, (_, i) => {
            const z = -d / 2 + (d * (i + 0.5)) / rows;
            // chairs tucked under the table edge rather than standing off it
            return [-1, 1].map((s) => (
              <group key={`${i}${s}`} position={[s * (w / 2 + 2), 0, z]} rotation={[0, s * -Math.PI / 2, 0]}>
                <B args={[16, 3, 16]} position={[0, 17, 0]} color={fab[3]} roughness={0.95} />
                <B args={[16, 17, 2.5]} position={[0, 26, -7]} color={wood} />
                {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([ax, az], j) => (
                  <B key={j} args={[2, 16, 2]} position={[ax * 6.5, 8, az * 6.5]} color={wood} />
                ))}
              </group>
            ));
          })}
        </group>
      );
    }

    case 'coffee':
      return (
        <group>
          <B args={[w, 2.5, d]} position={[0, h - 1, 0]} color={woodLight} roughness={0.45} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={i} args={[2, h - 2, 2]} position={[sx * (w / 2 - 3), (h - 2) / 2, sz * (d / 2 - 3)]} color={metal} metalness={0.6} roughness={0.35} />
          ))}
        </group>
      );

    /* Wardrobe as joinery: a carcass on a recessed plinth, door leaves standing
       proud of it with a shadow gap between each, and full-height bar handles.
       It used to be one box with a couple of lines drawn on the front. */
    case 'wardrobe': {
      const n = Math.max(2, Math.round(w / 26));
      const plinth = 3.5;
      const leaf = (w - (n + 1) * 0.4) / n;
      return (
        <group>
          <B args={[w - 2, plinth, d - 2]} position={[0, plinth / 2, 0]} color={wood} roughness={0.8} />
          <B args={[w, h - plinth, d - 1]} position={[0, plinth + (h - plinth) / 2, -0.5]}
             color={shade(woodLight, -14)} roughness={0.7} />
          {Array.from({ length: n }, (_, i) => {
            const cx = -w / 2 + 0.4 + leaf / 2 + i * (leaf + 0.4);
            return (
              <group key={i}>
                <B args={[leaf, h - plinth - 1, 1.1]}
                   position={[cx, plinth + (h - plinth) / 2, d / 2 - 0.2]}
                   color={woodLight} roughness={0.62} />
                <B args={[1.1, h * 0.42, 1.1]}
                   position={[cx + leaf / 2 - 2.2, h * 0.56, d / 2 + 0.9]}
                   color={metal} metalness={0.72} roughness={0.28} />
              </group>
            );
          })}
          <B args={[w, 1.4, d + 1]} position={[0, h + 0.4, -0.5]} color={wood} roughness={0.6} />
        </group>
      );
    }

    case 'tv':
      return (
        <group>
          <B args={[w, 16, d]} position={[0, 8, 0]} color={woodLight} roughness={0.6} />
          <B args={[w * 0.74, Math.max(18, h - 24), 2]} position={[0, 18 + Math.max(18, h - 24) / 2, -d / 2 + 1.5]}
             color="#14161a" roughness={0.25} metalness={0.3} />
          <B args={[w - 8, 2, d - 6]} position={[0, 17, 0]} color={wood} />
        </group>
      );

    /* Bookshelf as a real carcass: two sides, a back panel, actual shelf boards
       and books standing between them — rather than a solid block with coloured
       rectangles painted on the front. */
    case 'bookshelf': {
      const shelves = 5;
      const tones = [fab[0], fab[1], fab[2], fab[3], style.accent || fab[0]];
      const bay = h / shelves;
      const bays = Math.max(1, Math.round(w / 40));
      return (
        <group>
          {[-1, 1].map((sx) => (
            <B key={sx} args={[1.4, h, d]} position={[sx * (w / 2 - 0.7), h / 2, 0]}
               color={woodLight} roughness={0.62} />
          ))}
          <B args={[w, h, 0.7]} position={[0, h / 2, -d / 2 + 0.35]}
             color={shade(woodLight, -18)} roughness={0.8} />
          {Array.from({ length: shelves + 1 }, (_, i) => (
            <B key={`s${i}`} args={[w - 2.8, 1.2, d - 1]} position={[0, i * bay, 0.4]}
               color={woodLight} roughness={0.62} />
          ))}
          {Array.from({ length: shelves }, (_, i) =>
            Array.from({ length: bays }, (_, j) => {
              const run = (w - 6) / bays;
              const cx = -w / 2 + 3 + run * (j + 0.5);
              const fill = 0.55 + ((i * 3 + j * 5) % 4) * 0.12;
              const bh = bay * (0.5 + ((i + j) % 3) * 0.09);
              return (
                <B key={`b${i}-${j}`} args={[run * fill, bh, d - 4]}
                   position={[cx - run * (1 - fill) / 2, i * bay + 0.6 + bh / 2, 0.9]}
                   color={tones[(i + j) % tones.length]} roughness={0.92} />
              );
            })
          )}
        </group>
      );
    }

    case 'desk':
      return (
        <group>
          <B args={[w, 3, d]} position={[0, 28, 0]} color={woodLight} roughness={0.5} />
          {[-1, 1].map((s) => (
            <B key={s} args={[3, 27, d - 4]} position={[s * (w / 2 - 3), 13.5, 0]} color={wood} />
          ))}
          <B args={[17, 3, 17]} position={[0, 16, d / 2 + 13]} color={fab[3]} roughness={0.95} />
          <B args={[17, 18, 3]} position={[0, 26, d / 2 + 21]} color={fab[3]} roughness={0.95} />
        </group>
      );

    case 'dresser':
      return (
        <group>
          <B args={[w, 22, d]} position={[0, 11, 0]} color={woodLight} roughness={0.6} />
          {[0, 1].map((i) => (
            <B key={i} args={[w - 8, 1.5, 1]} position={[0, 6 + i * 9, d / 2 + 0.6]} color={metal} metalness={0.7} roughness={0.3} />
          ))}
          <B args={[w * 0.7, h - 26, 1.5]} position={[0, 22 + (h - 26) / 2, -d / 2 + 2]} color="#cfdbe2" roughness={0.15} metalness={0.4} />
        </group>
      );

    case 'bench':
      return (
        <group>
          <B args={[w, 4, d]} position={[0, h - 2, 0]} color={woodLight} roughness={0.6} />
          {[-1, 1].map((s) => (
            <B key={s} args={[w - 6, h - 6, 3]} position={[0, (h - 6) / 2, s * (d / 2 - 2.5)]} color={wood} />
          ))}
        </group>
      );

    case 'shoerack':
      return (
        <group>
          <B args={[w, h, d]} position={[0, h / 2, 0]} color={woodLight} roughness={0.65} />
          {[0, 1, 2].map((i) => (
            <B key={i} args={[w + 1, 1.5, d - 4]} position={[0, 7 + i * 8, 0]} color={wood} />
          ))}
        </group>
      );

    case 'mandir':
      return (
        <group>
          <B args={[w, 9, d]} position={[0, 4.5, 0]} color={woodLight} roughness={0.55} />
          <B args={[w - 8, 3, d - 4]} position={[0, 10.5, 0]} color={metal} metalness={0.7} roughness={0.3} />
          {[-1, 1].map((s) => (
            <B key={s} args={[3.5, h - 24, 3.5]} position={[s * (w / 2 - 4), (h - 24) / 2 + 11, 0]} color={wood} />
          ))}
          <B args={[w, 4, d]} position={[0, h - 12, 0]} color={woodLight} />
          <mesh position={[0, h - 4, 0]} castShadow>
            <sphereGeometry args={[7.5, 16, 12]} />
            <meshStandardMaterial color={metal} metalness={0.75} roughness={0.28} />
          </mesh>
        </group>
      );

    case 'kitchenRun': {
      const handles = Math.max(2, Math.round(w / 30));
      return (
        <group>
          <B args={[w, 34, d]} position={[0, 17, 0]} color={woodLight} roughness={0.55} />
          <B args={[w, 2.5, d + 2]} position={[0, 35.5, 0]} color={style.counter} roughness={0.3} metalness={0.1} />
          <B args={[w, 28, d - 9]} position={[0, h - 14, -4]} color={woodLight} roughness={0.55} />
          <B args={[26, 1.5, 18]} position={[-w * 0.22, 37, 0]} color="#2c2e30" roughness={0.35} />
          <B args={[17, 3, 13]} position={[w * 0.24, 38, 0]} color={chrome} metalness={0.85} roughness={0.2} />
          <B args={[2, 11, 2]} position={[w * 0.24, 44, -5]} color={chrome} metalness={0.85} roughness={0.2} />
          {Array.from({ length: handles }, (_, i) => (
            <B key={i} args={[1.6, 1.6, 1.6]}
               position={[-w / 2 + (w * (i + 0.5)) / handles, 20, d / 2 + 1]}
               color={metal} metalness={0.7} roughness={0.3} />
          ))}
        </group>
      );
    }

    /* Kitchen joinery split the way the drawing splits it: the sink run under
       the window, the hob run with tall units over it, and pantry pull-outs. */
    case 'sinkRun': {
      const doors = Math.max(2, Math.round(w / 26));
      const fronts = (n2) => Array.from({ length: n2 }, (_, i) => {
        const run = (w - (n2 + 1) * 0.35) / n2;
        return (
          <group key={`f${i}`}>
            <B args={[run, 27, 0.9]}
               position={[-w / 2 + 0.35 + run / 2 + i * (run + 0.35), 20, d / 2 - 0.2]}
               color={woodLight} roughness={0.55} />
            <B args={[run * 0.5, 0.9, 0.9]}
               position={[-w / 2 + 0.35 + run / 2 + i * (run + 0.35), 32.5, d / 2 + 0.7]}
               color={metal} metalness={0.72} roughness={0.28} />
          </group>
        );
      });
      return (
        <group>
          {/* recessed toe kick — a run that meets the floor flat reads as a box */}
          <B args={[w - 1, 3.5, d - 3]} position={[0, 1.75, -1.5]} color="#4a453e" roughness={0.9} />
          <B args={[w, 30.5, d]} position={[0, 19.25, 0]} color={shade(woodLight, -14)} roughness={0.6} />
          {fronts(doors)}
          <B args={[w, 2.5, d + 1.5]} position={[0, 35.5, 0]} color={style.counter} roughness={0.3} metalness={0.1} />
          {/* undermount bowl + drainer */}
          <B args={[24, 2.6, 17]} position={[0, 35.6, 0]} color="#c3c9cd" metalness={0.7} roughness={0.25} />
          <B args={[20, 1.6, 13]} position={[0, 34.6, 0]} color="#9aa2a8" metalness={0.6} roughness={0.35} />
          <B args={[1.6, 11, 1.6]} position={[0, 41, -d / 2 + 4]} color={chrome} metalness={0.85} roughness={0.18} />
          <B args={[1.6, 1.6, 7]} position={[0, 46, -d / 2 + 7]} color={chrome} metalness={0.85} roughness={0.18} />
          {/* upstand where the worktop meets the wall */}
          <B args={[w, 4.5, 0.9]} position={[0, 39, -d / 2 + 0.45]} color={style.counter} roughness={0.35} />
        </group>
      );
    }

    case 'hobRun': {
      const doors = Math.max(2, Math.round(w / 26));
      return (
        <group>
          <B args={[w - 1, 3.5, d - 3]} position={[0, 1.75, -1.5]} color="#4a453e" roughness={0.9} />
          <B args={[w, 30.5, d]} position={[0, 19.25, 0]} color={shade(woodLight, -14)} roughness={0.6} />
          {Array.from({ length: Math.max(2, Math.round(w / 26)) }, (_, i, ) => {
            const n2 = Math.max(2, Math.round(w / 26));
            const run = (w - (n2 + 1) * 0.35) / n2;
            const cx = -w / 2 + 0.35 + run / 2 + i * (run + 0.35);
            return (
              <group key={`f${i}`}>
                <B args={[run, 27, 0.9]} position={[cx, 20, d / 2 - 0.2]} color={woodLight} roughness={0.55} />
                <B args={[run * 0.5, 0.9, 0.9]} position={[cx, 32.5, d / 2 + 0.7]}
                   color={metal} metalness={0.72} roughness={0.28} />
              </group>
            );
          })}
          <B args={[w, 2.5, d + 1.5]} position={[0, 35.5, 0]} color={style.counter} roughness={0.3} metalness={0.1} />
          {/* tiled splashback between worktop and wall units */}
          <B args={[w, 22, 0.8]} position={[0, 48, -d / 2 + 0.4]} color={shade(style.counter, 46)} roughness={0.45} />
          {/* hob: plate plus four burners */}
          <B args={[30, 1.4, 20]} position={[0, 37, 0]} color="#22252a" roughness={0.3} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <mesh key={i} position={[sx * 7, 38, sz * 5]} castShadow>
              <cylinderGeometry args={[3.1, 3.1, 0.9, 16]} />
              <meshStandardMaterial color="#3b4046" roughness={0.45} metalness={0.4} />
            </mesh>
          ))}
          {/* extractor hood over the hob */}
          <B args={[32, 4, d - 4]} position={[0, 66, -1]} color={chrome} metalness={0.75} roughness={0.25} />
          <B args={[24, 12, d - 10]} position={[0, 74, -2]} color={chrome} metalness={0.75} roughness={0.25} />
          {/* wall units either side of the hood */}
          {[-1, 1].map((s) => (
            <B key={s} args={[(w - 36) / 2, 26, d - 9]}
               position={[s * (w / 2 - (w - 36) / 4), h - 14, -4]} color={woodLight} roughness={0.55} />
          ))}
          {Array.from({ length: doors }, (_, i) => (
            <B key={`h${i}`} args={[1.2, 1.2, 1.2]}
               position={[-w / 2 + (w * (i + 0.5)) / doors, 22, d / 2 + 0.8]}
               color={metal} metalness={0.7} roughness={0.3} />
          ))}
        </group>
      );
    }

    case 'pantry': {
      const bays = Math.max(1, Math.round(w / 20));
      return (
        <group>
          <B args={[w, h, d]} position={[0, h / 2, 0]} color={woodLight} roughness={0.6} />
          {Array.from({ length: bays }, (_, i) => (
            <B key={i} args={[1, h - 6, 1]}
               position={[-w / 2 + (w * (i + 1)) / bays, h / 2, d / 2 + 0.4]} color={wood} />
          ))}
          {/* tall pull-out handles */}
          {Array.from({ length: bays }, (_, i) => (
            <B key={`p${i}`} args={[1.4, h * 0.62, 1.4]}
               position={[-w / 2 + (w * (i + 0.5)) / bays, h * 0.5, d / 2 + 1]}
               color={metal} metalness={0.7} roughness={0.3} />
          ))}
        </group>
      );
    }

    case 'counter':
      return (
        <group>
          <B args={[w, 34, d]} position={[0, 17, 0]} color={woodLight} roughness={0.55} />
          <B args={[w, 2.5, d + 2]} position={[0, 35.5, 0]} color={style.counter} roughness={0.3} metalness={0.1} />
          <B args={[15, 2, 18]} position={[0, 37, -d * 0.16]} color={chrome} metalness={0.85} roughness={0.2} />
        </group>
      );

    /* Fridge as an appliance rather than a slab: a recessed carcass, a fridge
       door over a freezer drawer with a shadow gap between, brushed handles and
       a kick at the base. */
    case 'fridge': {
      const split = h * 0.66;
      return (
        <group>
          <B args={[w - 1.5, 3, d - 1]} position={[0, 1.5, -0.5]} color="#3f4448" roughness={0.9} />
          <B args={[w, h - 3, d - 1.4]} position={[0, 3 + (h - 3) / 2, -0.7]}
             color="#9aa2a8" roughness={0.4} metalness={0.4} />
          {/* upper door */}
          <B args={[w - 0.6, split - 4.2, 1.4]} position={[0, 3.6 + (split - 4.2) / 2, d / 2 - 0.7]}
             color="#c6cbd0" roughness={0.28} metalness={0.62} />
          {/* freezer drawer */}
          <B args={[w - 0.6, h - split - 1.2, 1.4]} position={[0, split + 0.9 + (h - split - 1.2) / 2, d / 2 - 0.7]}
             color="#c6cbd0" roughness={0.28} metalness={0.62} />
          {/* handles */}
          <B args={[1.3, (split - 4.2) * 0.5, 1.3]} position={[w / 2 - 3, split * 0.62, d / 2 + 0.6]}
             color="#7d858b" metalness={0.85} roughness={0.22} />
          <B args={[w * 0.42, 1.3, 1.3]} position={[0, split + 5.4, d / 2 + 0.6]}
             color="#7d858b" metalness={0.85} roughness={0.22} />
        </group>
      );
    }

    case 'wc':
      return (
        <group>
          {/* slim concealed-style cistern, tight to the wall */}
          <B args={[w, 16, 7]} position={[0, 18, -d / 2 + 3.5]} color={porcelain} roughness={0.18} />
          {/* lid, then the seat ring under it */}
          <B args={[w * 0.92, 2.2, d * 0.58]} position={[0, 21, d * 0.05]} color={white} roughness={0.2} />
          <mesh position={[0, 11.5, d * 0.12]} castShadow receiveShadow scale={[1, 0.82, 1]}>
            <cylinderGeometry args={[w * 0.43, w * 0.31, 17, 22]} />
            <meshStandardMaterial color={porcelain} roughness={0.2} />
          </mesh>
          <B args={[w * 0.76, 1.7, d * 0.43]} position={[0, 19.5, d * 0.1]} color="#f7f7f4" roughness={0.22} />
          <B args={[5, 1.5, 3]} position={[0, 27, -d / 2 + 4.1]} color={chrome} metalness={0.85} roughness={0.18} />
        </group>
      );

    case 'basin':
      return (
        <group>
          <B args={[w, 26, d]} position={[0, 13, 0]} color={woodLight} roughness={0.6} />
          <mesh position={[0, 30, 0]} castShadow>
            <cylinderGeometry args={[w * 0.36, w * 0.3, 7, 18]} />
            <meshStandardMaterial color={porcelain} roughness={0.16} />
          </mesh>
          <B args={[2, 9, 2]} position={[0, 37, -d / 2 + 4]} color={chrome} metalness={0.85} roughness={0.18} />
          <B args={[2, 1.6, 5]} position={[0, 41, -d / 2 + 6.5]} color={chrome} metalness={0.85} roughness={0.18} />
          <B args={[w - 2, 26, 1]} position={[0, 54, -d / 2 + 1]} color="#dbe6ec" roughness={0.08} metalness={0.35} />
        </group>
      );

    case 'shower':
      return (
        <group>
          <B args={[w, 3, d]} position={[0, 1.5, 0]} color={porcelain} roughness={0.25} />
          <B args={[2, h - 6, 2]} position={[-w / 2 + 3, (h - 6) / 2, -d / 2 + 3]} color={chrome} metalness={0.85} roughness={0.2} />
          <B args={[11, 1.6, 11]} position={[-w / 2 + 9, h - 8, -d / 2 + 9]} color={chrome} metalness={0.85} roughness={0.2} />
          <B args={[1.5, h - 10, d]} position={[w / 2, (h - 10) / 2, 0]} color="#cfe2ec" roughness={0.06} metalness={0.2} />
        </group>
      );

    case 'rug':
      return (
        <group>
          <B args={[w, 1, d]} position={[0, 0.6, 0]} color={style.rug[0]} roughness={1} castShadow={false} />
          <B args={[w - 12, 1, d - 12]} position={[0, 1.1, 0]} color={style.rug[1]} roughness={1} castShadow={false} />
        </group>
      );

    /* A plant, built as a pot, soil, stems and layered foliage clusters.  Three
       stacked spheres read as a topiary ball; the point of a plant in a render
       is its irregular silhouette. */
    case 'plant': {
      const greens = ['#4e6b38', '#5f7f42', '#6f8f4a', '#79994f', '#557038'];
      const clusters = [
        [0.00, 0.62, 0.00, 0.52], [0.34, 0.78, -0.14, 0.34], [-0.30, 0.74, 0.18, 0.32],
        [0.14, 0.96, 0.22, 0.28], [-0.20, 1.02, -0.16, 0.25], [0.36, 1.06, 0.06, 0.21],
        [-0.36, 0.92, -0.02, 0.22], [0.02, 1.20, -0.06, 0.19]
      ];
      return (
        <group>
          <mesh position={[0, 7.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[w * 0.40, w * 0.30, 15, 18]} />
            <meshStandardMaterial color="#9a5f43" roughness={0.92} />
          </mesh>
          <mesh position={[0, 15.4, 0]} castShadow>
            <cylinderGeometry args={[w * 0.43, w * 0.41, 1.8, 18]} />
            <meshStandardMaterial color="#8a523a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 16.2, 0]}>
            <cylinderGeometry args={[w * 0.36, w * 0.36, 0.8, 16]} />
            <meshStandardMaterial color="#3a3128" roughness={1} />
          </mesh>
          {[[-0.10, 0.06], [0.09, -0.08], [0.02, 0.12]].map(([sx, sz], i) => (
            <mesh key={`st${i}`} position={[sx * w, 17 + h * 0.16, sz * w]}
                  rotation={[sz * 0.5, 0, -sx * 1.4]} castShadow>
              <cylinderGeometry args={[0.55, 0.8, h * 0.34, 7]} />
              <meshStandardMaterial color="#6d7f52" roughness={0.95} />
            </mesh>
          ))}
          {clusters.map(([cx, cy, cz, r], i) => (
            <mesh key={i} position={[cx * w, 17 + cy * h * 0.62, cz * w]}
                  rotation={[i * 0.7, i * 1.1, i * 0.4]}
                  scale={[1, 0.82, 1]} castShadow>
              <icosahedronGeometry args={[r * w, 1]} />
              <meshStandardMaterial color={greens[i % greens.length]} roughness={0.96} />
            </mesh>
          ))}
        </group>
      );
    }

    case 'pingpong':
      return (
        <group>
          <B args={[w, 2.5, d]} position={[0, h - 1, 0]} color="#20512f" roughness={0.75} />
          <B args={[w, 0.4, 1.5]} position={[0, h + 0.6, 0]} color={white} />
          <B args={[1.5, 0.4, d]} position={[0, h + 0.6, 0]} color={white} />
          <B args={[1.5, 6, d + 2]} position={[0, h + 3, 0]} color="#2c2e30" roughness={0.9} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={i} args={[3, h - 3, 3]} position={[sx * (w / 2 - 5), (h - 3) / 2, sz * (d / 2 - 5)]} color="#3d4145" metalness={0.4} roughness={0.5} />
          ))}
          <B args={[6, 1, 9]} position={[-w * 0.3, h + 1.2, d * 0.28]} color="#8b2f2f" />
          <B args={[6, 1, 9]} position={[w * 0.3, h + 1.2, -d * 0.28]} color="#8b2f2f" />
        </group>
      );

    case 'garden': {
      // A planted bed: stone kerb, gravel, a few shrubs of varying height and
      // a couple of taller stems. Meant to sit under the floating stair.
      const pots = [
        [-0.34, -0.16, 0.30, 1.55], [-0.06, 0.20, 0.22, 1.15],
        [0.20, -0.22, 0.26, 1.35],  [0.40, 0.16, 0.18, 0.95],
        [-0.20, 0.28, 0.16, 0.80]
      ];
      return (
        <group>
          <B args={[w, 9, d]} position={[0, 4.5, 0]} color="#8d8478" roughness={0.95} />
          <B args={[w - 8, 3, d - 8]} position={[0, 9.5, 0]} color="#b9b0a0" roughness={1} />
          {pots.map(([px, pz, r, hh], i) => (
            <group key={i} position={[px * w, 10, pz * d]}>
              <mesh castShadow scale={[1, hh, 1]} position={[0, r * w * 0.5 * hh, 0]}>
                <icosahedronGeometry args={[r * w * 0.5, 1]} />
                <meshStandardMaterial
                  color={['#5f7f42', '#6f8f4a', '#74954f', '#557038', '#7fa055'][i]}
                  roughness={0.95}
                />
              </mesh>
            </group>
          ))}
          {[-0.28, 0.06, 0.32].map((px, i) => (
            <B key={`s${i}`} args={[1.6, 26 + i * 6, 1.6]}
               position={[px * w, 23 + i * 3, (i - 1) * d * 0.18]}
               color="#6d7f52" />
          ))}
          {[[-0.42, 0.3], [0.44, -0.3]].map(([px, pz], i) => (
            <mesh key={`r${i}`} position={[px * w, 12, pz * d]} castShadow>
              <icosahedronGeometry args={[5, 0]} />
              <meshStandardMaterial color="#9a948a" roughness={1} />
            </mesh>
          ))}
        </group>
      );
    }

    case 'yogamats':
      return (
        <group>
          {Array.from({ length: 4 }, (_, i) => (
            <B key={i} args={[22, 1.5, d - 4]}
               position={[-w / 2 + 14 + i * ((w - 28) / 3), 1, 0]}
               color={[fab[3], fab[1], fab[0], fab[2]][i]} roughness={1} castShadow={false} />
          ))}
        </group>
      );

    /* ---------------------------------------------------------------------
       Built-in desk run: a continuous worktop on a slim frame with a drawer
       pedestal and a shelf over.  This is the wall-to-wall study table — the
       point is that it reads as joinery, not as a table pushed against a wall.
       ------------------------------------------------------------------- */
    case 'deskRun': {
      const peds = Math.max(1, Math.round(w / 90));
      return (
        <group>
          <B args={[w, 2.2, d]} position={[0, 29, 0]} color={woodLight} roughness={0.45} />
          <B args={[w, 3, 1.5]} position={[0, 26.5, -d / 2 + 1]} color={woodLight} roughness={0.6} />
          {Array.from({ length: peds }, (_, i) => {
            const px = peds === 1 ? w * 0.22 : -w / 2 + (w * (i + 0.7)) / peds;
            return (
              <group key={i} position={[px, 0, 1]}>
                <B args={[18, 26, d - 3]} position={[0, 13, 0]} color={wood} roughness={0.6} />
                {[0, 1, 2].map((k) => (
                  <B key={k} args={[13, 0.9, 0.9]} position={[0, 6 + k * 8, (d - 3) / 2 + 0.5]}
                     color={metal} metalness={0.7} roughness={0.3} />
                ))}
              </group>
            );
          })}
          {/* slim legs at the open bays */}
          {[-1, 1].map((s) => (
            <B key={s} args={[1.6, 27, 1.6]} position={[s * (w / 2 - 2), 13.5, d / 2 - 3]}
               color={metal} metalness={0.6} roughness={0.35} />
          ))}
          {/* shelf over the run */}
          <B args={[w - 10, 1.6, d - 12]} position={[0, 52, -d / 2 + (d - 12) / 2 + 2]}
             color={woodLight} roughness={0.55} />
          {Array.from({ length: Math.max(3, Math.round(w / 34)) }, (_, i) => {
            const n = Math.max(3, Math.round(w / 34));
            return (
              <B key={`b${i}`} args={[w / n - 12, 9, d - 16]}
                 position={[-w / 2 + (w * (i + 0.5)) / n, 57.5, -d / 2 + (d - 12) / 2 + 2]}
                 color={[fab[0], fab[2], style.accent || fab[1], fab[3]][i % 4]} roughness={0.9} />
            );
          })}
        </group>
      );
    }

    case 'nightstand':
      return (
        <group>
          <B args={[w, h - 6, d]} position={[0, (h - 6) / 2 + 6, 0]} color={woodLight} roughness={0.6} />
          <B args={[w - 4, 0.9, 0.9]} position={[0, h - 8, d / 2 + 0.5]} color={metal} metalness={0.7} roughness={0.3} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={i} args={[1.4, 6, 1.4]} position={[sx * (w / 2 - 2), 3, sz * (d / 2 - 2)]} color={wood} />
          ))}
          {/* a small lamp, because a bedside table with nothing on it reads as a box */}
          <mesh position={[0, h + 5, 0]} castShadow>
            <cylinderGeometry args={[5, 6, 8, 14]} />
            <meshStandardMaterial color={white} emissive="#ffe6bd" emissiveIntensity={0.25} roughness={0.85} />
          </mesh>
          <B args={[1.4, 6, 1.4]} position={[0, h - 2, 0]} color={metal} metalness={0.7} roughness={0.3} />
        </group>
      );

    case 'sideTable':
      return (
        <group>
          <B args={[w, 1.8, d]} position={[0, h - 1, 0]} color={woodLight} roughness={0.45} />
          <mesh position={[0, (h - 2) / 2, 0]} castShadow>
            <cylinderGeometry args={[2, 2.6, h - 2, 12]} />
            <meshStandardMaterial color={metal} metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.7, 0]} receiveShadow>
            <cylinderGeometry args={[w * 0.36, w * 0.36, 1.4, 16]} />
            <meshStandardMaterial color={metal} metalness={0.65} roughness={0.35} />
          </mesh>
        </group>
      );

    case 'sideboard':
    case 'console': {
      const doors = Math.max(2, Math.round(w / 26));
      const legH = type === 'console' ? 22 : 7;
      return (
        <group>
          <B args={[w, h - legH, d]} position={[0, legH + (h - legH) / 2, 0]} color={woodLight} roughness={0.6} />
          <B args={[w + 2, 1.4, d + 1.5]} position={[0, h, 0]} color={wood} roughness={0.45} />
          {Array.from({ length: doors - 1 }, (_, i) => (
            <B key={i} args={[0.8, h - legH - 5, 0.8]}
               position={[-w / 2 + (w * (i + 1)) / doors, legH + (h - legH) / 2, d / 2 + 0.4]} color={wood} />
          ))}
          {Array.from({ length: doors }, (_, i) => (
            <B key={`h${i}`} args={[0.9, 5, 0.9]}
               position={[-w / 2 + (w * (i + 0.5)) / doors + 4, legH + (h - legH) / 2, d / 2 + 0.7]}
               color={metal} metalness={0.7} roughness={0.3} />
          ))}
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={`l${i}`} args={[1.6, legH, 1.6]}
               position={[sx * (w / 2 - 3), legH / 2, sz * (d / 2 - 2)]} color={wood} />
          ))}
        </group>
      );
    }

    case 'floorLamp':
      return (
        <group>
          <mesh position={[0, 0.8, 0]} receiveShadow>
            <cylinderGeometry args={[w * 0.4, w * 0.44, 1.6, 16]} />
            <meshStandardMaterial color={metal} metalness={0.7} roughness={0.3} />
          </mesh>
          <B args={[1.3, h - 14, 1.3]} position={[0, (h - 14) / 2, 0]} color={metal} metalness={0.7} roughness={0.3} />
          <mesh position={[0, h - 7, 0]} castShadow>
            <cylinderGeometry args={[w * 0.5, w * 0.62, 13, 18, 1, true]} />
            <meshStandardMaterial color="#efe6d4" emissive="#ffdda6" emissiveIntensity={0.3}
                                  roughness={0.9} side={2} />
          </mesh>
        </group>
      );

    case 'art': {
      const panels = w > 54 ? 3 : 1;
      return (
        <group>
          {Array.from({ length: panels }, (_, i) => {
            const pw = (w - (panels - 1) * 4) / panels;
            return (
              <group key={i} position={[-w / 2 + pw / 2 + i * (pw + 4), h / 2 + 24, 0]}>
                <B args={[pw, h, 1.4]} position={[0, 0, 0]} color={wood} roughness={0.5} />
                <B args={[pw - 4, h - 4, 0.6]} position={[0, 0, 1]}
                   color={[fab[2], style.accent || fab[0], fab[1]][i % 3]} roughness={0.9} />
              </group>
            );
          })}
        </group>
      );
    }

    /* A mirror is DARK, not pale.  Rendered as a light panel in a frame it read
       as a whiteboard hanging on the wall. */
    case 'mirror': {
      const cz = h / 2 + 14;
      return (
        <group>
          <B args={[w, h, 1.1]} position={[0, cz, -0.2]} color={wood} roughness={0.5} />
          <B args={[w - 3, h - 3, 0.5]} position={[0, cz, 0.55]}
             color="#3f4a52" roughness={0.04} metalness={0.95} />
          {/* a faint sky gradient across the glass so it is not a flat void */}
          <B args={[w - 5, (h - 3) * 0.42, 0.2]} position={[0, cz + (h - 3) * 0.26, 0.72]}
             color="#7d90a0" roughness={0.08} metalness={0.85} />
        </group>
      );
    }

    case 'ottoman':
      return (
        <group>
          <S args={[w, h - 5, d]} position={[0, 5 + (h - 5) / 2, 0]} color={fab[3]} radius={2.2} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={i} args={[1.6, 5, 1.6]} position={[sx * (w / 2 - 3), 2.5, sz * (d / 2 - 3)]} color={wood} />
          ))}
        </group>
      );

    case 'beanbag':
      return (
        <group>
          <mesh position={[0, h * 0.42, 0]} castShadow receiveShadow scale={[1, 0.8, 1]}>
            <icosahedronGeometry args={[w * 0.5, 2]} />
            <meshStandardMaterial color={fab[2]} roughness={0.98} />
          </mesh>
          <mesh position={[0, h * 0.78, -d * 0.12]} castShadow scale={[0.82, 0.7, 0.82]}>
            <icosahedronGeometry args={[w * 0.38, 2]} />
            <meshStandardMaterial color={fab[1]} roughness={0.98} />
          </mesh>
        </group>
      );

    case 'chair':
      return (
        <group>
          <S args={[w, 3, d]} position={[0, 17, 0]} color={fab[3]} radius={1.2} />
          <B args={[w, h - 19, 2]} position={[0, 17 + (h - 19) / 2, -d / 2 + 1]} color={wood} roughness={0.6} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={i} args={[1.6, 16, 1.6]} position={[sx * (w / 2 - 2), 8, sz * (d / 2 - 2)]} color={wood} />
          ))}
        </group>
      );

    case 'stool':
      return (
        <group>
          <mesh position={[0, h - 1.5, 0]} castShadow>
            <cylinderGeometry args={[w * 0.5, w * 0.46, 3, 16]} />
            <meshStandardMaterial color={fab[1]} roughness={0.9} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return (
              <B key={i} args={[1.4, h - 3, 1.4]}
                 position={[Math.cos(a) * w * 0.32, (h - 3) / 2, Math.sin(a) * w * 0.32]} color={wood} />
            );
          })}
        </group>
      );

    case 'wallShelf': {
      const rows = 3;
      return (
        <group>
          <B args={[w, 1.4, d]} position={[0, 30, 0]} color={woodLight} roughness={0.55} />
          {Array.from({ length: rows }, (_, i) => (
            <B key={i} args={[w, 1.4, d]} position={[0, 30 + (i + 1) * 14, 0]} color={woodLight} roughness={0.55} />
          ))}
          {[-1, 1].map((s) => (
            <B key={s} args={[1.2, rows * 14 + 2, d]} position={[s * (w / 2 - 0.6), 30 + (rows * 14) / 2, 0]}
               color={wood} />
          ))}
          {Array.from({ length: rows + 1 }, (_, i) =>
            [0, 1].map((k) => (
              <B key={`${i}${k}`} args={[w * 0.28, 8, d - 3]}
                 position={[(k ? 1 : -1) * w * 0.22, 35 + i * 14, 0]}
                 color={[fab[0], fab[2], fab[1], fab[3]][(i + k) % 4]} roughness={0.9} />
            ))
          )}
        </group>
      );
    }

    case 'washer':
      return (
        <group>
          <B args={[w, h, d]} position={[0, h / 2, 0]} color="#e6e8ea" roughness={0.35} metalness={0.25} />
          <mesh position={[0, h * 0.55, d / 2 + 0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[w * 0.3, w * 0.3, 1.6, 20]} />
            <meshStandardMaterial color="#5b6165" roughness={0.25} metalness={0.4} />
          </mesh>
          <B args={[w - 4, 3, 1]} position={[0, h - 4, d / 2 + 0.5]} color="#b7bec4" metalness={0.6} roughness={0.3} />
        </group>
      );

    case 'lounger':
      return (
        <group>
          <B args={[w, 4, d]} position={[0, 12, 0]} color={wood} roughness={0.7} />
          <B args={[w - 3, 4, d * 0.62]} position={[0, 15, d * 0.16]} color={white} roughness={0.95} />
          <B args={[w - 3, 4, d * 0.3]} position={[0, 19, -d * 0.3]} rotation={[-0.5, 0, 0]}
             color={white} roughness={0.95} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <B key={i} args={[2, 10, 2]} position={[sx * (w / 2 - 2), 5, sz * (d / 2 - 4)]} color={wood} />
          ))}
        </group>
      );

    case 'outdoorSet':
      return (
        <group>
          <mesh position={[0, h - 1.5, 0]} castShadow>
            <cylinderGeometry args={[w * 0.42, w * 0.42, 3, 24]} />
            <meshStandardMaterial color={woodLight} roughness={0.6} />
          </mesh>
          <B args={[3, h - 3, 3]} position={[0, (h - 3) / 2, 0]} color={metal} metalness={0.5} roughness={0.4} />
          <mesh position={[0, 1, 0]} receiveShadow>
            <cylinderGeometry args={[w * 0.2, w * 0.22, 2, 16]} />
            <meshStandardMaterial color={metal} metalness={0.5} roughness={0.4} />
          </mesh>
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
            return (
              <group key={i} position={[Math.cos(a) * w * 0.62, 0, Math.sin(a) * w * 0.62]}
                     rotation={[0, -a + Math.PI / 2, 0]}>
                <B args={[17, 2.5, 17]} position={[0, 16, 0]} color={fab[1]} roughness={0.95} />
                <B args={[17, 16, 2]} position={[0, 25, -7.5]} color={wood} roughness={0.7} />
                {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([ax, az], j) => (
                  <B key={j} args={[1.6, 15, 1.6]} position={[ax * 7, 7.5, az * 7]} color={wood} />
                ))}
              </group>
            );
          })}
        </group>
      );

    case 'planter': {
      const greens = ['#5f7f42', '#6f8f4a', '#557038', '#79994f'];
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[w * 0.46, w * 0.36, h, 6]} />
            <meshStandardMaterial color="#a89e8e" roughness={0.95} />
          </mesh>
          <mesh position={[0, h + 0.4, 0]}>
            <cylinderGeometry args={[w * 0.42, w * 0.42, 1, 12]} />
            <meshStandardMaterial color="#3a3128" roughness={1} />
          </mesh>
          {[[0, 0.9, 0, 0.42], [0.28, 1.25, 0.1, 0.28], [-0.24, 1.15, -0.14, 0.26],
            [0.1, 1.5, -0.2, 0.2], [-0.12, 1.45, 0.22, 0.19]].map(([cx, cy, cz, r], i) => (
            <mesh key={i} position={[cx * w, h * cy + 4, cz * w]}
                  rotation={[i * 0.8, i * 0.6, i * 0.3]} scale={[1, 0.85, 1]} castShadow>
              <icosahedronGeometry args={[r * w, 1]} />
              <meshStandardMaterial color={greens[i % greens.length]} roughness={0.96} />
            </mesh>
          ))}
          {/* a couple of trailing stems over the rim */}
          {[-1, 1].map((sx) => (
            <mesh key={`t${sx}`} position={[sx * w * 0.4, h * 0.72, 0]}
                  rotation={[0, 0, sx * 0.5]} castShadow>
              <cylinderGeometry args={[0.5, 0.5, h * 0.7, 6]} />
              <meshStandardMaterial color="#6d7f52" roughness={0.95} />
            </mesh>
          ))}
        </group>
      );
    }

    case 'bolsters':
      return (
        <group>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 4 + i * 6, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[3.4, 3.4, w - 4, 14]} />
              <meshStandardMaterial color={[fab[1], fab[2], fab[3]][i]} roughness={0.95} />
            </mesh>
          ))}
          <B args={[w, 2, d]} position={[0, 1, 0]} color={wood} roughness={0.7} />
        </group>
      );

    default:
      return <B args={[w, h, d]} position={[0, h / 2, 0]} color={fab[0]} />;
  }
}
