/* ============================================================================
   units.js — one place that understands feet-inches.
   The schedule is written the way the architect writes it ("13'-3\"") and this
   turns it into the inches the geometry uses.
   ========================================================================== */

/** `13'-3"` | `13'-3 1/2"` | `13'-3½"` | `6'` | `18"` | 159  ->  inches */
export function parseLength(v) {
  if (typeof v === 'number') return v;
  if (v == null) return NaN;
  const s = String(v).trim().replace(/½/g, ' 1/2').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4');

  // feet part
  const feetMatch = s.match(/(-?\d+(?:\.\d+)?)\s*'/);
  const feet = feetMatch ? parseFloat(feetMatch[1]) : 0;

  // inches part: everything after the foot mark (or the whole string)
  const rest = feetMatch ? s.slice(s.indexOf("'") + 1) : s;
  const cleaned = rest.replace(/^[\s-]+/, '').replace(/"/g, '').trim();

  let inches = 0;
  if (cleaned) {
    const frac = cleaned.match(/(\d+)\s*\/\s*(\d+)/);
    const whole = cleaned.match(/^(-?\d+(?:\.\d+)?)/);
    if (whole) inches += parseFloat(whole[1]);
    if (frac) inches += parseInt(frac[1], 10) / parseInt(frac[2], 10);
  }
  return feet * 12 + inches;
}

/** `13'-3" × 18'-4"` -> { a: 159, b: 220 } (order as written) */
export function parseSize(text) {
  if (!text) return null;
  const parts = String(text).split(/[×x]/i);
  if (parts.length < 2) return null;
  const a = parseLength(parts[0]);
  const b = parseLength(parts[1]);
  return Number.isFinite(a) && Number.isFinite(b) ? { a, b } : null;
}

/** inches -> `13'-3"` */
export function formatLength(v) {
  const neg = v < 0;
  const a = Math.abs(v);
  let f = Math.floor(a / 12);
  let i = Math.round((a - f * 12) * 2) / 2;
  if (i === 12) { f += 1; i = 0; }
  const inch = i % 1 ? `${Math.floor(i)}½` : `${i}`;
  return `${neg ? '-' : ''}${f}'-${inch}"`;
}

export const areaSqFt = (w, d) => Math.round((w * d) / 144);
