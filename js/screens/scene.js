// The crime scene in 3D: dollhouse overview or first-person walk, evidence tents, observation points,
// luminol, bloodstain stringing (area of origin) and AR (tabletop diorama / life-size) on iPhone.
import { h, md, esc, icon, toast, sheet, haptic } from '../ui.js';
import { analyseEvidence } from '../case-evidence.js';

export async function render(root, ctx) {
  const { content, store, params } = ctx;
  const kase = await content.getCase(params.id);
  if (!ctx.token()) return;
  if (!kase?.scene3d) { root.append(h('div.empty', { text: 'This case has no 3D scene.' })); return; }
  const [{ THREE, Stage, webglOK, glowTex }, { buildScene }, { makeProp }, sim, ar, IA] = await Promise.all([
    import('../scene/kit.js'), import('../scene/room.js'), import('../scene/props.js'), import('../scene/spatter-sim.js'), import('../scene/ar.js'), import('../scene/interact.js')]);
  if (!ctx.token()) return;
  const st = () => store.caseState(kase.id) || store.setCaseState(kase.id, {});
  st();

  const wrap = h('div.scene-screen');
  const view = h('div.scene-view');
  const pins = h('div.scene-pins');
  wrap.append(view, pins);
  root.append(wrap);
  document.documentElement.classList.add('scene-open');
  if (!webglOK()) { wrap.append(h('div.scene-fallback', h('p', { text: 'Your browser cannot show 3D (WebGL is off).' }), h('a.btn.btn-secondary', { href: `#/case/${kase.id}`, text: 'Back to the case file' }))); return () => document.documentElement.classList.remove('scene-open'); }

  const stage = new Stage(view, { env: 0.22, exposure: 1.05, fov: 62, near: 0.03, far: 60 });
  stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const { scene, camera } = stage;
  const done = () => new Set(Object.keys(st().evidence || {}));
  const built = buildScene(kase.scene3d, { mode: 'web', evidence: kase.evidence, done: done() });
  scene.add(built.root);
  scene.fog = new THREE.FogExp2('#07060a', 0.035);
  const { room } = built;
  const W = room.w, D = room.d, H = room.h;
  const env0 = scene.environmentIntensity;

  // dust motes drifting in the light
  const dust = (() => {
    const n = 260, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * W; pos[i * 3 + 1] = Math.random() * H; pos[i * 3 + 2] = (Math.random() - 0.5) * D; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size: 0.012, map: glowTex(), color: '#ffe8c0', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(g, m); scene.add(p); return p;
  })();

  /* ------------------------------------------------ camera modes */
  let mode = 'orbit';
  const controls = new THREE.OrbitControls(camera, stage.canvas);
  controls.target.set(0, 0.5, 0); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  controls.minDistance = 1.2; controls.maxDistance = Math.max(W, D) * 2.2; controls.maxPolarAngle = Math.PI * 0.47; controls.rotateSpeed = 0.7;
  // overview distance that fits the room on any screen shape (portrait phones need it closer and steeper)
  const fitDist = () => { const a = Math.min(stage.w / stage.h, 1.4), half = Math.tan((camera.fov * Math.PI) / 360); return (Math.max(W, D) * 0.62) / (half * Math.max(a, 0.5)); };
  const overviewDir = new THREE.Vector3(0.42, 0.78, 0.62).normalize();
  const overviewPos = overviewDir.clone().multiplyScalar(Math.min(fitDist(), Math.max(W, D) * 2.4)).add(new THREE.Vector3(0, 0.4, 0));
  camera.position.set(W * 1.6, H * 4, D * 2.6);
  let fly = { from: camera.position.clone(), to: overviewPos.clone(), tFrom: controls.target.clone(), tTo: new THREE.Vector3(0, 0.4, 0), t: 0, dur: 2.4 };

  const walk = { x: built.start.at[0], z: built.start.at[1], yaw: 0, pitch: -0.08, vx: 0, vz: 0, target: null };
  { const lk = built.start.look || [0, 0]; walk.yaw = Math.atan2(-(lk[0] - walk.x), -(lk[1] - walk.z)); }
  const EYE = 1.62;
  function setMode(m) {
    mode = m;
    controls.enabled = m === 'orbit';
    wrap.classList.toggle('walking', m === 'walk');
    modeBtns.forEach((b) => b.classList.toggle('on', b.dataset.m === m));
    if (m === 'walk') {
      if (built.ceiling) built.ceiling.visible = true;
      for (const w of Object.values(built.walls)) w.visible = true;
      camera.rotation.order = 'YXZ';
      fly = null;
      toast('Drag to look · joystick or tap the floor to walk', { ms: 2600 });
    } else {
      fly = { from: camera.position.clone(), to: overviewPos.clone(), tFrom: controls.target.clone(), tTo: new THREE.Vector3(0, 0.4, 0), t: 0, dur: 1.2 };
    }
  }

  // collision: inside the room, outside furniture footprints
  let boxes = [];
  const rebuildBoxes = () => { boxes = built.colliders.map((b) => ({ x0: b.min.x - 0.22, x1: b.max.x + 0.22, z0: b.min.z - 0.22, z1: b.max.z + 0.22 })); };
  rebuildBoxes();
  function collide(x, z) {
    x = Math.max(-W / 2 + 0.3, Math.min(W / 2 - 0.3, x)); z = Math.max(-D / 2 + 0.3, Math.min(D / 2 - 0.3, z));
    for (const b of boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) {
      const d = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z]; const k = d.indexOf(Math.min(...d));
      if (k === 0) x = b.x0; else if (k === 1) x = b.x1; else if (k === 2) z = b.z0; else z = b.z1;
    }
    return [x, z];
  }

  // pointer: drag to look (walk), tap to pick
  let down = null, dragging = null;
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const roomBounds = { x0: -W / 2 + 0.35, x1: W / 2 - 0.35, z0: -D / 2 + 0.35, z1: D / 2 - 0.35 };
  function floorPoint(e) {
    const r = stage.canvas.getBoundingClientRect();
    const rcx = new THREE.Raycaster(); rcx.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    return rcx.ray.intersectPlane(floorPlane, new THREE.Vector3());
  }
  stage.canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX, ly: e.clientY, id: e.pointerId };
    const hit = propHit(e);
    if (hit && hit.act.kind === 'drag' && !(mode === 'walk' && hit.distance > 3.2)) {
      const p = floorPoint(e);
      if (p) { dragging = { a: hit.act, off: hit.act.prop.position.clone().sub(built.root.worldToLocal(p.clone())).setY(0), moved: 0 }; controls.enabled = false; stage.canvas.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); }
    }
  }, { capture: true }); // capture: runs before OrbitControls, so grabbing a chair doesn't also swing the camera
  stage.canvas.addEventListener('pointermove', (e) => {
    if (dragging && down && e.pointerId === down.id) {
      const p = floorPoint(e);
      if (p) { IA.dragTo(dragging.a, p, { bounds: roomBounds, offset: dragging.off }); dragging.moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); }
      return;
    }
    if (!down || e.pointerId !== down.id || mode !== 'walk') return;
    walk.yaw -= (e.clientX - down.lx) * 0.005; walk.pitch = Math.max(-1.2, Math.min(1.1, walk.pitch - (e.clientY - down.ly) * 0.004));
    down.lx = e.clientX; down.ly = e.clientY;
  });
  stage.canvas.addEventListener('pointerup', (e) => {
    if (dragging) {
      const d = dragging; dragging = null; controls.enabled = mode === 'orbit';
      const c = d.a.prop.userData.collider; if (c) { c.setFromObject(d.a.prop); rebuildBoxes(); }
      if (d.moved > 8) { haptic('light'); revealHidden(d.a); down = null; return; }
    }
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
    down = null;
    if (moved < 8 && dt < 400) tap(e);
  });
  function tap(e) {
    const hits = stage.pick(e, built.markers.map((m) => m.obj));
    if (hits.length) { let o = hits[0].object; while (o && !o.name.startsWith('marker-')) o = o.parent; const mk = built.markers.find((m) => m.obj === o); if (mk) { openMarker(mk); return; } }
    const ph = propHit(e);
    if (ph) {
      if (mode === 'walk' && ph.distance > 3.2) { toast('Walk closer to reach it.', { ms: 1400 }); return; }
      if (ph.act.kind === 'drag') { toast('Drag it to move it.', { ms: 1400 }); return; }
      activate(ph.act); return;
    }
    if (mode === 'walk') {
      const fl = stage.pick(e, [built.root.getObjectByName('floor')], false)[0];
      if (fl) { walk.target = [fl.point.x, fl.point.z]; ripple(e.clientX, e.clientY); }
    }
  }
  function ripple(x, y) { const r = h('div.tap-ripple'); r.style.left = `${x}px`; r.style.top = `${y}px`; wrap.append(r); setTimeout(() => r.remove(), 700); }

  // keyboard (desktop)
  const keys = new Set();
  const kd = (e) => { if (e.target.closest?.('input,textarea')) return; keys.add(e.key.toLowerCase()); };
  const ku = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);

  // joystick
  const joy = h('div.joy', h('div.joy-knob'));
  const knob = joy.firstChild;
  let jv = [0, 0], jid = null;
  const jmove = (e) => { const r = joy.getBoundingClientRect(); let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2); const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L; } jv = [dx, dy]; knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`; };
  joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; joy.setPointerCapture(e.pointerId); jmove(e); walk.target = null; e.stopPropagation(); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e); });
  const jend = () => { jid = null; jv = [0, 0]; knob.style.transform = ''; };
  joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
  wrap.append(joy);

  /* ------------------------------------------------ interactive props */
  const acts = built.acts || [];
  const visibleChain = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  function propHit(e) {
    if (!acts.length) return null;
    const hits = stage.pick(e, [built.root]);
    for (const h0 of hits) {
      if (!visibleChain(h0.object) || h0.object.material?.transparent && h0.object.material.opacity < 0.3) continue;
      const a = IA.actOf(h0.object);
      return a ? { act: a, distance: h0.distance } : null; // first solid thing under the finger decides
    }
    return null;
  }
  const revealed = () => new Set(st().revealed || []);
  function revealHidden(a) {
    if (a.hides == null || revealed().has(a.hides)) return;
    store.setCaseState(kase.id, { revealed: [...revealed(), a.hides] });
    const sp = kase.scene3d.spots?.[a.hides]; if (!sp) return;
    haptic('success');
    toast(`Something was hidden here: ${sp.label}`, { type: 'good', ms: 2600 });
    const pe = pinEls.find((p) => p.spot === a.hides);
    setTimeout(() => pe && openSpot(a.hides, pe.el), 700);
  }
  const unlocked = () => new Set(st().unlocked || []);
  /** Use an act (from this scene or from hand mode's diorama): lock check, toggle, feedback, hidden clues. */
  function activate(a, { quiet = false } = {}) {
    const key = a.prop.name;
    if (a.lock && !unlocked().has(key) && a.target < 0.5) { keypad(a, key); return; }
    const to = IA.toggle(a);
    haptic('light');
    if (!quiet && a.kind !== 'spin') toast(IA.actLabel({ ...a, target: 1 - to }).replace(/^(\w+)/, (w) => ({ Open: 'Opened', Close: 'Closed', Draw: 'Drew', 'Switch': 'Switched' })[w] || w), { ms: 1100 });
    if (to > 0.5) revealHidden(a);
  }
  function keypad(a, key) {
    const inp = h('input.answer', { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '• • • •', maxlength: 12 });
    const msg = h('p.small.muted', { text: a.lock.hint ? `Hint: ${a.lock.hint}` : 'It needs a code.' });
    const go = h('button.btn.btn-primary', { text: 'Try the code', onclick: () => {
      if (String(inp.value).trim() === String(a.lock.code)) {
        store.setCaseState(kase.id, { unlocked: [...unlocked(), key] });
        haptic('success'); sh.close(); toast('Click. It opens.', { type: 'good', ms: 1800 });
        setTimeout(() => activate(a, { quiet: true }), 250);
      } else { haptic('error'); inp.value = ''; msg.textContent = 'Wrong code. ' + (a.lock.hint ? `Hint: ${a.lock.hint}` : ''); }
    } });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });
    const sh = sheet({ title: `The ${a.label} is locked`, body: h('div', msg, inp, h('div.sp-actions', go)) });
    setTimeout(() => inp.focus(), 300);
  }

  wrap.__dbg = { acts, stage, activate, get mode() { return mode; }, box: (o) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), camera };

  /* ------------------------------------------------ pins (evidence + observations) */
  const pinEls = [];
  for (const mk of built.markers) {
    const ev = kase.evidence.find((x) => x.id === mk.evidence);
    const el = h('button.pin.pin-ev', { type: 'button', onclick: () => openMarker(mk) }, h('b', { text: mk.n }), h('span', { text: ev?.name || '' }));
    pins.append(el);
    const top = new THREE.Vector3(); mk.obj.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(mk.obj); bb.getCenter(top); top.y = bb.max.y + 0.12;
    pinEls.push({ el, pos: top, kind: 'ev', mk });
  }
  const spotsFound = () => new Set(st().spots || []);
  (kase.scene3d.spots || []).forEach((sp, i) => {
    const el = h('button.pin.pin-spot', { type: 'button', class: spotsFound().has(i) ? 'seen' : '', html: icon('eye', { size: 16 }), 'aria-label': sp.label, onclick: () => openSpot(i, el) });
    pins.append(el);
    const hiddenBy = acts.some((a) => a.hides === i);
    pinEls.push({ el, pos: new THREE.Vector3(...sp.at), kind: 'spot', spot: i, gated: hiddenBy ? () => !revealed().has(i) && !spotsFound().has(i) : null });
  });
  const card = h('div.scene-card', { hidden: true });
  wrap.append(card);
  function openSpot(i, el) {
    const sp = kase.scene3d.spots[i];
    card.replaceChildren(h('div.l-tag', { text: 'Observation' }), h('b', { text: sp.label }), h('p', { html: md(sp.note) }), h('button.icon-btn.card-x', { 'aria-label': 'Close', html: icon('close', { size: 18 }), onclick: () => { card.hidden = true; } }));
    card.hidden = false;
    const f = spotsFound(); if (!f.has(i)) { f.add(i); store.setCaseState(kase.id, { spots: [...f] }); el.classList.add('seen'); haptic('light'); updateHud(); }
    focusOn(new THREE.Vector3(...sp.at));
  }
  function focusOn(p) {
    if (mode !== 'orbit') return;
    const dir = camera.position.clone().sub(controls.target).normalize();
    const dist = Math.min(camera.position.distanceTo(controls.target), 3.2);
    fly = { from: camera.position.clone(), to: p.clone().addScaledVector(dir, dist), tFrom: controls.target.clone(), tTo: p.clone(), t: 0, dur: 0.9 };
  }
  function openMarker(mk) {
    const ev = kase.evidence.find((x) => x.id === mk.evidence);
    if (!ev) return;
    focusOn(mk.pos.clone().setY(mk.pos.y + 0.1));
    haptic('light');
    setTimeout(() => analyseEvidence({ store, kase, ev, content, onClose: () => { refreshTents(); updateHud(); } }), mode === 'orbit' ? 450 : 0);
  }
  function refreshTents() {
    const d = done();
    for (const mk of built.markers) {
      const want = d.has(mk.evidence);
      if (mk.done === want) continue;
      mk.done = want;
      const t = makeProp('evidence-tent', { n: mk.n, done: want });
      t.position.copy(mk.tent.position); t.rotation.copy(mk.tent.rotation); t.scale.copy(mk.tent.scale);
      mk.obj.remove(mk.tent); mk.obj.add(t); mk.tent = t;
    }
  }
  built.markers.forEach((m) => { m.done = done().has(m.evidence); });

  /* ------------------------------------------------ luminol */
  let lum = 0, lumOn = false;
  const emissive = [];
  built.root.traverse((o) => { if (o.isMesh && o.material?.emissiveIntensity > 0.2 && !o.material.userData.base) { o.material.userData.base = o.material.emissiveIntensity; emissive.push(o.material); } });
  const lumMats = [];
  built.luminol.traverse((o) => { if (o.isMesh) lumMats.push(o.material); });
  const veil = h('div.lum-veil'); wrap.append(veil);
  function toggleLuminol() {
    lumOn = !lumOn;
    built.luminol.visible = true;
    wrap.classList.toggle('lum', lumOn);
    lumBtn.classList.toggle('on', lumOn);
    haptic('light');
    if (lumOn) {
      const spray = h('div.spray'); wrap.append(spray); setTimeout(() => spray.remove(), 1400);
      toast(lumMats.length ? 'Luminol sprayed — haem catalyses the glow wherever blood was, even after cleaning.' : 'Luminol sprayed — nothing hidden glows here.', { ms: 3200 });
    }
  }

  /* ------------------------------------------------ bloodstain strings */
  const spatter = []; built.root.traverse((o) => { if (o.userData.sim) spatter.push(o); });
  let strings = null;
  function toggleStrings() {
    if (strings) { scene.remove(strings); strings = null; strBtn.classList.remove('on'); card.hidden = true; return; }
    const all = spatter.flatMap((m) => m.userData.sim.stains.filter((s) => s.plane !== 'floor' && sim.goodStain(s)));
    if (all.length < 3) { toast('Not enough well-formed wall stains to string.'); return; }
    // the analyst picks well-formed stains spread over the pattern
    const pick = all.sort((a, b) => b.W - a.W).slice(0, 16);
    const lines = pick.map((s) => sim.stringLine(s));
    const est = sim.closestPoint(lines);
    const truth = spatter[0].userData.spec.origin;
    strings = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: '#ff2a3d', toneMapped: false });
    lines.forEach((l, i) => {
      const a = new THREE.Vector3(...l.a), u = new THREE.Vector3(...l.u);
      const len = est ? Math.min(4, a.distanceTo(new THREE.Vector3(...est)) + 0.35) : 2;
      const g = new THREE.CylinderGeometry(0.0035, 0.0035, len, 5); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(g, mat); m.position.copy(a); m.lookAt(a.clone().add(u)); m.scale.z = 0.001; m.userData.grow = 0.35 + i * 0.06;
      strings.add(m);
    });
    if (est) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshBasicMaterial({ color: '#ff5a6a', transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }));
      orb.position.set(...est); orb.userData.pulse = true; strings.add(orb);
      const err = Math.hypot(est[0] - truth[0], est[1] - truth[1], est[2] - truth[2]);
      card.replaceChildren(h('div.l-tag', { text: 'Stringing · tangent method' }), h('b', { text: `Area of origin ≈ ${est[1].toFixed(2)} m above the floor` }),
        h('p', { html: md(`${pick.length} well-formed wall stains, each strung back along its long axis at α = arcsin(W/L). The strings converge in a region about ${(err * 100).toFixed(0)} cm from where the drops really started — real drops fly in **curves**, so straight strings place the origin too high and too far out. Report a volume, not a point.`) }),
        h('button.icon-btn.card-x', { 'aria-label': 'Close', html: icon('close', { size: 18 }), onclick: () => { card.hidden = true; } }));
      card.hidden = false;
      focusOn(new THREE.Vector3(...est));
    }
    scene.add(strings);
    strBtn.classList.add('on');
    haptic('light');
  }

  /* ------------------------------------------------ AR */
  const canAR = ar.arSupported();
  let arHref = {};
  if (canAR && kase.scene3d.ar !== false) {
    const warm = () => { ar.prepareAR(kase, 'diorama').then((u) => { arHref.diorama = u; }).catch(() => {}); ar.prepareAR(kase, 'life').then((u) => { arHref.life = u; }).catch(() => {}); };
    (window.requestIdleCallback || setTimeout)(warm, 1500);
  }
  function openARMenu() {
    if (!canAR) {
      const body = h('div',
        h('p', { html: md('AR opens in **Safari on iPhone or iPad**: open this case there, enter the crime scene and tap **AR**. You can stand the scene on your table as a miniature diorama — or place it life-size on the floor and walk through it.') }),
        h('p.small.muted', { text: 'On a Mac you can download the diorama and open it in Preview to turn it in 3D.' }));
      const dl = h('button.btn.btn-secondary', { text: 'Download the 3D diorama (.usdz)', onclick: async () => {
        dl.disabled = true; dl.textContent = 'Building the diorama…';
        try { const bytes = await ar.exportUSDZ(kase, 'diorama'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'model/vnd.usdz+zip' })); a.download = `${kase.title.replace(/[^\w]+/g, '-')}.usdz`; a.click(); dl.textContent = 'Downloaded'; } catch (e) { dl.textContent = 'Export failed'; console.error(e); }
      } });
      body.append(dl);
      const sh0 = sheet({ title: 'See it in AR', body });
      body.prepend(handsOpt(() => sh0.close()));
      return;
    }
    const go = (m) => {
      if (!arHref[m]) { toast('Preparing the AR model… tap again in a moment.', { ms: 2000 }); ar.prepareAR(kase, m).then((u) => { arHref[m] = u; }); return; }
      ar.launchAR(arHref[m], m); sh.close();
    };
    const body = h('div.ar-menu',
      h('button.ar-opt', { type: 'button', onclick: () => go('diorama') }, h('b', { text: 'Tabletop diorama' }), h('span.small.muted', { text: 'A 1:16 miniature on a plinth. Put it on a table, walk around it, lean in close.' })),
      h('button.ar-opt', { type: 'button', onclick: () => go('life') }, h('b', { text: 'Life-size' }), h('span.small.muted', { text: 'The room at 1:1 on your floor — two walls stand, the rest is open. Walk through the scene.' })),
      handsOpt(() => sh.close()),
      h('p.small.muted', { text: 'Clear some floor space for life-size. Evidence tents carry the same numbers as in the case file.' }));
    const sh = sheet({ title: 'See it in AR', body });
  }

  /* ------------------------------------------------ hand control (camera + hand tracking) */
  const handsOpt = (closeSheet) => h('button.ar-opt.ar-opt-hands', { type: 'button', onclick: () => { closeSheet(); openHands(); } },
    h('b', { html: `${icon('hand', { size: 18 })} Hand control` }),
    h('span.small.muted', { text: 'The diorama floats over your camera. Pinch the air to turn it, pull two hands apart to zoom, pinch a number to open the evidence.' }));
  async function openHands() {
    if (!navigator.mediaDevices?.getUserMedia) { toast('This browser has no camera access.', { type: 'bad' }); return; }
    const { openHandsMode } = await import('../scene/hands-mode.js');
    stage.paused = true;
    const hm = openHandsMode({ kase, isDone: (mk) => done().has(mk.evidence), onAct: (a) => activate(a), onDragEnd: (a) => revealHidden(a), onClose: () => { stage.paused = false; handsClose = null; },
      onEvidence: (mk) => { const ev = kase.evidence.find((x) => x.id === mk.evidence); if (ev) analyseEvidence({ store, kase, ev, content, onClose: () => { hm.refreshPins(); refreshTents(); updateHud(); } }); } });
    handsClose = hm.close;
  }
  let handsClose = null;

  /* ------------------------------------------------ HUD */
  const analysed = () => built.markers.filter((m) => done().has(m.evidence)).length;
  const hudProg = h('span.hud-prog');
  const updateHud = () => { hudProg.textContent = `${analysed()}/${built.markers.length} evidence · ${spotsFound().size}/${(kase.scene3d.spots || []).length} observations`; };
  updateHud();
  const modeBtns = [h('button.seg-btn.on', { type: 'button', dataset: { m: 'orbit' }, html: `${icon('grid', { size: 16 })}<span>Overview</span>`, onclick: () => setMode('orbit') }),
    h('button.seg-btn', { type: 'button', dataset: { m: 'walk' }, html: `${icon('user', { size: 16 })}<span>Walk</span>`, onclick: () => setMode('walk') })];
  const lumBtn = h('button.hud-btn', { type: 'button', html: `${icon('sparkles', { size: 18 })}<span>Luminol</span>`, onclick: toggleLuminol });
  const strBtn = spatter.length ? h('button.hud-btn', { type: 'button', html: `${icon('target', { size: 18 })}<span>Strings</span>`, onclick: toggleStrings }) : null;
  const evBtn = h('button.hud-btn', { type: 'button', html: `${icon('list', { size: 18 })}<span>Evidence</span>`, onclick: evidenceList });
  const arBtn = kase.scene3d.ar !== false ? h('button.hud-btn.ar-btn', { type: 'button', html: `${icon('camera', { size: 18 })}<span>AR</span>`, onclick: openARMenu }) : null;
  wrap.append(
    h('div.hud-top', h('button.icon-btn.hud-back', { 'aria-label': 'Back to the case file', html: icon('back'), onclick: () => ctx.nav(`case/${kase.id}`) }),
      h('div.hud-title', h('div.hud-kicker', { text: 'Scene of crime' }), h('div.hud-name', { text: kase.title }), hudProg)),
    h('div.hud-bottom', h('div.seg', modeBtns), h('div.hud-actions', lumBtn, strBtn, evBtn, arBtn)),
    h('div.scene-intro', h('div.intro-kicker', { text: 'Unit Nocturne · Velmora' }), h('div.intro-title', { text: kase.title }), h('div.intro-sub', { text: kase.victim?.name ? `In memory of ${kase.victim.name}` : '' })));
  function evidenceList() {
    const d = done();
    const body = h('div.plain-list', built.markers.slice().sort((a, b) => a.n - b.n).map((mk) => {
      const ev = kase.evidence.find((x) => x.id === mk.evidence);
      return h('button.plain-row', { type: 'button', onclick: () => { sh.close(); openMarker(mk); } }, h('b.tent-no', { text: mk.n }), h('span.grow', { text: ev?.name || '' }), d.has(mk.evidence) ? h('span.ev-ok', { html: icon('check', { size: 16 }) }) : h('span.chev', { html: icon('chevron', { size: 16 }) }));
    }));
    const sh = sheet({ title: 'Marked evidence', body });
  }

  /* ------------------------------------------------ frame loop */
  const tmp = new THREE.Vector3(), rc = new THREE.Raycaster();
  const occluders = []; built.root.traverse((o) => { if (o.isMesh && !o.parent?.name?.startsWith('marker-')) occluders.push(o); });
  let frame = 0;
  stage.tick((dt, t) => {
    frame++;
    IA.stepActs(acts, dt);
    // camera
    if (mode === 'orbit') {
      if (fly) { fly.t = Math.min(1, fly.t + dt / fly.dur); const e = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; camera.position.lerpVectors(fly.from, fly.to, e); controls.target.lerpVectors(fly.tFrom, fly.tTo, e); if (fly.t >= 1) fly = null; }
      controls.update();
      if (built.ceiling) built.ceiling.visible = false;
      for (const w of Object.values(built.walls)) { const f = w.userData.frame; w.visible = tmp.copy(camera.position).sub(f.start).dot(f.n) > -0.05; }
    } else {
      let fx = 0, fz = 0;
      const fwd = -(jv[1]) + (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      const str = jv[0] + (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
      if (keys.has('arrowleft')) walk.yaw += dt * 1.6; if (keys.has('arrowright')) walk.yaw -= dt * 1.6;
      const sy = Math.sin(walk.yaw), cy = Math.cos(walk.yaw);
      if (fwd || str) { fx = -sy * fwd + cy * str; fz = -cy * fwd - sy * str; walk.target = null; }
      else if (walk.target) { const dx = walk.target[0] - walk.x, dz = walk.target[1] - walk.z, L = Math.hypot(dx, dz); if (L < 0.08) walk.target = null; else { fx = dx / L; fz = dz / L; const want = Math.atan2(-dx, -dz); let dy = want - walk.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); walk.yaw += dy * Math.min(1, dt * 3); } }
      const sp = 1.5;
      walk.vx += (fx * sp - walk.vx) * Math.min(1, dt * 8); walk.vz += (fz * sp - walk.vz) * Math.min(1, dt * 8);
      [walk.x, walk.z] = collide(walk.x + walk.vx * dt, walk.z + walk.vz * dt);
      const bob = Math.hypot(walk.vx, walk.vz) > 0.2 ? Math.sin(t * 9) * 0.012 : 0;
      camera.position.set(walk.x, EYE + bob, walk.z);
      camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
    }
    // luminol fade
    const lt = lumOn ? 1 : 0; lum += (lt - lum) * Math.min(1, dt * 2.2);
    for (const l of built.lights.list) l.intensity = l.userData.base * (1 - 0.94 * lum);
    scene.environmentIntensity = env0 * (1 - 0.93 * lum);
    for (const m of emissive) m.emissiveIntensity = m.userData.base * (1 - 0.9 * lum);
    for (const m of lumMats) m.opacity = lum * (0.85 + 0.15 * Math.sin(t * 3));
    if (!lumOn && lum < 0.01) built.luminol.visible = false;
    veil.style.opacity = lum;
    dust.material.opacity = 0.5 * (1 - lum);
    // dust drift
    const pa = dust.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) { let y = pa.getY(i) + dt * 0.02; if (y > H) y = 0; pa.setY(i, y); } pa.needsUpdate = true;
    // strings growth + orb pulse
    if (strings) strings.children.forEach((m) => { if (m.userData.grow != null) { m.userData.grow -= dt; if (m.userData.grow < 0) m.scale.z = Math.min(1, m.scale.z + dt * 1.4); } if (m.userData.pulse) m.scale.setScalar(1 + Math.sin(t * 3) * 0.12); });
    // tents bob a little in overview for findability
    for (const mk of built.markers) mk.tent.position.y = mode === 'orbit' ? 0.005 + Math.max(0, Math.sin(t * 2 + mk.n)) * 0.01 : 0;
    // pins
    const check = frame % 3 === 0;
    for (const p of pinEls) {
      const s = stage.project(p.pos);
      const dist = camera.position.distanceTo(p.pos);
      const far = mode === 'walk' ? dist > 4.2 : false;
      if (!s || s.x < -40 || s.y < -40 || s.x > stage.w + 40 || s.y > stage.h + 40 || far || (check ? (p.gate = p.gated?.()) : p.gate)) { p.el.style.opacity = 0; p.el.style.pointerEvents = 'none'; continue; }
      if (check) {
        rc.set(camera.position, tmp.copy(p.pos).sub(camera.position).normalize()); rc.far = dist - 0.12;
        const hit = rc.intersectObjects(occluders, false).find((x) => x.object.visible && x.object.parent?.visible !== false);
        p.hidden = !!hit;
      }
      p.el.style.transform = `translate(${s.x}px, ${s.y}px)`;
      p.el.style.opacity = p.hidden ? (p.kind === 'ev' ? 0.35 : 0) : 1;
      p.el.style.pointerEvents = p.hidden && p.kind === 'spot' ? 'none' : 'auto';
      p.small = mode === 'orbit' && dist > 6;
      p.el.classList.toggle('compact', p.small || !!p.clash);
      if (!p.el.classList.contains('compact') && !p.fullW) p.fullW = p.el.offsetWidth;
      p.sx = s.x; p.sy = s.y; p.dist = dist; p.vis = true;
    }
    // declutter: nearer evidence pins keep their label; a farther one that would overlap shrinks to its number
    if (check) {
      const taken = [];
      pinEls.filter((p) => p.kind === 'ev' && p.vis).sort((a, b) => a.dist - b.dist).forEach((p, k) => {
        const w = p.small ? 30 : (p.fullW || 160);
        const r = { x0: p.sx - 15, x1: p.sx - 15 + w, y0: p.sy - 15, y1: p.sy + 15 };
        const clash = taken.some((q) => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0);
        p.clash = clash; if (clash) r.x1 = r.x0 + 30;
        p.el.style.zIndex = String(100 - k);
        taken.push(r);
      });
    }
    for (const p of pinEls) p.vis = false;
  });

  setTimeout(() => wrap.querySelector('.scene-intro')?.classList.add('gone'), 2600);
  if (acts.length && !sessionStorage.getItem('kn-act-tip')) setTimeout(() => { sessionStorage.setItem('kn-act-tip', '1'); toast('Tip: tap drawers, doors, books and lamps — drag chairs.', { ms: 3600 }); }, 3200);
  return () => {
    handsClose?.();
    document.documentElement.classList.remove('scene-open');
    window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
    controls.dispose(); stage.dispose();
  };
}
