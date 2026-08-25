/* ============================================================================
   defaultArrangement.js — the anchored room layout, resolved into the absolute
   placements the store and the renderer work with.

   Kept separate from furniture.js purely to avoid an import cycle:
     furniture.js  (CATALOG, footprint)          <- no imports
     roomLayout.js (the anchored specs)          <- no imports
     lib/layout.js (the resolver + validator)    <- imports furniture.js
     this file                                   <- imports all three
   ========================================================================== */
import { FLOORS } from './floors.js';
import { ROOM_LAYOUT } from './roomLayout.js';
import { resolveLayout } from '../lib/layout.js';

/** Absolute items, resolved against the drawn design. */
export const DEFAULT_ARRANGEMENT = resolveLayout(ROOM_LAYOUT, FLOORS);
