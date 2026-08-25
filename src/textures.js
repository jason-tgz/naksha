/* ============================================================================
   textures.js — procedural canvas textures.  No external image assets, so the
   build stays self-contained and there is nothing to load over the network.
   Every generator is memoised by its arguments.
   ========================================================================== */
import * as THREE from 'three';

const cache = new Map();

function make(key, size, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  draw(c.getContext('2d'), size, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

const rgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const shift = (hex, amt) => {
  const [r, g, b] = rgb(hex);
  const k = (v) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return `rgb(${k(r)},${k(g)},${k(b)})`;
};

/* ---------------------------------------------------------------- walls --- */

/** Wall finish: 'plaster' | 'limewash' | 'lime-plaster' | 'smooth'. */
export function wallTexture(color, finish) {
  return make(`wall|${color}|${finish}`, 512, (g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);

    if (finish === 'smooth') {
      // barely-there roll texture so it is not a dead flat colour
      g.globalAlpha = 0.035;
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = Math.random() < 0.5 ? '#fff' : '#000';
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      return;
    }

    if (finish === 'limewash' || finish === 'lime-plaster') {
      // broad cloudy mottling — the signature of a lime finish
      const passes = finish === 'lime-plaster' ? 90 : 60;
      for (let i = 0; i < passes; i++) {
        const r = 40 + Math.random() * 130;
        const x = Math.random() * w;
        const y = Math.random() * h;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        const light = Math.random() < 0.5;
        grad.addColorStop(0, light ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }

    // hand-trowelled plaster: short directional strokes
    const strokes = finish === 'plaster' ? 900 : 380;
    for (let i = 0; i < strokes; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const len = 8 + Math.random() * 26;
      const ang = (Math.random() - 0.5) * 1.4;
      g.strokeStyle = Math.random() < 0.5
        ? 'rgba(255,255,255,0.045)'
        : 'rgba(0,0,0,0.035)';
      g.lineWidth = 1 + Math.random() * 3;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }

    g.globalAlpha = 0.05;
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = Math.random() < 0.5 ? '#fff' : '#000';
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
}

/* --------------------------------------------------------------- floors --- */

/** Floor material: 'wood' | 'tile' | 'marble' | 'terrazzo'. */
export function floorTexture(kind, tone) {
  return make(`floor|${kind}|${tone}`, 512, (g, w, h) => {
    if (kind === 'wood') {
      const planks = 6;
      const pw = w / planks;
      for (let i = 0; i < planks; i++) {
        g.fillStyle = shift(tone, (i % 3) * -9 + 4);
        g.fillRect(i * pw, 0, pw - 2.5, h);
        g.strokeStyle = 'rgba(60,40,20,0.35)';
        g.lineWidth = 2;
        g.strokeRect(i * pw, 0, pw - 2.5, h);
        const seam = ((i % 2) * h) / 2 + h / 4;
        g.beginPath();
        g.moveTo(i * pw, seam);
        g.lineTo(i * pw + pw - 2.5, seam);
        g.stroke();
      }
      g.globalAlpha = 0.16;
      g.strokeStyle = shift(tone, -70);
      for (let i = 0; i < 90; i++) {
        const y = Math.random() * h;
        const x0 = Math.random() * w;
        g.lineWidth = 0.6 + Math.random();
        g.beginPath();
        g.moveTo(x0, y);
        g.bezierCurveTo(x0 + 26, y + 3, x0 + 52, y - 3, x0 + 86, y);
        g.stroke();
      }
      return;
    }

    if (kind === 'marble') {
      g.fillStyle = tone;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) {
        g.strokeStyle = `rgba(120,120,132,${0.06 + Math.random() * 0.16})`;
        g.lineWidth = 0.8 + Math.random() * 2.4;
        g.beginPath();
        let x = Math.random() * w;
        let y = Math.random() * h;
        g.moveTo(x, y);
        for (let s = 0; s < 5; s++) {
          x += (Math.random() - 0.4) * 90;
          y += (Math.random() - 0.5) * 70;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      g.strokeStyle = 'rgba(150,150,155,0.5)';
      g.lineWidth = 2;
      for (let i = 0; i <= 2; i++) {
        g.beginPath(); g.moveTo((i * w) / 2, 0); g.lineTo((i * w) / 2, h); g.stroke();
        g.beginPath(); g.moveTo(0, (i * h) / 2); g.lineTo(w, (i * h) / 2); g.stroke();
      }
      return;
    }

    if (kind === 'terrazzo') {
      g.fillStyle = tone;
      g.fillRect(0, 0, w, h);
      const chips = ['#8d5a44', '#4f6f5a', '#b98b3a', '#7c766c', '#e8e2d4'];
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = chips[i % chips.length];
        g.globalAlpha = 0.55 + Math.random() * 0.4;
        const r = 2 + Math.random() * 6;
        g.beginPath();
        g.ellipse(Math.random() * w, Math.random() * h, r, r * (0.6 + Math.random() * 0.6),
          Math.random() * 3, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      g.strokeStyle = 'rgba(120,115,105,0.5)';
      g.lineWidth = 2.5;
      g.strokeRect(0, 0, w, h);
      return;
    }

    /* Tile — large format, thin grout, no speckle.
       This used to be a 4x4 grid with heavy dark grout and 700 random dots at
       5% alpha, which read as dirt rather than as a floor finish. */
    const n = 2;                       // 2x2 tiles per repeat = large format
    const cell = w / n;
    const grout = 2.5;
    g.fillStyle = shift(tone, -18);    // grout shows through the joints
    g.fillRect(0, 0, w, h);

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        // a little tonal drift tile to tile, the way real stone or porcelain runs
        const drift = ((r * n + c) % 4) * 3 - 4;
        const x = c * cell + grout / 2;
        const y = r * cell + grout / 2;
        const sz = cell - grout;
        g.fillStyle = shift(tone, drift);
        g.fillRect(x, y, sz, sz);

        // one soft diagonal sweep per tile, instead of scattered dots
        const grad = g.createLinearGradient(x, y, x + sz, y + sz);
        grad.addColorStop(0, 'rgba(255,255,255,0.06)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.05)');
        g.fillStyle = grad;
        g.fillRect(x, y, sz, sz);

        // a bare hint of a bevel on the top and left edges
        g.strokeStyle = 'rgba(255,255,255,0.10)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x, y + sz); g.lineTo(x, y); g.lineTo(x + sz, y);
        g.stroke();
      }
    }
  });
}

/* ------------------------------------------------------------- outdoors --- */

export const grassTexture = () =>
  make('grass', 512, (g, w, h) => {
    g.fillStyle = '#7d9a51';
    g.fillRect(0, 0, w, h);
    const tones = ['#71914a', '#86a55b', '#6b8a45', '#93ad67', '#5f8140'];
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = tones[i % tones.length];
      g.fillRect(Math.random() * w, Math.random() * h, 3, 4);
    }
  });

export const paveTexture = () =>
  make('pave', 512, (g, w, h) => {
    g.fillStyle = '#b9b4aa';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#948f85';
    g.lineWidth = 3;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 4; c++) {
        const off = r % 2 ? w / 8 : 0;
        g.strokeRect((c * w) / 4 + off - w / 8, (r * h) / 8, w / 4, h / 8);
      }
    }
    g.globalAlpha = 0.07;
    for (let i = 0; i < 400; i++) {
      g.fillStyle = '#fff';
      g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
  });

export const roadTexture = () =>
  make('road', 256, (g, w, h) => {
    g.fillStyle = '#565a5e';
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.12;
    for (let i = 0; i < 700; i++) {
      g.fillStyle = Math.random() < 0.5 ? '#777' : '#333';
      g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
  });

export const terracottaTexture = () =>
  make('terracotta', 512, (g, w, h) => {
    g.fillStyle = '#cf9a72';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a9714b';
    g.lineWidth = 4;
    for (let i = 0; i <= 8; i++) {
      g.beginPath(); g.moveTo((i * w) / 8, 0); g.lineTo((i * w) / 8, h); g.stroke();
      g.beginPath(); g.moveTo(0, (i * h) / 8); g.lineTo(w, (i * h) / 8); g.stroke();
    }
    g.globalAlpha = 0.08;
    for (let i = 0; i < 500; i++) {
      g.fillStyle = Math.random() < 0.5 ? '#fff' : '#5c3a24';
      g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
  });

export const deckTexture = () =>
  make('deck', 512, (g, w, h) => {
    g.fillStyle = '#9a6f47';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#8d6440' : '#a1754c';
      g.fillRect(0, (i * h) / 8, w, h / 8 - 3);
    }
    g.strokeStyle = 'rgba(60,35,15,0.25)';
    for (let i = 0; i < 70; i++) {
      const y = Math.random() * h;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w / 3, y + 6, (2 * w) / 3, y - 6, w, y);
      g.stroke();
    }
  });

export function disposeTextures() {
  for (const t of cache.values()) t.dispose();
  cache.clear();
}

/* ---------------------------------------------------------------- brick --- */

/**
 * Running-bond brickwork.  Drawn rather than coloured: at the scale a facade
 * is viewed, a flat red panel reads as painted render, and the whole point of
 * exposed brick is that you can see the courses.
 *
 * One tile is 8 courses of 4 bricks.  With UV_SCALE at 48 inches that puts a
 * course at about 3 inches and a brick at roughly 9 x 3 — near enough to a
 * real modular brick that the eye stops arguing.
 */
export function brickTexture(color = '#a4553c', mortar = '#cfc6b6') {
  return make(`brick|${color}|${mortar}`, 512, (g, w, h) => {
    const rows = 8;
    const cols = 4;
    const bh = h / rows;
    const bw = w / cols;
    const joint = Math.max(2, bh * 0.13);

    g.fillStyle = mortar;
    g.fillRect(0, 0, w, h);

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 ? bw / 2 : 0;          // running bond
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + offset;
        const y = r * bh;
        // every brick slightly its own colour, the way a real wall is
        g.fillStyle = shift(color, (Math.random() - 0.5) * 26);
        g.fillRect(x + joint / 2, y + joint / 2, bw - joint, bh - joint);
      }
    }

    // soften with grain, then a touch of vertical shading for depth
    g.globalAlpha = 0.07;
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = Math.random() < 0.5 ? '#fff' : '#3a1d12';
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.globalAlpha = 1;
  });
}
