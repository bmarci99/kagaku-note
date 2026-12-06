// Crime-scene builder: turns a case's `scene3d` spec (docs/SCENE3D_SPEC.md) into a three.js group.
// Used by the walk-through (mode 'web') and the AR export (mode 'ar': open cut-away set, no ceiling/lights/luminol).
import { THREE, MAT, TEX, G, put, canvasTex, glowTex } from './kit.js';
import { makeProp } from './props.js';
import { collectActs } from './interact.js';
import { simulateImpact } from './spatter-sim.js';
import { spatterMesh, poolMesh, dripTrail, smearMesh, luminolPrints, luminolPatch } from './stains.js';

const FLOORS = {
  parquet: (t) => TEX.parquet(t || '#6b4426'), planks: (t) => TEX.planks(t || '#5a3a22'), tiles: (t) => TEX.tiles(t || '#d9d4c7', '#24211f'),
  carpet: (t) => TEX.carpet(t || '#3a1a22'), lino: (t) => TEX.lino(t || '#9aa39b'), concrete: (t) => TEX.concrete(t || '#77746f'), marble: () => MAT.marble().map,
};
const WALLS = {
  'wallpaper-green': () => TEX.wallpaper('#26332b', '#c9a227'), 'wallpaper-red': () => TEX.wallpaper('#3d1a1f', '#c9a227'), 'wallpaper-blue': () => TEX.wallpaper('#1d2636', '#b8b8c8'),
  plaster: (t) => TEX.plaster(t || '#d8d2c4'), stripes: () => TEX.stripes(), tiles: () => TEX.tiles('#e4e2dc', '#cfd2d0'), concrete: () => TEX.concrete('#8a8780'), grid: () => TEX.grid(),
};
const WALL_IDS = ['N', 'E', 'S', 'W'];

/** Geometry info for a wall: origin at the wall's left end (seen from inside), axis along it, inward normal. */
function wallFrame(id, W, D) {
  switch (id) {
    case 'N': return { start: new THREE.Vector3(-W / 2, 0, -D / 2), axis: new THREE.Vector3(1, 0, 0), n: new THREE.Vector3(0, 0, 1), len: W, coord: (p) => p.x };
    case 'S': return { start: new THREE.Vector3(W / 2, 0, D / 2), axis: new THREE.Vector3(-1, 0, 0), n: new THREE.Vector3(0, 0, -1), len: W, coord: (p) => -p.x };
    case 'W': return { start: new THREE.Vector3(-W / 2, 0, D / 2), axis: new THREE.Vector3(0, 0, -1), n: new THREE.Vector3(1, 0, 0), len: D, coord: (p) => -p.z };
    default: return { start: new THREE.Vector3(W / 2, 0, -D / 2), axis: new THREE.Vector3(0, 0, 1), n: new THREE.Vector3(-1, 0, 0), len: D, coord: (p) => p.z };
  }
}

/** Position along a wall given `at` in room coordinates (x for N/S, z for E/W). */
function alongWall(f, id, at) { return id === 'N' ? at + f.len / 2 : id === 'S' ? f.len / 2 - at : id === 'W' ? f.len / 2 - at : at + f.len / 2; }

function buildWall(id, room, openings, mode) {
  const { w: W, d: D, h: H } = room;
  const f = wallFrame(id, W, D);
  const g = new THREE.Group(); g.name = `wall-${id}`; g.userData.wall = id;
  const tex = (WALLS[room.walls] || WALLS.plaster)(room.wallTone);
  const mat = new THREE.MeshStandardMaterial({ map: tex.clone(), roughness: 0.85 });
  mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; mat.map.needsUpdate = true;
  const hHeight = mode === 'ar' ? Math.min(H, room.arWallH || H) : H;
  // split the wall into rectangles around openings (on the wall plane, u along, v up)
  const ops = openings.map((o) => ({ ...o, u0: alongWall(f, id, o.at) - (o.w || (o.type === 'door' ? 0.9 : 1.2)) / 2, u1: alongWall(f, id, o.at) + (o.w || (o.type === 'door' ? 0.9 : 1.2)) / 2, v0: o.type === 'door' ? 0 : (o.sill ?? 0.9), v1: o.type === 'door' ? 2.05 : (o.sill ?? 0.9) + (o.h || 1.3) })).sort((a, b) => a.u0 - b.u0);
  const rects = []; let u = 0;
  for (const o of ops) {
    if (o.u0 > u) rects.push([u, o.u0, 0, hHeight]);
    if (o.v0 > 0) rects.push([o.u0, o.u1, 0, Math.min(o.v0, hHeight)]);
    if (o.v1 < hHeight) rects.push([o.u0, o.u1, o.v1, hHeight]);
    u = Math.max(u, o.u1);
  }
  if (u < f.len) rects.push([u, f.len, 0, hHeight]);
  for (const [u0, u1, v0, v1] of rects) {
    if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) continue;
    const geo = new THREE.PlaneGeometry(u1 - u0, v1 - v0);
    const uvs = geo.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, (u0 + uvs.getX(i) * (u1 - u0)) / 1.4, (v0 + uvs.getY(i) * (v1 - v0)) / 2.8);
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
    const c = f.start.clone().addScaledVector(f.axis, (u0 + u1) / 2); c.y = (v0 + v1) / 2;
    m.position.copy(c); m.lookAt(c.clone().add(f.n)); g.add(m);
    if (mode === 'ar') { // solid back so the set reads from every side
      const back = put(g, G.box(u1 - u0 + 0.12, v1 - v0, 0.1), MAT.paint('#1a1512', 0.9), [0, 0, 0], null, { cast: false });
      back.position.copy(c).addScaledVector(f.n, -0.051); back.lookAt(back.position.clone().add(f.n));
    }
  }
  // skirting board
  for (const [u0, u1] of rects.filter((r) => r[2] === 0).map((r) => [r[0], r[1]])) {
    const c = f.start.clone().addScaledVector(f.axis, (u0 + u1) / 2).addScaledVector(f.n, 0.01); c.y = 0.06;
    const sk = put(g, G.box(u1 - u0, 0.12, 0.02), MAT.wood('#1c120c', 0.5), [c.x, c.y, c.z], null, { cast: false }); sk.lookAt(c.clone().add(f.n));
  }
  // openings: frames, glass, the night outside, doors
  for (const o of ops) {
    const cu = (o.u0 + o.u1) / 2, ow = o.u1 - o.u0, oh = o.v1 - o.v0;
    const c = f.start.clone().addScaledVector(f.axis, cu); c.y = o.v0 + oh / 2;
    const frame = new THREE.Group(); frame.position.copy(c); frame.lookAt(c.clone().add(f.n)); g.add(frame);
    const fm = MAT.wood('#1c120c', 0.45);
    for (const sx of [-1, 1]) put(frame, G.box(0.06, oh + 0.06, 0.08), fm, [sx * (ow / 2 + 0.03), 0, 0]);
    put(frame, G.box(ow + 0.12, 0.06, 0.08), fm, [0, oh / 2 + 0.03, 0]);
    if (o.type === 'door') {
      if (mode !== 'ar' || o.open) { const d = makeProp('door', { open: o.open ? (o.open * Math.PI) / 180 : 0 }); d.position.set(-ow / 2 + 0.02, -oh / 2, -0.02); d.scale.x = ow / 0.9; frame.add(d); }
    } else {
      put(frame, G.box(ow + 0.12, 0.05, 0.16), fm, [0, -oh / 2 - 0.02, 0.04]);
      put(frame, G.box(0.04, oh, 0.04), fm, [0, 0, -0.02]); put(frame, G.box(ow, 0.04, 0.04), fm, [0, 0, -0.02]);
      put(frame, G.plane(ow, oh), MAT.glass('#9fb6c8', 0.12), [0, 0, -0.03], null, { cast: false });
      if (mode !== 'ar') {
        const sky = canvasTex(`sky${room.mood}`, 128, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); const night = room.mood !== 'day'; gr.addColorStop(0, night ? '#0b1226' : '#9fb8d0'); gr.addColorStop(1, night ? '#1d2a44' : '#dfe6ea'); x.fillStyle = gr; x.fillRect(0, 0, w, h); if (night) { x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 30; i++) x.fillRect((i * 37) % w, (i * 53) % (h * 0.6), 1.5, 1.5); x.fillStyle = '#0a0a10'; for (let i = 0; i < 6; i++) x.fillRect(i * 24, h * (0.55 + (i % 3) * 0.08), 20, h); } });
        put(frame, G.plane(ow * 1.6, oh * 1.6), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), [0, 0, -0.6], null, { cast: false, receive: false });
        if (o.curtains !== false) { const cu2 = makeProp('curtains', { w: ow + 0.5, h: Math.min(H - 0.05, oh + 0.9), tone: room.curtain || '#4b1a24' }); cu2.position.set(0, -oh / 2 - 0.45, 0.02); frame.add(cu2); }
      }
    }
  }
  g.userData.frame = f;
  return g;
}

/**
 * Build the whole scene. spec = case.scene3d. opts: {mode: 'web'|'ar', evidence: case.evidence, done: Set(ev ids)}.
 * Returns {root, markers: [{n, evidence, obj, pos}], lights: {list, moon}, luminol: Group, walls: {id: Group}, ceiling, room, start, colliders}
 */
export function buildScene(spec, { mode = 'web', evidence = [], done = new Set() } = {}) {
  const room = { w: 5, d: 4, h: 2.7, floor: 'parquet', walls: 'plaster', mood: 'night', ...(spec.room || {}) };
  const { w: W, d: D, h: H } = room;
  const root = new THREE.Group(); root.name = 'crime-scene';
  const ar = mode === 'ar';

  // floor
  const ftex = (FLOORS[room.floor] || FLOORS.parquet)(room.floorTone).clone(); ftex.wrapS = ftex.wrapT = THREE.RepeatWrapping; ftex.repeat.set(W / 1.6, D / 1.6); ftex.needsUpdate = true;
  const floor = put(root, G.plane(W, D), new THREE.MeshStandardMaterial({ map: ftex, roughness: room.floor === 'tiles' || room.floor === 'marble' ? 0.25 : 0.6 }), [0, 0, 0], [-Math.PI / 2, 0, 0], { cast: false });
  floor.name = 'floor';
  if (ar) put(root, G.box(W + 0.04, 0.02, D + 0.04), MAT.paint('#1a1714', 0.9), [0, -0.011, 0], null, { cast: false });

  // walls
  const walls = {};
  const arWalls = new Set(spec.ar?.walls || ['N', 'W']);
  for (const id of WALL_IDS) {
    if (ar && !arWalls.has(id)) continue;
    const ops = (room.openings || []).filter((o) => o.wall === id);
    walls[id] = buildWall(id, room, ops, mode);
    root.add(walls[id]);
  }
  let ceiling = null;
  if (!ar) {
    ceiling = put(root, G.plane(W, D), MAT.paint(room.ceiling || '#2a2724', 0.95), [0, H, 0], [Math.PI / 2, 0, 0], { cast: false });
    ceiling.name = 'ceiling';
  }

  // props
  const byId = {}; const colliders = []; const lightSpecs = [];
  const placeProp = (p) => {
    if (ar && p.wall && !arWalls.has(p.wall)) return null; // its wall is cut away in AR
    const obj = makeProp(p.type, p.params);
    let y = p.y ?? 0;
    if (p.on && byId[p.on]) { const sup = byId[p.on]; const bb = new THREE.Box3().setFromObject(sup); y = bb.max.y + (p.y || 0); }
    if (p.wall) {
      const f = wallFrame(p.wall, W, D); const u = alongWall(f, p.wall, p.at?.[0] ?? 0);
      const c = f.start.clone().addScaledVector(f.axis, u).addScaledVector(f.n, p.off ?? 0.01);
      obj.position.set(c.x, y, c.z); obj.lookAt(c.clone().add(f.n).setY(y));
    } else {
      obj.position.set(p.at?.[0] ?? 0, y, p.at?.[1] ?? 0);
      obj.rotation.y = ((p.rot || 0) * Math.PI) / 180;
    }
    if (p.scale) obj.scale.setScalar(p.scale);
    if (p.id) byId[p.id] = obj;
    obj.name = p.id || p.type;
    if (p.hides != null) obj.userData.hides = p.hides;
    if (p.lock) obj.userData.lock = p.lock;
    root.add(obj);
    obj.updateMatrixWorld(true);
    if (obj.userData.light) { const L = obj.userData.light; lightSpecs.push({ ...L, pos: obj.localToWorld(new THREE.Vector3(...L.pos)) }); }
    if (!p.on && !p.wall && !['rug', 'outline', 'window'].includes(p.type)) { const bb = new THREE.Box3().setFromObject(obj); if (bb.max.y > 0.25) { colliders.push(bb); obj.userData.collider = bb; } }
    return obj;
  };
  for (const p of spec.props || []) placeProp(p);
  if (spec.outline) placeProp({ type: 'outline', at: spec.outline.at, rot: spec.outline.rot, params: { pose: spec.outline.pose } });

  // stains
  const planes = [];
  for (const id of WALL_IDS) { const f = wallFrame(id, W, D); planes.push({ id, point: f.start.toArray(), normal: f.n.toArray(), bounds: (p) => p[1] > 0 && p[1] < H && Math.abs(p[0]) <= W / 2 + 1e-6 && Math.abs(p[2]) <= D / 2 + 1e-6 }); }
  planes.push({ id: 'floor', point: [0, 0, 0], normal: [0, 1, 0], bounds: (p) => Math.abs(p[0]) <= W / 2 && Math.abs(p[2]) <= D / 2 });
  const luminol = new THREE.Group(); luminol.name = 'luminol'; luminol.visible = false;
  for (const s of spec.stains || []) {
    if (s.kind === 'impact') {
      const sim = simulateImpact({ origin: s.origin, aim: s.aim || [0, 0.2, -1], spread: s.spread ?? 50, count: s.n ?? 70, speeds: s.speeds || [2.5, 7], planes: planes.filter((pl) => !ar || pl.id === 'floor' || arWalls.has(pl.id)), seed: s.seed ?? 1 });
      const m = spatterMesh(sim.stains, { scale: s.scale ?? 1.6 }); m.userData.sim = sim; m.userData.spec = s; root.add(m);
    } else if (s.kind === 'pool') root.add(poolMesh(s.at[0], s.at[1], s.r ?? 0.3, s.seed ?? 1));
    else if (s.kind === 'drips') root.add(dripTrail(s.path, { gap: s.gap, size: s.size, seed: s.seed }));
    else if (s.kind === 'smear') { const n = s.wall ? wallFrame(s.wall, W, D).n : new THREE.Vector3(0, 1, 0); const c = s.wall ? wallFrame(s.wall, W, D).start.clone().addScaledVector(wallFrame(s.wall, W, D).axis, alongWall(wallFrame(s.wall, W, D), s.wall, s.at[0])).setY(s.at[1]) : new THREE.Vector3(s.at[0], 0, s.at[1]); const ax = s.wall ? wallFrame(s.wall, W, D).axis.clone() : new THREE.Vector3(1, 0, 0); root.add(smearMesh(c, ax, n, s.w ?? 0.08, s.l ?? 0.4)); }
    else if (s.kind === 'luminol-prints' && !ar) luminol.add(luminolPrints(s.path));
    else if (s.kind === 'luminol-patch' && !ar) { if (s.wall) { const f = wallFrame(s.wall, W, D); const c = f.start.clone().addScaledVector(f.axis, alongWall(f, s.wall, s.at[0])).setY(s.at[1]); luminol.add(luminolPatch(c.toArray(), f.n.toArray(), s.r ?? 0.4)); } else luminol.add(luminolPatch([s.at[0], 0, s.at[1]], [0, 1, 0], s.r ?? 0.4)); }
  }
  if (!ar) root.add(luminol);

  // evidence markers (+ the object itself where it was found)
  const markers = [];
  const evById = Object.fromEntries(evidence.map((e) => [e.id, e]));
  for (const mk of spec.markers || []) {
    const ev = evById[mk.evidence];
    let y = mk.y ?? 0;
    if (mk.on && byId[mk.on]) y = new THREE.Box3().setFromObject(byId[mk.on]).max.y;
    const pos = new THREE.Vector3(mk.at[0], y, mk.at[1]);
    const holder = new THREE.Group(); holder.position.copy(pos); holder.name = `marker-${mk.n}`;
    if (ev?.model && mk.show !== false) {
      const item = makeProp(ev.model.type, ev.model.params); item.rotation.y = ((mk.rot || 0) * Math.PI) / 180;
      if (ev.model.sceneScale) item.scale.setScalar(ev.model.sceneScale);
      holder.add(item);
    }
    const tent = makeProp('evidence-tent', { n: mk.n, done: done.has(mk.evidence) });
    const off = mk.tent || [0.14, 0.1];
    tent.position.set(off[0], 0, off[1]); tent.rotation.y = ((mk.tentRot ?? (mk.rot || 0)) * Math.PI) / 180;
    if (y > 0.3) tent.scale.setScalar(0.6);
    holder.add(tent);
    root.add(holder);
    markers.push({ n: mk.n, evidence: mk.evidence, obj: holder, tent, pos, label: ev?.name || `Marker ${mk.n}` });
  }

  // lights (web only — AR Quick Look lights the model itself)
  const lights = { list: [], moon: null };
  if (!ar) {
    const mood = room.mood;
    const amb = new THREE.HemisphereLight(mood === 'day' ? '#dfe6ee' : mood === 'lab' ? '#e8f0f4' : '#4a5a80', '#1a1410', mood === 'day' ? 1.1 : mood === 'lab' ? 1.2 : 0.55);
    root.add(amb); lights.list.push(amb);
    const win = (room.openings || []).find((o) => o.type !== 'door');
    if (win) {
      const f = wallFrame(win.wall, W, D); const c = f.start.clone().addScaledVector(f.axis, alongWall(f, win.wall, win.at)); c.y = (win.sill ?? 0.9) + (win.h || 1.3) / 2;
      const moon = new THREE.DirectionalLight(mood === 'day' ? '#fff4e0' : '#8fb0ff', mood === 'day' ? 2.6 : 1.4);
      moon.position.copy(c.clone().addScaledVector(f.n, -3).setY(c.y + 2.5)); moon.target.position.copy(c.clone().addScaledVector(f.n, 2.2).setY(0));
      moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.02;
      const sc = moon.shadow.camera; sc.left = -W; sc.right = W; sc.top = H * 1.5; sc.bottom = -H; sc.near = 0.5; sc.far = 12;
      root.add(moon, moon.target); lights.moon = moon; lights.list.push(moon);
      // light shaft through the window
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), color: mood === 'day' ? '#fff0d0' : '#7fa0ff', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      shaft.scale.set((win.w || 1.2) * 1.4, 3.4, 1); shaft.position.copy(c.clone().addScaledVector(f.n, 1.1)); shaft.position.y = c.y - 0.5; shaft.lookAt(shaft.position.clone().add(f.axis)); shaft.rotation.z += 0.5;
      root.add(shaft); lights.shaft = shaft;
    }
    if (mood === 'lab') { for (const x of [-W / 4, W / 4]) { const p = new THREE.PointLight('#eef6ff', 6, 8, 1.5); p.position.set(x, H - 0.2, 0); root.add(p); lights.list.push(p); } }
    lightSpecs.slice(0, 4).forEach((L, i) => {
      const p = new THREE.PointLight(L.color, L.intensity, L.distance, 1.6); p.position.copy(L.pos);
      if (i === 0) { p.castShadow = true; p.shadow.mapSize.set(512, 512); p.shadow.bias = -0.002; p.shadow.radius = 4; }
      root.add(p); lights.list.push(p);
    });
    for (const l of lights.list) l.userData.base = l.intensity;
  }

  const start = spec.start || { at: [0, D / 2 - 0.6], look: [0, 0] };
  root.updateMatrixWorld(true);
  const acts = collectActs(root, { lights: lights.list || [] });
  return { root, markers, lights, luminol, walls, ceiling, room, start, colliders, byId, acts };
}
