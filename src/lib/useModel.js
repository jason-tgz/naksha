/* ============================================================================
   useModel — the effective plan for the current enhancement set.
   Every component that draws or measures the house reads it through here, so
   switching an enhancement on rebuilds the geometry rather than just relabelling
   it.  See data/model.js.
   ========================================================================== */
import { useMemo } from 'react';
import { getModel } from '../data/model';
import { useStore } from '../store';

export function useModel() {
  const enhancements = useStore((s) => s.enhancements);
  return useMemo(() => getModel(enhancements), [enhancements]);
}

/** Just the floors, for components that need nothing else. */
export function useFloors() {
  return useModel().floors;
}
