// B-mode-like renderer prototype for the CT-derived class volume (ADR 0009). EDUCATIONAL APPROXIMATION: tissue-class ray marching with
// reflection at class interfaces, attenuation per class, and static speckle. Constants: acoustic_params.json (sources and limits there).
// Usage: node render_prototype.mjs --dir <folder with volume.json, volume.u8.gz, landmarks.json> --out <folder for PNGs and timing.json>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PARAMS = JSON.parse(fs.readFileSync(path.join(HERE, 'acoustic_params.json'), 'utf8'));

export function loadVolume(dir) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'volume.json'), 'utf8'));
  const data = new Uint8Array(zlib.gunzipSync(fs.readFileSync(path.join(dir, 'volume.u8.gz'))));
  const [nx, ny, nz] = meta.shape_xyz;
  if (data.length !== nx * ny * nz) throw new Error(`volume size ${data.length} does not match shape ${nx}x${ny}x${nz}`);
  return { nx, ny, nz, voxel: meta.voxel_mm, data, names: meta.classes.map(c => c.name), region: meta.region || { name: 'kidney_right', targets: ['kidney_right'], approach: 'posterior' } };
}

/** Per-class lookup tables from the parameter file (throws if a class has no constants). */
export function prepare(vol) {
  const n = vol.names.length, Z = new Float32Array(n), A = new Float32Array(n), S = new Float32Array(n), logZ = new Float32Array(n);
  vol.names.forEach((name, i) => {
    const c = PARAMS.classes[name]; if (!c) throw new Error(`no acoustic constants for class ${name}`);
    Z[i] = c.impedanceMRayl; A[i] = c.attenuationDbCmMhz; S[i] = c.scatter; logZ[i] = Math.log(c.impedanceMRayl);
  });
  return { vol, Z, A, S, logZ };
}

// Static speckle texture (96^3, two Gaussian-like fields = in-phase and quadrature), fixed seed so a tissue point always has the same speckle.
// The resolution cell is long across the beam and short along it (about 0.45 mm axial, 1.4 mm lateral, 2 mm in elevation at 3.5 MHz); trilinear
// interpolation of Gaussian fields stays Gaussian, so the intensity stays exponentially distributed (fully developed speckle); the factor 3.375
// restores a mean of 1 (interpolation scales the variance by (2/3)^3).
const NS = 96, TEX_I = new Float32Array(NS ** 3), TEX_Q = new Float32Array(NS ** 3);
(() => { let s = 123456789; const u = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const g = () => (u() + u() + u() + u() - 2) * 1.7320508; for (let i = 0; i < NS ** 3; i++) { TEX_I[i] = g(); TEX_Q[i] = g(); } })();
export const SPECKLE_CELL_MM = { axial: 0.45, lateral: 1.4, elevation: 2.0 };
export function speckleAt(a, b, c) {      // a, b, c in lattice units (cells)
  const x0 = Math.floor(a), y0 = Math.floor(b), z0 = Math.floor(c), fx = a - x0, fy = b - y0, fz = c - z0;
  let i = 0, q = 0;
  for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
    const w = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
    const idx = ((((x0 + dx) % NS) + NS) % NS) + NS * (((((y0 + dy) % NS) + NS) % NS) + NS * ((((z0 + dz) % NS) + NS) % NS));
    i += w * TEX_I[idx]; q += w * TEX_Q[idx];
  }
  return (i * i + q * q) * 0.5 * 3.375;       // mean about 1
}

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const DEFAULTS = { freqMHz: 3.5, depthMm: 140, radiusMm: 60, fovDeg: 55, lines: 128, stepMm: 0.4, pixelMm: 0.6, dynRangeDb: 60, gainDb: 8, tgc: 1.0 };

/** pose = { origin:[x,y,z] mm (probe face centre, in volume coordinates), dir:[..] beam axis, lat:[..] in-plane lateral axis }. */
export function renderFrame(prep, pose, options = {}) {
  const t0 = performance.now(), o = { ...DEFAULTS, ...options }, { vol, Z, A, S, logZ } = prep, { nx, ny, nz, voxel, data } = vol;
  const dir = norm(pose.dir), lat0 = pose.lat, latd = dot(lat0, dir), lat = norm([lat0[0] - latd * dir[0], lat0[1] - latd * dir[1], lat0[2] - latd * dir[2]]);
  const fov = o.fovDeg * Math.PI / 180, R = o.radiusMm, apex = [pose.origin[0] - R * dir[0], pose.origin[1] - R * dir[1], pose.origin[2] - R * dir[2]];
  const nSamp = Math.ceil(o.depthMm / o.stepMm), E = new Float32Array(o.lines * nSamp), stepCm = o.stepMm / 10;
  const { speckleGain, specularExponent } = PARAMS.visualSettings;
  const elev = norm(cross(dir, lat)), sA = 1 / SPECKLE_CELL_MM.axial, sL = 1 / SPECKLE_CELL_MM.lateral, sE = 1 / SPECKLE_CELL_MM.elevation;   // speckle lattice follows the probe's axes; positions are absolute so a pure slide keeps the same speckle on the tissue
  const cls = (x, y, z) => { const ix = Math.floor(x / voxel), iy = Math.floor(y / voxel), iz = Math.floor(z / voxel); return (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) ? -1 : data[ix + nx * (iy + ny * iz)]; };   // -1: outside the stored box
  const lz = (ix, iy, iz) => (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) ? logZ[0] : logZ[data[ix + nx * (iy + ny * iz)]];
  const W3 = [1, 2, 1];
  const gradient = (x, y, z) => {            // smoothed normal of the impedance field (3x3x3, [1 2 1] across, difference along), so staircase voxel edges do not make jagged echo lines
    const cx = Math.floor(x / voxel), cy = Math.floor(y / voxel), cz = Math.floor(z / voxel); let gx = 0, gy = 0, gz = 0;
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const w = W3[j + 1] * W3[k + 1];
      gx += w * (lz(cx + 1, cy + j, cz + k) - lz(cx - 1, cy + j, cz + k)); gy += w * (lz(cx + j, cy + 1, cz + k) - lz(cx + j, cy - 1, cz + k)); gz += w * (lz(cx + j, cy + k, cz + 1) - lz(cx + j, cy + k, cz - 1)); }
    return [gx, gy, gz]; };
  for (let li = 0; li < o.lines; li++) {
    const th = (li / (o.lines - 1) - 0.5) * fov, c = Math.cos(th), s = Math.sin(th);
    const rd = [c * dir[0] + s * lat[0], c * dir[1] + s * lat[1], c * dir[2] + s * lat[2]];
    const sx = apex[0] + R * rd[0], sy = apex[1] + R * rd[1], sz = apex[2] + R * rd[2];
    let I = 1, prev = -1, entered = false;
    for (let k = 0; k < nSamp; k++) {
      const t = (k + 0.5) * o.stepMm, x = sx + t * rd[0], y = sy + t * rd[1], z = sz + t * rd[2], cl = cls(x, y, z);
      if (cl < 0) { if (entered) break; continue; }                        // before the beam enters the stored box: nothing to see; after it leaves: nothing is known, so no echo
      entered = true; let spec = 0;
      if (prev >= 0 && cl !== prev && Z[cl] !== Z[prev]) {
        const r = (Z[cl] - Z[prev]) / (Z[cl] + Z[prev]), Rf = r * r;
        const [gx, gy, gz] = gradient(x, y, z), gl = Math.hypot(gx, gy, gz);
        const cosA = gl > 0 ? Math.abs(gx * rd[0] + gy * rd[1] + gz * rd[2]) / gl : 0.5;          // interface normal from the impedance field
        spec = Rf * Math.pow(cosA, specularExponent); I *= (1 - Rf);
      }
      prev = cl;
      I *= Math.pow(10, -A[cl] * o.freqMHz * stepCm / 10);                                          // one-way intensity loss over this step
      const sg = S[cl]; let e = spec;
      if (sg > 0) e += speckleGain * sg * sg * speckleAt((x * dir[0] + y * dir[1] + z * dir[2]) * sA, (x * lat[0] + y * lat[1] + z * lat[2]) * sL, (x * elev[0] + y * elev[1] + z * elev[2]) * sE);
      E[li * nSamp + k] = I * I * e;                                                                  // two-way: the echo crosses the same tissue back
      if (I < 1e-12) break;
    }
  }
  // resolution: one [1 2 1] pass along and across the scanlines
  const F = new Float32Array(E.length);
  for (let li = 0; li < o.lines; li++) for (let k = 0; k < nSamp; k++) { const a = E[li * nSamp + Math.max(0, k - 1)], b = E[li * nSamp + k], d = E[li * nSamp + Math.min(nSamp - 1, k + 1)]; F[li * nSamp + k] = (a + 2 * b + d) / 4; }
  for (let li = 0; li < o.lines; li++) for (let k = 0; k < nSamp; k++) { const a = F[Math.max(0, li - 1) * nSamp + k], b = F[li * nSamp + k], d = F[Math.min(o.lines - 1, li + 1) * nSamp + k]; E[li * nSamp + k] = (a + 2 * b + d) / 4; }
  // log compression with time-gain compensation (undoes most of the average soft-tissue loss), liver-like speckle lands at mid grey
  const floorDb = 10 * Math.log10(speckleGain * 0.25) - 25 - o.gainDb, V = new Float32Array(E.length);
  for (let li = 0; li < o.lines; li++) for (let k = 0; k < nSamp; k++) {
    const tgc = o.tgc * 2 * 0.54 * o.freqMHz * (k + 0.5) * stepCm, db = 10 * Math.log10(E[li * nSamp + k] + 1e-14) + tgc;
    V[li * nSamp + k] = Math.min(1, Math.max(0, (db - floorDb) / o.dynRangeDb));
  }
  // scan conversion to a rectangular picture
  const sag = R * (1 - Math.cos(fov / 2)), halfW = (R + o.depthMm) * Math.sin(fov / 2), W = Math.ceil(2 * halfW / o.pixelMm), H = Math.ceil((o.depthMm + sag) / o.pixelMm);
  const img = new Uint8Array(W * H);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const xm = (px + 0.5) * o.pixelMm - halfW, ym = -sag + (py + 0.5) * o.pixelMm, r = Math.hypot(xm, ym + R), th = Math.atan2(xm, ym + R);
    if (Math.abs(th) > fov / 2 || r < R || r > R + o.depthMm) continue;
    const lf = (th / fov + 0.5) * (o.lines - 1), sf = (r - R) / o.stepMm - 0.5, l0 = Math.floor(lf), s0 = Math.max(0, Math.floor(sf)), l1 = Math.min(o.lines - 1, l0 + 1), s1 = Math.min(nSamp - 1, s0 + 1), fl = lf - l0, fs = Math.max(0, sf - s0);
    const v = (V[l0 * nSamp + s0] * (1 - fs) + V[l0 * nSamp + s1] * fs) * (1 - fl) + (V[l1 * nSamp + s0] * (1 - fs) + V[l1 * nSamp + s1] * fs) * fl;
    img[py * W + px] = Math.round(v * 255);
  }
  return { width: W, height: H, image: img, intensity: E, lines: o.lines, samples: nSamp, stepMm: o.stepMm, ms: performance.now() - t0 };
}

/** Plan a long-axis view from the kidney's measured axis: the beam is perpendicular to the long axis, from the posterior skin side, avoiding bone and lung. */
export function choosePose(prep, kidney, options = {}) {
  const approach = options.approach || 'posterior';     // posterior: skin on the back (kidney); anterior: skin on the front (liver, gallbladder, aorta)
  const { vol } = prep, { nx, ny, nz, voxel, data } = vol, a = norm(kidney.axes_unit[0]), c = kidney.centroid_mm;
  const u1 = norm(cross(a, Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), u2 = cross(a, u1);
  const cls = (p) => { const ix = Math.floor(p[0] / voxel), iy = Math.floor(p[1] / voxel), iz = Math.floor(p[2] / voxel); return (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) ? -1 : data[ix + nx * (iy + ny * iz)]; };
  const id = n => vol.names.indexOf(n); let best = null;
  for (let deg = 0; deg < 360; deg += 5) {
    const ph = deg * Math.PI / 180, d = [Math.cos(ph) * u1[0] + Math.sin(ph) * u2[0], Math.cos(ph) * u1[1] + Math.sin(ph) * u2[1], Math.cos(ph) * u1[2] + Math.sin(ph) * u2[2]];
    let s = 0, bone = 0, lung = 0, skin = -1;
    for (; s < 200; s += voxel / 2) { const k = cls([c[0] - d[0] * s, c[1] - d[1] * s, c[2] - d[2] * s]); if (k < 0) break; if (k === id('outside_body')) { skin = s; break; } if (k === id('bone')) bone++; if (k === id('lung')) lung++; }
    if (skin < 0) continue;
    const wrongSide = approach === 'anterior' ? d[1] > -0.2 : d[1] < 0.2;        // beam direction d runs from the skin into the body: posterior skin means d points anteriorly (+y)
    const cost = skin + 200 * bone + 500 * lung + (wrongSide ? 100 : 0);       // prefer a short, clean path from the preferred side
    if (!best || cost < best.cost) best = { cost, d, skin, bone, lung };
  }
  if (!best) return null;
  const origin = [c[0] - best.d[0] * (best.skin - 1), c[1] - best.d[1] * (best.skin - 1), c[2] - best.d[2] * (best.skin - 1)];
  return { origin, dir: best.d, lat: [-a[0], -a[1], -a[2]], skinDepthMm: best.skin, boneVoxelsOnPath: best.bone, lungVoxelsOnPath: best.lung, kidneyCentre: c, longAxis: a };
}

export function writePng(file, w, h, gray) {
  const raw = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w + 1)] = 0; Buffer.from(gray.buffer, gray.byteOffset + y * w, w).copy(raw, y * (w + 1) + 1); }
  const chunk = (t, d) => { const b = Buffer.alloc(8 + d.length + 4); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(Buffer.concat([Buffer.from(t, 'latin1'), d])) >>> 0, 8 + d.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 0;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

const rotate = (v, axis, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), k = norm(axis), kd = dot(k, v), kx = cross(k, v); return [0, 1, 2].map(i => v[i] * c + kx[i] * s + k[i] * kd * (1 - c)); };

function main() {
  const arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : undefined; };
  const dir = arg('dir'), out = arg('out'); if (!dir || !out) { console.error('usage: node render_prototype.mjs --dir D --out O'); process.exit(2); }
  fs.mkdirSync(out, { recursive: true });
  const vol0 = loadVolume(dir), prep = prepare(vol0), lms = JSON.parse(fs.readFileSync(path.join(dir, 'landmarks.json'), 'utf8')), lm = lms[vol0.region.targets[0]], pose = choosePose(prep, lm, { approach: vol0.region.approach });
  if (!pose) { console.error('no clean skin path found inside the box'); process.exit(3); }
  const views = { long_axis: pose,
    short_axis: { ...pose, lat: norm(cross(pose.dir, pose.longAxis)) },
    long_axis_rocked_15deg: { ...pose, dir: rotate(pose.dir, pose.lat, 15) },
    long_axis_rocked_minus_15deg: { ...pose, dir: rotate(pose.dir, pose.lat, -15) } };
  const timing = { pose: { skinDepthMm: +pose.skinDepthMm.toFixed(1), boneVoxelsOnPath: pose.boneVoxelsOnPath, lungVoxelsOnPath: pose.lungVoxelsOnPath }, configs: {} };
  const depthMm = Math.min(220, Math.ceil(pose.skinDepthMm + 50));                       // show the kidney and 5 cm behind it
  for (const [name, p] of Object.entries(views)) { const f = renderFrame(prep, p, { depthMm }); writePng(path.join(out, name + '.png'), f.width, f.height, f.image); }
  for (const [cname, opt] of Object.entries({ default_128_lines_0p4mm: { depthMm }, light_64_lines_0p8mm: { depthMm, lines: 64, stepMm: 0.8, pixelMm: 0.9 } })) {
    for (let i = 0; i < 5; i++) renderFrame(prep, pose, opt);
    const ms = []; let f; for (let i = 0; i < 40; i++) { f = renderFrame(prep, pose, opt); ms.push(f.ms); } ms.sort((a, b) => a - b);
    timing.configs[cname] = { pictureSize: `${f.width}x${f.height}`, scanlines: f.lines, samplesPerLine: f.samples, medianMs: +ms[20].toFixed(1), p95Ms: +ms[37].toFixed(1), maxMs: +ms[39].toFixed(1) };
  }
  timing.depthMm = depthMm; timing.environment = { node: process.version, cpus: (await_os()).cpus().length, note: 'pure JavaScript, no GPU, one thread; a phone web view runs the same engine family on different hardware' };
  fs.writeFileSync(path.join(out, 'timing.json'), JSON.stringify(timing, null, 1)); console.log(JSON.stringify(timing, null, 1));
}
function await_os() { return process.getBuiltinModule('node:os'); }
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
