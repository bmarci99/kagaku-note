// 3D kit shared by the crime-scene walk-through, the evidence inspector, the spatter lab and the AR export.
// Everything is procedural (no model files): canvas textures, primitive geometry, one renderer setup.
import * as THREE from '../../vendor/three.bundle.js';

export { THREE };

import { rng } from './rand.js';
export { rng };
const hashStr = (s) => { let x = 2166136261; for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };

/* ------------------------------------------------------------------ canvas textures */
const texCache = new Map();
/** Canvas texture, cached by key. draw(ctx, w, h). */
export function canvasTex(key, w, h, draw, { repeat = null, srgb = true, aniso = 4, alpha = false } = {}) {
  const k = `${key}|${repeat || ''}`;
  if (texCache.has(k)) return texCache.get(k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (!alpha) t.userData.mimeType = 'image/jpeg'; // smaller USDZ (AR export)
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  texCache.set(k, t);
  return t;
}

function noise(ctx, w, h, amt, seed = 7, size = 1) {
  const r = rng(seed); const img = ctx.getImageData(0, 0, w, h); const d = img.data;
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
    const n = (r.next() - 0.5) * amt;
    for (let yy = y; yy < Math.min(h, y + size); yy++) for (let xx = x; xx < Math.min(w, x + size); xx++) {
      const i = (yy * w + xx) * 4; d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
  }
  ctx.putImageData(img, 0, 0);
}
const shadeHex = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return `#${c.getHexString()}`; };

export const TEX = {
  parquet: (tone = '#6b4426') => canvasTex(`parquet${tone}`, 512, 512, (g, w, h) => {
    const r = rng(11); const pw = w / 4, ph = h / 16;
    for (let row = 0; row < 16; row++) for (let col = -1; col < 5; col++) {
      const off = (row % 2) * pw / 2;
      g.fillStyle = shadeHex(tone, 0.75 + r.next() * 0.45); g.fillRect(col * pw + off, row * ph, pw, ph);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(col * pw + off, row * ph, pw, ph);
      for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(0,0,0,${0.05 + r.next() * 0.08})`; g.lineWidth = 1; g.beginPath(); const yy = row * ph + r.next() * ph; g.moveTo(col * pw + off, yy); g.bezierCurveTo(col * pw + off + pw / 3, yy + r.f(-3, 3), col * pw + off + pw * 2 / 3, yy + r.f(-3, 3), col * pw + off + pw, yy + r.f(-2, 2)); g.stroke(); }
    }
    noise(g, w, h, 14, 3);
  }, { repeat: [2, 2] }),
  planks: (tone = '#5a3a22') => canvasTex(`planks${tone}`, 512, 512, (g, w, h) => {
    const r = rng(5);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = shadeHex(tone, 0.8 + r.next() * 0.35); g.fillRect(0, i * h / 6, w, h / 6);
      for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(0,0,0,${0.04 + r.next() * 0.1})`; g.beginPath(); const y = i * h / 6 + r.next() * h / 6; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 40 + k) * 2); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * h / 6, w, 2);
      const cut = r.f(0.2, 0.8) * w; g.fillRect(cut, i * h / 6, 2, h / 6);
    }
    noise(g, w, h, 10, 9);
  }, { repeat: [1, 1] }),
  tiles: (a = '#d9d4c7', b = '#24211f') => canvasTex(`tiles${a}${b}`, 256, 256, (g, w, h) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * w / 4, y * h / 4, w / 4, h / 4); }
    g.strokeStyle = 'rgba(120,110,100,.5)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
    noise(g, w, h, 12, 4);
  }, { repeat: [2, 2] }),
  lino: (tone = '#9aa39b') => canvasTex(`lino${tone}`, 256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); noise(g, w, h, 18, 2, 2); }, { repeat: [3, 3] }),
  carpet: (tone = '#5b1a22') => canvasTex(`carpet${tone}`, 256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); noise(g, w, h, 26, 8); }, { repeat: [4, 4] }),
  concrete: (tone = '#77746f') => canvasTex(`concrete${tone}`, 256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); noise(g, w, h, 22, 6, 2); noise(g, w, h, 10, 1); }, { repeat: [3, 3] }),
  wallpaper: (base = '#2f3b33', ink = '#c9a227') => canvasTex(`wallp${base}${ink}`, 256, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.16; g.fillStyle = ink;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
      const cx = x * w / 2 + (y % 2 ? w / 4 : 0) + w / 4, cy = y * h / 4 + h / 8;
      g.beginPath(); g.ellipse(cx, cy, 22, 44, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx, cy - 56, 8, 14, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(cx, cy + 56, 8, 14, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx - 38, cy, 12, 7, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(cx + 38, cy, 12, 7, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 0.08; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h);
    g.globalAlpha = 1; noise(g, w, h, 8, 12);
  }, { repeat: [3, 1] }),
  stripes: (a = '#3b2a2a', b = '#332323') => canvasTex(`stripes${a}${b}`, 128, 128, (g, w, h) => { for (let x = 0; x < 8; x++) { g.fillStyle = x % 2 ? a : b; g.fillRect(x * w / 8, 0, w / 8, h); } noise(g, w, h, 8, 2); }, { repeat: [6, 1] }),
  plaster: (tone = '#d8d2c4') => canvasTex(`plaster${tone}`, 256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); noise(g, w, h, 9, 3, 3); noise(g, w, h, 5, 4); }, { repeat: [2, 2] }),
  grid: () => canvasTex('grid', 512, 512, (g, w, h) => {
    g.fillStyle = '#eceae4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,40,40,.18)'; g.lineWidth = 1; for (let i = 0; i <= 50; i++) { g.beginPath(); g.moveTo(i * w / 50, 0); g.lineTo(i * w / 50, h); g.moveTo(0, i * h / 50); g.lineTo(w, i * h / 50); g.stroke(); }
    g.strokeStyle = 'rgba(40,40,40,.45)'; g.lineWidth = 2; for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(i * w / 5, 0); g.lineTo(i * w / 5, h); g.moveTo(0, i * h / 5); g.lineTo(w, i * h / 5); g.stroke(); }
  }, { repeat: [1, 1] }),
  fabric: (tone = '#6b2430') => canvasTex(`fabric${tone}`, 128, 128, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); g.globalAlpha = 0.1; g.fillStyle = '#000'; for (let i = 0; i < w; i += 3) g.fillRect(i, 0, 1, h); for (let i = 0; i < h; i += 3) g.fillRect(0, i, w, 1); g.globalAlpha = 1; noise(g, w, h, 10, 5); }, { repeat: [3, 3] }),
  leather: (tone = '#4a2a1a') => canvasTex(`leather${tone}`, 128, 128, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); noise(g, w, h, 22, 13, 2); }, { repeat: [2, 2] }),
  books: (seed = 1) => canvasTex(`books${seed}`, 512, 128, (g, w, h) => {
    const r = rng(seed); let x = 0; const cols = ['#5a1620', '#1f3a2e', '#2a2f4a', '#6b4a1a', '#3d2a22', '#4b1a35', '#22313a', '#7a6a4a', '#191919'];
    g.fillStyle = '#120e0c'; g.fillRect(0, 0, w, h);
    while (x < w) { const bw = r.i(10, 26), bh = r.i(78, 124); g.fillStyle = r.pick(cols); g.fillRect(x, h - bh, bw - 1, bh); g.fillStyle = 'rgba(201,162,39,.55)'; g.fillRect(x + 2, h - bh + 10, bw - 5, 2); g.fillRect(x + 2, h - 18, bw - 5, 2); x += bw; }
    noise(g, w, h, 10, seed);
  }),
};

/** Text on a card (labels, letters, notes). lines = array of strings. */
export function textTex(key, lines, { w = 512, h = 512, bg = '#efe6cf', ink = '#1d1a3a', font = 'italic 30px Georgia, serif', pad = 40, lineH = 42, rule = true, stain = 0 } = {}) {
  return canvasTex(`text|${key}`, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); noise(g, w, h, 10, hashStr(key));
    if (rule) { g.strokeStyle = 'rgba(60,80,140,.18)'; for (let y = pad + lineH; y < h - 10; y += lineH) { g.beginPath(); g.moveTo(10, y + 8); g.lineTo(w - 10, y + 8); g.stroke(); } }
    g.fillStyle = ink; g.font = font; g.textBaseline = 'alphabetic';
    lines.forEach((l, i) => g.fillText(l, pad, pad + lineH * (i + 1) - 4, w - pad * 2));
    if (stain) { const r = rng(hashStr(key)); for (let i = 0; i < stain; i++) { g.fillStyle = `rgba(110,10,14,${r.f(0.35, 0.8)})`; g.beginPath(); g.arc(r.f(0, w), r.f(0, h), r.f(2, 9), 0, Math.PI * 2); g.fill(); } }
  });
}

/** Label strip (bottles, vials): big title + small lines. */
export function labelTex(key, title, sub = [], { bg = '#e9e1c8', ink = '#2a1b14', accent = '#7a1020' } = {}) {
  return canvasTex(`label|${key}`, 512, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); noise(g, w, h, 12, hashStr(key));
    g.fillStyle = accent; g.fillRect(0, 18, w, 8); g.fillRect(0, h - 26, w, 8);
    g.fillStyle = ink; g.textAlign = 'center'; g.font = 'bold 54px Georgia, serif'; g.fillText(title, w / 2, 110, w - 40);
    g.font = '28px Georgia, serif'; sub.forEach((s, i) => g.fillText(s, w / 2, 160 + i * 34, w - 40));
  });
}

/* ------------------------------------------------------------------ materials */
const matCache = new Map();
const cached = (k, make) => { if (!matCache.has(k)) matCache.set(k, make()); return matCache.get(k); };
const std = (o) => new THREE.MeshStandardMaterial(o);
export const MAT = {
  wood: (tone = '#4a2c18', rough = 0.55) => cached(`wood${tone}${rough}`, () => std({ color: '#fff', map: TEX.planks(tone), roughness: rough, metalness: 0 })),
  paint: (color, rough = 0.7) => cached(`paint${color}${rough}`, () => std({ color, roughness: rough, metalness: 0 })),
  metal: (color = '#b8b8b8', rough = 0.28) => cached(`metal${color}${rough}`, () => std({ color, roughness: rough, metalness: 1 })),
  brass: () => MAT.metal('#c9a24a', 0.3),
  steel: () => MAT.metal('#c4c8cc', 0.22),
  gun: () => MAT.metal('#2b2d31', 0.38),
  gold: () => MAT.metal('#e0b44c', 0.2),
  glass: (tint = '#cfe3ea', op = 0.22) => cached(`glass${tint}${op}`, () => std({ color: tint, roughness: 0.04, metalness: 0, transparent: true, opacity: op, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide })),
  liquid: (color, op = 0.85) => cached(`liq${color}${op}`, () => std({ color, roughness: 0.08, metalness: 0, transparent: true, opacity: op })),
  fabric: (tone) => cached(`fab${tone}`, () => std({ color: '#fff', map: TEX.fabric(tone), roughness: 0.92, metalness: 0 })),
  leather: (tone = '#3c2214') => cached(`lea${tone}`, () => std({ color: '#fff', map: TEX.leather(tone), roughness: 0.6, metalness: 0 })),
  ceramic: (color = '#f1ece2') => cached(`cer${color}`, () => std({ color, roughness: 0.18, metalness: 0 })),
  plastic: (color = '#222') => cached(`pla${color}`, () => std({ color, roughness: 0.45, metalness: 0 })),
  paper: (color = '#efe6cf') => cached(`pap${color}`, () => std({ color, roughness: 0.95, metalness: 0, side: THREE.DoubleSide })),
  blood: () => cached('blood', () => std({ color: '#4a0408', roughness: 0.22, metalness: 0 })),
  wax: (color = '#efe7d2') => cached(`wax${color}`, () => std({ color, roughness: 0.6, metalness: 0 })),
  glow: (color, intensity = 2) => cached(`glow${color}${intensity}`, () => std({ color: '#000', emissive: color, emissiveIntensity: intensity })),
  marble: () => cached('marble', () => std({ color: '#fff', map: canvasTex('marble', 256, 256, (g, w, h) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h); const r = rng(3); g.strokeStyle = 'rgba(90,90,100,.25)'; for (let i = 0; i < 14; i++) { g.lineWidth = r.f(0.5, 2.5); g.beginPath(); let x = r.f(0, w), y = 0; g.moveTo(x, y); while (y < h) { x += r.f(-14, 14); y += r.f(8, 20); g.lineTo(x, y); } g.stroke(); } noise(g, w, h, 6, 2); }), roughness: 0.15 })),
};

/* ------------------------------------------------------------------ geometry helpers */
/** Add a mesh to a parent. geo: geometry; at: [x,y,z]; rot: [x,y,z] radians. */
export function put(parent, geo, mat, at = [0, 0, 0], rot = null, { cast = true, receive = true, name } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(at[0], at[1], at[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = cast; m.receiveShadow = receive;
  if (name) m.name = name;
  parent.add(m);
  return m;
}
export const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cyl: (rt, rb, h, seg = 24) => new THREE.CylinderGeometry(rt, rb, h, seg),
  sph: (r, ws = 24, hs = 16) => new THREE.SphereGeometry(r, ws, hs),
  lathe: (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg),
  torus: (r, t, rs = 12, ts = 32, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc),
  plane: (w, h) => new THREE.PlaneGeometry(w, h),
  /** Extruded 2D outline (points in x/y), depth along z, optionally bevelled. */
  extrude: (pts, depth, bevel = 0) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 12 }); },
  rbox: (w, h, d, r = 0.01) => new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)),
  tube: (pts, r, seg = 32, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, 8, closed),
};

/** Flat ribbon along a polyline on the XZ plane (tape outlines, chalk lines). */
export function ribbon(points, width, y = 0.002, closed = true) {
  const pos = [], idx = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[i], a = points[(i - 1 + n) % n], b = points[(i + 1) % n];
    const prev = closed || i > 0 ? a : p, next = closed || i < n - 1 ? b : p;
    let dx = next[0] - prev[0], dz = next[1] - prev[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    pos.push(p[0] - dz * width / 2, y, p[1] + dx * width / 2, p[0] + dz * width / 2, y, p[1] - dx * width / 2);
  }
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ stage (renderer + loop) */
export function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

/**
 * A canvas + renderer + scene + camera that fills `host`, renders every frame while attached and visible.
 * opts: {bg, fov, near, far, exposure, shadows, env (0..1 environment light), alpha}
 */
export class Stage {
  constructor(host, { bg = '#07060a', fov = 50, near = 0.01, far = 200, exposure = 1, shadows = true, env = 0.35, alpha = false } = {}) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = exposure;
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'stage-canvas';
    host.append(this.canvas);
    this.scene = new THREE.Scene();
    if (!alpha) this.scene.background = new THREE.Color(bg);
    if (env > 0) {
      const pm = new THREE.PMREMGenerator(this.renderer);
      this.envTex = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.envTex; this.scene.environmentIntensity = env;
      pm.dispose();
    }
    this.camera = new THREE.PerspectiveCamera(fov, 1, near, far);
    this.clock = new THREE.Timer(); this.clock.connect?.(document);
    this.tickers = new Set();
    this.alive = true;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    const loop = () => {
      if (!this.alive) return;
      this.raf = requestAnimationFrame(loop);
      if (document.hidden || this.paused) return;
      this.clock.update(); const dt = Math.min(this.clock.getDelta(), 0.1), t = this.clock.getElapsed();
      for (const f of this.tickers) f(dt, t);
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(loop);
  }
  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = '100%'; this.canvas.style.height = '100%';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.w = w; this.h = h;
  }
  tick(f) { this.tickers.add(f); return () => this.tickers.delete(f); }
  /** Screen position (CSS px in host) of a world point; null when behind the camera. */
  project(v) {
    const p = v.clone().project(this.camera);
    if (p.z > 1) return null;
    return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, z: p.z };
  }
  /** Raycast from a pointer event to objects. */
  pick(ev, objects, recursive = true) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, this.camera);
    return rc.intersectObjects(objects, recursive);
  }
  dispose() {
    this.alive = false; cancelAnimationFrame(this.raf); this.ro.disconnect();
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.envTex?.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss?.();
    this.canvas.remove();
  }
}

/** Soft ground disc that only shows shadows (for the inspector). */
export function shadowCatcher(r = 1, opacity = 0.45) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.ShadowMaterial({ opacity }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

/** Make a soft round sprite texture (glows, dust). */
export const glowTex = () => canvasTex('glow', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { alpha: true });

export { hashStr };
