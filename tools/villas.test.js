// Run: node tools/villas.test.js
const V = require('../js/villas.js');
const rents = require('../data/h1_villas_rents.json');
let n = 0, fail = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL', m); } };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: got ${a}, want ${b}`);

// villa ids
ok(JSON.stringify(V.parseVillaId('H1-045')) === '{"c":"h1","k":"045"}', 'H1-045');
ok(JSON.stringify(V.parseVillaId('h1/5')) === '{"c":"h1","k":"005"}', 'h1/5');
ok(JSON.stringify(V.parseVillaId('h3 PV5')) === '{"c":"h3","k":"PV05"}', 'h3 PV5');
ok(JSON.stringify(V.parseVillaId('H2-PV12')) === '{"c":"h2","k":"PV12"}', 'H2-PV12');
ok(V.parseVillaId('H4-001') === null && V.parseVillaId('') === null && V.parseVillaId('h1-') === null, 'bad ids rejected');
ok(V.villaLabel('045') === '45' && V.villaLabel('PV05') === 'PV5', 'labels');

// affine: a known transform is recovered exactly, from 3 points and from many
const T0 = { lon: [2e-6, 1.1e-6, 55.229], lat: [-1.2e-6, 1.9e-6, 25.028] };
const pts = [[0, 0], [1700, 50], [300, 900], [1200, 700], [800, 400]].map(([x, y], i) => ({ k: 'p' + i, x, y, ...V.apply(T0, x, y) }));
for (const set of [pts.slice(0, 3), pts]) {
  const T = V.fitAffine(set);
  for (let i = 0; i < 3; i++) { near(T.lon[i], T0.lon[i], 1e-9, 'lon coef ' + i); near(T.lat[i], T0.lat[i], 1e-9, 'lat coef ' + i); }
  ok(V.residuals(T, set).every(r => r.metres < 0.01), 'residuals ~0 for exact points');
}
ok(V.fitAffine(pts.slice(0, 2)) === null, 'needs 3 points');
ok(V.fitAffine([{ x: 0, y: 0, lon: 1, lat: 1 }, { x: 1, y: 1, lon: 2, lat: 2 }, { x: 2, y: 2, lon: 3, lat: 3 }]) === null, 'points on one line rejected');
// noisy points: least squares averages out, residuals show the error
const noisy = pts.map((p, i) => ({ ...p, lon: p.lon + (i % 2 ? 1 : -1) * 2e-5 }));
const Tn = V.fitAffine(noisy);
ok(V.residuals(Tn, noisy).some(r => r.metres > 0.5), 'residuals report misplaced points');

// footprint: 4 corners, about 16 x 20 m
const fp = V.footprint(T0, 800, 400, 0.3);
ok(fp.length === 4, '4 corners');
const mx = l => l * 111320 * Math.cos(25.02 * Math.PI / 180), my = l => l * 110574;
const side = (a, b) => Math.hypot(mx(a[0] - b[0]), my(a[1] - b[1]));
near(side(fp[0], fp[1]), 16, 0.05, 'width 16 m'); near(side(fp[1], fp[2]), 20, 0.05, 'depth 20 m');

// dates and rents
ok(V.fmtDate('260427') === 'Apr 2026' && V.fmtDate('251301') === '' && V.fmtDate('') === '', 'dates');
ok(V.median([3, 1, 2]) === 2 && V.median([4, 1, 2, 3]) === 2.5 && V.median([]) === 0, 'median');
const c = V.comparables(rents, '001');
ok(c && c.own && c.own.rent === 400000 && c.own.date === 'Apr 2026', 'villa 001 own rent');
ok(c.nearest.length === 3 && c.nearest.every(v => v.rent > 0 && v.k !== '001'), 'three nearest comps with rents');
const same4 = rents.filter(v => v.b === 4 && v.r > 0 && v.k !== '001').map(v => v.r);
near(c.sameSize.median, V.median(same4) * 1000, 1e-9, 'same-size median'); ok(c.sameSize.count === same4.length, 'same-size count');
const noRent = rents.find(v => !(v.r > 0));
ok(V.comparables(rents, noRent.k).own === null, 'villa without a registered rent');
ok(V.comparables(rents, 'XXX') === null, 'unknown villa');

console.log(`${n - fail}/${n} checks passed`);
process.exit(fail ? 1 : 0);
