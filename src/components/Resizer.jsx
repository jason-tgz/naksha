import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

/**
 * Force the drawing buffer to match the window.
 * react-three-fiber sizes itself from a ResizeObserver on its container, which
 * can report 0x0 on the first paint (and never fires at all in some headless
 * environments), leaving a blank canvas.  This sets a real size immediately and
 * keeps it in step with the window afterwards.
 */
export default function Resizer() {
  const { gl, camera, setSize } = useThree();

  useEffect(() => {
    const apply = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (!w || !h) return;
      setSize(w, h);
      gl.setSize(w, h, false);
      const canvas = gl.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    apply();
    const id = setTimeout(apply, 60);
    window.addEventListener('resize', apply);
    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', apply);
    };
  }, [gl, camera, setSize]);

  return null;
}
