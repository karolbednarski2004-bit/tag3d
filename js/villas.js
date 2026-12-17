/* Villa logic for the Tilal Al Ghaf 3D map. Pure functions, no Cesium, no DOM,
   so they can be tested under Node (tools/villas.test.js). */
(function (root) {
  const COMMUNITIES = { h1: 'Harmony 1', h2: 'Harmony 2', h3: 'Harmony 3' };

  /** "H1-045", "h1-45", "h1/45", "H1 PV5" -> { c: "h1", k: "045" | "PV05" } or null */
  function parseVillaId(s) {
    const m = String(s || '').trim().match(/^(h[123])[\s\-_/:]*(pv)?\s*0*(\d{1,3})$/i);
    if (!m) return null;
    const c = m[1].toLowerCase();
    const k = m[2] ? 'PV' + String(+m[3]).padStart(2, '0') : String(+m[3]).padStart(3, '0');
    return { c, k };
  }
  const villaLabel = k => (k.startsWith('PV') ? 'PV' + (+k.slice(2)) : String(+k));

  /** Least-squares affine fit from masterplan pixels to lon/lat.
      points: [{x, y, lon, lat}], at least 3 not on one line. Returns {lon:[a,b,c], lat:[d,e,f]} */
  function fitAffine(points) {
    if (!points || points.length < 3) return null;
    // normal equations for [x y 1] * [a b c]^T = target
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bl = [0, 0, 0], bt = [0, 0, 0];
    for (const p of points) {
      const v = [p.x, p.y, 1];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) A[i][j] += v[i] * v[j];
        bl[i] += v[i] * p.lon; bt[i] += v[i] * p.lat;
      }
    }
    const lon = solve3(A, bl), lat = solve3(A, bt);
    if (!lon || !lat) return null;
    return { lon, lat };
  }
  function solve3(M, b) {
    const a = M.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < 3; c++) {
      let piv = c;
      for (let r = c + 1; r < 3; r++) if (Math.abs(a[r][c]) > Math.abs(a[piv][c])) piv = r;
      if (Math.abs(a[piv][c]) < 1e-12) return null;     // points on one line
      [a[c], a[piv]] = [a[piv], a[c]];
      for (let r = 0; r < 3; r++) if (r !== c) {
        const f = a[r][c] / a[c][c];
        for (let k = c; k < 4; k++) a[r][k] -= f * a[c][k];
      }
    }
    return [a[0][3] / a[0][0], a[1][3] / a[1][1], a[2][3] / a[2][2]];
  }
  const apply = (T, x, y) => ({ lon: T.lon[0] * x + T.lon[1] * y + T.lon[2], lat: T.lat[0] * x + T.lat[1] * y + T.lat[2] });

  /** metres east/north for a small step in degrees at this latitude */
  const M_PER_DEG_LAT = 110574;
  const mPerDegLon = lat => 111320 * Math.cos(lat * Math.PI / 180);

  /** Where each calibration point lands with the fitted transform, and how far off it is (m). */
  function residuals(T, points) {
    return points.map(p => {
      const q = apply(T, p.x, p.y);
      const dx = (q.lon - p.lon) * mPerDegLon(p.lat), dy = (q.lat - p.lat) * M_PER_DEG_LAT;
      return { k: p.k, metres: Math.hypot(dx, dy) };
    });
  }

  /** Approximate villa footprint (4 lon/lat corners) as a rectangle turned by the plan angle a (radians). */
  function footprint(T, x, y, a, widthM = 16, depthM = 20) {
    const c = apply(T, x, y);
    // a 1-pixel step along the villa's axis, mapped to metres on the ground
    const ux = Math.cos(a || 0), uy = Math.sin(a || 0);
    const step = (dx, dy) => {
      const q = apply(T, x + dx, y + dy);
      return [(q.lon - c.lon) * mPerDegLon(c.lat), (q.lat - c.lat) * M_PER_DEG_LAT];
    };
    let [ex, ey] = step(ux, uy); const n = Math.hypot(ex, ey) || 1; ex /= n; ey /= n;
    const nx = -ey, ny = ex;            // perpendicular on the ground
    const corner = (s, t) => {
      const mx = ex * s * depthM / 2 + nx * t * widthM / 2, my = ey * s * depthM / 2 + ny * t * widthM / 2;
      return [c.lon + mx / mPerDegLon(c.lat), c.lat + my / M_PER_DEG_LAT];
    };
    return [corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1)];
  }

  /** "260427" -> "Apr 2026" */
  function fmtDate(yymmdd) {
    const m = String(yymmdd || '').match(/^(\d{2})(\d{2})(\d{2})$/); if (!m) return '';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mo = +m[2]; if (mo < 1 || mo > 12) return '';
    return months[mo - 1] + ' 20' + m[1];
  }
  const median = xs => { const s = xs.slice().sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };

  /** Rent facts for one villa: its own latest registered rent, and same-size villas around it.
      rents: [{k, x, y, b, r (AED thousands/yr, 0 = none), rd}] */
  function comparables(rents, k, nearest = 3) {
    const me = rents.find(v => v.k === k); if (!me) return null;
    const same = rents.filter(v => v.k !== k && v.b === me.b && v.r > 0);
    const near = same.map(v => ({ ...v, d: Math.hypot(v.x - me.x, v.y - me.y) }))
      .sort((p, q) => p.d - q.d).slice(0, nearest);
    return {
      villa: me, beds: me.b,
      own: me.r > 0 ? { rent: me.r * 1000, date: fmtDate(me.rd) } : null,
      sameSize: { count: same.length, median: same.length ? median(same.map(v => v.r)) * 1000 : 0 },
      nearest: near.map(v => ({ k: v.k, rent: v.r * 1000, date: fmtDate(v.rd) }))
    };
  }

  const api = { COMMUNITIES, parseVillaId, villaLabel, fitAffine, apply, residuals, footprint, fmtDate, median, comparables };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Villas = api;
})(typeof window !== 'undefined' ? window : globalThis);
