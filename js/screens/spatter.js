// Spatter lab: a hidden impact in a gridded training room. Measure stains (α = arcsin W/L, directionality),
// string them back in 3D, estimate the true origin (strings run too high), then watch the real curved
// flights replay. Every pattern is a fresh physical simulation (gravity + air drag).
import { h, md, esc, icon, toast, haptic } from '../ui.js';

export async function render(root, ctx) {
  const { store } = ctx;
  const [{ THREE, Stage, TEX, webglOK, rng }, sim, { spatterMesh }] = await Promise.all([import('../scene/kit.js'), import('../scene/spatter-sim.js'), import('../scene/stains.js')]);
  if (!ctx.token()) return;
  const wrap = h('div.spatter-screen.scene-screen');
  const view = h('div.scene-view');
  wrap.append(view); root.append(wrap);
  document.documentElement.classList.add('scene-open');
  if (!webglOK()) { wrap.append(h('div.scene-fallback', h('p', { text: 'The spatter lab needs WebGL.' }), h('a.btn.btn-secondary', { href: '#/lab', text: 'Back to the Lab' }))); return () => document.documentElement.classList.remove('scene-open'); }

  const stage = new Stage(view, { env: 0.6, exposure: 1.0, fov: 55, near: 0.02, far: 40, bg: '#0d0c0e' });
  const { scene, camera } = stage;
  const RW = 4, RD = 3, RH = 2.6, WALLZ = -RD / 2;
  // training room: grid wall + grid floor (each grid square 10 cm, bold lines every 50 cm)
  const gridMat = (rx, ry) => { const t = TEX.grid().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(RW, RH), gridMat(RW / 1, RH / 1)); wall.position.set(0, RH / 2, WALLZ); wall.receiveShadow = true; scene.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), gridMat(RW, RD)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(RD, RH), new THREE.MeshStandardMaterial({ color: '#d9d6cf', roughness: 0.95 })); side.position.set(-RW / 2, RH / 2, 0); side.rotation.y = Math.PI / 2; scene.add(side);
  scene.add(new THREE.HemisphereLight('#ffffff', '#6a6660', 1.1));
  const key = new THREE.DirectionalLight('#fff6e8', 1.6); key.position.set(1.5, 3, 2); key.castShadow = true; scene.add(key);

  const controls = new THREE.OrbitControls(camera, stage.canvas);
  controls.target.set(0, 1.05, WALLZ); controls.enableDamping = true; controls.minDistance = 0.4; controls.maxDistance = 5; controls.maxPolarAngle = Math.PI * 0.52;
  camera.position.set(0.35, 1.25, 1.45); controls.update();
  stage.tick(() => controls.update());

  const planes = [
    { id: 'wall', point: [0, 0, WALLZ], normal: [0, 0, 1], bounds: (p) => Math.abs(p[0]) < RW / 2 && p[1] > 0 && p[1] < RH },
    { id: 'floor', point: [0, 0, 0], normal: [0, 1, 0], bounds: (p) => Math.abs(p[0]) < RW / 2 && p[2] > WALLZ && p[2] < RD / 2 },
  ];
  const SCALE = 3.2; // stains drawn 3.2× real size so they read on a phone; measurements use real size

  let S = null; // current pattern state
  const layer = new THREE.Group(); scene.add(layer);
  function newPattern() {
    layer.clear();
    const r = rng((Date.now() & 0xffff) + 7);
    const origin = [r.f(-0.7, 0.7), r.f(0.7, 1.6), WALLZ + r.f(0.35, 1.0)];
    const out = sim.simulateImpact({ origin, aim: [r.f(-0.25, 0.25), r.f(0.05, 0.45), -1], spread: r.f(38, 55), count: 70, speeds: [2.5, 7.5], planes, seed: r.i(1, 1e6) });
    const mesh = spatterMesh(out.stains, { scale: SCALE }); layer.add(mesh);
    S = { origin, stains: out.stains, flights: out.flights, wallStains: out.stains.filter((s) => s.plane === 'wall'), chosen: [], step: 'measure', firstDone: false, guess: null, strings: null };
    sel.clear(); drawPanel();
  }

  // selection rings
  const sel = new Map();
  const ringMat = new THREE.MeshBasicMaterial({ color: '#f3c614', toneMapped: false, transparent: true, opacity: 0.9, depthTest: false });
  function ring(s, on) {
    if (!on) { const m = sel.get(s.id); if (m) { layer.remove(m); sel.delete(s.id); } return; }
    const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(s.L, s.W) * SCALE * 0.75, Math.max(s.L, s.W) * SCALE * 0.75 + 0.004, 32), ringMat);
    m.position.set(s.p[0], s.p[1], s.p[2] + 0.003); m.renderOrder = 9; layer.add(m); sel.set(s.id, m);
  }

  // tap a stain
  let down = null;
  stage.canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  stage.canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down = null; return; }
    down = null;
    if (!S || S.step !== 'measure') return;
    const hit = stage.pick(e, [wall], false)[0];
    if (!hit) return;
    let best = null, bd = 0.09;
    for (const s of S.wallStains) { const d = Math.hypot(s.p[0] - hit.point.x, s.p[1] - hit.point.y); if (d < bd) { bd = d; best = s; } }
    if (best) { haptic('light'); inspect(best); }
  });

  /* ---------------- panel */
  const panel = h('div.sp-panel');
  wrap.append(
    h('div.hud-top', h('button.icon-btn.hud-back', { 'aria-label': 'Back', html: icon('back'), onclick: () => ctx.nav('lab') }),
      h('div.hud-title', h('div.hud-kicker', { text: 'Bloodstain pattern analysis' }), h('div.hud-name', { text: 'Spatter lab' }))),
    panel);

  function stepper() {
    const steps = [['measure', 'Measure'], ['string', 'String'], ['estimate', 'Estimate'], ['reveal', 'Reveal']];
    const k = steps.findIndex(([id]) => id === S.step);
    return h('div.sp-steps', steps.map(([id, l], i) => h('span', { class: i < k ? 'done' : i === k ? 'on' : '', text: `${i + 1} ${l}` })));
  }
  function drawPanel(extra = null) {
    const parts = [stepper()];
    if (S.step === 'measure') {
      parts.push(h('p', { html: md(`An impact happened somewhere in this room. **Tap stains on the wall** to examine them under the loupe, and keep **at least 4 well-formed ones** (${S.chosen.length} chosen). Good stains are clear ellipses, neither round (α > ~65°) nor smeared (α < ~15°), spread over the pattern.`) }));
      if (extra) parts.push(extra);
      parts.push(h('div.sp-actions', h('button.btn.btn-primary', { text: `String ${S.chosen.length} stains`, disabled: S.chosen.length < 4, onclick: doStrings }), h('button.btn.btn-ghost', { text: 'New pattern', onclick: newPattern })));
    } else if (S.step === 'estimate') {
      const est = S.est;
      const slider = h('input.sp-range', { type: 'range', min: 0, max: 2.2, step: 0.01, value: Math.max(0, est[1] - 0.15).toFixed(2) });
      const out = h('b', { text: `${Number(slider.value).toFixed(2)} m` });
      slider.oninput = () => { out.textContent = `${Number(slider.value).toFixed(2)} m`; marker.position.y = Number(slider.value); };
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), new THREE.MeshBasicMaterial({ color: '#5fb0ff', toneMapped: false }));
      marker.position.set(est[0], Number(slider.value), est[2]); layer.add(marker); S.guessMarker = marker;
      parts.push(h('p', { html: md(`The strings converge **${est[1].toFixed(2)} m** above the floor and **${(est[2] - WALLZ).toFixed(2)} m** out from the wall. But real drops fly in arcs and strike steeper than they left. **Where was the blood source really?** Set your height.`) }),
        h('div.sp-slider', h('span.small.muted', { text: 'Height' }), slider, out),
        h('div.sp-actions', h('button.btn.btn-primary', { text: 'Reveal the truth', onclick: () => reveal(Number(slider.value)) })));
    } else if (S.step === 'reveal') {
      parts.push(extra, h('div.sp-actions', h('button.btn.btn-primary', { text: 'New pattern', onclick: newPattern })));
    }
    panel.replaceChildren(...parts);
  }

  /* ---------------- loupe */
  function loupeCanvas(s, showAngle) {
    const c = document.createElement('canvas'); const Wpx = 220, Hpx = 180; c.width = Wpx * 2; c.height = Hpx * 2; c.style.width = `${Wpx}px`; c.style.height = `${Hpx}px`;
    const g = c.getContext('2d'); g.scale(2, 2);
    g.fillStyle = '#eceae4'; g.fillRect(0, 0, Wpx, Hpx);
    const mm = Math.min(120 / (s.L * 1000), 26); // px per mm
    g.strokeStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < Wpx; x += mm) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hpx); g.stroke(); } for (let y = 0; y < Hpx; y += mm) { g.beginPath(); g.moveTo(0, y); g.lineTo(Wpx, y); g.stroke(); }
    const cx = Wpx / 2, cy = Hpx / 2 + 6, rw = (s.W * 1000 * mm) / 2, rl = (s.L * 1000 * mm) / 2;
    g.fillStyle = '#5a0710'; g.beginPath(); g.ellipse(cx, cy, rw, rl, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx - rw * 0.5, cy - rl * 0.75); g.quadraticCurveTo(cx, cy - rl * 1.9, cx + rw * 0.5, cy - rl * 0.75); g.fill();
    g.strokeStyle = '#1d6fd1'; g.fillStyle = '#1d6fd1'; g.lineWidth = 1.5; g.font = '600 11px -apple-system, sans-serif';
    g.beginPath(); g.moveTo(cx - rw, cy + rl + 10); g.lineTo(cx + rw, cy + rl + 10); g.stroke(); g.fillText(`W ${(s.W * 1000).toFixed(1)} mm`, cx - 30, cy + rl + 24);
    g.beginPath(); g.moveTo(cx + rw + 12, cy - rl); g.lineTo(cx + rw + 12, cy + rl); g.stroke(); g.fillText(`L ${(s.L * 1000).toFixed(1)} mm`, cx + rw + 16, cy + 4);
    g.fillStyle = '#7a6a50'; g.fillText('↑ direction of travel (tail)', 8, 14);
    if (showAngle) { g.fillStyle = '#111'; g.font = '700 12px -apple-system, sans-serif'; g.fillText(`α = ${(s.alpha * 180 / Math.PI).toFixed(1)}°`, 8, Hpx - 8); }
    return c;
  }
  function inspect(s) {
    const chosen = S.chosen.includes(s.id);
    const good = sim.goodStain(s);
    const deg = (s.alpha * 180) / Math.PI;
    const box = h('div.sp-loupe');
    const reason = s.alpha > 1.15 ? 'Nearly round (α > 66°): a tiny error in W or L swings α a lot, and the direction is unclear.' : s.alpha < 0.2 ? 'Very elongated (α < 12°): the edge is ragged and L is hard to measure.' : s.W < 0.0012 ? 'Too small to measure reliably.' : 'Well-formed ellipse with a clear tail.';
    const use = h('button.btn.btn-secondary.btn-sm', { text: chosen ? 'Remove' : 'Use this stain', onclick: () => {
      if (chosen) { S.chosen = S.chosen.filter((x) => x !== s.id); ring(s, false); }
      else { if (!good) toast('A poor stain — an analyst would skip it. Used anyway.', { type: 'bad', ms: 2600 }); S.chosen.push(s.id); ring(s, true); }
      drawPanel();
    } });
    if (!S.firstDone) {
      const inp = h('input.answer.sp-in', { type: 'text', inputmode: 'decimal', placeholder: 'α in degrees' });
      const ok = h('button.btn.btn-primary.btn-sm', { text: 'Check', onclick: () => {
        const v = parseFloat(String(inp.value).replace(',', '.'));
        if (!Number.isFinite(v)) return;
        const right = Math.abs(v - deg) <= 1.5;
        store.recordAttempt({ id: 'drill:spatter-lab:alpha', kind: 'drill', topic: 'foren-bloodstain', result: right ? 'correct' : 'wrong', prompt: `Impact angle for W ${(s.W * 1000).toFixed(1)} mm, L ${(s.L * 1000).toFixed(1)} mm`, given: String(v), expected: deg.toFixed(1) });
        haptic(right ? 'success' : 'error');
        S.firstDone = true;
        toast(right ? `Right: α = arcsin(W/L) = ${deg.toFixed(1)}°. The loupe computes the rest for you.` : `α = arcsin(${(s.W * 1000).toFixed(1)}/${(s.L * 1000).toFixed(1)}) = ${deg.toFixed(1)}°. The loupe computes the rest for you.`, { type: right ? 'good' : 'bad', ms: 4200 });
        inspect(s);
      } });
      box.append(loupeCanvas(s, false), h('div.sp-loupe-side', h('p.small', { html: md('First one by hand: **α = arcsin(W/L)**') }), inp, ok));
    } else {
      box.append(loupeCanvas(s, true), h('div.sp-loupe-side', h('p.small', { class: good ? 'good-text' : 'warn-text', text: reason }), use));
    }
    drawPanel(box);
  }

  /* ---------------- strings */
  function doStrings() {
    const chosen = S.stains.filter((s) => S.chosen.includes(s.id));
    const lines = chosen.map((s) => sim.stringLine(s));
    const est = sim.closestPoint(lines);
    if (!est) { toast('The strings are parallel — choose stains from different parts of the pattern.'); return; }
    S.est = est;
    const mat = new THREE.MeshBasicMaterial({ color: '#e0142c', toneMapped: false });
    const grp = new THREE.Group();
    lines.forEach((l) => {
      const a = new THREE.Vector3(...l.a), u = new THREE.Vector3(...l.u);
      const len = a.distanceTo(new THREE.Vector3(...est)) + 0.3;
      const g = new THREE.CylinderGeometry(0.003, 0.003, len, 5); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(g, mat); m.position.copy(a); m.lookAt(a.clone().add(u)); grp.add(m);
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff5a6a', transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false }));
    orb.position.set(...est); grp.add(orb);
    layer.add(grp); S.strings = grp;
    camera.position.set(1.9, 1.5, 0.6); controls.target.set(est[0], est[1] * 0.8, (est[2] + WALLZ) / 2);
    S.step = 'estimate'; haptic('light'); drawPanel();
  }

  /* ---------------- reveal */
  function reveal(guessH) {
    const o = S.origin;
    const flightMat = new THREE.LineBasicMaterial({ color: '#5fb0ff', transparent: true, opacity: 0.85, toneMapped: false });
    S.stains.forEach((s, i) => {
      if (!S.chosen.includes(s.id) && i % 4) return;
      const pts = S.flights[i].map((p) => new THREE.Vector3(...p));
      layer.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), flightMat));
    });
    const truth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), new THREE.MeshBasicMaterial({ color: '#3fd17a', toneMapped: false }));
    truth.position.set(...o); layer.add(truth);
    const errS = S.est[1] - o[1], errG = guessH - o[1];
    const right = Math.abs(errG) <= 0.15;
    store.recordAttempt({ id: 'drill:spatter-lab:origin', kind: 'drill', topic: 'foren-bloodstain-adv', result: right ? 'correct' : Math.abs(errG) <= 0.3 ? 'almost' : 'wrong', prompt: 'Estimate the true height of the blood source from strung spatter', given: guessH.toFixed(2), expected: o[1].toFixed(2) });
    haptic(right ? 'success' : 'error');
    S.step = 'reveal';
    drawPanel(h('div', h('p', { html: md(`True source (green): **${o[1].toFixed(2)} m** high, ${(o[2] - WALLZ).toFixed(2)} m from the wall. The blue lines are the real flight paths — curved by gravity and slowed by air drag.`) }),
      h('table.sp-table', h('tr', h('td', { text: 'Straight strings' }), h('td', { text: `${S.est[1].toFixed(2)} m` }), h('td', { class: Math.abs(errS) < 0.1 ? 'good-text' : 'warn-text', text: `${errS >= 0 ? '+' : ''}${(errS * 100).toFixed(0)} cm` })),
        h('tr', h('td', { text: 'Your estimate' }), h('td', { text: `${guessH.toFixed(2)} m` }), h('td', { class: right ? 'good-text' : 'warn-text', text: `${errG >= 0 ? '+' : ''}${(errG * 100).toFixed(0)} cm` }))),
      h('p.small.muted', { html: md(errS > 0 ? '**Rule:** the tangent method overestimates the height — a falling drop arrives steeper than it left. Slow drops and far stains make it worse; use stains close to the convergence.' : 'This time the strings came out low — fast, flat drops hit the wall still rising, so the bias can flip. That is why the area of origin is reported as a volume with its uncertainty.') })));
    camera.position.set(2.2, 1.6, 1.2); controls.target.set(o[0], o[1] * 0.8, (o[2] + WALLZ) / 2);
  }

  newPattern();
  wrap.__sp = { get S() { return S; }, inspect, doStrings, reveal };
  toast('Tap a stain on the wall to put it under the loupe.', { ms: 3000 });
  return () => { document.documentElement.classList.remove('scene-open'); controls.dispose(); stage.dispose(); };
}
