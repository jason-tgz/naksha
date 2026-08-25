/* ============================================================================
   sheets.js — the architect's drawings as a MEASURED OVERLAY.
   ----------------------------------------------------------------------------
   Each sheet is a scan of one floor plan.  To lay it under the model we need
   the mapping from plan inches to sheet pixels:

       px = ax + s * x_in
       py = ay + s * y_in

   The first-floor numbers were measured with tools/detect.html, which
   thresholds the scan and reports every long dark run; the calibration was
   checked against EVERY grid line and row and lands within 4px:

       grid 2 -> 718px, 3 -> 1317, 4 -> 1817, 5 -> 2144, 6 -> 2630,
       7 -> 3287, 8 -> 3425
       row  F -> 742px, E' -> 1094, D -> 1375, C -> 1748, B -> 2056,
            A -> 2254, A' -> 2536

   The ground and terrace sheets are drawn at the same scale but sit in
   slightly different places on their pages, so each floor carries its own
   offsets.  They can be nudged live from the panel — the panel prints the
   values so a good alignment can be baked back in here.
   ========================================================================== */

/** Every sheet is the same scan size. */
export const SHEET_PX = { w: 4963, h: 3509 };

/* The *-redacted copies have the title block painted out.  It carries the
   architects' names, their office address and a mobile number, and the
   client's family name — fine on a drawing sitting on a desk, not fine in a
   screen recording posted to the internet.  The untouched originals are kept
   OUTSIDE public/, in private/, because everything in public/ is copied
   verbatim into a production build regardless of what .gitignore says. */
export const SHEETS = {
  G: { file: './sheets/g-redacted.jpg', ax: 427.5, ay: 742, s: 3.873 },
  F: { file: './sheets/f-redacted.jpg', ax: 427.5, ay: 742, s: 3.873 },
  T: { file: './sheets/t-redacted.jpg', ax: 427.5, ay: 742, s: 3.873 }
};

/**
 * The plan-space rectangle the whole sheet covers, given a calibration.
 * The plane is built to this so the texture maps straight across 0..1 with no
 * repeat/offset juggling.
 */
export function sheetExtent(cal) {
  const { ax, ay, s } = cal;
  return {
    x0: -ax / s,
    x1: (SHEET_PX.w - ax) / s,
    y0: -ay / s,
    y1: (SHEET_PX.h - ay) / s
  };
}
