/* ============================================================================
   site.js — where on earth this house is, and which way it points.
   ----------------------------------------------------------------------------
   Needed for a real sun path.  Everything else in the model is local geometry;
   daylight is the one thing that depends on the actual site.

   ORIENTATION is not a guess.  floors.js states that x=0 is grid 1 at the
   NORTH-WEST and x grows toward grid 8 at the SOUTH-EAST, while y=0 is row F
   at the NORTH-EAST and y grows toward row A' at the SOUTH-WEST.  So:

       plan +x  lies on bearing 135  (south-east)
       plan +y  lies on bearing 225  (south-west)

   which is confirmed by the north arrow in the architect's own title block,
   which points up-and-left at 45 degrees on the sheet.

   LATITUDE/LONGITUDE are a default for Delhi NCR.  If the plot is somewhere
   else, change them here and every sun angle follows.
   ========================================================================== */

export const SITE_GEO = {
  /* A CITY reference point, not a plot. Solar altitude varies by well under a
     degree across a metro area, so a city centre gives the same sun angles as
     the actual site without publishing where the actual site is. Set these to
     your own city if you reuse this. */
  place: 'Delhi NCR',
  latitude: 28.6,           // degrees north
  longitude: 77.2,          // degrees east
  timezone: 5.5,            // hours ahead of UTC (IST)
  /** Compass bearing of the plan's +x axis, in degrees. */
  planXBearing: 135
};

const RAD = Math.PI / 180;

/** A compass bearing (0 = north, clockwise) as a unit vector in PLAN space. */
export function planFromBearing(bearingDeg) {
  const b = bearingDeg - SITE_GEO.planXBearing;
  return {
    x: Math.cos(b * RAD),
    y: Math.cos((b - 90) * RAD)
  };
}

/** Unit vector pointing at true north, in plan space. */
export const NORTH_PLAN = planFromBearing(0);

/**
 * Solar altitude and azimuth for a day of year and local clock hour.
 * Standard NOAA-style approximation — good to a fraction of a degree, which is
 * far finer than anything we can see in the render.
 *
 * @param {number} dayOfYear 1..365
 * @param {number} hour      local clock time, 0..24
 * @returns {{altitude:number, azimuth:number}} degrees; azimuth is a bearing
 */
export function solarPosition(dayOfYear, hour) {
  const { latitude, longitude, timezone } = SITE_GEO;

  // equation of time (minutes) and declination (degrees)
  const b = ((360 / 365) * (dayOfYear - 81)) * RAD;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const decl = 23.45 * Math.sin(b);

  // clock time -> true solar time
  const standardMeridian = timezone * 15;
  const solarTime = hour + (4 * (longitude - standardMeridian) + eot) / 60;
  const hourAngle = 15 * (solarTime - 12);

  const latR = latitude * RAD;
  const decR = decl * RAD;
  const haR = hourAngle * RAD;

  const clamp = (v) => Math.max(-1, Math.min(1, v));

  const sinAlt = clamp(Math.sin(latR) * Math.sin(decR) +
                       Math.cos(latR) * Math.cos(decR) * Math.cos(haR));
  const altR = Math.asin(sinAlt);

  const cosAz = clamp(
    (Math.sin(decR) - Math.sin(altR) * Math.sin(latR)) /
    (Math.cos(altR) * Math.cos(latR) || 1e-6)
  );
  let azimuth = Math.acos(cosAz) / RAD;
  if (hourAngle > 0) azimuth = 360 - azimuth;    // afternoon sun swings west

  return { altitude: altR / RAD, azimuth };
}

/** Day of year for a month (1-12) and day, ignoring leap years. */
export function dayOfYear(month, day) {
  const cum = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  return cum[month - 1] + day;
}

/** A few dates worth checking a house against. */
export const KEY_DATES = [
  { label: 'Mar 21 · equinox', doy: dayOfYear(3, 21) },
  { label: 'Jun 21 · summer solstice', doy: dayOfYear(6, 21) },
  { label: 'Sep 21 · equinox', doy: dayOfYear(9, 21) },
  { label: 'Dec 21 · winter solstice', doy: dayOfYear(12, 21) }
];
