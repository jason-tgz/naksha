/* ============================================================================
   Ui.jsx — the whole 2D overlay: control panel, readouts, walk hints.
   Reads and writes the zustand store only; it never touches three.js.
   ========================================================================== */
import React, { useRef, useState } from 'react';
import { useStore } from '../store';
import { CATALOG, footprint } from '../data/furniture';
import { DESIGN_STYLES, STYLE_NAMES, FLOOR_FINISHES } from '../data/designStyles';
import { DIMS } from '../data/floors';
import { useFloors } from '../lib/useModel';
import { ENHANCEMENTS } from '../data/enhancements';
import { FACADES, FACADE_KEYS } from '../data/facades';
import { SHEETS } from '../data/sheets';
import { KEY_DATES, SITE_GEO } from '../data/site';
import { ftin } from '../lib/geometry';
import Minimap from './Minimap';
import { CompassRose } from './Compass';

/* The drawings ship with the app — nothing is fetched from the network.
   public/plans.html is the reconstructed 2D drawing set,
   The architect's original PDF is NOT served: it lives outside public/ so it
   cannot be copied into a build. See private/ and vite.config.js.
   The PDF opens at the page matching whichever floor is selected. */
const PLANS_HTML = './plans.html';
/* Jump straight to the floor's plan. Opening at the top of the page lands on
   the project title, which is the client's name and has no business being in
   a screenshot that gets posted anywhere. */
const PLAN_ANCHOR = { G: 'ground', F: 'first', T: 'terrace', ALL: 'ground', EXT: 'ground' };

const FLOOR_LABELS = { G: 'Ground', F: 'First', T: 'Terrace', ALL: 'Ghost', EXT: 'Exterior' };
const FLOOR_KEYS = ['G', 'F', 'T', 'ALL', 'EXT'];

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const dateLabel = (doy) => {
  let m = 11;
  while (m > 0 && CUM[m] >= doy) m--;
  return `${doy - CUM[m]} ${MONTHS[m]}`;
};

const timeLabel = (t) => {
  const h = Math.floor(t);
  const m = Math.round((t - h) * 60);
  const ampm = h < 12 ? 'am' : 'pm';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
};

function Btn({ on, onClick, title, children }) {
  return (
    <button className={`btn${on ? ' on' : ''}`} onClick={onClick} title={title}>
      {children}
    </button>
  );
}

export default function Ui() {
  const s = useStore();
  const floors = useFloors();
  const fileRef = useRef();
  const [importMsg, setImportMsg] = useState('');

  const [baked, setBaked] = useState('');
  const plansView = s.plansView;
  const setPlansView = s.setPlansView;

  if (s.hideUi) return null;          // ?ui=0 — clean frame for screenshots

  const selected = s.items.find((i) => i.id === s.selectedId) || null;
  const open = s.comments.filter((c) => !c.done);
  const done = s.comments.filter((c) => c.done);
  const style = DESIGN_STYLES[s.style];
  const activeFloor = s.floor === 'ALL' || s.floor === 'EXT' ? 'G' : s.floor;
  const enhOn = ENHANCEMENTS.filter((e) => s.enhancements[e.id]).length;
  const nudge = s.underlayNudge[activeFloor] || { dx: 0, dy: 0, ds: 0 };
  const focus = s.roomFocus;

  const onImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const n = await s.importArrangement(file);
      setImportMsg(`Loaded ${n} pieces.`);
    } catch (err) {
      setImportMsg(`Could not read that file: ${err.message}`);
    }
    e.target.value = '';
    setTimeout(() => setImportMsg(''), 4000);
  };

  return (
    <>
      <div className="panel">
        <div className="ptitle">
          Naksha<span className="pmark" title="naksha - the plan">नक़्शा</span>
        </div>

        <div className="sect">
          <div className="shead">Floor</div>
          <div className="row">
            {FLOOR_KEYS.map((f) => (
              <Btn key={f} on={s.floor === f} onClick={() => s.setFloor(f)}>
                {FLOOR_LABELS[f]}
              </Btn>
            ))}
          </div>
        </div>

        <div className="sect">
          <div className="shead">Navigate</div>
          <div className="row">
            <Btn on={s.mode === 'orbit'} onClick={() => s.setMode('orbit')}>Orbit</Btn>
            <Btn
              on={s.mode === 'walk'}
              onClick={() => s.setMode('walk')}
              title="Click the view to capture the mouse. WASD to move, Shift to run, Esc to release."
            >
              Walk
            </Btn>
            <Btn
              on={s.mode === 'fly'}
              onClick={() => s.setMode('fly')}
              title="Free camera. Click the view to capture the mouse. WASD to fly where you are looking, R/F up and down, Shift to boost, Esc to release."
            >
              Fly
            </Btn>
            <Btn on={s.mode === 'measure'} onClick={() => s.setMode('measure')}>Measure</Btn>
            <Btn
              on={s.mode === 'roomfocus'}
              onClick={() => s.setMode('roomfocus')}
              title="Click a room to frame it and open its focused inspector."
            >
              Room focus
            </Btn>
            <Btn
              on={s.mode === 'comment'}
              onClick={() => s.setMode('comment')}
              title="Click anywhere in the model to pin a note there. Notes are written to comments.json."
            >
              Comment
            </Btn>
          </div>
          <div className="row">
            <Btn onClick={() => s.requestView('reset')}>Reset view</Btn>
          </div>
          <div className="row">
            <Btn
              on={plansView === 'html'}
              onClick={() => setPlansView(plansView === 'html' ? null : 'html')}
              title="The reconstructed 2D drawing set, in a panel"
            >
              Drawings
            </Btn>
          </div>
          {s.mode === 'walk' && (
            <div className="row">
              <Btn onClick={() => s.requestView('gate')}>Back to gate</Btn>
            </div>
          )}
          <label className="slider">
            <span>
              Field of view {(s.mode === 'walk' ? s.fovWalk : s.fovOrbit).toFixed(0)}°
              {s.mode === 'walk' ? ' (walk)' : ' (orbit)'}
            </span>
            <input
              type="range" min={35} max={90} step={1}
              value={s.mode === 'walk' ? s.fovWalk : s.fovOrbit}
              onChange={(e) => s.setFov(+e.target.value)}
            />
          </label>
          <label className="slider">
            <span>Eye height {ftin(s.eyeHeight)}</span>
            <input
              type="range" min={36} max={80} step={1} value={s.eyeHeight}
              onChange={(e) => s.setEyeHeight(+e.target.value)}
            />
          </label>
          {s.mode === 'fly' && (
            <label className="slider">
              <span>Fly speed {s.flySpeed.toFixed(1)}×</span>
              <input
                type="range" min={0.2} max={4} step={0.1} value={s.flySpeed}
                onChange={(e) => s.setFlySpeed(+e.target.value)}
              />
            </label>
          )}
          {(s.mode === 'walk' || s.mode === 'fly') && (
            <label className="slider">
              <span>Look speed {s.lookSpeed.toFixed(1)}×</span>
              <input
                type="range" min={0.2} max={2.5} step={0.1} value={s.lookSpeed}
                onChange={(e) => s.setLookSpeed(+e.target.value)}
              />
            </label>
          )}
        </div>

        <div className="sect">
          <div className="shead">Interior style</div>
          <select value={s.style} onChange={(e) => s.setStyle(e.target.value)}>
            {STYLE_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <div className="blurb">{style.blurb}</div>
          <label className="slider">
            <span>Floor finish</span>
            <select value={s.floorFinish} onChange={(e) => s.setFloorFinish(e.target.value)}>
              {FLOOR_FINISHES.map((f) => (
                <option key={f} value={f}>
                  {f === 'preset' ? 'Per room (scheme)' : f[0].toUpperCase() + f.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <div className="swatches">
            <i style={{ background: style.wall }} title="walls" />
            {style.accent && <i style={{ background: style.accent }} title="accent" />}
            <i style={{ background: style.floorTone }} title="floor" />
            <i style={{ background: style.door }} title="joinery" />
            {style.upholstery.slice(0, 2).map((c) => (
              <i key={c} style={{ background: c }} title="upholstery" />
            ))}
          </div>
        </div>

        <div className="sect">
          <div className="shead">Front elevation</div>
          <select value={s.facade} onChange={(e) => s.setFacade(e.target.value)}>
            {FACADE_KEYS.map((k) => (
              <option key={k} value={k}>{FACADES[k].name}</option>
            ))}
          </select>
          <div className="blurb">{FACADES[s.facade].blurb}</div>
        </div>

        <div className="sect">
          <div className="shead">Environment</div>
          <label className="slider">
            <span>Sun {timeLabel(s.sunTime)}</span>
            <input
              type="range" min={5.8} max={19.2} step={0.1} value={s.sunTime}
              onChange={(e) => s.setSunTime(+e.target.value)}
            />
          </label>
          <label className="slider">
            <span>Date {dateLabel(s.sunDay)}</span>
            <input
              type="range" min={1} max={365} step={1} value={s.sunDay}
              onChange={(e) => s.setSunDay(+e.target.value)}
            />
          </label>
          <div className="row">
            {KEY_DATES.map((d) => (
              <Btn key={d.doy} on={s.sunDay === d.doy} onClick={() => s.setSunDay(d.doy)}
                   title={d.label}>
                {d.label.split(' · ')[0]}
              </Btn>
            ))}
          </div>
          <div className="blurb">
            Sun {s.sunInfo.altitude > 0
              ? `${s.sunInfo.altitude.toFixed(0)}° up, bearing ${s.sunInfo.azimuth.toFixed(0)}°`
              : 'below the horizon'} · {SITE_GEO.place}
          </div>
          <div className="row">
            <Btn on={s.interiorLights} onClick={() => s.toggle('interiorLights')}>Lights</Btn>
            <Btn
              on={s.skyDome}
              onClick={() => s.toggle('skyDome')}
              title="Daylight sampled over the sky dome and blocked by the building, so rooms darken away from their openings and the stair void lights from the rooflight. Costs five extra shadow maps."
            >
              Diffuse sky
            </Btn>
            <Btn on={s.compound} onClick={() => s.toggle('compound')}>Compound wall</Btn>
          </div>
        </div>

        <div className="sect">
          <div className="shead">Drawing underlay</div>
          <div className="row">
            <Btn
              on={s.underlay}
              onClick={() => s.toggle('underlay')}
              title="Lay the architect's sheet on the floor plane at true scale. Anything not sitting on its printed line is wrong."
            >
              Sheet underlay
            </Btn>
          </div>
          {s.underlay && (
            <>
              <label className="slider">
                <span>Opacity {(s.underlayOpacity * 100).toFixed(0)}%</span>
                <input
                  type="range" min={0.1} max={1} step={0.05} value={s.underlayOpacity}
                  onChange={(e) => s.setUnderlayOpacity(+e.target.value)}
                />
              </label>
              <div className="blurb">
                Nudge the sheet into place, then tell me the numbers and I will bake
                them into <code>data/sheets.js</code>.
              </div>
              {[['dx', 'across (px)'], ['dy', 'down (px)']].map(([k, lab]) => (
                <label className="slider" key={k}>
                  <span>{lab} {(nudge[k] || 0).toFixed(0)}</span>
                  <input
                    type="range" min={-400} max={400} step={2} value={nudge[k] || 0}
                    onChange={(e) => s.nudgeUnderlay(activeFloor, { [k]: +e.target.value })}
                  />
                </label>
              ))}
              <label className="slider">
                <span>scale {(SHEETS[activeFloor].s + (nudge.ds || 0)).toFixed(3)} px/in</span>
                <input
                  type="range" min={-3} max={1.5} step={0.002} value={nudge.ds || 0}
                  onChange={(e) => s.nudgeUnderlay(activeFloor, { ds: +e.target.value })}
                />
              </label>
              <div className="row">
                <Btn onClick={() => s.resetUnderlay(activeFloor)}>Reset sheet</Btn>
                <Btn
                  onClick={async () => {
                    const ok = await s.bakeUnderlay();
                    setBaked(ok ? 'Written to underlay-calibration.json' : 'Failed — dev server not running?');
                    setTimeout(() => setBaked(''), 6000);
                  }}
                  title="Write the alignment you measured here to underlay-calibration.json, so it can be baked in as the default instead of living only in this browser."
                >
                  Bake alignment
                </Btn>
              </div>
              {baked && <div className="blurb">{baked}</div>}
            </>
          )}
        </div>

        <div className="sect">
          <div className="shead">
            Enhancements{enhOn ? ` · ${enhOn} on` : ''}
          </div>
          <div className="row">
            <Btn
              on={s.showEnhancements}
              onClick={() => s.toggle('showEnhancements')}
              title="Proposed changes to the house. Each one rebuilds the geometry; turn them all off to get exactly what the architect drew."
            >
              {s.showEnhancements ? 'Hide list' : 'Show list'}
            </Btn>
            {enhOn > 0 && <Btn onClick={s.clearEnhancements}>All off</Btn>}
          </div>
        </div>

        <div className="sect">
          <div className="shead">Display</div>
          <div className="row">
            <Btn on={s.furnished} onClick={() => s.toggle('furnished')}>Furnished</Btn>
            <Btn on={s.roof} onClick={() => s.toggle('roof')}>Ceilings</Btn>
            <Btn on={s.labels} onClick={() => s.toggle('labels')}>Labels</Btn>
          </div>
          <div className="row">
            <Btn
              on={s.doorLeaves}
              onClick={() => s.toggle('doorLeaves')}
              title="Hide the door leaves and keep the frames — useful for seeing through the plan"
            >
              Door leaves
            </Btn>
            <Btn
              on={s.curtains}
              onClick={() => s.toggle('curtains')}
              title="Curtains at the bedrooms and living spaces, roller blinds at the wet rooms and kitchen"
            >
              Curtains
            </Btn>
          </div>
          <label className="slider">
            <span>Walls {ftin(s.wallHeight)}</span>
            <input
              type="range" min={12} max={DIMS.wallHeight} step={6} value={s.wallHeight}
              onChange={(e) => s.setWallHeight(+e.target.value)}
            />
          </label>
        </div>

        <div className="sect">
          <div className="shead">Furniture</div>
          <div className="row">
            <select id="addtype" defaultValue="bed">
              {Object.keys(CATALOG).map((k) => (
                <option key={k} value={k}>{CATALOG[k].label}</option>
              ))}
            </select>
            <Btn
              onClick={() => {
                const type = document.getElementById('addtype').value;
                s.addItem(type, activeFloor, 300, 200);
              }}
            >
              + Add
            </Btn>
          </div>

          {selected && (
            <div className="selbox">
              <div className="lab">
                {(CATALOG[selected.type] || {}).label} · {FLOOR_LABELS[selected.floor]}
              </div>
              <div className="row dims">
                {['w', 'd'].map((k) => (
                  <label key={k}>
                    {k.toUpperCase()}
                    <input
                      type="number" step={6} min={6}
                      value={selected[k] ?? CATALOG[selected.type][k]}
                      onChange={(e) =>
                        s.updateItem(selected.id, { [k]: Math.max(6, +e.target.value || 6) })
                      }
                    />
                  </label>
                ))}
                <span className="lab">{ftin(footprint(selected).w)} × {ftin(footprint(selected).d)}</span>
              </div>
              <div className="row">
                <Btn onClick={() => s.updateItem(selected.id, { rot: (selected.rot + 90) % 360 })}>
                  Rotate
                </Btn>
                <button className="btn warn" onClick={() => s.removeItem(selected.id)}>Delete</button>
              </div>
            </div>
          )}

          <div className="row">
            <Btn onClick={s.exportArrangement} title="Save the current layout as a JSON file">Export</Btn>
            <Btn onClick={() => fileRef.current.click()} title="Load a layout JSON file">Import</Btn>
            <button className="btn warn" onClick={s.resetArrangement}>Reset</button>
            <input
              ref={fileRef} type="file" accept="application/json"
              style={{ display: 'none' }} onChange={onImport}
            />
          </div>
          {importMsg && <div className="blurb">{importMsg}</div>}
        </div>

        <div className="sect">
          <div className="shead">
            Review notes ({open.length} open
            {done.length ? `, ${done.length} done` : ''})
          </div>
          <div className="blurb">
            Pick <b>Comment</b>, then click the exact wall, room or spot. Notes are
            written to <b>comments.json</b> in the project folder.
          </div>
          {open.length > 0 && (
            <>
              <ol className="commentlist">
                {open.map((c, i) => (
                  <li key={c.id}>
                    <span className="cnum">{i + 1}</span>
                    <span className="cwhere">{c.room}</span>
                    <span className="ctext">{c.text}</span>
                    <button
                      className="cdone"
                      title="mark this note done"
                      onClick={() => s.toggleDone(c.id)}
                    >
                      ✓
                    </button>
                    <button className="cdel" onClick={() => s.removeComment(c.id)}>×</button>
                  </li>
                ))}
              </ol>
              <div className="row">
                <Btn onClick={s.resolveAll} title="Hide every current note; they stay in the file">
                  Mark all done
                </Btn>
                <button className="btn warn" onClick={s.clearComments}>Delete all</button>
              </div>
            </>
          )}
          {open.length === 0 && done.length > 0 && (
            <div className="row">
              <Btn onClick={() => done.forEach((c) => s.toggleDone(c.id))}>
                Show {done.length} resolved
              </Btn>
              <button className="btn warn" onClick={s.clearComments}>Delete all</button>
            </div>
          )}
        </div>
      </div>

      {!focus && <Minimap />}
      <CompassRose />

      {s.mode === 'roomfocus' && focus && (
        <aside className="roomfocus" aria-label="Room focus">
          <div className="roomfocus-topline">
            <span>ROOM FOCUS</span>
            <button onClick={s.clearRoomFocus} title="Close room focus">×</button>
          </div>
          <h2>{focus.name}</h2>
          {s.roomInfo?.floor === focus.floor && (
            <div className="roomfocus-meta">
              <span>{s.roomInfo.dims || 'Dimensions not specified'}</span>
              <span>≈{s.roomInfo.area} sq ft</span>
            </div>
          )}
          <div className="roomfocus-actions">
            <button onClick={() => s.requestView('room')}>Reframe</button>
            <button onClick={() => s.setMode('measure')}>Measure</button>
          </div>
          <p>Orbit to inspect this room. Click another room to move the focus.</p>
        </aside>
      )}

      {/* Always visible while any enhancement is live.  Without this it is far
          too easy to look at a modified house and read it as the drawn one. */}
      {enhOn > 0 && (
        <div className="enhbadge" title={ENHANCEMENTS.filter((e) => s.enhancements[e.id]).map((e) => e.name).join(', ')}>
          <button onClick={() => s.toggle('showEnhancements')}>
            Changes <b>{enhOn}</b>
          </button>
          <button className="enhclear" onClick={s.clearEnhancements} title="Turn all proposed changes off">×</button>
        </div>
      )}

      {s.showEnhancements && (
        <div className="enhpanel">
          <div className="enhhead">
            <span>Enhancements</span>
            <button onClick={() => s.toggle('showEnhancements')} title="close">×</button>
          </div>
          <p className="enhintro">Proposals only — never part of the drawn plan.</p>
          {ENHANCEMENTS.map((e) => {
            const on = !!s.enhancements[e.id];
            return (
              <div key={e.id} className={`enhcard${on ? ' on' : ''}`}>
                <label className="enhrow">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => s.toggleEnhancement(e.id)}
                  />
                  <b>{e.name}</b>
                  <i className="enhfloor">{FLOOR_LABELS[e.floor] || e.floor}</i>
                </label>
                <div className="enhwhat">{e.summary}</div>
                {on && e.floor !== s.floor && (
                  <button className="enhgoto" onClick={() => s.setFloor(e.floor)}>
                    Go to {FLOOR_LABELS[e.floor]} to see it →
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Mounted (invisible) through the countdown so the drawings page is
          parsed and painted before the poster frame, rather than popping in a
          second into the recording. */}
      {!plansView && s.tourRunning && s.tourCountdown > 0 && (
        <iframe
          src={`${PLANS_HTML}#ground`}
          title="preload"
          style={{ position: 'fixed', width: 900, height: 700, left: -9999, top: 0, opacity: 0, pointerEvents: 'none' }}
        />
      )}

      {plansView && (
        <div className="planspanel">
          <div className="planshead">
            <span>Reconstructed drawings</span>
            <a
              href={`${PLANS_HTML}#${PLAN_ANCHOR[s.floor] || 'ground'}`}
              target="_blank"
              rel="noreferrer"
            >
              open in a tab ↗
            </a>
            <button onClick={() => setPlansView(null)} title="close">×</button>
          </div>
          <iframe
            key={`${plansView}-${s.floor}`}
            src={`${PLANS_HTML}#${PLAN_ANCHOR[s.floor] || 'ground'}`}
            title="Plan drawings"
            onLoad={(e) => {
              /* The plans are drawn by script after load, so the browser has
                 already tried (and failed) to honour the hash by the time the
                 target exists. Scroll it ourselves, and again once the SVGs
                 have laid out. */
              const id = PLAN_ANCHOR[s.floor] || 'ground';
              const w = e.target.contentWindow;
              const go = () => {
                try {
                  const el = w.document.getElementById(id);
                  if (el) el.scrollIntoView({ block: 'start' });
                } catch { /* cross-origin: nothing to do */ }
              };
              go();
              setTimeout(go, 180);
              setTimeout(go, 600);
            }}
          />
        </div>
      )}

      {s.mode === 'walk' && (
        <div className="walkhelp">
          Click the view to capture the mouse · <b>W A S D</b> move · <b>Shift</b> run ·
          <b> Esc</b> release · walk the stairs to change floors
        </div>
      )}

      <div className="readout">
        {s.clearanceText && <div className="clr">{s.clearanceText}</div>}
        {s.measureText && <div className="msr">{s.measureText}</div>}
        {s.roomInfo ? (
          <div>
            <b>{s.roomInfo.name}</b>
            {s.roomInfo.dims ? ` · ${s.roomInfo.dims}` : ''}
            {` · ≈${s.roomInfo.area} sq ft · ${FLOOR_LABELS[s.roomInfo.floor]} (${floors[s.roomInfo.floor].level})`}
          </div>
        ) : (
          !s.clearanceText && !s.measureText && (s.mode === 'orbit' || s.mode === 'roomfocus') && (
            <div className="hint">
              {s.mode === 'roomfocus' ? 'Click a room to frame it' : 'Click a room · select furniture to move'}
            </div>
          )
        )}
      </div>
    </>
  );
}
