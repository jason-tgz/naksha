import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

/* Surface any startup error on the page instead of a blank screen. */
function showError(err) {
  const msg = String((err && (err.message || err)) || '');
  // Pointer-lock rejections are routine (the browser refuses a re-lock that
  // comes too soon after an exit). They must not blank the page.
  if (/pointer\s*lock/i.test(msg)) return;
  // Only ever show the FIRST error.  Replacing #root's contents breaks React's
  // reconciliation, so any later render throws "removeChild" — and that cascade
  // used to overwrite the message that actually explained the failure.
  if (document.getElementById('fatal')) return;
  const el = document.getElementById('root');
  if (!el) return;
  el.innerHTML =
    '<pre id="fatal" style="position:fixed;inset:0;margin:0;padding:24px;' +
    'font:13px Consolas,monospace;color:#7a1f10;background:#fdf6f3;' +
    'white-space:pre-wrap;overflow:auto;z-index:9999">' +
    String((err && (err.stack || err.message)) || err) +
    '</pre>';
}
window.addEventListener('error', (e) => showError(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => showError(e.reason));

try {
  createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  /* react-three-fiber only mounts its scene once its container measures a
     non-zero size, which depends on a ResizeObserver callback.  Nudge that
     along so the first paint is never an empty canvas. */
  const nudge = () => window.dispatchEvent(new Event('resize'));
  requestAnimationFrame(nudge);
  setTimeout(nudge, 120);
  setTimeout(nudge, 500);
} catch (err) {
  showError(err);
}
