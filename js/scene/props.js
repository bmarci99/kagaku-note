// Procedural prop library: furniture for crime scenes and small evidence objects for the inspector.
// Every prop is real-scale (metres), stands on y = 0, centred on x/z, front facing +z.
// Each returns a THREE.Group; group.userData.anchors = {name: [x,y,z]} (hotspot attachment points).
// The catalogue (types, params, anchors) is documented in docs/SCENE3D_SPEC.md — keep them in sync.
import { THREE, MAT, TEX, G, put, textTex, labelTex, canvasTex, rng, hashStr } from './kit.js';

const PI = Math.PI;
const deg = (d) => (d * PI) / 180;
function group(anchors = {}, size = null) { const g = new THREE.Group(); g.userData.anchors = anchors; if (size) g.userData.size = size; return g; }

const globeTex = () => canvasTex('globe', 512, 256, (c, W, H) => {
  c.fillStyle = '#5d6f6a'; c.fillRect(0, 0, W, H);
  const r = rng(77); c.fillStyle = '#b89a62';
  for (let i = 0; i < 22; i++) { c.beginPath(); const x = r.f(0, W), y = r.f(H * 0.15, H * 0.85); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2; const rr = r.f(14, 46); c.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); } c.fill(); }
  c.strokeStyle = 'rgba(40,30,20,.35)'; c.lineWidth = 1; for (let x = 0; x < W; x += W / 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += H / 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
});
const pageTex = (key) => canvasTex(`page${key}`, 256, 384, (c, W, H) => {
  c.fillStyle = '#efe6cf'; c.fillRect(0, 0, W, H);
  const r = rng(hashStr(String(key))); c.fillStyle = 'rgba(40,30,25,.55)';
  for (let y = 30; y < H - 20; y += 12) { let x = 22; while (x < W - 24) { const l = r.f(8, 34); if (x + l > W - 22) break; c.fillRect(x, y, l, 3); x += l + 6; } }
});

/* ================================================================== furniture */
const F = {
  desk({ w = 1.4, d = 0.7, h = 0.76, tone = '#3a2416' } = {}) {
    const g = group({ top: [0, h, 0], drawer: [w / 2 - 0.25, h - 0.12, d / 2], 'top-left': [-w / 3, h, 0], 'top-right': [w / 3, h, 0] });
    const wood = MAT.wood(tone, 0.45);
    put(g, G.box(w, 0.04, d), wood, [0, h - 0.02, 0]);
    put(g, G.box(0.5, h - 0.04, d - 0.04), wood, [w / 2 - 0.27, (h - 0.04) / 2, 0]);
    put(g, G.box(0.04, h - 0.04, d - 0.04), wood, [-w / 2 + 0.04, (h - 0.04) / 2, 0]);
    put(g, G.box(w - 0.1, 0.4, 0.02), wood, [0, h - 0.24, -d / 2 + 0.03]);
    const inner = MAT.wood('#7a5634', 0.7);
    for (let i = 0; i < 3; i++) {
      // a real drawer: front + knob + open box behind it (seen when pulled out)
      const dr = new THREE.Group(); dr.name = `drawer-${i}`; dr.position.set(w / 2 - 0.27, 0.12 + i * 0.22, d / 2 - 0.01);
      put(dr, G.box(0.46, 0.2, 0.02), MAT.wood(tone, 0.35), [0, 0, 0]); put(dr, G.sph(0.012), MAT.brass(), [0, 0, 0.02]);
      put(dr, G.box(0.42, 0.012, d - 0.12), inner, [0, -0.08, -(d - 0.12) / 2 - 0.01], null, { cast: false });
      for (const sx of [-1, 1]) put(dr, G.box(0.012, 0.14, d - 0.12), inner, [sx * 0.204, -0.02, -(d - 0.12) / 2 - 0.01], null, { cast: false });
      put(dr, G.box(0.42, 0.14, 0.012), inner, [0, -0.02, -(d - 0.12) - 0.01], null, { cast: false });
      dr.userData.act = { kind: 'slide', dir: [0, 0, 0.32], label: 'drawer' };
      g.add(dr);
    }
    return g;
  },
  table({ w = 1.6, d = 0.9, h = 0.75, tone = '#4a2c18', round = false } = {}) {
    const g = group({ top: [0, h, 0], 'top-left': [-w / 3, h, 0], 'top-right': [w / 3, h, 0] });
    const wood = MAT.wood(tone, 0.4);
    if (round) { put(g, G.cyl(w / 2, w / 2, 0.04, 48), wood, [0, h - 0.02, 0]); put(g, G.cyl(0.05, 0.07, h - 0.04), wood, [0, (h - 0.04) / 2, 0]); put(g, G.cyl(0.3, 0.34, 0.04), wood, [0, 0.02, 0]); return g; }
    put(g, G.box(w, 0.045, d), wood, [0, h - 0.0225, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, G.box(0.06, h - 0.045, 0.06), wood, [sx * (w / 2 - 0.08), (h - 0.045) / 2, sz * (d / 2 - 0.08)]);
    put(g, G.box(w - 0.16, 0.08, 0.02), wood, [0, h - 0.085, d / 2 - 0.08]); put(g, G.box(w - 0.16, 0.08, 0.02), wood, [0, h - 0.085, -d / 2 + 0.08]);
    return g;
  },
  'side-table'({ h = 0.6, tone = '#3a2416' } = {}) { const g = F.table({ w: 0.5, d: 0.5, h, tone, round: true }); return g; },
  chair({ tone = '#3a2416', seat = '#5b1a22', fallen = false } = {}) {
    const g = group({ seat: [0, 0.46, 0] });
    const wood = MAT.wood(tone, 0.45);
    put(g, G.box(0.46, 0.05, 0.46), MAT.fabric(seat), [0, 0.45, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, G.box(0.04, 0.43, 0.04), wood, [sx * 0.2, 0.215, sz * 0.2]);
    for (const sx of [-1, 1]) put(g, G.box(0.04, 0.5, 0.04), wood, [sx * 0.2, 0.72, -0.2]);
    put(g, G.box(0.44, 0.12, 0.03), wood, [0, 0.9, -0.2]); put(g, G.box(0.44, 0.06, 0.03), wood, [0, 0.66, -0.2]);
    if (fallen) { const inner = new THREE.Group(); inner.add(...g.children); inner.rotation.x = -PI / 2; inner.position.set(0, 0.23, 0.2); g.add(inner); }
    g.userData.act = { kind: 'drag', label: 'chair' };
    return g;
  },
  armchair({ tone = '#5b1a22' } = {}) {
    const g = group({ seat: [0, 0.45, 0.05] });
    const f = MAT.fabric(tone);
    put(g, G.rbox(0.82, 0.42, 0.82, 0.05), f, [0, 0.25, 0]);
    put(g, G.rbox(0.82, 0.62, 0.18, 0.06), f, [0, 0.66, -0.32]);
    for (const sx of [-1, 1]) put(g, G.rbox(0.16, 0.26, 0.8, 0.05), f, [sx * 0.33, 0.58, 0]);
    put(g, G.rbox(0.56, 0.12, 0.6, 0.05), MAT.fabric(tone), [0, 0.5, 0.06]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, G.cyl(0.02, 0.015, 0.05), MAT.wood('#2a170d'), [sx * 0.36, 0.025, sz * 0.36]);
    return g;
  },
  sofa({ w = 2.0, tone = '#2e3b33' } = {}) {
    const g = group({ seat: [0, 0.46, 0.05], 'seat-left': [-w / 4, 0.46, 0.05], 'seat-right': [w / 4, 0.46, 0.05] });
    const f = MAT.fabric(tone);
    put(g, G.rbox(w, 0.4, 0.9, 0.05), f, [0, 0.24, 0]);
    put(g, G.rbox(w, 0.5, 0.2, 0.06), f, [0, 0.68, -0.35]);
    for (const sx of [-1, 1]) put(g, G.rbox(0.18, 0.22, 0.9, 0.05), f, [sx * (w / 2 - 0.09), 0.55, 0]);
    for (const sx of [-1, 1]) put(g, G.rbox(w / 2 - 0.2, 0.12, 0.66, 0.05), f, [sx * (w / 4 - 0.05), 0.5, 0.06]);
    return g;
  },
  bed({ w = 1.6, l = 2.1, tone = '#3a2416', sheet = '#d9d2c3', blanket = '#5b1a22', unmade = true } = {}) {
    const g = group({ pillow: [0, 0.62, -l / 2 + 0.3], mattress: [0, 0.58, 0], 'side-left': [-w / 2, 0.55, 0], 'side-right': [w / 2, 0.55, 0] });
    const wood = MAT.wood(tone, 0.45);
    put(g, G.box(w + 0.06, 0.3, l + 0.04), wood, [0, 0.2, 0]);
    put(g, G.box(w + 0.06, 1.0, 0.06), wood, [0, 0.5, -l / 2 - 0.03]);
    put(g, G.rbox(w, 0.22, l, 0.04), MAT.paint(sheet, 0.9), [0, 0.46, 0]);
    for (const sx of [-1, 1]) put(g, G.rbox(w / 2 - 0.1, 0.12, 0.38, 0.05), MAT.paint('#ece6d8', 0.9), [sx * w / 4, 0.62, -l / 2 + 0.28]);
    const bl = put(g, G.rbox(w + 0.04, 0.06, l * 0.6, 0.03), MAT.fabric(blanket), [unmade ? 0.12 : 0, 0.6, l * 0.18]);
    if (unmade) bl.rotation.y = 0.12;
    return g;
  },
  bookshelf({ w = 1.0, h = 2.0, d = 0.32, tone = '#2a170d', seed = 1 } = {}) {
    const g = group({ 'shelf-1': [0, 0.42, d / 4], 'shelf-2': [0, 0.84, d / 4], 'shelf-3': [0, 1.26, d / 4], 'shelf-4': [0, 1.68, d / 4], top: [0, h, 0] });
    const wood = MAT.wood(tone, 0.5);
    put(g, G.box(w, h, 0.02), wood, [0, h / 2, -d / 2 + 0.01]);
    for (const sx of [-1, 1]) put(g, G.box(0.03, h, d), wood, [sx * (w / 2 - 0.015), h / 2, 0]);
    for (let i = 0; i <= 4; i++) put(g, G.box(w, 0.03, d), wood, [0, 0.03 + i * 0.42 + (i === 4 ? h - 1.73 : 0), 0]);
    for (let i = 0; i < 4; i++) {
      const bm = new THREE.MeshStandardMaterial({ map: TEX.books(seed * 10 + i), roughness: 0.8 });
      const bh = 0.32; put(g, G.box(w - 0.08, bh, d - 0.08), bm, [0, 0.045 + i * 0.42 + bh / 2, 0.02]);
    }
    return g;
  },
  sideboard({ w = 1.4, h = 0.9, d = 0.45, tone = '#2a170d' } = {}) {
    const g = group({ top: [0, h, 0], 'top-left': [-w / 3, h, 0], 'top-right': [w / 3, h, 0] });
    put(g, G.box(w, h - 0.1, d), MAT.wood(tone, 0.4), [0, h / 2 + 0.05, 0]);
    put(g, G.box(w + 0.04, 0.03, d + 0.04), MAT.wood(tone, 0.3), [0, h - 0.015, 0]);
    const dw = w / 3 - 0.03;
    put(g, G.box(w - 0.06, h - 0.24, 0.01), MAT.paint('#120c08', 0.9), [0, h / 2 + 0.05, d / 2 - 0.004], null, { cast: false }); // dark interior behind the doors
    for (let i = 0; i < 3; i++) {
      const hinge = new THREE.Group(); hinge.name = `door-${i}`; hinge.position.set((-1 + i) * w / 3 - dw / 2, h / 2 + 0.05, d / 2 + 0.005);
      put(hinge, G.box(dw, h - 0.2, 0.01), MAT.wood(tone, 0.35), [dw / 2, 0, 0]); put(hinge, G.sph(0.012), MAT.brass(), [dw / 2 + 0.12, 0.05, 0.015]);
      hinge.userData.act = { kind: 'hinge', axis: 'y', angle: -1.9, label: 'cupboard door' };
      g.add(hinge);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, G.cyl(0.02, 0.015, 0.1), MAT.wood(tone), [sx * (w / 2 - 0.05), 0.05, sz * (d / 2 - 0.05)]);
    return g;
  },
  'floor-lamp'({ h = 1.6, on = true, shade = '#b98a4a' } = {}) {
    const g = group({ shade: [0, h - 0.1, 0] });
    put(g, G.cyl(0.16, 0.18, 0.03), MAT.brass(), [0, 0.015, 0]);
    put(g, G.cyl(0.012, 0.012, h - 0.2), MAT.brass(), [0, (h - 0.2) / 2, 0]);
    put(g, G.cyl(0.14, 0.24, 0.26, 32), on ? new THREE.MeshStandardMaterial({ color: shade, emissive: shade, emissiveIntensity: 0.9, side: THREE.DoubleSide, roughness: 0.9 }) : MAT.paint(shade), [0, h - 0.12, 0], null, { cast: false });
    if (on) g.userData.light = { pos: [0, h - 0.2, 0], color: '#ffb25e', intensity: 3.2, distance: 6 };
    g.userData.act = { kind: 'light', on, label: 'lamp' };
    return g;
  },
  'desk-lamp'({ on = true, color = '#1f3a2e' } = {}) {
    const g = group({ shade: [0, 0.4, 0.05] });
    put(g, G.cyl(0.08, 0.09, 0.02), MAT.brass(), [0, 0.01, 0]);
    put(g, G.cyl(0.008, 0.008, 0.36), MAT.brass(), [0, 0.19, 0]);
    put(g, G.cyl(0.03, 0.03, 0.26, 24, 1).rotateZ(PI / 2), on ? new THREE.MeshStandardMaterial({ color, emissive: '#ffcc80', emissiveIntensity: 0.3, roughness: 0.3, metalness: 0.4 }) : MAT.paint(color, 0.3), [0, 0.4, 0.05]);
    put(g, G.box(0.28, 0.06, 0.12), MAT.paint(color, 0.25), [0, 0.42, 0.05]);
    if (on) g.userData.light = { pos: [0, 0.36, 0.08], color: '#ffd8a0', intensity: 1.6, distance: 2.5 };
    g.userData.act = { kind: 'light', on, label: 'lamp' };
    return g;
  },
  rug({ w = 2.4, d = 1.6, tone = '#5b1a22' } = {}) {
    const g = group({ centre: [0, 0.01, 0] });
    const tex = canvasTex(`rug${tone}`, 256, 256, (c, W, H) => { c.fillStyle = tone; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(201,162,39,.55)'; c.lineWidth = 8; c.strokeRect(18, 18, W - 36, H - 36); c.lineWidth = 3; c.strokeRect(34, 34, W - 68, H - 68); c.fillStyle = 'rgba(201,162,39,.25)'; c.beginPath(); c.ellipse(W / 2, H / 2, 50, 70, 0, 0, PI * 2); c.fill(); });
    const m = put(g, G.plane(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }), [0, 0.004, 0], [-PI / 2, 0, 0], { cast: false });
    m.renderOrder = 1;
    return g;
  },
  fireplace({ w = 1.5, h = 1.15, tone = '#e0dcd2', lit = false } = {}) {
    const g = group({ mantel: [0, h + 0.02, 0.05], hearth: [0, 0.06, 0.35], 'mantel-left': [-w / 3, h + 0.02, 0.05], 'mantel-right': [w / 3, h + 0.02, 0.05] });
    const m = MAT.marble();
    put(g, G.box(w, 0.06, 0.3), m, [0, h, 0.02]);
    for (const sx of [-1, 1]) put(g, G.box(0.25, h - 0.03, 0.22), m, [sx * (w / 2 - 0.125), (h - 0.03) / 2, 0]);
    put(g, G.box(w - 0.5, 0.25, 0.22), m, [0, h - 0.16, 0]);
    put(g, G.box(w - 0.5, h - 0.28, 0.1), MAT.paint('#0c0a09', 1), [0, (h - 0.28) / 2, -0.05]);
    put(g, G.box(w + 0.2, 0.05, 0.5), MAT.paint('#2b2826', 0.8), [0, 0.025, 0.15]);
    if (lit) { put(g, G.sph(0.12, 12, 8), MAT.glow('#ff7a2a', 3), [0, 0.15, 0], null, { cast: false }); g.userData.light = { pos: [0, 0.3, 0.2], color: '#ff8a3a', intensity: 2.5, distance: 5 }; }
    return g;
  },
  piano({ tone = '#0d0b0a' } = {}) {
    const g = group({ top: [0, 1.25, -0.1], keys: [0, 0.74, 0.22] });
    const lac = MAT.paint(tone, 0.12);
    put(g, G.box(1.5, 1.25, 0.45), lac, [0, 0.625, -0.1]);
    put(g, G.box(1.5, 0.05, 0.25), lac, [0, 0.7, 0.2]);
    put(g, G.box(1.36, 0.02, 0.15), MAT.ceramic('#f5f1e6'), [0, 0.735, 0.2]);
    for (let i = 0; i < 36; i++) if (i % 7 !== 2 && i % 7 !== 6) put(g, G.box(0.012, 0.015, 0.08), lac, [-0.66 + i * 0.038 + 0.019, 0.75, 0.17], null, { cast: false });
    for (const sx of [-1, 1]) put(g, G.box(0.06, 0.7, 0.06), lac, [sx * 0.7, 0.35, 0.29]);
    return g;
  },
  'grandfather-clock'({ time = '11:40', tone = '#3a2416' } = {}) {
    const g = group({ face: [0, 1.75, 0.13], pendulum: [0, 0.9, 0.13] });
    const wood = MAT.wood(tone, 0.35);
    put(g, G.box(0.5, 0.35, 0.3), wood, [0, 0.175, 0]); put(g, G.box(0.38, 1.1, 0.24), wood, [0, 0.9, 0]); put(g, G.box(0.5, 0.55, 0.3), wood, [0, 1.73, 0]); put(g, G.box(0.54, 0.08, 0.32), wood, [0, 2.04, 0]);
    g.add(clockFace(0.18, time, [0, 1.75, 0.151]));
    put(g, G.cyl(0.06, 0.06, 0.01).rotateX(PI / 2), MAT.brass(), [0, 0.7, 0.125]); put(g, G.box(0.01, 0.4, 0.005), MAT.brass(), [0, 0.95, 0.125]);
    return g;
  },
  plant({ h = 1.1 } = {}) {
    const g = group({ pot: [0, 0.3, 0] });
    put(g, G.lathe([[0, 0], [0.14, 0], [0.18, 0.32], [0.19, 0.33], [0, 0.33]]), MAT.ceramic('#6b2d20'), [0, 0, 0]);
    const leaf = MAT.paint('#1f3a22', 0.6); const r = rng(3);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, t = r.f(0.5, 1); const m = put(g, G.sph(0.09, 10, 8).scale(0.6, 0.15, 2), leaf, [Math.cos(a) * 0.12, 0.33 + (h - 0.4) * t, Math.sin(a) * 0.12]); m.rotation.set(r.f(-0.6, 0.6), -a + PI / 2, 0); }
    put(g, G.cyl(0.01, 0.015, h - 0.35), MAT.paint('#2a2a14'), [0, 0.33 + (h - 0.35) / 2, 0]);
    return g;
  },
  painting({ w = 0.9, h = 0.7, hue = '#2a3a4a', y = 1.55 } = {}) {
    const g = group({ centre: [0, y, 0.03] });
    put(g, G.box(w + 0.1, h + 0.1, 0.04), MAT.gold(), [0, y, 0.02]);
    const tex = canvasTex(`paint${hue}${w}`, 256, 200, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, hue); gr.addColorStop(1, '#0d0b0a'); c.fillStyle = gr; c.fillRect(0, 0, W, H); const r = rng(hashStr(hue)); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${r.i(80, 220)},${r.i(60, 160)},${r.i(40, 120)},.18)`; c.beginPath(); c.arc(r.f(0, W), r.f(H * 0.3, H), r.f(6, 30), 0, PI * 2); c.fill(); } c.fillStyle = 'rgba(230,210,170,.5)'; c.beginPath(); c.arc(W * 0.7, H * 0.28, 16, 0, PI * 2); c.fill(); });
    const hinge = new THREE.Group(); hinge.name = 'painting'; hinge.position.set(-(w + 0.1) / 2, y, 0);
    for (const c of [...g.children]) { c.position.x += (w + 0.1) / 2; c.position.y -= y; hinge.add(c); }
    put(hinge, G.plane(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), [(w + 0.1) / 2, 0, 0.041], null, { cast: false });
    hinge.userData.act = { kind: 'hinge', axis: 'y', angle: -1.0, label: 'painting' };
    g.add(hinge);
    return g;
  },
  mirror({ w = 0.6, h = 0.9, y = 1.5 } = {}) {
    const g = group({ centre: [0, y, 0.03] });
    put(g, G.box(w + 0.08, h + 0.08, 0.03), MAT.gold(), [0, y, 0.015]);
    put(g, G.plane(w, h), MAT.metal('#d8dde2', 0.02), [0, y, 0.031], null, { cast: false });
    return g;
  },
  curtains({ w = 1.6, h = 2.4, tone = '#4b1a24' } = {}) {
    const g = group({});
    const f = MAT.fabric(tone);
    const folds = [];
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const m = put(g, G.cyl(0.05, 0.06, h - 0.1, 10), f, [sx * (w / 2 - 0.05 - i * 0.07), (h - 0.1) / 2, 0.06]); m.userData.drawn = sx * (w / 2 - 0.05 - (i * (w / 2 - 0.08)) / 3.6); folds.push(m); }
    g.userData.act = { kind: 'curtain', folds, label: 'curtains' };
    put(g, G.cyl(0.015, 0.015, w + 0.3).rotateZ(PI / 2), MAT.brass(), [0, h - 0.04, 0.08]);
    return g;
  },
  'lab-bench'({ w = 2.0, d = 0.75, h = 0.9 } = {}) {
    const g = group({ top: [0, h, 0], 'top-left': [-w / 3, h, 0], 'top-right': [w / 3, h, 0], shelf: [0, h + 0.45, -d / 2 + 0.12] });
    put(g, G.box(w, 0.04, d), MAT.paint('#1b1d1f', 0.35), [0, h - 0.02, 0]);
    put(g, G.box(w - 0.04, h - 0.04, d - 0.06), MAT.paint('#c9ccc6', 0.5), [0, (h - 0.04) / 2, -0.02]);
    for (let i = 0; i < 4; i++) put(g, G.box(w / 4 - 0.03, h - 0.12, 0.01), MAT.paint('#d6d8d2', 0.45), [(-1.5 + i) * w / 4, (h - 0.04) / 2, d / 2 - 0.045]);
    for (const sx of [-1, 1]) put(g, G.box(0.03, 0.5, 0.03), MAT.steel(), [sx * (w / 2 - 0.1), h + 0.25, -d / 2 + 0.1]);
    put(g, G.box(w - 0.1, 0.02, 0.22), MAT.glass('#dfeaf0', 0.35), [0, h + 0.45, -d / 2 + 0.12]);
    return g;
  },
  'shelf-bottles'({ w = 1.0, h = 1.8, seed = 2 } = {}) {
    const g = group({ 'shelf-1': [0, 0.5, 0.05], 'shelf-2': [0, 1.0, 0.05], 'shelf-3': [0, 1.5, 0.05] });
    const m = MAT.paint('#3a3a36', 0.5);
    for (const sx of [-1, 1]) put(g, G.box(0.03, h, 0.3), m, [sx * w / 2, h / 2, 0]);
    const r = rng(seed); const cols = ['#5a2a10', '#1e3a26', '#d9e6ea', '#4a1a10', '#2a2a40'];
    for (let i = 0; i < 4; i++) { const y = 0.05 + i * 0.5; put(g, G.box(w, 0.025, 0.3), m, [0, y, 0]); if (i < 3) for (let x = -w / 2 + 0.08; x < w / 2 - 0.05; x += r.f(0.08, 0.14)) { const bh = r.f(0.12, 0.26); put(g, G.cyl(0.03, 0.035, bh, 12), MAT.glass(r.pick(cols), 0.75), [x, y + 0.0125 + bh / 2, r.f(-0.05, 0.05)], null, { cast: false }); } }
    return g;
  },
  counter({ w = 2.2, d = 0.62, h = 0.9, tone = '#d9d4c7', top = '#2b2826', sink = true } = {}) {
    const g = group({ top: [0, h, 0], 'top-left': [-w / 3, h, 0], 'top-right': [w / 3, h, 0], sink: [w / 4, h, 0] });
    put(g, G.box(w, h - 0.04, d - 0.02), MAT.paint(tone, 0.5), [0, (h - 0.04) / 2, -0.01]);
    put(g, G.box(w + 0.02, 0.04, d), MAT.paint(top, 0.3), [0, h - 0.02, 0]);
    for (let i = 0; i < Math.round(w / 0.6); i++) put(g, G.box(0.12, 0.015, 0.015), MAT.steel(), [-w / 2 + 0.3 + i * 0.6, h - 0.12, d / 2]);
    if (sink) { put(g, G.box(0.5, 0.012, 0.4), MAT.steel(), [w / 4, h + 0.001, 0]); put(g, G.tube([[0, 0, 0], [0, 0.25, 0], [0, 0.3, 0.12], [0, 0.24, 0.17]], 0.012, 16), MAT.steel(), [w / 4, h, -d / 2 + 0.08]); }
    return g;
  },
  'bar-cart'({ tone = '#c9a24a' } = {}) {
    const g = group({ top: [0, 0.82, 0], lower: [0, 0.32, 0] });
    for (const y of [0.3, 0.8]) put(g, G.box(0.8, 0.02, 0.45), MAT.glass('#dfeaf0', 0.4), [0, y, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, G.cyl(0.01, 0.01, 0.84), MAT.metal(tone, 0.25), [sx * 0.39, 0.42, sz * 0.21]);
    for (const sx of [-1, 1]) put(g, G.torus(0.07, 0.012).rotateY(PI / 2), MAT.plastic('#111'), [sx * 0.39, 0.07, 0.21]);
    return g;
  },
  safe({ open = false } = {}) {
    const g = group({ door: [0, 0.4, 0.3], inside: [0, 0.4, 0] });
    put(g, G.rbox(0.6, 0.75, 0.55, 0.02), MAT.paint('#2a3a34', 0.4), [0, 0.375, 0]);
    put(g, G.box(0.46, 0.56, 0.01), MAT.paint('#0b0d0c', 0.9), [0, 0.375, 0.272], null, { cast: false }); // the dark inside
    put(g, G.box(0.44, 0.012, 0.4), MAT.paint('#1c2420', 0.8), [0, 0.37, 0.07], null, { cast: false }); // shelf
    const hinge = new THREE.Group(); hinge.name = 'safe-door'; hinge.position.set(-0.25, 0.375, 0.29);
    put(hinge, G.box(0.5, 0.62, 0.04), MAT.paint('#2f4038', 0.35), [0.25, 0, 0]);
    put(hinge, G.cyl(0.06, 0.06, 0.03).rotateX(PI / 2), MAT.brass(), [0.3, 0.045, 0.03]);
    put(hinge, G.box(0.02, 0.1, 0.03), MAT.brass(), [0.42, 0.045, 0.03]);
    hinge.userData.act = { kind: 'hinge', axis: 'y', angle: -1.7, open, label: 'safe' };
    g.add(hinge);
    return g;
  },
  crate({ s = 0.6 } = {}) { const g = group({ top: [0, s, 0] }); put(g, G.box(s, s, s), MAT.wood('#7a5a34', 0.8), [0, s / 2, 0]); return g; },
  trunk({ open = false } = {}) {
    const g = group({ top: [0, 0.5, 0] });
    put(g, G.rbox(0.9, 0.42, 0.5, 0.03), MAT.leather('#3c2214'), [0, 0.21, 0]);
    put(g, G.box(0.84, 0.01, 0.44), MAT.paint('#140c08', 0.9), [0, 0.415, 0], null, { cast: false });
    for (const x of [-0.3, 0.3]) put(g, G.box(0.05, 0.43, 0.51), MAT.brass(), [x, 0.21, 0]);
    const lid = new THREE.Group(); lid.name = 'lid'; lid.position.set(0, 0.42, -0.25);
    put(lid, G.rbox(0.9, 0.08, 0.5, 0.03), MAT.leather('#3c2214'), [0, 0.04, 0.25]);
    for (const x of [-0.3, 0.3]) put(lid, G.box(0.05, 0.09, 0.51), MAT.brass(), [x, 0.04, 0.25]);
    put(lid, G.box(0.08, 0.06, 0.02), MAT.brass(), [0, 0.0, 0.51]);
    lid.userData.act = { kind: 'hinge', axis: 'x', angle: -1.85, open, label: 'trunk' };
    g.add(lid);
    return g;
  },
  globe() { const g = group({ globe: [0, 0.95, 0] }); put(g, G.cyl(0.18, 0.22, 0.04), MAT.wood('#2a170d'), [0, 0.02, 0]); put(g, G.cyl(0.02, 0.02, 0.6), MAT.wood('#2a170d'), [0, 0.32, 0]); const ball = put(g, G.sph(0.24, 32, 24), new THREE.MeshStandardMaterial({ map: globeTex(), roughness: 0.45 }), [0, 0.95, 0]); ball.rotation.z = 0.41; g.userData.act = { kind: 'spin', part: ball, label: 'globe' }; put(g, G.torus(0.26, 0.008, 6, 48), MAT.brass(), [0, 0.95, 0], [0.4, 0, 0]); return g; },
  candelabra({ lit = true } = {}) {
    const g = group({ base: [0, 0.03, 0] });
    put(g, G.lathe([[0, 0], [0.08, 0], [0.06, 0.02], [0.015, 0.05], [0.015, 0.3], [0, 0.3]]), MAT.brass(), [0, 0, 0]);
    for (const x of [-0.12, 0, 0.12]) { if (x) put(g, G.cyl(0.01, 0.01, 0.12).rotateZ(PI / 2), MAT.brass(), [x / 2, 0.3, 0]); put(g, G.cyl(0.012, 0.012, 0.12), MAT.wax(), [x, 0.36 + (x ? 0 : 0.05), 0]); if (lit) put(g, G.sph(0.012, 8, 6).scale(1, 2, 1), MAT.glow('#ffb347', 4), [x, 0.44 + (x ? 0 : 0.05), 0], null, { cast: false }); }
    if (lit) g.userData.light = { pos: [0, 0.5, 0], color: '#ffb05a', intensity: 1.2, distance: 3 };
    return g;
  },
  door({ tone = '#2a170d', open = 0 } = {}) {
    const g = group({ handle: [0.35, 1.0, 0.03] });
    const leaf = new THREE.Group();
    put(leaf, G.box(0.86, 2.02, 0.04), MAT.wood(tone, 0.4), [0.43, 1.01, 0]);
    for (const y of [0.55, 1.45]) put(leaf, G.box(0.6, 0.7, 0.012), MAT.wood(tone, 0.3), [0.43, y, 0.024]);
    put(leaf, G.sph(0.03), MAT.brass(), [0.78, 1.0, 0.05]);
    leaf.position.x = -0.43; g.add(leaf);
    leaf.userData.act = { kind: 'hinge', axis: 'y', angle: -1.45, open: open ? Math.min(1, open / 1.45) : 0, label: 'door' };
    leaf.rotation.y = -open;
    return g;
  },
  window({ w = 1.2, h = 1.4 } = {}) { const g = group({}); g.userData.isWindow = { w, h }; return g; },
  // Respectful tape outline of where a victim lay (no body is ever modelled).
  outline({ pose = 'fallen' } = {}) {
    const g = group({ head: [0, 0.01, -0.82], chest: [0, 0.01, -0.45], hand: [0.42, 0.01, -0.35], feet: [0, 0.01, 0.85] });
    const pts = POSES[pose] || POSES.fallen;
    const m = put(g, ribbonGeo(pts, 0.035), MAT.paint('#f2efe6', 0.85), [0, 0, 0], null, { cast: false });
    m.renderOrder = 2;
    return g;
  },
  'evidence-tent'({ n = 1, done = false } = {}) {
    const g = group({ top: [0, 0.16, 0] });
    const tex = canvasTex(`tent${n}${done}`, 128, 128, (c, W, H) => { c.fillStyle = '#f3c614'; c.fillRect(0, 0, W, H); c.fillStyle = '#111'; c.fillRect(0, 0, W, 14); c.fillRect(0, H - 14, W, 14); c.font = 'bold 76px Helvetica, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), W / 2, H / 2 + 4); if (done) { c.strokeStyle = '#0d7a3f'; c.lineWidth = 9; c.beginPath(); c.moveTo(W - 34, 26); c.lineTo(W - 24, 38); c.lineTo(W - 8, 18); c.stroke(); } });
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: '#3a2c00', emissiveIntensity: 0.25 });
    const side = 0.13, tilt = deg(22);
    for (const s of [-1, 1]) { const p = put(g, G.box(0.1, side, 0.003), mat, [0, side / 2 * Math.cos(tilt), s * side / 2 * Math.sin(tilt)]); p.rotation.x = s * tilt; if (s < 0) p.rotation.y = PI; }
    g.userData.tent = true;
    return g;
  },
};

/* body outline poses — closed polylines in metres, head toward −z */
const POSES = {
  fallen: [[-0.1, -0.95], [0.1, -0.95], [0.14, -0.82], [0.1, -0.7], [0.24, -0.62], [0.5, -0.48], [0.52, -0.38], [0.46, -0.36], [0.22, -0.48], [0.2, -0.1], [0.24, 0.3], [0.34, 0.78], [0.3, 0.9], [0.2, 0.88], [0.08, 0.38], [0.0, 0.1], [-0.06, 0.38], [-0.12, 0.9], [-0.24, 0.92], [-0.24, 0.78], [-0.18, 0.3], [-0.2, -0.1], [-0.22, -0.46], [-0.4, -0.3], [-0.5, -0.1], [-0.56, -0.12], [-0.46, -0.38], [-0.26, -0.62], [-0.1, -0.7], [-0.14, -0.82]],
  curled: [[-0.05, -0.75], [0.12, -0.72], [0.16, -0.6], [0.1, -0.5], [0.3, -0.38], [0.38, -0.1], [0.3, 0.12], [0.4, 0.3], [0.2, 0.5], [-0.1, 0.4], [-0.05, 0.2], [-0.22, 0.12], [-0.25, -0.2], [-0.14, -0.48], [-0.16, -0.62]],
};
function ribbonGeo(pts, width) {
  const pos = [], idx = []; const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], p = pts[i];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    pos.push(p[0] - dz * width / 2, 0.009, p[1] + dx * width / 2, p[0] + dz * width / 2, 0.009, p[1] - dx * width / 2);
  }
  for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1, a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function clockFace(r, time = '10:10', at = [0, 0, 0]) {
  const g = new THREE.Group(); g.position.set(...at);
  const tex = canvasTex(`clock${r}`, 256, 256, (c, W, H) => { c.fillStyle = '#efe6cf'; c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, PI * 2); c.fill(); c.fillStyle = '#1d1813'; c.font = 'bold 26px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 - PI / 2; c.fillText(R[i], W / 2 + Math.cos(a) * W * 0.38, H / 2 + Math.sin(a) * H * 0.38); } });
  put(g, new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), [0, 0, 0], null, { cast: false });
  const [hh, mm] = String(time).split(':').map(Number);
  const hand = (len, wdt, ang, z) => { const m = put(g, G.box(wdt, len, 0.002), MAT.paint('#111', 0.4), [0, 0, z], null, { cast: false }); m.geometry.translate(0, len / 2, 0); m.rotation.z = -ang; };
  hand(r * 0.55, r * 0.06, ((hh % 12) + (mm || 0) / 60) / 12 * PI * 2, 0.003);
  hand(r * 0.8, r * 0.04, (mm || 0) / 60 * PI * 2, 0.005);
  return g;
}

/* ================================================================== evidence objects (small, cm scale) */
const E = {
  wineglass({ wine = 0.3, lipstick = false } = {}) {
    const g = group({ rim: [0, 0.2, 0.04], bowl: [0, 0.15, 0.045], stem: [0, 0.06, 0.008], foot: [0.03, 0.003, 0.03] });
    put(g, G.lathe([[0.001, 0], [0.035, 0], [0.035, 0.003], [0.004, 0.006], [0.004, 0.09], [0.02, 0.1], [0.038, 0.13], [0.041, 0.165], [0.036, 0.2], [0.035, 0.2]]), MAT.glass(), [0, 0, 0], null, { cast: false });
    if (wine > 0) {
      // follow the bowl's inner wall (slightly inset) up to the fill line, then a flat surface
      const bowl = [[0.02, 0.1], [0.038, 0.13], [0.041, 0.165], [0.036, 0.2]];
      const top = 0.101 + 0.095 * Math.min(1, wine);
      const rAt = (y) => { for (let i = 1; i < bowl.length; i++) if (y <= bowl[i][1]) { const [x0, y0] = bowl[i - 1], [x1, y1] = bowl[i]; return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0); } return bowl.at(-1)[0]; };
      const prof = [[0, 0.1015], [0.0185, 0.1015]];
      for (const [, y] of bowl.slice(1)) if (y < top) prof.push([rAt(y) - 0.0015, y]);
      prof.push([rAt(top) - 0.0015, top], [0, top]);
      put(g, G.lathe(prof, 48), MAT.liquid('#3a0410', 0.92), [0, 0, 0], null, { cast: false });
    }
    if (lipstick) put(g, G.torus(0.0355, 0.0018, 6, 24, 0.7), MAT.paint('#a3122a', 0.4), [0, 0.199, 0], [PI / 2, 0, -1.2], { cast: false });
    return g;
  },
  tumbler({ fill = 0.3, color = '#8a4a12' } = {}) {
    const g = group({ rim: [0, 0.095, 0.04], base: [0, 0.01, 0.04], side: [0.04, 0.05, 0] });
    put(g, G.lathe([[0.001, 0], [0.038, 0], [0.042, 0.095], [0.039, 0.095], [0.035, 0.012], [0.001, 0.012]]), MAT.glass('#dfeaf0', 0.3), [0, 0, 0], null, { cast: false });
    if (fill) put(g, G.cyl(0.035, 0.035, 0.08 * fill, 24), MAT.liquid(color, 0.8), [0, 0.012 + 0.04 * fill, 0], null, { cast: false });
    return g;
  },
  teacup({ tea = true } = {}) {
    const g = group({ rim: [0, 0.07, 0.045], handle: [0.065, 0.04, 0], saucer: [0.06, 0.012, 0.04], inside: [0, 0.055, 0] });
    put(g, G.lathe([[0, 0], [0.08, 0], [0.085, 0.012], [0.03, 0.006], [0, 0.006]]), MAT.ceramic(), [0, 0, 0]);
    put(g, G.lathe([[0, 0.008], [0.025, 0.008], [0.03, 0.012], [0.045, 0.04], [0.048, 0.07], [0.045, 0.07], [0.042, 0.042], [0.027, 0.016], [0, 0.016]]), MAT.ceramic(), [0, 0, 0]);
    put(g, G.torus(0.017, 0.004, 8, 20, PI * 1.3), MAT.ceramic(), [0.05, 0.042, 0], [0, 0, -PI * 0.65]);
    put(g, G.torus(0.0465, 0.0012, 6, 48), MAT.gold(), [0, 0.07, 0], [PI / 2, 0, 0]);
    if (tea) put(g, G.cyl(0.043, 0.043, 0.002, 32), MAT.liquid('#6a3a12', 0.9), [0, 0.058, 0], null, { cast: false });
    return g;
  },
  mug({ color = '#f1ece2', text = '' } = {}) {
    const g = group({ rim: [0, 0.1, 0.045], handle: [0.07, 0.05, 0], side: [0, 0.05, 0.046] });
    const mat = text ? new THREE.MeshStandardMaterial({ map: labelTex(`mug${text}`, text, [], { bg: color }), roughness: 0.2 }) : MAT.ceramic(color);
    put(g, G.cyl(0.045, 0.042, 0.1, 32, 1), mat, [0, 0.05, 0]);
    put(g, G.torus(0.025, 0.007, 8, 20, PI * 1.2), MAT.ceramic(color), [0.045, 0.05, 0], [0, 0, -PI * 0.6]);
    return g;
  },
  bottle({ color = '#1e3a26', label = 'Château', sub = ['1994'], fill = 0.6 } = {}) {
    const g = group({ label: [0, 0.12, 0.037], neck: [0, 0.27, 0.014], cork: [0, 0.31, 0], base: [0.03, 0.01, 0.03] });
    put(g, G.lathe([[0, 0], [0.036, 0], [0.037, 0.2], [0.03, 0.235], [0.014, 0.26], [0.014, 0.3], [0.016, 0.305], [0, 0.305]]), MAT.glass(color, 0.85), [0, 0, 0]);
    put(g, G.cyl(0.0372, 0.0372, 0.09, 32, 1, true), new THREE.MeshStandardMaterial({ map: labelTex(`b${label}`, label, sub), roughness: 0.8 }), [0, 0.12, 0], null, { cast: false });
    put(g, G.cyl(0.015, 0.015, 0.04), MAT.paint('#7a1020', 0.4), [0, 0.3, 0]);
    return g;
  },
  vial({ label = 'Rx', sub = [], color = '#c46a1a', pills = true } = {}) {
    const g = group({ label: [0, 0.04, 0.022], cap: [0, 0.088, 0], base: [0, 0.004, 0.02] });
    put(g, G.cyl(0.021, 0.021, 0.075, 28), MAT.glass(color, 0.7), [0, 0.0375, 0], null, { cast: false });
    put(g, G.cyl(0.024, 0.024, 0.018, 28), MAT.plastic('#f1ece2'), [0, 0.084, 0]);
    put(g, G.cyl(0.0215, 0.0215, 0.04, 28, 1, true), new THREE.MeshStandardMaterial({ map: labelTex(`v${label}${sub}`, label, sub, { bg: '#f4f1e8' }), roughness: 0.8 }), [0, 0.035, 0], null, { cast: false });
    if (pills) for (let i = 0; i < 6; i++) put(g, G.sph(0.006, 10, 8).scale(1, 0.5, 1), MAT.plastic('#e8e2d6'), [Math.cos(i) * 0.01, 0.006 + i * 0.003, Math.sin(i) * 0.01], null, { cast: false });
    return g;
  },
  syringe() {
    const g = group({ needle: [0.11, 0.01, 0], barrel: [0, 0.012, 0], plunger: [-0.08, 0.012, 0] });
    const body = new THREE.Group(); body.rotation.z = -PI / 2; body.position.y = 0.011; g.add(body);
    put(body, G.cyl(0.009, 0.009, 0.1, 20), MAT.glass('#eef4f6', 0.4), [0, 0, 0], null, { cast: false });
    put(body, G.cyl(0.0085, 0.0085, 0.04, 20), MAT.liquid('#d8e8f0', 0.5), [0, 0.02, 0], null, { cast: false });
    put(body, G.cyl(0.003, 0.003, 0.09), MAT.plastic('#f2f2f2'), [0, -0.07, 0]); put(body, G.cyl(0.012, 0.012, 0.004), MAT.plastic('#f2f2f2'), [0, -0.115, 0]);
    put(body, G.cyl(0.0006, 0.0006, 0.03, 6), MAT.steel(), [0, 0.065, 0]);
    return g;
  },
  knife({ blood = false, length = 0.2 } = {}) {
    const g = group({ tip: [length * 0.55, 0.012, 0], blade: [length * 0.25, 0.012, 0.01], handle: [-0.06, 0.014, 0.012], guard: [0, 0.014, 0] });
    put(g, G.extrude([[0, -0.012], [length * 0.6, -0.002], [length * 0.62, 0], [length * 0.6, 0.004], [0, 0.016]], 0.0016, 0.0003), blood ? MAT.paint('#5a1a1a', 0.25) : MAT.steel(), [0, 0.012, -0.0008], [PI / 2, 0, 0]);
    put(g, G.rbox(0.11, 0.016, 0.024, 0.006), MAT.wood('#2a170d', 0.5), [-0.055, 0.012, 0]);
    for (const x of [-0.03, -0.075]) put(g, G.cyl(0.0025, 0.0025, 0.026, 8).rotateX(PI / 2), MAT.brass(), [x, 0.012, 0]);
    if (blood) put(g, G.box(length * 0.3, 0.0005, 0.012), MAT.blood(), [length * 0.3, 0.0215, 0], null, { cast: false });
    return g;
  },
  'letter-opener'() {
    const g = group({ tip: [0.11, 0.006, 0], handle: [-0.06, 0.008, 0] });
    put(g, G.extrude([[0, -0.006], [0.13, 0], [0, 0.006]], 0.0015), MAT.brass(), [0, 0.006, -0.00075], [PI / 2, 0, 0]);
    put(g, G.cyl(0.006, 0.007, 0.09, 12).rotateZ(PI / 2), MAT.brass(), [-0.045, 0.007, 0]);
    put(g, G.sph(0.009), MAT.brass(), [-0.095, 0.007, 0]);
    return g;
  },
  candlestick({ blood = false } = {}) {
    const g = group({ base: [0.05, 0.01, 0.05], stem: [0, 0.12, 0.02], cup: [0, 0.23, 0.03], candle: [0, 0.3, 0.012] });
    put(g, G.lathe([[0, 0], [0.065, 0], [0.065, 0.012], [0.03, 0.025], [0.014, 0.06], [0.02, 0.08], [0.012, 0.1], [0.012, 0.19], [0.02, 0.2], [0.032, 0.225], [0.028, 0.235], [0, 0.235]]), MAT.brass(), [0, 0, 0]);
    put(g, G.cyl(0.011, 0.011, 0.12, 16), MAT.wax(), [0, 0.29, 0]);
    if (blood) put(g, G.sph(0.03, 16, 10).scale(1.4, 0.25, 1), MAT.blood(), [0.04, 0.005, 0.02], null, { cast: false });
    return g;
  },
  statuette({ blood = false } = {}) {
    const g = group({ head: [0, 0.27, 0.02], base: [0.05, 0.03, 0.05], body: [0, 0.16, 0.03] });
    put(g, G.box(0.1, 0.04, 0.1), MAT.marble(), [0, 0.02, 0]);
    const b = MAT.metal('#6b4a2a', 0.4);
    put(g, G.lathe([[0, 0.04], [0.03, 0.04], [0.035, 0.12], [0.025, 0.2], [0.018, 0.22], [0, 0.22]]), b, [0, 0, 0]);
    put(g, G.sph(0.022), b, [0, 0.245, 0]);
    put(g, G.cyl(0.008, 0.006, 0.09).rotateZ(-0.8), b, [0.04, 0.2, 0]);
    if (blood) put(g, G.sph(0.012, 10, 8).scale(1, 0.4, 1), MAT.blood(), [0.012, 0.03, 0.04], null, { cast: false });
    return g;
  },
  pistol() {
    const g = group({ muzzle: [0.1, 0.06, 0], grip: [-0.05, 0.03, 0.012], slide: [0.03, 0.075, 0.012], serial: [0.03, 0.06, 0.013] });
    const gm = MAT.gun();
    put(g, G.rbox(0.17, 0.03, 0.022, 0.004), gm, [0.025, 0.075, 0]);
    put(g, G.rbox(0.05, 0.1, 0.026, 0.006), MAT.plastic('#1a1a1a'), [-0.04, 0.03, 0], [0, 0, 0.25]);
    put(g, G.torus(0.014, 0.003, 6, 16, PI), gm, [0.0, 0.05, 0], [0, 0, PI]);
    return g;
  },
  casing({ cal = 9 } = {}) {
    const L = cal === 9 ? 0.019 : 0.033, r = cal === 9 ? 0.005 : 0.0057;
    const g = group({ primer: [-L / 2, r, 0], mouth: [L / 2, r, 0], body: [0, r * 2, 0] });
    const m = put(g, G.cyl(r, r, L, 20), MAT.brass(), [0, r, 0], [0, 0, PI / 2]);
    put(g, G.cyl(r * 0.4, r * 0.4, 0.0006, 12), MAT.metal('#c8c8c0', 0.3), [-L / 2 - 0.0003, r, 0], [0, 0, PI / 2]);
    m.castShadow = true;
    return g;
  },
  bullet() {
    const g = group({ nose: [0.009, 0.005, 0], base: [-0.006, 0.005, 0], striations: [0, 0.009, 0.004] });
    put(g, G.lathe([[0, -0.007], [0.0045, -0.007], [0.0045, 0.002], [0.003, 0.007], [0, 0.009]]), MAT.metal('#b87333', 0.35), [0, 0.0045, 0], [0, 0, -PI / 2 + 0.1]);
    return g;
  },
  key({ old = true } = {}) {
    const g = group({ bow: [-0.035, 0.004, 0], bit: [0.045, 0.004, 0.008], shank: [0.01, 0.006, 0] });
    const m = old ? MAT.metal('#8a6a3a', 0.45) : MAT.steel();
    put(g, G.torus(0.014, 0.003, 8, 24), m, [-0.035, 0.003, 0], [PI / 2, 0, 0]);
    put(g, G.cyl(0.0025, 0.0025, 0.07, 10).rotateZ(PI / 2), m, [0.01, 0.003, 0]);
    put(g, G.box(0.012, 0.004, 0.012), m, [0.04, 0.003, 0.008]);
    return g;
  },
  keycard({ text = 'HOTEL' } = {}) {
    const g = group({ face: [0, 0.001, 0], chip: [-0.02, 0.001, 0.005] });
    put(g, G.rbox(0.0856, 0.0008, 0.054, 0.003), new THREE.MeshStandardMaterial({ map: labelTex(`kc${text}`, text, ['ROOM ACCESS'], { bg: '#1c2a3a', ink: '#e8d8a8', accent: '#c9a227' }), roughness: 0.4 }), [0, 0.0004, 0], [0, 0, 0]);
    return g;
  },
  phone({ cracked = false, screen = '' } = {}) {
    const g = group({ screen: [0, 0.009, 0], camera: [-0.025, 0.008, -0.06], port: [0, 0.004, 0.073] });
    put(g, G.rbox(0.072, 0.008, 0.148, 0.008), MAT.paint('#151515', 0.3), [0, 0.004, 0]);
    const tex = canvasTex(`scr${cracked}${screen}`, 256, 512, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#16213a'); gr.addColorStop(1, '#050608'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#e8e8e8'; c.font = '300 70px Helvetica, Arial'; c.textAlign = 'center'; c.fillText(screen || '', W / 2, 140); if (cracked) { const r = rng(9); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(W * 0.7, H * 0.65); let x = W * 0.7, y = H * 0.65; for (let k = 0; k < 6; k++) { x += r.f(-60, 60); y += r.f(-80, 80); c.lineTo(x, y); } c.stroke(); } } });
    put(g, G.plane(0.066, 0.14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.08, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.4 }), [0, 0.0082, 0], [-PI / 2, 0, 0], { cast: false });
    return g;
  },
  wristwatch({ time = '11:40', cracked = false } = {}) {
    const g = group({ face: [0, 0.012, 0], strap: [0, 0.004, 0.05], crown: [0.022, 0.009, 0] });
    put(g, G.cyl(0.02, 0.02, 0.01, 40), MAT.steel(), [0, 0.008, 0]);
    const f = clockFace(0.017, time, [0, 0.0135, 0]); f.rotation.x = -PI / 2; g.add(f);
    put(g, G.box(0.02, 0.004, 0.11), MAT.leather('#3c2214'), [0, 0.004, 0]);
    put(g, G.cyl(0.003, 0.003, 0.004).rotateZ(PI / 2), MAT.steel(), [0.022, 0.008, 0]);
    if (cracked) put(g, G.plane(0.034, 0.002), MAT.paint('#ffffff', 0.2), [0, 0.0142, 0], [-PI / 2, 0, 0.6], { cast: false });
    return g;
  },
  'pocket-watch'({ time = '9:15' } = {}) {
    const g = group({ face: [0, 0.012, 0], chain: [0.05, 0.003, 0], crown: [0, 0.008, -0.03] });
    put(g, G.cyl(0.024, 0.024, 0.012, 40), MAT.gold(), [0, 0.006, 0]);
    const f = clockFace(0.021, time, [0, 0.0125, 0]); f.rotation.x = -PI / 2; g.add(f);
    put(g, G.cyl(0.004, 0.004, 0.008).rotateX(PI / 2), MAT.gold(), [0, 0.006, -0.028]);
    for (let i = 0; i < 10; i++) put(g, G.torus(0.003, 0.0008, 4, 8), MAT.gold(), [0.008 + i * 0.005, 0.001, -0.03 - Math.sin(i * 0.5) * 0.01], [PI / 2, 0, i * 0.8], { cast: false });
    return g;
  },
  letter({ lines = ['My dear —', 'I know what you did.', 'Midnight, the glasshouse.'], key = 'letter', folded = true, blood = 0 } = {}) {
    const g = group({ text: [0, 0.003, -0.02], corner: [0.08, 0.003, 0.11], signature: [0.04, 0.003, 0.09] });
    const tex = textTex(`${key}|${lines.join('|')}`, lines, { stain: blood });
    put(g, G.box(0.21, 0.0006, 0.27), [MAT.paper(), MAT.paper(), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), MAT.paper(), MAT.paper(), MAT.paper()], [0, 0.001, 0], null, { cast: false });
    if (folded) for (const z of [-0.045, 0.045]) put(g, G.box(0.21, 0.0004, 0.002), MAT.paint('#c9bfa6', 1), [0, 0.0015, z], null, { cast: false });
    return g;
  },
  envelope({ text = 'Private' } = {}) {
    const g = group({ front: [0, 0.003, 0], flap: [0, 0.003, -0.04] });
    put(g, G.box(0.22, 0.003, 0.11), [MAT.paper(), MAT.paper(), new THREE.MeshStandardMaterial({ map: textTex(`env${text}`, [text], { w: 512, h: 256, rule: false, font: 'italic 44px Georgia, serif', pad: 60, lineH: 90 }), roughness: 0.9 }), MAT.paper(), MAT.paper(), MAT.paper()], [0, 0.0015, 0]);
    put(g, G.cyl(0.012, 0.012, 0.002, 20), MAT.paint('#7a1020', 0.4), [0, 0.0035, 0]);
    return g;
  },
  book({ color = '#5a1620', title = '' } = {}) {
    const g = group({ cover: [0, 0.035, 0], spine: [-0.075, 0.018, 0], pages: [0.075, 0.018, 0] });
    // back board + page block (pages printed on top) + a front cover hinged at the spine
    put(g, G.box(0.15, 0.004, 0.22), MAT.leather(color), [0, 0.002, 0]);
    put(g, G.box(0.006, 0.035, 0.22), MAT.leather(color), [-0.075, 0.0175, 0]);
    put(g, G.box(0.142, 0.027, 0.212), [MAT.paper('#e8dfc6'), MAT.paper('#e8dfc6'), new THREE.MeshStandardMaterial({ map: pageTex(title || color), roughness: 0.85 }), MAT.paper('#e8dfc6'), MAT.paper('#e8dfc6'), MAT.paper('#e8dfc6')], [0.002, 0.0175, 0]);
    const cover = new THREE.Group(); cover.name = 'cover'; cover.position.set(-0.075, 0.033, 0);
    put(cover, G.box(0.152, 0.004, 0.222), MAT.leather(color), [0.076, 0, 0]);
    if (title) put(cover, G.plane(0.1, 0.05), new THREE.MeshStandardMaterial({ map: labelTex(`bk${title}`, title, [], { bg: '#2a1810', ink: '#c9a227', accent: '#c9a227' }), roughness: 0.6 }), [0.075, 0.0022, -0.04], [-PI / 2, 0, 0], { cast: false });
    cover.userData.act = { kind: 'hinge', axis: 'z', angle: PI * 0.97, label: 'book' };
    g.add(cover);
    return g;
  },
  notebook({ lines = ['14 Nov — ', 'paid in full?', 'K. — 22:00'], key = 'nb' } = {}) {
    const g = group({ left: [-0.07, 0.006, 0], right: [0.07, 0.006, 0], spine: [0, 0.006, 0] });
    for (const s of [-1, 1]) put(g, G.box(0.14, 0.006, 0.2), [MAT.paper(), MAT.paper(), new THREE.MeshStandardMaterial({ map: s > 0 ? textTex(`${key}|${lines.join('|')}`, lines, { font: 'italic 28px Georgia, serif', lineH: 38 }) : textTex(`${key}blank`, [], {}), roughness: 0.95 }), MAT.leather('#1f1a18'), MAT.paper(), MAT.paper()], [s * 0.071, 0.003, 0], [0, 0, s * -0.04]);
    return g;
  },
  glove({ color = '#e8e0cc', latex = false } = {}) {
    const g = group({ palm: [0, 0.012, 0], fingertip: [0.1, 0.008, -0.01], cuff: [-0.08, 0.01, 0] });
    const m = latex ? MAT.paint('#6f8fc8', 0.35) : MAT.fabric(color);
    put(g, G.rbox(0.09, 0.02, 0.085, 0.009), m, [0, 0.01, 0]);
    for (let i = 0; i < 4; i++) put(g, G.cyl(0.008, 0.009, 0.07 - Math.abs(i - 1.5) * 0.008, 10).rotateZ(PI / 2), m, [0.075, 0.008, -0.03 + i * 0.02]);
    put(g, G.cyl(0.009, 0.01, 0.05, 10).rotateZ(PI / 2).rotateY(0.7), m, [0.03, 0.008, 0.05]);
    put(g, G.cyl(0.04, 0.045, 0.06, 20).rotateZ(PI / 2), m, [-0.07, 0.03, 0]).scale.set(1, 0.4, 1);
    return g;
  },
  shoe({ size = 0.28, sole = 'zigzag' } = {}) {
    const g = group({ sole: [0, 0.001, 0.05], heel: [0, 0.02, -size * 0.38], toe: [0, 0.03, size * 0.42] });
    put(g, G.rbox(0.1, 0.09, size, 0.04), MAT.leather('#1c1410'), [0, 0.055, 0]);
    put(g, G.rbox(0.105, 0.02, size + 0.01, 0.008), MAT.plastic('#2a2622'), [0, 0.01, 0]);
    return g;
  },
  ashtray({ butts = 2, lipstick = false } = {}) {
    const g = group({ butt: [0.02, 0.03, 0.01], rim: [0, 0.03, 0.06], ash: [0, 0.015, 0] });
    put(g, G.lathe([[0, 0], [0.06, 0], [0.065, 0.03], [0.05, 0.03], [0.045, 0.012], [0, 0.012]]), MAT.glass('#8aa0a8', 0.6), [0, 0, 0]);
    for (let i = 0; i < butts; i++) { const b = put(g, G.cyl(0.004, 0.004, 0.035, 10), MAT.paper('#efe6cf'), [0.01 + i * 0.01, 0.018, -0.01 + i * 0.015], [0, i, PI / 2 - 0.2]); if (lipstick && i === 0) put(g, G.cyl(0.0042, 0.0042, 0.006, 10), MAT.paint('#a3122a', 0.4), [0.022, 0.016, -0.01], [0, 0, PI / 2 - 0.2]); b.castShadow = false; }
    return g;
  },
  cigarette() { const g = group({ filter: [-0.012, 0.004, 0], tip: [0.012, 0.004, 0] }); put(g, G.cyl(0.004, 0.004, 0.03, 12).rotateZ(PI / 2), MAT.paper('#f2eee6'), [0.003, 0.004, 0]); put(g, G.cyl(0.0041, 0.0041, 0.01, 12).rotateZ(PI / 2), MAT.paint('#c98a3a', 0.6), [-0.015, 0.004, 0]); put(g, G.cyl(0.0039, 0.0039, 0.003, 12).rotateZ(PI / 2), MAT.paint('#333', 0.9), [0.019, 0.004, 0]); return g; },
  lighter() { const g = group({ lid: [0, 0.055, 0], body: [0, 0.025, 0.007] }); put(g, G.rbox(0.038, 0.055, 0.013, 0.003), MAT.steel(), [0, 0.0275, 0]); return g; },
  'evidence-bag'({ item = '', label = 'EXHIBIT', seal = true } = {}) {
    const g = group({ label: [0, 0.004, 0.06], seal: [0, 0.004, -0.09], content: [0, 0.006, -0.01] });
    put(g, G.box(0.16, 0.004, 0.22), MAT.glass('#f0f4f6', 0.28), [0, 0.002, 0], null, { cast: false });
    put(g, G.plane(0.14, 0.06), new THREE.MeshStandardMaterial({ map: labelTex(`eb${label}`, label, ['Unit Nocturne', 'Sealed — do not open'], { bg: '#f4f1e8', accent: '#c8102e' }), roughness: 0.8 }), [0, 0.0045, 0.07], [-PI / 2, 0, 0], { cast: false });
    if (seal) put(g, G.box(0.16, 0.001, 0.015), MAT.paint('#c8102e', 0.5), [0, 0.0045, -0.095], null, { cast: false });
    if (item === 'hair') put(g, G.tube([[-0.05, 0.004, -0.03], [-0.02, 0.004, 0.0], [0.01, 0.004, -0.03], [0.05, 0.004, -0.01]], 0.0004, 24), MAT.paint('#6b4630', 0.6), [0, 0, 0], null, { cast: false });
    if (item === 'fibre') put(g, G.tube([[-0.04, 0.004, -0.02], [0, 0.004, -0.04], [0.04, 0.004, -0.01]], 0.0005, 16), MAT.paint('#1f3a8a', 0.6), [0, 0, 0], null, { cast: false });
    if (item === 'glass') for (let i = 0; i < 4; i++) put(g, G.extrude([[0, 0], [0.012, 0.004], [0.006, 0.014]], 0.001), MAT.glass('#dfeaf0', 0.5), [-0.03 + i * 0.02, 0.004, -0.02], [PI / 2, 0, i], { cast: false });
    if (item === 'pills') for (let i = 0; i < 3; i++) put(g, G.sph(0.006, 10, 8).scale(1, 0.5, 1), MAT.plastic('#e8e2d6'), [-0.02 + i * 0.02, 0.006, -0.02], null, { cast: false });
    return g;
  },
  'glass-shard'() { const g = group({ edge: [0.02, 0.003, 0], face: [0, 0.003, 0.01] }); put(g, G.extrude([[0, 0], [0.06, 0.01], [0.035, 0.05], [0.01, 0.035]], 0.003), MAT.glass('#cfe3ea', 0.45), [-0.03, 0.003, 0.025], [PI / 2, 0, 0], { cast: false }); return g; },
  'fountain-pen'() { const g = group({ nib: [0.07, 0.006, 0], cap: [-0.05, 0.007, 0], clip: [-0.05, 0.013, 0] }); put(g, G.cyl(0.0055, 0.006, 0.13, 20).rotateZ(PI / 2), MAT.paint('#101010', 0.15), [0, 0.006, 0]); put(g, G.cyl(0.006, 0.006, 0.008, 20).rotateZ(PI / 2), MAT.gold(), [-0.02, 0.006, 0]); put(g, G.cyl(0.0005, 0.004, 0.02, 12).rotateZ(-PI / 2), MAT.gold(), [0.075, 0.006, 0]); return g; },
  ring({ gem = '#8a1020' } = {}) { const g = group({ band: [0.009, 0.001, 0], gem: [0, 0.012, 0] }); put(g, G.torus(0.009, 0.0016, 10, 32), MAT.gold(), [0, 0.0105, 0]); put(g, G.sph(0.0032, 12, 8), new THREE.MeshStandardMaterial({ color: gem, roughness: 0.05, metalness: 0.2 }), [0, 0.0205, 0]); return g; },
  button({ color = '#2a1a12' } = {}) { const g = group({ face: [0, 0.003, 0], thread: [0.002, 0.003, 0.002] }); put(g, G.cyl(0.009, 0.009, 0.003, 24), MAT.plastic(color), [0, 0.0015, 0]); for (const [x, z] of [[-0.003, -0.003], [0.003, -0.003], [-0.003, 0.003], [0.003, 0.003]]) put(g, G.cyl(0.0009, 0.0009, 0.0035, 8), MAT.paint('#000'), [x, 0.0016, z], null, { cast: false }); return g; },
  'chess-king'({ color = '#efe6cf' } = {}) { const g = group({ crown: [0, 0.09, 0], base: [0.015, 0.004, 0.015] }); const m = MAT.ceramic(color); put(g, G.lathe([[0, 0], [0.018, 0], [0.018, 0.006], [0.012, 0.012], [0.008, 0.05], [0.013, 0.06], [0.01, 0.07], [0.012, 0.08], [0, 0.082]]), m, [0, 0, 0]); put(g, G.box(0.004, 0.016, 0.004), m, [0, 0.09, 0]); put(g, G.box(0.012, 0.004, 0.004), m, [0, 0.092, 0]); return g; },
  hammer({ blood = false } = {}) { const g = group({ head: [0.1, 0.012, 0], face: [0.1, 0.012, 0.02], handle: [-0.03, 0.012, 0] }); put(g, G.cyl(0.011, 0.012, 0.26, 12).rotateZ(PI / 2), MAT.wood('#8a6a3a', 0.6), [0, 0.012, 0]); put(g, G.box(0.03, 0.024, 0.11), MAT.gun(), [0.12, 0.012, 0]); if (blood) put(g, G.box(0.031, 0.025, 0.02), MAT.blood(), [0.12, 0.012, 0.046], null, { cast: false }); return g; },
  poker({ blood = false } = {}) { const g = group({ hook: [0.32, 0.01, 0.02], grip: [-0.3, 0.01, 0] }); put(g, G.cyl(0.006, 0.006, 0.62, 10).rotateZ(PI / 2), MAT.gun(), [0, 0.008, 0]); put(g, G.cyl(0.005, 0.003, 0.06, 8).rotateX(PI / 2), MAT.gun(), [0.3, 0.008, 0.025]); put(g, G.sph(0.016), MAT.brass(), [-0.32, 0.016, 0]); if (blood) put(g, G.cyl(0.0065, 0.0065, 0.06, 10).rotateZ(PI / 2), MAT.blood(), [0.27, 0.008, 0], null, { cast: false }); return g; },
  scalpel() { const g = group({ blade: [0.06, 0.004, 0], handle: [-0.03, 0.004, 0] }); put(g, G.box(0.11, 0.003, 0.009), MAT.steel(), [-0.02, 0.0035, 0]); put(g, G.extrude([[0, -0.004], [0.04, 0], [0, 0.005]], 0.0005), MAT.steel(), [0.035, 0.004, 0], [PI / 2, 0, 0]); return g; },
  beaker({ fill = 0.4, color = '#7fb8d0' } = {}) { const g = group({ rim: [0, 0.1, 0.035], contents: [0, 0.03, 0.03], spout: [0.035, 0.1, 0] }); put(g, G.cyl(0.036, 0.034, 0.1, 28, 1, true), MAT.glass('#e8f2f6', 0.3), [0, 0.05, 0], null, { cast: false }); put(g, G.cyl(0.034, 0.034, 0.002, 28), MAT.glass('#e8f2f6', 0.3), [0, 0.001, 0], null, { cast: false }); if (fill) put(g, G.cyl(0.033, 0.033, 0.095 * fill, 28), MAT.liquid(color, 0.6), [0, 0.0475 * fill + 0.002, 0], null, { cast: false }); return g; },
  'test-tubes'({ colors = ['#c42a2a', '#d8d8a0', '#2a6ac4'] } = {}) { const g = group({ 'tube-1': [-0.03, 0.12, 0.01], 'tube-2': [0, 0.12, 0.01], 'tube-3': [0.03, 0.12, 0.01] }); put(g, G.box(0.12, 0.012, 0.04), MAT.wood('#7a5a34'), [0, 0.07, 0]); put(g, G.box(0.12, 0.012, 0.04), MAT.wood('#7a5a34'), [0, 0.006, 0]); colors.forEach((c, i) => { put(g, G.cyl(0.008, 0.008, 0.13, 14), MAT.glass('#eef4f6', 0.35), [-0.03 + i * 0.03, 0.075, 0], null, { cast: false }); put(g, G.cyl(0.0075, 0.0075, 0.05, 14), MAT.liquid(c, 0.75), [-0.03 + i * 0.03, 0.04, 0], null, { cast: false }); }); return g; },
  'petri-dish'({ growth = '#d8d0a0' } = {}) { const g = group({ colonies: [0, 0.008, 0], lid: [0.04, 0.012, 0.03] }); put(g, G.cyl(0.045, 0.045, 0.012, 32, 1, true), MAT.glass('#eef4f6', 0.3), [0, 0.006, 0], null, { cast: false }); put(g, G.cyl(0.044, 0.044, 0.005, 32), MAT.liquid('#c8a070', 0.7), [0, 0.003, 0], null, { cast: false }); const r = rng(4); for (let i = 0; i < 14; i++) put(g, G.sph(r.f(0.002, 0.005), 8, 6).scale(1, 0.3, 1), MAT.paint(growth, 0.5), [r.f(-0.03, 0.03), 0.0055, r.f(-0.03, 0.03)], null, { cast: false }); return g; },
  'pill-blister'({ taken = 3 } = {}) { const g = group({ foil: [0, 0.002, 0], empty: [-0.03, 0.006, -0.012] }); put(g, G.box(0.1, 0.002, 0.045), MAT.metal('#c4c8cc', 0.4), [0, 0.001, 0]); for (let i = 0; i < 10; i++) { const x = -0.04 + (i % 5) * 0.02, z = i < 5 ? -0.012 : 0.012; if (i >= taken) put(g, G.sph(0.006, 12, 8).scale(1, 0.6, 1), MAT.glass('#f0f0f0', 0.5), [x, 0.004, z], null, { cast: false }); else put(g, G.cyl(0.006, 0.006, 0.0006, 12), MAT.metal('#9a9ea2', 0.6), [x, 0.0024, z], null, { cast: false }); } return g; },
  umbrella() { const g = group({ handle: [-0.4, 0.02, 0], tip: [0.45, 0.02, 0] }); put(g, G.cyl(0.004, 0.004, 0.9, 8).rotateZ(PI / 2), MAT.steel(), [0, 0.02, 0]); put(g, G.cyl(0.035, 0.005, 0.6, 12).rotateZ(-PI / 2), MAT.fabric('#141414'), [0.1, 0.03, 0]); put(g, G.torus(0.03, 0.007, 8, 16, PI), MAT.wood('#3a2416'), [-0.45, 0.02, 0.03], [PI / 2, 0, PI / 2]); return g; },
  scarf({ color = '#7a1020' } = {}) { const g = group({ fold: [0, 0.02, 0], end: [0.18, 0.01, 0.05] }); put(g, G.tube([[-0.2, 0.01, 0], [-0.05, 0.03, 0.05], [0.05, 0.015, -0.04], [0.2, 0.01, 0.06]], 0.015, 32), MAT.fabric(color), [0, 0, 0]); return g; },
  camera({ } = {}) { const g = group({ lens: [0, 0.05, 0.05], body: [0, 0.07, 0] }); put(g, G.rbox(0.13, 0.08, 0.07, 0.008), MAT.paint('#151515', 0.4), [0, 0.04, 0]); put(g, G.cyl(0.028, 0.03, 0.05, 28).rotateX(PI / 2), MAT.paint('#111', 0.3), [0, 0.04, 0.055]); put(g, G.cyl(0.02, 0.02, 0.001, 24).rotateX(PI / 2), MAT.glass('#304050', 0.8), [0, 0.04, 0.081]); return g; },
  typewriter() { const g = group({ paper: [0, 0.2, -0.05], keys: [0, 0.08, 0.08] }); put(g, G.rbox(0.32, 0.1, 0.28, 0.02), MAT.paint('#1d1d1b', 0.3), [0, 0.05, 0]); put(g, G.cyl(0.02, 0.02, 0.36, 16).rotateZ(PI / 2), MAT.paint('#111', 0.5), [0, 0.12, -0.07]); put(g, G.box(0.2, 0.15, 0.001), MAT.paper(), [0, 0.2, -0.075], [-0.25, 0, 0]); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) put(g, G.cyl(0.007, 0.007, 0.01, 10), MAT.ceramic('#efe6cf'), [-0.12 + i * 0.03, 0.1 + r * 0.008, 0.11 - r * 0.03], null, { cast: false }); return g; },
};

export const PROPS = { ...F, ...E };
export const FURNITURE = Object.keys(F);
export const EVIDENCE = Object.keys(E);

/** Build a prop by type; unknown types become a labelled crate so a typo never breaks a scene. */
export function makeProp(type, params = {}) {
  const f = PROPS[type];
  const g = f ? f(params || {}) : F.crate({ s: 0.3 });
  g.userData.type = type;
  if (!g.userData.anchors) g.userData.anchors = {};
  const box = new THREE.Box3().setFromObject(g);
  g.userData.box = box;
  if (!g.userData.size) { const s = new THREE.Vector3(); box.getSize(s); g.userData.size = [s.x, s.y, s.z]; }
  return g;
}
