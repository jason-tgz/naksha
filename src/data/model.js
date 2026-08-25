/* ============================================================================
   model.js — the EFFECTIVE plan: floors.js with any enabled enhancements
   applied on top.
   ----------------------------------------------------------------------------
   Components must read the model through here rather than importing FLOORS
   directly, so that switching an enhancement on genuinely rebuilds the house
   instead of only changing a label.

   floors.js stays untouched and authoritative: every enhancement works on a
   deep copy, so turning them all off gives back exactly the drawn design.
   ========================================================================== */
import {
  FLOORS as BASE_FLOORS, FLOOR_ORDER, LIFT as BASE_LIFT,
  SITE as BASE_SITE, STAIRS as BASE_STAIRS, LEVELS
} from './floors.js';
import { ENHANCEMENTS } from './enhancements.js';
import { clearWallCache } from '../lib/wallSolver.js';

const clone = (v) => (typeof structuredClone === 'function'
  ? structuredClone(v)
  : JSON.parse(JSON.stringify(v)));

const cache = new Map();

/** Stable key for a set of enabled enhancement ids. */
export function modelKey(enabled) {
  const on = ENHANCEMENTS.filter((e) => enabled?.[e.id]).map((e) => e.id);
  return on.length ? on.sort().join('+') : 'base';
}

/**
 * @param {Record<string,boolean>} enabled
 * @returns {{key, floors, stairs, site, lift, applied}}
 */
export function getModel(enabled) {
  const key = modelKey(enabled);
  const hit = cache.get(key);
  if (hit) return hit;

  const model = {
    key,
    floors: clone(BASE_FLOORS),
    stairs: clone(BASE_STAIRS),
    site: clone(BASE_SITE),
    lift: { ...clone(BASE_LIFT), topLevel: 'F', servesTerrace: false },
    applied: []
  };

  for (const e of ENHANCEMENTS) {
    if (!enabled?.[e.id]) continue;
    try {
      e.apply(model);
      model.applied.push(e.id);
    } catch (err) {
      console.error(`[enhancements] "${e.id}" failed and was skipped:`, err);
    }
  }

  // ids get lost through structuredClone only if they were getters; keep them
  for (const id of FLOOR_ORDER) model.floors[id].id = id;

  cache.set(key, model);
  return model;
}

/** Drop every cached model — used when data changes under HMR. */
export function clearModelCache() {
  cache.clear();
  clearWallCache();
}

/* Editing floors.js or enhancements.js while the page is open must not leave a
   stale model in the cache — otherwise a change looks like it did not apply,
   or worse, an enhancement looks like it leaked into the base design. */
if (import.meta.hot) {
  import.meta.hot.accept(['./floors.js', './enhancements.js'], () => clearModelCache());
  import.meta.hot.dispose(() => clearModelCache());
}

export { FLOOR_ORDER, LEVELS };
