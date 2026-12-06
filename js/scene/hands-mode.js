// Hand mode: the case's tabletop diorama floats over the live camera image and is steered with bare hands
// (MediaPipe hand landmarks, on-device). Gestures:
//   pinch + move ............ turn (left/right) and tilt (up/down), with a little momentum
//   pinch with both hands ... zoom (pull apart / together) and spin (turn like a steering wheel)
//   quick pinch on a number . open that evidence
//   open palm, hold ......... reset the view
//   touch also works: drag to turn, two fingers to zoom, tap a prop
// Tracking: one MediaPipe pass per camera frame (requestVideoFrameCallback), pinch from the 3D hand model in metres,
// One Euro filtered pinch point, 220 ms dropout grace so a grab survives a missed frame.
// The tracker (vendor/mediapipe, ~23 MB) loads on first use; the service worker keeps it for offline use.
import { THREE, Stage } from './kit.js';
import { buildARModel } from './ar.js';
import { actOf, stepActs, dragTo } from './interact.js';
import { h, icon, toast, haptic } from '../ui.js';

const MP = new URL('../../vendor/mediapipe/', import.meta.url).href;
let trackerP = null;
function loadTracker() {
  trackerP ||= (async () => {
    const { FilesetResolver, HandLandmarker } = await import('../../vendor/mediapipe/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(MP.replace(/\/$/, ''));
    const make = (delegate) => HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${MP}hand_landmarker.task`, delegate },
      runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    try { return await make('GPU'); } catch { return make('CPU'); }
  })();
  trackerP.catch(() => { trackerP = null; });
  return trackerP;
}

// hand skeleton (MediaPipe's 21 landmarks)
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Open hand mode over the current screen.
 * onEvidence(marker) is called when the player pinch-taps an evidence number.
 */
export function openHandsMode({ kase, isDone = () => false, onEvidence = () => {}, onAct = () => {}, onDragEnd = () => {}, onClose = () => {} }) {
  const wrap = h('div.hands-mode');
  const video = h('video.hands-video', { autoplay: '', muted: '', playsinline: '' });
  video.muted = true; video.playsInline = true;
  const glHost = h('div.hands-gl');
  const over = h('canvas.hands-over');
  const pins = h('div.hands-pins');
  const status = h('div.hands-status', h('div.hands-spin'), h('span', { text: 'Starting the camera…' }));
  const setStatus = (t, spin = true) => { status.hidden = !t; status.replaceChildren(spin ? h('div.hands-spin') : '', h('span', { text: t || '' })); };
  const help = h('div.hands-help',
    h('div.hands-help-wide', h('b', { text: 'Prop the phone up, sit back ~40 cm' }), h('span', { text: 'one hand in view, palm towards the screen' })),
    h('div', h('b', { text: 'Pinch + move' }), h('span', { text: 'turn & tilt' })),
    h('div', h('b', { text: 'Pinch with both hands' }), h('span', { text: 'zoom & spin' })),
    h('div', h('b', { text: 'Quick pinch on a number' }), h('span', { text: 'open evidence' })),
    h('div', h('b', { text: 'Quick pinch on a drawer, lamp…' }), h('span', { text: 'open · switch' })),
    h('div', h('b', { text: 'Pinch a chair + move' }), h('span', { text: 'push it around' })),
    h('div', h('b', { text: 'Hold an open palm' }), h('span', { text: 'reset view' })));
  let facing = 'user'; // front camera: prop the phone up, hands free, you see what you do
  const btnClose = h('button.icon-btn.hands-x', { type: 'button', 'aria-label': 'Close hand mode', html: icon('close', { size: 20 }), onclick: () => close() });
  const btnFlip = h('button.hud-btn', { type: 'button', html: `${icon('repeat', { size: 18 })}<span>Camera</span>`, onclick: () => { facing = facing === 'user' ? 'environment' : 'user'; startCamera(); } });
  const btnHelp = h('button.hud-btn', { type: 'button', html: `${icon('info', { size: 18 })}<span>Gestures</span>`, onclick: () => { help.hidden = !help.hidden; } });
  const btnReset = h('button.hud-btn', { type: 'button', html: `${icon('target', { size: 18 })}<span>Reset</span>`, onclick: () => resetView() });
  wrap.append(video, glHost, over, pins,
    h('div.hands-top', h('div.hud-title', h('div.hud-kicker', { text: 'Hand control' }), h('div.hud-name', { text: kase.title })), btnClose),
    status, help, h('div.hands-bar', btnFlip, btnHelp, btnReset));
  document.body.append(wrap);
  document.documentElement.classList.add('hands-open');

  /* ------------------------------------------------ 3D */
  const stage = new Stage(glHost, { alpha: true, env: 0.9, fov: 38, near: 0.01, far: 50, exposure: 1.1 });
  const { scene, camera } = stage;
  scene.add(new THREE.HemisphereLight('#fff4e0', '#3a3040', 1.2));
  const key = new THREE.DirectionalLight('#fff1dc', 2.2); key.position.set(1.2, 2.4, 1.6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 6 }); scene.add(key);
  const model = buildARModel(kase, 'diorama');
  const room = model.userData.room;
  const fit = 1 / ((Math.max(room.w, room.d) + 0.6) / 16); // diorama is 1:16; make its plinth ~1 unit wide
  const tiltG = new THREE.Group(), yawG = new THREE.Group();
  yawG.add(model); tiltG.add(yawG); scene.add(tiltG);
  model.position.y -= 0.03;
  tiltG.scale.setScalar(fit);
  // keep the whole plinth in frame for any screen shape (portrait phones have a narrow horizontal view)
  const fitCam = () => {
    const tv = Math.tan((camera.fov * Math.PI) / 360), th = tv * (camera.aspect || 0.5);
    const d = Math.max(0.62 / th, 0.55 / tv);
    camera.position.set(0, d * 0.36, d); camera.lookAt(0, 0.06, 0);
  };
  fitCam();
  const markers = model.userData.markers || [];
  const acts = model.userData.acts || [];
  const rcH = new THREE.Raycaster();
  const visibleChain = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  function rayAt(pt) { rcH.setFromCamera(new THREE.Vector2((pt.x / wrap.clientWidth) * 2 - 1, -(pt.y / wrap.clientHeight) * 2 + 1), camera); return rcH; }
  function actAt(pt) {
    for (const hh of rayAt(pt).intersectObject(model, true)) { if (!visibleChain(hh.object)) continue; return actOf(hh.object); }
    return null;
  }
  // the floor of the miniature room, in world space, for dragging chairs
  function floorHit(a, pt) {
    const par = a.prop.parent;
    const n = new THREE.Vector3(0, 1, 0).transformDirection(par.matrixWorld);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, par.localToWorld(new THREE.Vector3(0, 0, 0)));
    return rayAt(pt).ray.intersectPlane(plane, new THREE.Vector3());
  }
  const bounds = { x0: -room.w / 2 + 0.35, x1: room.w / 2 - 0.35, z0: -room.d / 2 + 0.35, z1: room.d / 2 - 0.35 };

  // view state (targets + smoothed)
  const V = { yaw: -0.5, tilt: 0.12, zoom: 1, vy: 0 };
  const S = { ...V };
  function resetView() { Object.assign(V, { yaw: -0.5, tilt: 0.12, zoom: 1, vy: 0 }); haptic('light'); }

  // evidence pins
  const pinEls = markers.map((mk) => {
    const el = h('button.pin.pin-ev.compact', { type: 'button', onclick: () => onEvidence(mk) }, h('b', { text: mk.n }));
    pins.append(el);
    return { mk, el, w: new THREE.Vector3() };
  });
  const refreshPins = () => pinEls.forEach((p) => p.el.classList.toggle('done', !!isDone(p.mk)));
  refreshPins();

  /* ------------------------------------------------ camera */
  let stream = null, closed = false;
  async function startCamera() {
    stream?.getTracks().forEach((t) => t.stop());
    try {
      // small frames track faster and the model only needs ~256 px anyway
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false });
      video.srcObject = stream; await video.play().catch(() => {});
      wrap.classList.toggle('mirror', facing === 'user');
      if (!tracker) setStatus('Loading hand tracking… (first time ~20 MB, then offline)');
      watchFrames();
    } catch (e) {
      setStatus(e?.name === 'NotAllowedError' ? 'Camera access was denied. Allow the camera for this site in Settings → Safari → Camera, then try again.' : 'No camera available on this device.', false);
    }
  }
  // run the tracker once per new camera frame (Safari does not reliably advance video.currentTime for live streams)
  let newFrame = false;
  function watchFrames() {
    if (!video.requestVideoFrameCallback || watchFrames.on) return;
    watchFrames.on = true;
    const cb = () => { newFrame = true; if (!closed) video.requestVideoFrameCallback(cb); };
    video.requestVideoFrameCallback(cb);
  }

  /* ------------------------------------------------ tracking */
  let tracker = null, lastDetect = 0, fps = 0, detN = 0, detT0 = performance.now();
  loadTracker().then((t) => { tracker = t; if (stream) setStatus(''); })
    .catch((e) => { console.error(e); setStatus(navigator.onLine === false ? 'Hand tracking has to be downloaded once while online.' : 'Hand tracking could not start on this device.', false); });

  // One Euro filter: steady when the hand is still, fast when it moves (Casiez et al. 2012)
  class OneEuro {
    constructor(minCutoff = 1.4, beta = 9, dCutoff = 1) { Object.assign(this, { minCutoff, beta, dCutoff, x: null, dx: 0, t: 0 }); }
    static a(cut, dt) { const r = 2 * Math.PI * cut * dt; return r / (r + 1); }
    f(x, t) {
      if (this.x == null) { this.x = x; this.t = t; return x; }
      const dt = Math.max(1e-3, t - this.t); this.t = t;
      const dx = (x - this.x) / dt; this.dx += OneEuro.a(this.dCutoff, dt) * (dx - this.dx);
      this.x += OneEuro.a(this.minCutoff + this.beta * Math.abs(this.dx), dt) * (x - this.x);
      return this.x;
    }
  }
  const g2 = over.getContext('2d');
  // hand "slots" survive short tracking dropouts (200 ms) so a grab is not dropped by one missed frame
  const slots = [];
  const GRACE = 220;
  let feed = null; // test hook: synthetic landmarks (normalized, like MediaPipe)

  const mirror = () => facing === 'user';
  function normToScreen(n) {
    const W = wrap.clientWidth, H = wrap.clientHeight;
    const vw = video.videoWidth || W, vh = video.videoHeight || H;
    const sc = Math.max(W / vw, H / vh), ox = (vw * sc - W) / 2, oy = (vh * sc - H) / 2;
    return { x: n.x * vw * sc - ox, y: n.y * vh * sc - oy };
  }
  const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
  function readHands(now) {
    let res = null;
    if (feed) res = { landmarks: feed, worldLandmarks: [] };
    else if (tracker && video.readyState >= 2 && (newFrame || now - lastDetect > 40)) {
      newFrame = false; lastDetect = now;
      try { res = tracker.detectForVideo(video, now); detN++; } catch (e) { console.error(e); }
      if (now - detT0 > 1000) { fps = detN; detN = 0; detT0 = now; }
    }
    if (!res) { pruneSlots(now); return false; }
    const t = now / 1000;
    const seen = new Set();
    (res.landmarks || []).forEach((lm, i) => {
      const n = lm.map((l) => ({ x: mirror() ? 1 - l.x : l.x, y: l.y, z: l.z }));
      const wl = res.worldLandmarks?.[i];
      // match to the nearest existing slot (handedness labels flicker, positions don't)
      let slot = null, bd = 0.3;
      for (const s of slots) { if (seen.has(s)) continue; const d = Math.hypot(s.n[0].x - n[0].x, s.n[0].y - n[0].y); if (d < bd) { bd = d; slot = s; } }
      if (!slot) { slot = { fx: new OneEuro(), fy: new OneEuro(), pinch: false, id: Math.random() }; slots.push(slot); }
      seen.add(slot);
      slot.n = n; slot.seen = now;
      // pinch from real 3D distance (metres) when available — robust to hand tilt; else 2D relative to palm size
      const size = Math.hypot(n[0].x - n[9].x, n[0].y - n[9].y);
      slot.size = size;
      // thumb–index gap ÷ palm length, in 3D. Measured on real hands: open 0.75–0.95, pointing 0.86, fist 0.36,
      // pinch ≈ 0.1–0.2. (The flat 2D ratio reads a fist as 0.19 — a false pinch — so it is only a fallback.)
      if (wl && wl.length === 21) { const pd = d3(wl[4], wl[8]) / Math.max(1e-3, d3(wl[0], wl[9])); slot.pd = pd; slot.pinch = slot.pinch ? pd < 0.4 : pd < 0.25; }
      else { const pd = Math.hypot(n[4].x - n[8].x, n[4].y - n[8].y) / Math.max(1e-3, size); slot.pd = pd; slot.pinch = slot.pinch ? pd < 0.4 : pd < 0.22; }
      const m = { x: (n[4].x + n[8].x) / 2, y: (n[4].y + n[8].y) / 2 };
      slot.p = { x: slot.fx.f(m.x, t), y: slot.fy.f(m.y, t) }; // filtered pinch point, normalized
      const ext = [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([a, b]) => Math.hypot(n[a].x - n[0].x, n[a].y - n[0].y) > Math.hypot(n[b].x - n[0].x, n[b].y - n[0].y) * 1.1).length;
      slot.palm = ext === 4 && !slot.pinch && slot.pd > 0.6;
      slot.fresh = true;
    });
    for (const s of slots) if (!seen.has(s)) s.fresh = false;
    pruneSlots(now);
    return true;
  }
  function pruneSlots(now) { for (let i = slots.length - 1; i >= 0; i--) if (now - slots[i].seen > GRACE) slots.splice(i, 1); }

  // gesture state
  let lastPinch = null, hoverD = 999;
  let g1 = null, g2s = null, palmStart = 0, palmFired = false, palmT = 0, hover = null, mode = 'none';
  const hist = []; // [t, yaw] while turning, for the release fling
  function gestures(dt) {
    const now = performance.now();
    const pinching = slots.filter((x) => x.pinch);
    // two hands: zoom + spin
    if (pinching.length >= 2) {
      const [a, b] = pinching.slice(0, 2).map((x) => x.p);
      const d = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
      if (!g2s) { g2s = { d0: Math.max(0.05, d), a0: ang, zoom0: V.zoom, yaw0: V.yaw }; haptic('light'); }
      V.zoom = clamp(g2s.zoom0 * (d / g2s.d0), 0.45, 3);
      V.yaw = g2s.yaw0 - (ang - g2s.a0);
      V.vy = 0; g1 = null; mode = 'zoom';
      return;
    }
    if (g2s && pinching.length < 2) { g2s = null; if (pinching.length === 1) { g1 = null; } }
    // one hand: grab & turn · quick pinch = tap · grab a chair = move it
    if (pinching.length === 1) {
      const sl = pinching[0], p = sl.p, sp = normToScreen(p);
      if (!g1) {
        const act = actAt(sp), onMarker = hover && hoverD < 26;
        g1 = { slot: sl, x0: p.x, y0: p.y, yaw0: V.yaw, tilt0: V.tilt, t0: now, moved: 0, target: onMarker ? hover : null, act: onMarker ? null : act };
        if (g1.act?.kind === 'drag') { const w0 = floorHit(g1.act, sp); if (w0) g1.drag = { off: g1.act.prop.position.clone().sub(g1.act.prop.parent.worldToLocal(w0)).setY(0) }; }
        hist.length = 0;
        haptic('light');
      }
      g1.moved = Math.max(g1.moved, Math.hypot(p.x - g1.x0, p.y - g1.y0));
      if (g1.drag) { const w = floorHit(g1.act, sp); if (w) dragTo(g1.act, w, { bounds, offset: g1.drag.off }); V.vy = 0; mode = 'drag'; return; }
      // small dead zone so a tap doesn't nudge the room; then 1 frame-width of hand travel ≈ 200° of turn
      if (g1.moved > 0.02 || now - g1.t0 > 650) {
        V.yaw = g1.yaw0 + (p.x - g1.x0) * 3.5;
        V.tilt = clamp(g1.tilt0 + (p.y - g1.y0) * 2.2, -0.25, 0.85);
        mode = 'turn';
      } else mode = 'grab';
      hist.push([now, V.yaw]); while (hist.length && now - hist[0][0] > 120) hist.shift();
      V.vy = 0;
      return;
    }
    if (g1) {
      const quick = now - g1.t0 < 650 && g1.moved < 0.035;
      lastPinch = { ms: Math.round(now - g1.t0), moved: +g1.moved.toFixed(3), act: g1.act?.label, marker: g1.target?.mk?.n, drag: !!g1.drag };
      if (quick && g1.target) { haptic('success'); onEvidence(g1.target.mk); }
      else if (quick && g1.act && g1.act.kind !== 'drag') onAct(g1.act);
      else if (g1.drag && g1.moved > 0.03) onDragEnd(g1.act);
      else if (hist.length > 1) { const [t0, y0] = hist[0], [t1, y1] = hist.at(-1); if (t1 - t0 > 30) V.vy = clamp(((y1 - y0) / (t1 - t0)) * 1000, -4, 4); }
      g1 = null;
    }
    // momentum
    if (V.vy) { V.yaw += V.vy * dt; V.vy *= Math.pow(0.05, dt); if (Math.abs(V.vy) < 0.02) V.vy = 0; }
    // open palm held → reset
    const palm = slots.length && slots.every((x) => x.palm);
    if (!palm) { palmStart = 0; palmFired = false; }
    else if (!palmStart) palmStart = now;
    palmT = palm && !palmFired ? (now - palmStart) / 1000 : 0;
    if (palmT > 1.4) { resetView(); palmFired = true; palmT = 0; }
    mode = slots.length ? 'hand' : 'none';
  }

  // status chip: tells the player what the tracker sees
  const chip = h('div.hands-chip');
  wrap.append(chip);
  let chipText = '';
  function updateChip() {
    let t;
    if (!tracker) t = '';
    else if (mode === 'zoom') t = 'Zoom & spin';
    else if (mode === 'turn') t = 'Turning';
    else if (mode === 'grab') t = 'Grabbed — move to turn';
    else if (mode === 'drag') t = `Moving the ${g1?.act?.label || 'chair'}`;
    else if (!slots.length) t = facing === 'user' ? 'Show one hand to the camera ✋' : 'Hold a hand in front of the camera ✋';
    else {
      const s0 = slots[0];
      if (s0.size > 0.42) t = 'Too close — move your hand back';
      else if (s0.size < 0.07) t = 'Bring your hand closer';
      else if (palmT > 0.1) t = 'Hold to reset…';
      else t = 'Pinch thumb + index to grab';
    }
    if (t !== chipText) { chipText = t; chip.textContent = t; chip.hidden = !t; chip.classList.toggle('on', ['Turning', 'Zoom & spin', 'Grabbed — move to turn'].includes(t) || t.startsWith('Moving')); }
  }

  function draw() {
    const W = wrap.clientWidth, H = wrap.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (over.width !== Math.round(W * dpr)) { over.width = Math.round(W * dpr); over.height = Math.round(H * dpr); }
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, W, H);
    for (const sl of slots) {
      const pts = sl.n.map(normToScreen);
      const alpha = sl.fresh ? 1 : 0.4;
      g2.globalAlpha = alpha; g2.lineCap = 'round';
      g2.strokeStyle = sl.pinch ? 'rgba(243,198,20,.95)' : 'rgba(255,240,210,.8)'; g2.lineWidth = 3;
      g2.shadowColor = sl.pinch ? 'rgba(243,198,20,.9)' : 'rgba(95,176,255,.8)'; g2.shadowBlur = 10;
      g2.beginPath(); for (const [a, b] of BONES) { g2.moveTo(pts[a].x, pts[a].y); g2.lineTo(pts[b].x, pts[b].y); } g2.stroke();
      g2.shadowBlur = 0; g2.fillStyle = '#fff'; for (const p of pts) { g2.beginPath(); g2.arc(p.x, p.y, 2.5, 0, Math.PI * 2); g2.fill(); }
      // cursor: ring shrinks as thumb and index close, fills gold when grabbing
      const c = normToScreen(sl.p);
      const close01 = clamp(1 - ((sl.pd ?? 1) - 0.25) / 0.5, 0, 1);
      const r = sl.pinch ? 12 : 24 - 10 * close01;
      g2.strokeStyle = sl.pinch ? '#f3c614' : 'rgba(255,255,255,.9)'; g2.lineWidth = 3;
      g2.beginPath(); g2.arc(c.x, c.y, r, 0, Math.PI * 2); g2.stroke();
      if (sl.pinch) { g2.fillStyle = 'rgba(243,198,20,.35)'; g2.fill(); }
      if (palmT > 0.1) { g2.strokeStyle = '#5fb0ff'; g2.lineWidth = 4; g2.beginPath(); g2.arc(pts[9].x, pts[9].y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, palmT / 1.4)); g2.stroke(); }
      g2.globalAlpha = 1;
    }
  }

  /* ------------------------------------------------ touch fallback: drag to turn, two fingers to zoom, tap props */
  const touches = new Map(); let t1 = null, t2 = null;
  glHost.addEventListener('pointerdown', (e) => { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); glHost.setPointerCapture(e.pointerId);
    if (touches.size === 1) t1 = { x0: e.clientX, y0: e.clientY, yaw0: V.yaw, tilt0: V.tilt, t0: performance.now(), moved: 0 };
    if (touches.size === 2) { const [a, b] = [...touches.values()]; t2 = { d0: Math.hypot(a.x - b.x, a.y - b.y), zoom0: V.zoom }; t1 = null; } });
  glHost.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (t2 && touches.size >= 2) { const [a, b] = [...touches.values()]; V.zoom = clamp(t2.zoom0 * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, t2.d0), 0.45, 3); return; }
    if (t1) { t1.moved = Math.max(t1.moved, Math.hypot(e.clientX - t1.x0, e.clientY - t1.y0)); V.yaw = t1.yaw0 + (e.clientX - t1.x0) * 0.01; V.tilt = clamp(t1.tilt0 + (e.clientY - t1.y0) * 0.006, -0.25, 0.85); V.vy = 0; }
  });
  const tEnd = (e) => {
    if (t1 && t1.moved < 8 && performance.now() - t1.t0 < 400) { const a = actAt({ x: e.clientX - wrap.getBoundingClientRect().left, y: e.clientY - wrap.getBoundingClientRect().top }); if (a && a.kind !== 'drag') onAct(a); }
    touches.delete(e.pointerId); if (touches.size < 2) t2 = null; if (!touches.size) t1 = null;
  };
  glHost.addEventListener('pointerup', tEnd); glHost.addEventListener('pointercancel', tEnd);

  const clock = { last: performance.now() };
  stage.tick(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - clock.last) / 1000); clock.last = now;
    stepActs(acts, dt);
    readHands(now);
    gestures(dt);
    // follow the target view quickly (~60 ms) so the room feels attached to the hand
    const k = 1 - Math.exp(-dt / 0.06);
    S.yaw += (V.yaw - S.yaw) * k; S.tilt += (V.tilt - S.tilt) * k; S.zoom += (V.zoom - S.zoom) * k;
    fitCam();
    yawG.rotation.y = S.yaw; tiltG.rotation.x = S.tilt; tiltG.scale.setScalar(fit * S.zoom);
    // pins + hover (the cursor is the first hand's pinch point)
    const cur = slots[0] ? normToScreen(slots[0].p) : null; let best = null, bd = 46;
    for (const p of pinEls) {
      p.mk.tent.getWorldPosition(p.w); p.w.y += 0.035 * S.zoom;
      const s = stage.project(p.w);
      if (!s) { p.el.style.opacity = 0; continue; }
      p.el.style.opacity = 1; p.el.style.transform = `translate(${s.x}px, ${s.y}px)`;
      if (cur) { const d = Math.hypot(cur.x - s.x, cur.y - s.y); if (d < bd) { bd = d; best = p; } }
    }
    if (g1) best = g1.target;
    if (best !== hover) { hover?.el.classList.remove('hover'); best?.el.classList.add('hover'); hover = best; }
    hoverD = best ? bd : 999;
    updateChip();
    draw();
  });

  startCamera();
  setTimeout(() => { help.hidden = true; }, 12000);
  function close() {
    if (closed) return; closed = true;
    stream?.getTracks().forEach((t) => t.stop());
    stage.dispose(); wrap.remove();
    document.documentElement.classList.remove('hands-open');
    onClose();
  }
  wrap.__hands = { feed: (l) => { feed = l; }, acts, get nf() { return [newFrame, !!tracker, !!watchFrames.on, detN, lastDetect | 0]; }, get lastPinch() { return lastPinch; }, get fps() { return fps; }, get mode() { return mode; }, get chip() { return chipText; }, get view() { return { ...V }; }, get dbg() { return slots.map((x) => ({ pinch: x.pinch, palm: x.palm, pd: +(+x.pd).toFixed(3), size: +x.size.toFixed(3), p: [+x.p.x.toFixed(3), +x.p.y.toFixed(3)] })); }, at: (o) => { const v = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); const q = stage.project(v); const W = wrap.clientWidth, H = wrap.clientHeight; const vw = video.videoWidth || W, vh = video.videoHeight || H, sc = Math.max(W / vw, H / vh); const nx = (q.x + (vw * sc - W) / 2) / (vw * sc); return { sx: q.x, sy: q.y, nx: mirror() ? 1 - nx : nx, ny: (q.y + (vh * sc - H) / 2) / (vh * sc) }; }, refreshPins };
  return { close, refreshPins };
}
