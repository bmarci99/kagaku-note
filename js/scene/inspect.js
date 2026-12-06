// 3D evidence inspector: one object on a dark velvet stage, turn it with a finger, pinch to zoom,
// tap the glowing points (hotspots) to examine details. Used inside the evidence sheet.
import { THREE, Stage, shadowCatcher, webglOK } from './kit.js';
import { makeProp } from './props.js';

/**
 * mount(host, model, {found: Set<number>, onFind(i)}) → {destroy}
 * model = evidence.model ({type, params, hotspots}).
 */
export function mountInspector(host, model, { found = new Set(), onFind = () => {}, esc = (s) => s } = {}) {
  host.classList.add('insp');
  if (!webglOK()) { host.innerHTML = '<div class="insp-fallback">3D view needs WebGL.</div>'; return { destroy() {} }; }
  const stage = new Stage(host, { alpha: true, env: 0.7, exposure: 1.15, fov: 32, near: 0.002, far: 20 });
  const { scene, camera } = stage;
  const obj = makeProp(model.type, model.params || {});
  const box = new THREE.Box3().setFromObject(obj), size = new THREE.Vector3(), ctr = new THREE.Vector3();
  box.getSize(size); box.getCenter(ctr);
  const R = Math.max(size.x, size.y, size.z) * 0.5 || 0.05;
  const pivot = new THREE.Group(); pivot.add(obj); obj.position.set(-ctr.x, -box.min.y, -ctr.z); scene.add(pivot);
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // lights: warm key spot with soft shadow, cool rim, faint fill
  const key = new THREE.SpotLight('#ffe2b8', 40 * R * R / 0.01, R * 30, 0.5, 0.6, 2);
  key.position.set(R * 4, R * 7, R * 5); key.target.position.set(0, size.y / 2, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.camera.near = R; key.shadow.camera.far = R * 30;
  const rim = new THREE.DirectionalLight('#9fc0ff', 1.6); rim.position.set(-R * 5, R * 3, -R * 6);
  scene.add(key, key.target, rim, new THREE.AmbientLight('#ffffff', 0.15));
  const floor = shadowCatcher(R * 6, 0.5); scene.add(floor);

  const target = new THREE.Vector3(0, size.y * 0.45, 0);
  const dist = (R / Math.tan((camera.fov * Math.PI) / 360)) * 1.35;
  camera.position.set(dist * 0.55, size.y * 0.45 + dist * 0.45, dist * 0.75);
  const controls = new THREE.OrbitControls(camera, stage.canvas);
  controls.target.copy(target); controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = dist * 0.3; controls.maxDistance = dist * 2.2; controls.maxPolarAngle = Math.PI * 0.62;
  controls.autoRotate = true; controls.autoRotateSpeed = 1.2;
  controls.addEventListener('start', () => { controls.autoRotate = false; });
  controls.update();

  // hotspots: anchors (model-local) → world
  const anchors = obj.userData.anchors || {};
  const spots = (model.hotspots || []).map((hs, i) => {
    const local = hs.pos ? new THREE.Vector3(...hs.pos) : anchors[hs.at] ? new THREE.Vector3(...anchors[hs.at]) : new THREE.Vector3(0, size.y, 0);
    const world = obj.localToWorld(local.clone());
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'insp-dot' + (found.has(i) ? ' found' : '');
    el.innerHTML = `<span>${i + 1}</span>`;
    el.setAttribute('aria-label', hs.label);
    el.addEventListener('click', (e) => { e.stopPropagation(); open(i); });
    host.append(el);
    return { hs, world, el };
  });
  const bubble = document.createElement('div'); bubble.className = 'insp-bubble'; bubble.hidden = true; host.append(bubble);
  const hint = document.createElement('div'); hint.className = 'insp-hint';
  const count = () => { hint.textContent = spots.length ? `${found.size}/${spots.length} details examined · drag to turn, pinch to zoom` : 'Drag to turn · pinch to zoom'; };
  count(); host.append(hint);
  let openI = -1;
  function open(i) {
    openI = i; const s = spots[i];
    bubble.innerHTML = `<b>${esc(s.hs.label)}</b><p>${esc(s.hs.note)}</p>`; bubble.hidden = false;
    spots.forEach((x, k) => x.el.classList.toggle('on', k === i));
    if (!found.has(i)) { found.add(i); s.el.classList.add('found'); onFind(i); count(); }
    controls.autoRotate = false;
    // swing the camera to face the detail
    const dir = s.world.clone().sub(target).setY(0); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    dir.normalize();
    const want = target.clone().addScaledVector(dir, camera.position.distanceTo(target) * 0.85).setY(Math.max(s.world.y, size.y * 0.3) + dist * 0.25);
    tween = { from: camera.position.clone(), to: want, t: 0 };
  }
  bubble.addEventListener('click', () => { bubble.hidden = true; openI = -1; spots.forEach((x) => x.el.classList.remove('on')); });
  let tween = null;
  const rc = new THREE.Raycaster();
  stage.tick((dt) => {
    if (tween) { tween.t = Math.min(1, tween.t + dt * 1.8); const e = 1 - (1 - tween.t) ** 3; camera.position.lerpVectors(tween.from, tween.to, e); if (tween.t >= 1) tween = null; }
    controls.update();
    for (const s of spots) {
      const p = stage.project(s.world);
      if (!p) { s.el.style.opacity = 0; continue; }
      // dim points hidden behind the object
      rc.set(camera.position, s.world.clone().sub(camera.position).normalize());
      const hit = rc.intersectObject(obj, true)[0];
      const hidden = hit && hit.distance < camera.position.distanceTo(s.world) - R * 0.04;
      s.el.style.transform = `translate(${p.x}px, ${p.y}px)`;
      s.el.style.opacity = hidden ? 0.28 : 1;
    }
    if (openI >= 0) { const p = stage.project(spots[openI].world); if (p) { bubble.style.setProperty('--x', `${Math.min(Math.max(p.x, 110), stage.w - 110)}px`); bubble.style.setProperty('--y', `${p.y}px`); } }
  });
  return { destroy() { controls.dispose(); stage.dispose(); host.replaceChildren(); host.classList.remove('insp'); } };
}
