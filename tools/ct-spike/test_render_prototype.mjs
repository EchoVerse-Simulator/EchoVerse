// Physics and geometry checks for render_prototype.mjs on SYNTHETIC class volumes. Run: node --test test_render_prototype.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { PARAMS, prepare, renderFrame, choosePose, writePng, loadVolume, DEFAULTS } from './render_prototype.mjs';

const NAMES = Object.keys(PARAMS.classes), ID = Object.fromEntries(NAMES.map((n, i) => [n, i]));
/** n = [nx, ny, nz] voxels of 1 mm; fill(x, y, z) returns a class name. Beam axis is +z. */
function vol(n, fill) {
  const [nx, ny, nz] = n, data = new Uint8Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) data[x + nx * (y + ny * z)] = ID[fill(x, y, z)];
  return prepare({ nx, ny, nz, voxel: 1, data, names: NAMES });
}
const POSE = { origin: [60, 60, 0], dir: [0, 0, 1], lat: [1, 0, 0] };
const OPT = { depthMm: 100, radiusMm: 40, fovDeg: 40, lines: 64, tgc: 0, freqMHz: 3.5 };
const centre = (f, lo, hi) => { const m = []; for (let l = 24; l < 40; l++) { let s = 0, c = 0; for (let k = lo; k < hi; k++) { s += f.intensity[l * f.samples + k]; c++; } m.push(s / c); } return m.reduce((a, b) => a + b) / m.length; };
const k = (f, mm) => Math.round(mm / f.stepMm);

test('every class in the volume has acoustic constants, and an unknown class is refused', () => {
  assert.equal(prepare({ nx: 1, ny: 1, nz: 1, voxel: 1, data: new Uint8Array(1), names: NAMES }).Z.length, NAMES.length);
  assert.throws(() => prepare({ nx: 1, ny: 1, nz: 1, voxel: 1, data: new Uint8Array(1), names: ['unobtainium'] }), /no acoustic constants/);
});

test('intensity falls with depth at the attenuation of the tissue (liver, 3.5 MHz: two-way 3.5 dB per cm)', () => {
  const p = vol([120, 120, 130], () => 'liver'); const f = renderFrame(p, POSE, OPT);
  const db = d => 10 * Math.log10(centre(f, k(f, d), k(f, d + 5)));
  const slope = (db(70) - db(20)) / 5;        // dB per cm between 2 and 7 cm
  assert.ok(Math.abs(slope - (-2 * 0.5 * 3.5)) < 0.8, `slope ${slope.toFixed(2)} dB/cm`);
});

test('an impedance step makes a bright line (fat over muscle); equal impedance makes none', () => {
  const step = vol([120, 120, 130], (x, y, z) => (z < 50 ? 'fat' : 'muscle')), flat = vol([120, 120, 130], (x, y, z) => (z < 50 ? 'soft_tissue' : 'bowel'));
  const a = renderFrame(step, POSE, OPT), b = renderFrame(flat, POSE, OPT);
  const bg = centre(a, k(a, 41), k(a, 46)), line = Math.max(...Array.from({ length: 12 }, (_, i) => centre(a, k(a, 47) + i, k(a, 47) + i + 1)));
  assert.ok(line > 30 * bg, `line/background ${(line / bg).toFixed(1)}`);
  const bgB = centre(b, k(b, 41), k(b, 46)), lineB = Math.max(...Array.from({ length: 12 }, (_, i) => centre(b, k(b, 47) + i, k(b, 47) + i + 1)));
  assert.ok(lineB < 4 * bgB, `soft tissue to bowel (same impedance) must not make a line: ${(lineB / bgB).toFixed(1)}`);
});

test('bone casts an acoustic shadow behind it, only where the beam crossed it', () => {
  const p = vol([120, 120, 130], (x, y, z) => (z > 40 && z < 46 && x > 50 ? 'bone' : 'liver')); const f = renderFrame(p, { ...POSE, origin: [60, 60, 0] }, OPT);
  const lineMean = (l, lo, hi) => { let s = 0, c = 0; for (let q = k(f, lo); q < k(f, hi); q++) { s += f.intensity[l * f.samples + q]; c++; } return s / c; };
  const shadow = lineMean(40, 70, 90), clear = lineMean(10, 70, 90);       // line 40 is to the right of x=50 (bone), line 10 to the left
  assert.ok(shadow < 0.01 * clear, `shadow ${shadow.toExponential(2)} vs clear ${clear.toExponential(2)}`);
});

test('a fluid-filled sphere in liver is nearly echo-free (anechoic)', () => {
  const p = vol([120, 120, 130], (x, y, z) => (Math.hypot(x - 60, y - 60, z - 60) < 12 ? 'fluid' : 'liver')); const f = renderFrame(p, POSE, OPT);
  const inside = centre(f, k(f, 56), k(f, 64)), around = centre(f, k(f, 20), k(f, 40)) * Math.pow(10, -0.35 * 2.5 * 0);   // liver level at a similar depth (attenuation difference is small)
  assert.ok(inside < 0.02 * centre(f, k(f, 50), k(f, 54)) + 1e-12 || inside < 0.05 * around, `inside ${inside.toExponential(2)} around ${around.toExponential(2)}`);
});

test('a strong reflector appears at the right place, on the right side, in the picture', () => {
  const p = vol([120, 120, 130], (x, y, z) => (Math.abs(x - 80) < 10 && Math.abs(y - 60) < 10 && Math.abs(z - 60) < 2 ? 'bone' : 'liver'));      // a 20 mm bone plate centred 20 mm to the right (+x), 60 mm deep (interface normals are smoothed over 3 voxels, so a reflector must be larger than that)
  const o = { ...OPT, fovDeg: 50, pixelMm: 0.5 }, f = renderFrame(p, POSE, o), R = o.radiusMm, sag = R * (1 - Math.cos(o.fovDeg * Math.PI / 360)), halfW = (R + o.depthMm) * Math.sin(o.fovDeg * Math.PI / 360);
  let sx = 0, sy = 0, n = 0, top = 0; const y0 = Math.ceil((10 + sag) / o.pixelMm);                 // centre of the brightest pixels below 10 mm (the skin echo at the top is bright too)
  for (let y = y0; y < f.height; y++) for (let x = 0; x < f.width; x++) top = Math.max(top, f.image[y * f.width + x]);
  for (let y = y0; y < f.height; y++) for (let x = 0; x < f.width; x++) if (f.image[y * f.width + x] >= 0.9 * top) { sx += x; sy += y; n++; }
  assert.ok(n > 3, `the reflector must be visible (${n} bright pixels)`); const px = sx / n, py = sy / n;
  const ex = (20 + halfW) / o.pixelMm, ey = (60 + sag) / o.pixelMm;
  assert.ok(Math.abs(px - ex) < 5 && Math.abs(py - ey) < 5, `found (${px},${py}) expected (${ex.toFixed(0)},${ey.toFixed(0)})`);
});

test('rendering is deterministic: the same pose gives the same picture (speckle belongs to the tissue)', () => {
  const p = vol([120, 120, 130], (x, y, z) => (z < 40 ? 'fat' : 'kidney')); const a = renderFrame(p, POSE, OPT), b = renderFrame(p, POSE, OPT);
  assert.deepEqual(Buffer.from(a.image), Buffer.from(b.image));
  const moved = renderFrame(p, { ...POSE, origin: [61, 60, 0] }, OPT); assert.notDeepEqual(Buffer.from(a.image), Buffer.from(moved.image));
});

test('pose planning keeps the beam perpendicular to the long axis, starts at the skin, and goes around a rib that blocks the shortest path', () => {
  // soft body block, kidney in the middle, air all around; the shortest, preferred (posterior, -y) path is 20 mm and crosses a rib; the other sides are 45 mm
  const n = [100, 100, 100], c = [50, 50, 50];
  const p = vol(n, (x, y, z) => { const inside = x > 5 && x < 95 && y > 30 && y < 95 && z > 5 && z < 95; if (!inside) return 'outside_body'; if (y > 38 && y < 42 && Math.abs(x - 50) < 25) return 'bone'; return Math.hypot(x - 50, y - 50, (z - 50) / 2) < 12 ? 'kidney' : 'soft_tissue'; });
  const pose = choosePose(p, { axes_unit: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], centroid_mm: c });
  assert.ok(pose, 'a pose is found'); assert.ok(Math.abs(pose.dir[2]) < 0.05, 'beam perpendicular to the long axis');
  assert.equal(pose.boneVoxelsOnPath, 0, 'the chosen path crosses no bone (it goes around the rib)'); assert.ok(pose.skinDepthMm > 30 && pose.skinDepthMm < 50, `skin depth ${pose.skinDepthMm}`);
  const o = pose.origin; assert.ok(Math.abs(o[0] - 50) > 30 || Math.abs(o[1] - 50) > 18, 'the probe face is at the body surface, not at the kidney');
});

test('the approach decides the side: posterior scans from the back, anterior from the front (same body, same structure)', () => {
  const n = [100, 100, 100], c = [50, 50, 50];
  const p = vol(n, (x, y, z) => { const inside = x > 15 && x < 85 && y > 15 && y < 85 && z > 5 && z < 95; if (!inside) return 'outside_body'; return Math.hypot(x - 50, y - 50, (z - 50) / 2) < 12 ? 'kidney' : 'soft_tissue'; });
  const st = { axes_unit: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], centroid_mm: c };
  const post = choosePose(p, st, { approach: 'posterior' }), ant = choosePose(p, st, { approach: 'anterior' }), dflt = choosePose(p, st);
  assert.ok(post.dir[1] > 0.5 && post.origin[1] < 50, `posterior: beam goes anteriorly from a probe at the back (dir ${post.dir.map(v => v.toFixed(2))}, origin y ${post.origin[1].toFixed(1)})`);
  assert.ok(ant.dir[1] < -0.5 && ant.origin[1] > 50, `anterior: beam goes posteriorly from a probe at the front (dir ${ant.dir.map(v => v.toFixed(2))}, origin y ${ant.origin[1].toFixed(1)})`);
  assert.deepEqual(dflt.dir, post.dir, 'posterior is the default (kidney)');
});

test('writePng writes a PNG whose pixels decode back to the picture', () => {
  const w = 7, h = 5, g = new Uint8Array(w * h).map((_, i) => i * 7); const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'png-')), 'a.png'); writePng(f, w, h, g);
  const d = fs.readFileSync(f); assert.deepEqual([...d.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  let i = 8, idat = Buffer.alloc(0); while (i < d.length) { const len = d.readUInt32BE(i), t = d.toString('latin1', i + 4, i + 8); if (t === 'IDAT') idat = Buffer.concat([idat, d.subarray(i + 8, i + 8 + len)]); i += 12 + len; }
  const raw = zlib.inflateSync(idat); for (let y = 0; y < h; y++) assert.deepEqual([...raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1))], [...g.subarray(y * w, (y + 1) * w)]);
});

test('loadVolume rejects a file whose size does not match its shape', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vol-')); fs.writeFileSync(path.join(d, 'volume.json'), JSON.stringify({ shape_xyz: [4, 4, 4], voxel_mm: 2, classes: NAMES.map(name => ({ name })) })); fs.writeFileSync(path.join(d, 'volume.u8.gz'), zlib.gzipSync(Buffer.alloc(10)));
  assert.throws(() => loadVolume(d), /does not match/);
});

test('the constants table lists exactly the classes the pipeline writes, in the same order (class ids must agree)', () => {
  const py = fs.readFileSync(new URL('./ct_spike.py', import.meta.url), 'utf8'), block = py.slice(py.indexOf('CLASSES = ['), py.indexOf('CID = {'));
  const names = [...block.matchAll(/\('([a-z_]+)', '/g)].map(m => m[1]);
  assert.deepEqual(NAMES, names);
});

test('the defaults are the ones the timing report was made with', () => { assert.deepEqual([DEFAULTS.lines, DEFAULTS.stepMm, DEFAULTS.freqMHz], [128, 0.4, 3.5]); });

test('speckle has a mean of 1 and an exponential intensity distribution (fully developed speckle), and is longer across the beam than along it', async () => {
  const { speckleAt } = await import('./render_prototype.mjs'); let s = 0, s2 = 0; const n = 200000;
  for (let i = 0; i < n; i++) { const v = speckleAt(i * 7.31 + 0.13, (i * 3.77) % 90 + 0.29, (i * 1.93) % 90 + 0.71); s += v; s2 += v * v; }
  const mean = s / n, sd = Math.sqrt(s2 / n - mean * mean);
  assert.ok(Math.abs(mean - 1) < 0.08, `mean ${mean.toFixed(3)}`); assert.ok(Math.abs(sd / mean - 1) < 0.12, `std/mean ${(sd / mean).toFixed(3)} (exponential: 1)`);
  const { SPECKLE_CELL_MM: C } = await import('./render_prototype.mjs');
  const corr = (dAxialMm, dLateralMm) => { let c = 0, a2 = 0; for (let i = 0; i < 20000; i++) { const x = i * 0.37, y = (i * 0.91) % 90, p = speckleAt(x, y, 5) - 1, q = speckleAt(x + dAxialMm / C.axial, y + dLateralMm / C.lateral, 5) - 1; c += p * q; a2 += p * p; } return c / a2; };
  assert.ok(corr(0.45, 0) < 0.5 * corr(0, 0.45), `the same 0.45 mm shift must decorrelate speckle much more along the beam (${corr(0.45, 0).toFixed(2)}) than across it (${corr(0, 0.45).toFixed(2)})`);
});
