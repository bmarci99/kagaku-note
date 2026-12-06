// Bloodstain meshes: spatter ellipses (one merged mesh per surface), pools, drip trails, smears and
// luminol-only traces (shoe prints, wipes) that glow only under the luminol view.
import { THREE, canvasTex, rng } from './kit.js';

/** Elliptical stain with a tail, travel direction = texture +y (tail at the top). */
const dropTex = () => canvasTex('drop', 64, 192, (g, w, h) => {
  // body: ellipse in the lower part, tail tapering up
  const cy = h * 0.3, rx = w * 0.46, ry = h * 0.29;
  const gr = g.createRadialGradient(w / 2, cy, 2, w / 2, cy, rx * 1.1);
  gr.addColorStop(0, 'rgba(70,4,8,1)'); gr.addColorStop(0.75, 'rgba(92,6,12,1)'); gr.addColorStop(1, 'rgba(50,2,6,1)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(w / 2, h - cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(w / 2 - rx * 0.55, h - cy - ry * 0.6); g.quadraticCurveTo(w / 2, h * 0.08, w / 2 + rx * 0.55, h - cy - ry * 0.6); g.fill();
  g.beginPath(); g.arc(w / 2, h * 0.08, w * 0.07, 0, Math.PI * 2); g.fill();
}, { srgb: true, aniso: 8, alpha: true });

const blobTex = (seed) => canvasTex(`blob${seed}`, 256, 256, (g, w, h) => {
  const r = rng(seed); g.fillStyle = 'rgba(58,3,7,1)';
  g.beginPath(); const n = 18;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rad = w * (0.3 + r.f(0, 0.14)); const x = w / 2 + Math.cos(a) * rad, y = h / 2 + Math.sin(a) * rad; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.closePath(); g.fill();
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w / 2 + r.f(-0.42, 0.42) * w, h / 2 + r.f(-0.42, 0.42) * h, r.f(3, 10), 0, Math.PI * 2); g.fill(); }
  const gl = g.createRadialGradient(w * 0.42, h * 0.4, 2, w * 0.42, h * 0.4, w * 0.25); gl.addColorStop(0, 'rgba(160,40,40,.35)'); gl.addColorStop(1, 'rgba(160,40,40,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);
}, { alpha: true });
const roundTex = () => canvasTex('round', 64, 64, (g, w, h) => { g.fillStyle = 'rgba(70,4,8,1)'; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, rr = w * (0.4 + (i % 2 ? 0.06 : 0)); g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.fill(); }, { alpha: true });
const shoeTex = () => canvasTex('shoeprint', 64, 160, (g, w, h) => {
  g.fillStyle = '#fff';
  g.beginPath(); g.ellipse(w / 2, h * 0.3, w * 0.4, h * 0.27, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(w / 2, h * 0.8, w * 0.3, h * 0.16, 0, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3;
  for (let y = 10; y < h; y += 9) { g.beginPath(); g.moveTo(4, y); for (let x = 4; x < w; x += 8) g.lineTo(x, y + ((x / 8) % 2 ? 4 : -4)); g.stroke(); }
}, { alpha: true });
const wipeTex = () => canvasTex('wipe', 256, 64, (g, w, h) => { const r = rng(3); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${r.f(0.2, 0.8)})`; g.lineWidth = r.f(1, 4); g.beginPath(); const y = r.f(8, h - 8); g.moveTo(r.f(0, 30), y); g.bezierCurveTo(w * 0.3, y + r.f(-6, 6), w * 0.6, y + r.f(-6, 6), w - r.f(0, 40), y + r.f(-4, 4)); g.stroke(); } }, { alpha: true });

const glowBlobTex = () => canvasTex('lumblob', 256, 256, (g, w, h) => { const r = rng(21); for (let i = 0; i < 26; i++) { const x = w / 2 + r.f(-0.3, 0.3) * w, y = h / 2 + r.f(-0.3, 0.3) * h, rad = r.f(12, 46); const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = r.f(2, 6); g.beginPath(); const y = r.f(0.25, 0.75) * h; g.moveTo(w * 0.2, y); g.bezierCurveTo(w * 0.4, y + r.f(-20, 20), w * 0.6, y + r.f(-20, 20), w * 0.8, y + r.f(-10, 10)); g.stroke(); } }, { alpha: true });

/** Quads lying in a plane: items [{c: Vector3, ax: Vector3 (unit, along length), n: Vector3, w, l}] → one mesh. */
function quads(items, mat, lift = 0.0015) {
  const pos = [], uv = [], idx = [];
  items.forEach((q, i) => {
    const side = new THREE.Vector3().crossVectors(q.ax, q.n).normalize();
    const c = q.c.clone().addScaledVector(q.n, lift + (i % 7) * 0.00008);
    const hw = q.w / 2, hl = q.l / 2;
    const corners = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]];
    for (const [sx, sl] of corners) { const p = c.clone().addScaledVector(side, sx).addScaledVector(q.ax, sl); pos.push(p.x, p.y, p.z); }
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 3;
  return m;
}
const stainMat = (map, opts = {}) => new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.25, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...opts });

/**
 * Spatter stains from spatter-sim (each has p, axes, dir, W, L). `scale` enlarges them for visibility
 * on a phone (1 = true size). Returns one mesh.
 */
export function spatterMesh(stains, { scale = 1 } = {}) {
  const items = stains.map((s) => {
    const { n, up, right } = s.axes;
    const ax = new THREE.Vector3(...right).multiplyScalar(s.dir[0]).add(new THREE.Vector3(...up).multiplyScalar(s.dir[1])).normalize();
    const W = s.W * scale, L = s.L * scale;
    // quad spans the ellipse (lower 60 % of the texture) plus the tail
    // ellipse centre sits at v = 0.3 of the quad, so the quad centre is 0.2·l ahead of the stain point
    const l = L / 0.58, c = new THREE.Vector3(...s.p).addScaledVector(ax, 0.2 * l);
    return { c, ax, n: new THREE.Vector3(...n), w: W / 0.92, l };
  });
  const m = quads(items, stainMat(dropTex()));
  m.name = 'spatter';
  return m;
}

/** Pool (irregular) on the floor at [x,z] with radius r (m). */
export function poolMesh(x, z, r = 0.3, seed = 1, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), stainMat(blobTex(seed), { roughness: 0.08 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = seed; m.position.set(x, y + 0.003, z); m.receiveShadow = true; m.renderOrder = 3;
  return m;
}

/** Passive drips along a polyline on the floor (round stains, every ~gap metres). */
export function dripTrail(path, { gap = 0.18, size = 0.018, seed = 2, y = 0 } = {}) {
  const r = rng(seed), items = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = 0; t < L; t += gap * r.f(0.6, 1.4)) {
      const f = t / L, s = size * r.f(0.7, 1.3);
      items.push({ c: new THREE.Vector3(a[0] + (b[0] - a[0]) * f + r.f(-0.02, 0.02), y, a[1] + (b[1] - a[1]) * f + r.f(-0.02, 0.02)), ax: new THREE.Vector3(1, 0, 0), n: new THREE.Vector3(0, 1, 0), w: s, l: s });
    }
  }
  return quads(items, stainMat(roundTex()));
}

/** A smear/swipe on a wall or floor: centre c, along ax, normal n, size w×l. */
export function smearMesh(c, ax, n, w, l, glow = false) {
  return quads([{ c, ax, n, w: l, l: w }], glow ? luminolMat(wipeTex()) : stainMat(wipeTex(), { color: '#5a0a10' }));
}

const luminolMat = (map) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color('#5fb0ff').multiplyScalar(2.2), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

/** Luminol-only shoe-print trail between floor points (alternating left/right). */
export function luminolPrints(path, { stride = 0.36, size = 0.3, y = 0 } = {}) {
  const items = []; let k = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ax = new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize(), side = new THREE.Vector3(-ax.z, 0, ax.x);
    for (let t = 0.1; t < L; t += stride, k++) {
      const c = new THREE.Vector3(a[0] + ax.x * t, y, a[1] + ax.z * t).addScaledVector(side, (k % 2 ? 1 : -1) * 0.09);
      items.push({ c, ax, n: new THREE.Vector3(0, 1, 0), w: size * 0.38, l: size });
    }
  }
  return quads(items, luminolMat(shoeTex()), 0.004);
}

/** Luminol glow for a region where blood was cleaned up: floor disc / wall patch. */
export function luminolPatch(c, n, r = 0.4) {
  const nn = new THREE.Vector3(...n); const ax = Math.abs(nn.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  return quads([{ c: new THREE.Vector3(...c), ax, n: nn, w: r * 2, l: r * 2 }], luminolMat(glowBlobTex()), 0.005);
}
