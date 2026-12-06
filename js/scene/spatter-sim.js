// Bloodstain physics: ballistic droplets (gravity + quadratic air drag) from an origin to surfaces,
// the stains they leave (W = spread diameter, L = W / sin α, long axis along the travel direction),
// and the analyst's side: straight-line stringing, area of convergence, least-squares area of origin.
// Pure maths (no three.js) so it can be unit-tested; vectors are [x, y, z] arrays, y up, metres.
import { rng as mkRng } from './rand.js';

export const RHO_BLOOD = 1060;     // kg/m³
export const RHO_AIR = 1.2;        // kg/m³
export const G = 9.81;             // m/s²
const CD = 0.47;                   // drag coefficient of a sphere (moderate Re)

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const V = { add, sub, mul, dot, len, norm, cross };

/** In-plane axes for a surface: `up` is the projection of world-up (or −z for floors), `right` = up × normal. */
export function planeAxes(normal) {
  const n = norm(normal);
  const ref = Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0];
  const up = norm(sub(ref, mul(n, dot(ref, n))));
  const right = cross(up, n);
  return { n, up, right };
}

/** Terminal velocity (m/s) of a blood drop of diameter d (m), drag-only balance. */
export function terminalVelocity(d) {
  const m = RHO_BLOOD * Math.PI * d ** 3 / 6, A = Math.PI * d * d / 4;
  return Math.sqrt((2 * m * G) / (RHO_AIR * CD * A));
}

/**
 * Fly one droplet. p0, v0 vectors; d diameter (m). planes: [{id, point, normal, bounds?(p)→bool}].
 * Returns {hit: {plane, p, v, t}, path: [[x,y,z]…]} or null when it never lands (t > 3 s).
 * drag=false gives the ideal parabola (what the stringing method ignores entirely).
 */
export function fly(p0, v0, d, planes, { drag = true, dt = 0.0005, sample = 0.01 } = {}) {
  const m = RHO_BLOOD * Math.PI * d ** 3 / 6, k = drag ? 0.5 * RHO_AIR * CD * Math.PI * d * d / 4 / m : 0;
  let p = p0.slice(), v = v0.slice(), t = 0, nextS = 0;
  const path = [p.slice()];
  while (t < 3) {
    const sp = len(v);
    const a = [-k * sp * v[0], -G - k * sp * v[1], -k * sp * v[2]];
    const v2 = add(v, mul(a, dt)), p2 = add(p, mul(add(v, v2), dt / 2));
    for (const pl of planes) {
      const s1 = dot(sub(p, pl.point), pl.normal), s2 = dot(sub(p2, pl.point), pl.normal);
      if (s1 > 0 && s2 <= 0) {
        const f = s1 / (s1 - s2), hp = add(p, mul(sub(p2, p), f));
        if (pl.bounds && !pl.bounds(hp)) continue;
        path.push(hp);
        return { hit: { plane: pl, p: hp, v: add(v, mul(sub(v2, v), f)), t: t + dt * f }, path };
      }
    }
    p = p2; v = v2; t += dt;
    if (t >= nextS) { path.push(p.slice()); nextS += sample; }
  }
  return null;
}

/** Stain left by a droplet hitting a plane with velocity v. */
export function stainFrom(hit, d, r) {
  const { n, up, right } = planeAxes(hit.plane.normal);
  const vn = -dot(hit.v, n), speed = len(hit.v);
  const alpha = Math.asin(Math.min(1, Math.max(0, vn / speed)));            // impact angle to the surface
  const vt = sub(hit.v, mul(n, dot(hit.v, n)));                              // tangential component = direction of travel
  const dir2 = [dot(vt, right), dot(vt, up)];                                // in-plane (right, up) components
  const dl = Math.hypot(dir2[0], dir2[1]) || 1;
  const gamma = Math.atan2(dir2[0] / dl, dir2[1] / dl);                      // 0 = travelling straight up, clockwise positive (seen from the room)
  // spread factor grows weakly with the normal impact speed (Weber-number dependence, ~1.5–3×)
  const spread = 1.5 + Math.min(1.5, 0.22 * Math.sqrt(Math.max(0, vn) * 1000 * d));
  const W = d * spread * (r ? r.f(0.95, 1.05) : 1);
  const L = W / Math.max(Math.sin(alpha), 0.05);
  return { plane: hit.plane.id, p: hit.p, u: [dot(sub(hit.p, hit.plane.point), right), dot(sub(hit.p, hit.plane.point), up)], dir: [dir2[0] / dl, dir2[1] / dl], gamma, alpha, W, L, d, speed, axes: { n, up, right } };
}

/**
 * Simulate an impact event. origin: [x,y,z]; aim: unit-ish vector of the main ejection direction;
 * spread: cone half-angle (deg); speeds [min,max] m/s; diam [min,max] m (log-uniform).
 * Returns {stains, flights} (flights keep the true path for the reveal animation).
 */
export function simulateImpact({ origin, aim = [0, 0, -1], spread = 55, count = 60, speeds = [2.5, 7], diam = [0.0006, 0.003], planes, seed = 1, drag = true }) {
  const r = mkRng(seed);
  const a = norm(aim);
  const { up: au, right: ar } = planeAxes(mul(a, -1));
  const stains = [], flights = [];
  let tries = 0;
  while (stains.length < count && tries++ < count * 8) {
    const th = Math.acos(1 - r.next() * (1 - Math.cos(spread * Math.PI / 180))), ph = r.f(0, Math.PI * 2);
    const dir = norm(add(mul(a, Math.cos(th)), add(mul(ar, Math.sin(th) * Math.cos(ph)), mul(au, Math.sin(th) * Math.sin(ph)))));
    const speed = r.f(speeds[0], speeds[1]);
    const d = Math.exp(r.f(Math.log(diam[0]), Math.log(diam[1])));
    const f = fly(origin, mul(dir, speed), d, planes, { drag });
    if (!f) continue;
    const s = stainFrom(f.hit, d, r);
    if (s.alpha < 0.12) continue; // grazing: forms no measurable ellipse
    s.id = stains.length; stains.push(s); flights.push(f.path);
  }
  return { stains, flights };
}

/* ------------------------------------------------------------------ analysis (what the analyst does) */
/** Impact angle from a measured stain. */
export const impactAngle = (W, L) => Math.asin(Math.min(1, W / L));

/**
 * Back-projected "string" of a stain: starts at the stain, runs back against the travel direction,
 * rising out of the surface at α. Returns {a: point, u: unit direction (pointing toward the source)}.
 */
export function stringLine(stain, alphaUsed = stain.alpha) {
  const { n, up, right } = stain.axes;
  const back = norm(add(mul(right, -stain.dir[0]), mul(up, -stain.dir[1])));
  return { a: stain.p, u: norm(add(mul(back, Math.cos(alphaUsed)), mul(n, Math.sin(alphaUsed)))) };
}

/** Point closest (least squares) to a set of 3D lines — the stringing estimate of the area of origin. */
export function closestPoint(lines) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
  for (const { a, u } of lines) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const m = (i === j ? 1 : 0) - u[i] * u[j];
      A[i][j] += m; b[i] += m * a[j];
    }
  }
  return solve3(A, b);
}

/** 2D area of convergence on the surface: least-squares intersection of the directionality lines (in u coords). */
export function convergence2D(stains) {
  const A = [[0, 0], [0, 0]], b = [0, 0];
  for (const s of stains) {
    const u = s.dir, a = s.u;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const m = (i === j ? 1 : 0) - u[i] * u[j]; A[i][j] += m; b[i] += m * a[j]; }
  }
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  if (Math.abs(det) < 1e-9) return null;
  return [(b[0] * A[1][1] - b[1] * A[0][1]) / det, (A[0][0] * b[1] - A[1][0] * b[0]) / det];
}

function solve3(A, b) {
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) return null;
    for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}

/** Is a stain "good" for reconstruction? Well-formed, not too round, not grazing. */
export const goodStain = (s) => s.alpha > 0.2 && s.alpha < 1.15 && s.W > 0.0012;
