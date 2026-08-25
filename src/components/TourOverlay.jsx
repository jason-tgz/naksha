/* ============================================================================
   TourOverlay.jsx — the captions, countdown and progress bar over the tour,
   plus the optional in-page recorder.
   ----------------------------------------------------------------------------
   RECORDING.  Screen-recording works, but it catches the cursor, the window
   chrome and whatever your compositor felt like that second.  Grabbing the
   canvas directly with MediaRecorder gives an exact-size, cursor-free file at
   a steady frame rate instead.  Chromium can mux straight to MP4 these days,
   which is what Twitter and LinkedIn actually accept — so we ask for MP4 first
   and only fall back to WebM.
   ========================================================================== */
import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';

const MIME_CHOICES = [
  'video/mp4;codecs=avc1.4d002a',
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4',
  'video/webm;codecs=vp9',
  'video/webm'
];

function pickMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  return MIME_CHOICES.find((m) => MediaRecorder.isTypeSupported(m)) || null;
}

export const RECORD_MIME = pickMime();
export const RECORD_EXT = RECORD_MIME && RECORD_MIME.startsWith('video/mp4') ? 'mp4' : 'webm';

export default function TourOverlay() {
  const running = useStore((s) => s.tourRunning);
  const caption = useStore((s) => s.tourCaption);
  const progress = useStore((s) => s.tourProgress);
  const fade = useStore((s) => s.tourFade);
  const countdown = useStore((s) => s.tourCountdown);
  const record = useStore((s) => s.tourRecord);
  const seek = useStore((s) => s.tourSeek);
  const endTour = useStore((s) => s.endTour);
  const startTour = useStore((s) => s.startTour);

  const rec = useRef(null);
  const chunks = useRef([]);
  const [saved, setSaved] = useState('');

  /* Start and stop the recorder with the tour.
     ------------------------------------------------------------------
     captureStream() on the WebGL canvas records the 3D and NOTHING else —
     the captions, the dip and the progress bar are DOM sitting on top of it,
     so the first version of this produced a silent, unlabelled clip.  So we
     record a SECOND canvas instead: copy each finished WebGL frame into it,
     then draw the overlay on top with the 2D context.  What gets recorded is
     then what you actually see.

     The control panel is still DOM and still cannot come along; for a take
     that includes the sidebar, screen-record instead. */
  useEffect(() => {
    if (!running || !record || !RECORD_MIME) return;
    const gl = document.getElementById('r3f-canvas');
    if (!gl) return;

    const w = gl.width;
    const h = gl.height;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const k = h / 720;                       // size the overlay off a 720p frame
    let raf = 0;

    const roundRect = (x, y, rw, rh, r) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, rw, rh, r);
      else ctx.rect(x, y, rw, rh);
      ctx.fill();
    };

    const draw = () => {
      raf = requestAnimationFrame(draw);
      ctx.drawImage(gl, 0, 0, w, h);
      const st = useStore.getState();

      if (st.tourFade > 0.002) {
        ctx.fillStyle = `rgba(20, 18, 15, ${Math.min(1, st.tourFade)})`;
        ctx.fillRect(0, 0, w, h);
      }

      const cap = st.tourCaption;
      if (cap) {
        const fs = Math.round(17 * k);
        ctx.font = `500 ${fs}px ui-sans-serif, system-ui, "Segoe UI", sans-serif`;
        const tw = ctx.measureText(cap).width;
        const padX = 20 * k;
        const padY = 9 * k;
        const bw = tw + padX * 2;
        const bh = fs + padY * 2;
        const bx = (w - bw) / 2;
        const by = h - bh - 30 * k;
        ctx.fillStyle = 'rgba(24, 22, 19, 0.62)';
        roundRect(bx, by, bw, bh, bh / 2);
        ctx.fillStyle = '#fdfcf8';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(cap, w / 2, by + bh / 2 + 1);
      }

      ctx.font = `600 ${Math.round(13 * k)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillText('Naksha', w - 22 * k, 18 * k);

      const barH = Math.max(2, 3 * k);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(0, h - barH, w, barH);
      ctx.fillStyle = '#e8dcc4';
      ctx.fillRect(0, h - barH, w * Math.min(1, st.tourProgress || 0), barH);
    };
    draw();

    chunks.current = [];
    let r;
    try {
      r = new MediaRecorder(c.captureStream(60), {
        mimeType: RECORD_MIME,
        videoBitsPerSecond: 12_000_000
      });
    } catch {
      cancelAnimationFrame(raf);
      return;                       // recorder unavailable: the tour still plays
    }
    r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
    r.onstop = () => {
      const blob = new Blob(chunks.current, { type: RECORD_MIME });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `naksha-tour.${RECORD_EXT}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setSaved(`Saved naksha-tour.${RECORD_EXT} (${(blob.size / 1e6).toFixed(1)} MB)`);
      setTimeout(() => setSaved(''), 9000);
    };
    rec.current = r;
    return () => {
      cancelAnimationFrame(raf);
      if (r.state !== 'inactive') r.stop();
      rec.current = null;
    };
  }, [running, record]);

  /* Hold the recorder until the countdown clears, so the file starts on frame one. */
  useEffect(() => {
    const r = rec.current;
    if (!r) return;
    if (running && countdown <= 0 && r.state === 'inactive') r.start(120);
  }, [running, countdown]);

  /* Esc bails out. */
  useEffect(() => {
    if (!running) return;
    const onKey = (e) => { if (e.key === 'Escape') endTour(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, endTour]);

  /* The launcher lives bottom-right and disappears the moment the tour starts,
     so it is never in the recording.  It is deliberately NOT in the control
     panel: the panel itself appears on camera during the materials beat. */
  if (!running) {
    return (
      <>
        {saved && <div className="tour-saved">{saved}</div>}
        <div className="tour-launch">
          <button onClick={() => startTour({ record: false })}
                  title="17-second scripted fly-through. The panel hides, a 3-2-1 countdown gives you time to start your screen recorder, Esc bails out.">
            ▶ Play tour
          </button>
          {RECORD_MIME && (
            <button onClick={() => startTour({ record: true })}
                    title={`Play it and capture the canvas straight to a .${RECORD_EXT} file — no screen recorder, no cursor, exact window size.`}>
              ● Record
            </button>
          )}
        </div>
      </>
    );
  }
  if (seek != null) return <div className="tour-layer"><div className="tour-cap">{caption}</div></div>;

  return (
    <div className="tour-layer">
      {/* The dip. Cuts used to land mid camera-move and read as a glitch; a
          300ms fall and rise centred on the cut makes them read as an edit. */}
      <div className="tour-dip" style={{ opacity: fade }} />
      {countdown <= 0 && <div className="tour-mark">Naksha</div>}
      {countdown > 0 ? (
        <div className="tour-count">
          <b>{Math.ceil(countdown)}</b>
          <span>{record ? 'recording the canvas…' : 'start your screen recorder now'}</span>
        </div>
      ) : (
        <>
          <div className="tour-cap" key={caption}>{caption}</div>
          <div className="tour-bar"><i style={{ width: `${Math.min(100, progress * 100)}%` }} /></div>
        </>
      )}
    </div>
  );
}
