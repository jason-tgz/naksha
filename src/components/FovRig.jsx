/* Applies the stored field of view to the live camera.  Lives in the Canvas. */
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { useStore } from '../store';

export default function FovRig() {
  const { camera, invalidate } = useThree();
  const mode = useStore((s) => s.mode);
  const fovOrbit = useStore((s) => s.fovOrbit);
  const fovWalk = useStore((s) => s.fovWalk);

  useEffect(() => {
    const fov = mode === 'walk' || mode === 'fly' ? fovWalk : fovOrbit;
    if (camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    /* The Canvas runs frameloop="demand" outside the first-person modes.
       Changing the camera imperatively re-renders no React component, so
       nothing schedules a frame and the slider appears to do nothing until
       you happen to nudge the view. Ask for a frame explicitly. */
    invalidate();
  }, [camera, invalidate, mode, fovOrbit, fovWalk]);

  return null;
}
