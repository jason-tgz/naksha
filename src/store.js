/* ============================================================================
   store.js — all app state in one zustand store.
   Furniture arrangements persist to localStorage and can be exported/imported
   as a JSON file.  Keeping state here (rather than in React props) means the
   3D scene re-renders only the pieces that actually changed.
   ========================================================================== */
import { create } from 'zustand';
import { CATALOG, ARRANGEMENT_VERSION } from './data/furniture';
import { DEFAULT_ARRANGEMENT } from './data/defaultArrangement';
import { DEFAULT_STYLE } from './data/designStyles';
import { DIMS, FLOORS } from './data/floors';
import { DEFAULT_ENHANCEMENTS, ENHANCEMENT_IDS } from './data/enhancements';

const STORAGE_KEY = 'naksha-arrangement-v1';
const SETTINGS_KEY = 'naksha-settings-v1';

/** True when the saved layout was thrown away because the defaults moved on. */
export let arrangementReset = false;

/* A basin was accidentally placed on the Ground Floor dining table in one
   saved browser layout.  Defaults are unaffected; clean only that impossible
   saved placement and leave every other personal furniture edit untouched. */
function removeDiningBasin(items) {
  const dining = FLOORS.G.rooms.find((r) => r.n === 'Dining Area')?.r;
  if (!dining) return items;
  const [x, y, w, d] = dining;
  const kept = items.filter((it) => !(
    it.type === 'basin' && it.floor === 'G' &&
    it.x >= x && it.x <= x + w && it.y >= y && it.y <= y + d
  ));
  return kept.length === items.length ? items : kept;
}

function loadArrangement() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.items)) return null;
    // A stale saved layout hides every change made to the default arrangement.
    if (parsed.defaultsVersion !== ARRANGEMENT_VERSION) {
      arrangementReset = true;
      return null;
    }
    const items = removeDiningBasin(parsed.items);
    if (items !== parsed.items) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...parsed, items }));
    }
    return items;
  } catch {
    return null;
  }
}

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

const withIds = (items) => items.map((it, i) => ({ id: it.id ?? `f${i}`, ...it }));

const saved = loadArrangement();
const settings = loadSettings();

export const useStore = create((set, get) => ({
  /* ---------------- view ---------------- */
  floor: 'G',                    // 'G' | 'F' | 'T' | 'ALL' | 'EXT'
  mode: 'orbit',                 // 'orbit' | 'walk' | 'fly' | 'measure' | 'comment'
  flySpeed: settings.flySpeed ?? 1,   // multiplier for the free camera
  roof: false,
  labels: false,
  furnished: true,
  doorLeaves: true,          // draw the swinging leaves, or just the frames
  curtains: true,            // curtains and blinds at the windows
  facade: settings.facade ?? 'none',   // front-elevation scheme, see data/facades.js
  compound: true,
  interiorLights: false,
  /* Geometry-aware diffuse skylight (see Lighting.jsx).  OFF by default: it
     costs five extra shadow map passes every frame and only pays for itself
     in a daylight study, not in ordinary looking-around. */
  skyDome: settings.skyDome ?? false,
  wallHeight: DIMS.wallHeight,
  eyeHeight: settings.eyeHeight ?? DIMS.eyeDefault,
  lookSpeed: settings.lookSpeed ?? 1,
  /* Field of view, kept per mode.  52 deg vertical is fine looking at the
     house from outside, but inside it crops the view to about a 75 deg
     horizontal cone, which is why rooms felt boxed in. */
  fovOrbit: settings.fovOrbit ?? 52,
  fovWalk: settings.fovWalk ?? 72,
  sunTime: settings.sunTime ?? 10.5,
  sunDay: settings.sunDay ?? 80,          // day of year; 80 = 21 March
  sunInfo: { altitude: 0, azimuth: 0 },
  setSunInfo: (sunInfo) => set({ sunInfo }),
  style: settings.style ?? DEFAULT_STYLE,
  floorFinish: settings.floorFinish ?? 'preset',   // 'preset' | wood | marble | tile | terrazzo

  /* ---------------- plan underlay ----------------
     The architect's sheet laid on the floor plane at true scale, so "is this
     wall right?" is answered by looking rather than by reading coordinates. */
  // Keep the sheet and its calibration together.  Restoring only the nudge
  // values while always hiding the sheet made a calibrated position look as if
  // it had been forgotten after a reload.
  underlay: settings.underlay ?? false,
  underlayOpacity: settings.underlayOpacity ?? 0.55,
  underlayNudge: settings.underlayNudge ?? { G: { dx: 0, dy: 0, ds: 0 }, F: { dx: 0, dy: 0, ds: 0 }, T: { dx: 0, dy: 0, ds: 0 } },
  setUnderlayOpacity: (v) => { persistSetting('underlayOpacity', v); set({ underlayOpacity: v }); },
  nudgeUnderlay: (id, patch) =>
    set((st) => {
      const underlayNudge = { ...st.underlayNudge, [id]: { ...st.underlayNudge[id], ...patch } };
      persistSetting('underlayNudge', underlayNudge);
      return { underlayNudge };
    }),
  /** Push the hand-measured sheet alignment to disk (dev server only). */
  bakeUnderlay: async () => {
    const { underlayNudge } = get();
    try {
      await fetch('/__calib', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ savedAt: new Date().toISOString(), underlayNudge }, null, 2)
      });
      return true;
    } catch { return false; }
  },
  resetUnderlay: (id) =>
    set((st) => {
      const underlayNudge = { ...st.underlayNudge, [id]: { dx: 0, dy: 0, ds: 0 } };
      persistSetting('underlayNudge', underlayNudge);
      return { underlayNudge };
    }),

  /* ---------------- review comments ----------------
     Pinned to a point in the model and written to comments.json by the dev
     server, so a note made here can be read straight off disk. */
  comments: [],
  loadComments: async () => {
    try {
      const r = await fetch('/__comments');
      const list = await r.json();
      if (Array.isArray(list)) set({ comments: list });
    } catch { /* production build: no dev endpoint */ }
  },
  addComment: (c) =>
    set((s) => {
      const comments = [
        ...s.comments,
        { id: `c${Date.now().toString(36)}`, at: new Date().toISOString(), ...c }
      ];
      pushComments(comments);
      return { comments };
    }),
  removeComment: (id) =>
    set((s) => {
      const comments = s.comments.filter((c) => c.id !== id);
      pushComments(comments);
      return { comments };
    }),
  /** Mark one note resolved — it stays in comments.json but stops showing. */
  toggleDone: (id) =>
    set((s) => {
      const comments = s.comments.map((c) =>
        c.id === id ? { ...c, done: !c.done } : c
      );
      pushComments(comments);
      return { comments };
    }),
  resolveAll: () =>
    set((s) => {
      const comments = s.comments.map((c) => ({ ...c, done: true }));
      pushComments(comments);
      return { comments };
    }),
  clearComments: () => { pushComments([]); set({ comments: [] }); },

  /** Camera preset request; ViewDirector watches the nonce. */
  view: { name: null, nonce: 0 },
  requestView: (name) => set((s) => ({ view: { name, nonce: s.view.nonce + 1 } })),

  /* ---------------- enhancements ----------------
     Proposed changes to the house, each independently switchable.  These
     rebuild the actual geometry (see data/model.js), they are not cosmetic. */
  enhancements: { ...DEFAULT_ENHANCEMENTS, ...(settings.enhancements || {}) },
  showEnhancements: false,
  /* Any readout derived from the model has to be dropped when the model
     changes, or a room's area measured with an enhancement ON keeps showing
     after it is switched off — which looks exactly like the enhancement having
     leaked into the base design. */
  toggleEnhancement: (id) =>
    set((s) => {
      const enhancements = { ...s.enhancements, [id]: !s.enhancements[id] };
      persistSetting('enhancements', enhancements);
      return { enhancements, roomInfo: null, measureText: '', clearanceText: '' };
    }),
  setEnhancements: (patch) =>
    set((s) => {
      const enhancements = { ...s.enhancements, ...patch };
      persistSetting('enhancements', enhancements);
      return { enhancements, roomInfo: null, measureText: '', clearanceText: '' };
    }),
  clearEnhancements: () => {
    persistSetting('enhancements', { ...DEFAULT_ENHANCEMENTS });
    set({ enhancements: { ...DEFAULT_ENHANCEMENTS }, roomInfo: null, measureText: '' });
  },

  /* ---------------- guided tour ----------------
     A scripted camera run for screen-recording (see data/tour.js).  The tour
     writes straight into the ordinary view state, so everything it shows is
     the real app rather than a canned animation. */
  tourRunning: false,
  tourNonce: 0,
  tourCaption: '',
  tourProgress: 0,
  tourFade: 0,
  tourCountdown: 0,
  tourRecord: false,
  tourSeek: null,          // ms: freeze the tour at one instant (?tourAt=)
  /** The tour sets view state without persisting any of it to localStorage. */
  setTourState: (patch) => set(patch),
  startTour: ({ record = false, countdown = 3, seek = null } = {}) =>
    set((s) => ({
      tourRunning: true,
      tourNonce: s.tourNonce + 1,
      tourRecord: record,
      tourSeek: seek,
      tourCountdown: seek == null ? countdown : 0,
      tourCaption: '',
      tourProgress: 0,
  tourFade: 0,
      hideUi: true,
      selectedId: null,
      roomInfo: null,
      measureText: '',
  /** Scripted dimension for the tour: [[x,y,z],[x,y,z]] in PLAN inches. */
  measurePins: null,
      clearanceText: ''
    })),
  endTour: () => set({ tourRunning: false, tourSeek: null, tourFade: 0, measurePins: null, plansView: null, tourCaption: '', tourProgress: 0, tourCountdown: 0, hideUi: false }),

  /** Screenshot/debug overrides driven from the URL (see App.jsx). */
  hideUi: false,
  /** Which drawing panel is open: null | 'html' | 'pdf'. In the store rather
     than in Ui's local state so the tour can open it for the poster frame. */
  plansView: null,
  setPlansView: (plansView) => set({ plansView }),
  setHideUi: (hideUi) => set({ hideUi }),
  cam: null,                       // [px,py,pz, tx,ty,tz] in plan inches
  setCam: (cam) => set({ cam }),

  setFloor: (floor) => set({ floor }),
  // Room Focus is intentionally opt-in.  Leaving it clears its contextual
  // inspector so ordinary orbiting remains a clean, lightweight plan view.
  setMode: (mode) => set({ mode, roomFocus: mode === 'roomfocus' ? get().roomFocus : null }),
  toggle: (key) => set((s) => {
    const value = !s[key];
    if (key === 'underlay') persistSetting('underlay', value);
    return { [key]: value };
  }),
  setWallHeight: (wallHeight) => set({ wallHeight }),
  setEyeHeight: (eyeHeight) => { persistSetting('eyeHeight', eyeHeight); set({ eyeHeight }); },
  setLookSpeed: (lookSpeed) => { persistSetting('lookSpeed', lookSpeed); set({ lookSpeed }); },
  setFlySpeed: (flySpeed) => { persistSetting('flySpeed', flySpeed); set({ flySpeed }); },
  setFov: (v) => set((st) => {
    const key = st.mode === 'walk' ? 'fovWalk' : 'fovOrbit';
    persistSetting(key, v);
    return { [key]: v };
  }),
  setSunTime: (sunTime) => { persistSetting('sunTime', sunTime); set({ sunTime }); },
  setSunDay: (sunDay) => { persistSetting('sunDay', sunDay); set({ sunDay }); },
  setStyle: (style) => { persistSetting('style', style); set({ style }); },
  setFacade: (facade) => { persistSetting('facade', facade); set({ facade }); },
  setFloorFinish: (floorFinish) => { persistSetting('floorFinish', floorFinish); set({ floorFinish }); },

  /* ---------------- selection / readouts ---------------- */
  selectedId: null,
  roomInfo: null,
  roomFocus: null,                 // { floor, name } | null
  measureText: '',
  /** Scripted dimension for the tour: [[x,y,z],[x,y,z]] in PLAN inches. */
  measurePins: null,
  clearanceText: '',
  select: (selectedId) => set({ selectedId }),
  setRoomInfo: (roomInfo) => set({ roomInfo }),
  focusRoom: (roomFocus) => set((s) => ({
    roomFocus,
    floor: roomFocus.floor,
    view: { name: 'room', nonce: s.view.nonce + 1 }
  })),
  clearRoomFocus: () => set({ roomFocus: null }),
  setMeasureText: (measureText) => set({ measureText }),
  setClearanceText: (clearanceText) => set({ clearanceText }),

  /* ---------------- furniture ---------------- */
  items: withIds(saved ?? DEFAULT_ARRANGEMENT),
  dirty: false,

  updateItem: (id, patch) =>
    set((s) => {
      const items = s.items.map((it) => (it.id === id ? { ...it, ...patch } : it));
      saveArrangement(items);
      return { items, dirty: true };
    }),

  addItem: (type, floor, x, y) =>
    set((s) => {
      const c = CATALOG[type] || CATALOG.block;
      const id = `f${Date.now().toString(36)}`;
      const items = [...s.items, { id, type, floor, x, y, rot: 0, w: c.w, d: c.d }];
      saveArrangement(items);
      return { items, selectedId: id, dirty: true };
    }),

  removeItem: (id) =>
    set((s) => {
      const items = s.items.filter((it) => it.id !== id);
      saveArrangement(items);
      return { items, selectedId: null, dirty: true };
    }),

  resetArrangement: () =>
    set(() => {
      const items = withIds(DEFAULT_ARRANGEMENT);
      saveArrangement(items);
      return { items, selectedId: null, dirty: false };
    }),

  /** Download the current arrangement as a JSON file. */
  exportArrangement: () => {
    const payload = {
      format: 'naksha-arrangement',
      version: 1,
      savedAt: new Date().toISOString(),
      items: get().items
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `naksha-layout-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  /** Load an arrangement from a File chosen in the UI. */
  importArrangement: async (file) => {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const raw = Array.isArray(parsed) ? parsed : parsed.items;
    if (!Array.isArray(raw)) throw new Error('That file has no "items" array.');
    const items = withIds(
      raw.filter((it) => it && typeof it.x === 'number' && typeof it.y === 'number' && it.type)
    );
    saveArrangement(items);
    set({ items, selectedId: null, dirty: true });
    return items.length;
  }
}));

function pushComments(list) {
  try {
    fetch('/__comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(list, null, 2)
    });
  } catch { /* ignore */ }
}

function saveArrangement(items) {
  try {
    localStorage.setItem(STORAGE_KEY,
      JSON.stringify({ version: 1, defaultsVersion: ARRANGEMENT_VERSION, items }));
  } catch {
    /* storage full or blocked — the session still works, it just will not persist */
  }
}

function persistSetting(key, value) {
  try {
    const s = loadSettings();
    s[key] = value;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export const hasSavedArrangement = () => saved !== null;
