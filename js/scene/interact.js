// Interactive props: drawers slide, doors/lids/covers/paintings swing, curtains draw, lamps switch, globes spin,
// chairs can be dragged across the floor. Props mark their moving part with userData.act (see props.js);
// collectActs() gathers them after the scene is built, and the Acts runtime animates them.
// A prop spec may add  "hides": <spot index>  (the observation only appears once the prop is opened/moved)
// and  "lock": {"code": "1572", "hint": "…"}  (a keypad must be solved first).
import { THREE } from './kit.js';

const ease = (t) => t * t * (3 - 2 * t);
const VERB = { slide: ['Open', 'Close'], hinge: ['Open', 'Close'], curtain: ['Draw', 'Open'], light: ['Switch on', 'Switch off'], spin: ['Spin', 'Spin'], drag: ['Move', 'Move'] };

/** Find every act in a built scene. propSpecs: the scene3d.props list (for hides / lock), byId map optional. */
export function collectActs(root, { lights = [] } = {}) {
  const acts = [];
  root.traverse((o) => {
    const a = o.userData.act;
    if (!a || a._ready) return;
    for (let q = o; q; q = q.parent) if (q.name?.startsWith('marker-')) return; // evidence objects stay put
    a._ready = true;
    a.obj = o;
    a.prop = findProp(o);
    a.t = a.open === true ? 1 : typeof a.open === 'number' ? a.open : 0;
    a.target = a.t;
    if (a.kind === 'light') { a.t = a.target = a.on === false ? 0 : 1; }
    if (a.kind === 'hinge') { a.base = o.rotation[a.axis] - a.angle * ease(a.t); }
    if (a.kind === 'slide') { a.base = o.position.clone(); }
    if (a.kind === 'curtain') a.folds.forEach((f) => { f.userData.open = f.position.x; });
    a.spinV = 0;
    a.hides = a.prop.userData.hides; a.lock = a.prop.userData.lock;
    acts.push(a);
  });
  // lamps: find the point light that came from this prop (closest light to its light position)
  for (const a of acts) if (a.kind === 'light') {
    const L = a.prop?.userData.light; if (!L) continue;
    const p = a.prop.localToWorld(new THREE.Vector3(...L.pos));
    let best = null, bd = 0.05;
    for (const l of lights) { if (!l.isPointLight) continue; const d = l.getWorldPosition(new THREE.Vector3()).distanceTo(p); if (d < bd) { bd = d; best = l; } }
    a.light = best;
    a.glow = [];
    a.prop.traverse((m) => { if (m.isMesh && m.material?.emissiveIntensity > 0.05) { a.glow.push([m.material, m.material.emissiveIntensity]); } });
  }
  return acts;
}
function findProp(o) { let p = o; while (p && !p.userData.type) p = p.parent; return p || o; }

/** The act a raycast hit belongs to (walks up the parents). */
export function actOf(object) {
  let o = object;
  while (o) { if (o.userData.act?._ready) return o.userData.act; o = o.parent; }
  return null;
}

export const actLabel = (a) => {
  const [on, off] = VERB[a.kind] || ['Use', 'Use'];
  if (a.kind === 'drag') return `Drag the ${a.label}`;
  if (a.kind === 'spin') return `Spin the ${a.label}`;
  return `${a.target > 0.5 ? off : on} the ${a.label}`;
};

/** Toggle an act (not drag). Returns the new target (0/1). */
export function toggle(a) {
  if (a.kind === 'spin') { a.spinV = Math.min(14, a.spinV + 6); return 1; }
  if (a.kind === 'drag') return a.t;
  a.target = a.target > 0.5 ? 0 : 1;
  if (a.kind === 'light') applyLight(a, a.target);
  return a.target;
}
function applyLight(a, on) {
  a.t = on;
  // the scene loop derives intensities from userData.base (luminol dims them), so switch the base values
  if (a.light) { const u = a.light.userData; u.orig ??= u.base ?? a.light.intensity; u.base = on ? u.orig : 0; a.light.intensity = u.base; }
  for (const [m, e] of a.glow || []) { const u = m.userData; u.orig ??= u.base ?? e; if (u.base != null) u.base = on ? u.orig : 0; m.emissiveIntensity = on ? u.orig : 0; }
}

/** Advance all animations; returns true if anything moved. */
export function stepActs(acts, dt) {
  let moved = false;
  for (const a of acts) {
    if (a.kind === 'spin') { if (a.spinV > 0.01) { a.obj.userData.act.part.rotation.y += a.spinV * dt; a.spinV *= Math.pow(0.25, dt); moved = true; } continue; }
    if (a.kind === 'light' || a.kind === 'drag') continue;
    if (Math.abs(a.target - a.t) < 0.001) continue;
    a.t += Math.sign(a.target - a.t) * Math.min(Math.abs(a.target - a.t), dt * 2.2);
    const e = ease(a.t);
    if (a.kind === 'hinge') a.obj.rotation[a.axis] = a.base + a.angle * e;
    else if (a.kind === 'slide') a.obj.position.copy(a.base).add(new THREE.Vector3(...a.dir).multiplyScalar(e));
    else if (a.kind === 'curtain') for (const f of a.folds) f.position.x = f.userData.open + (f.userData.drawn - f.userData.open) * e;
    moved = true;
  }
  return moved;
}

/** Dragging a prop over the floor: call with the world point under the pointer. */
export function dragTo(a, world, { bounds = null, offset = null } = {}) {
  const parent = a.prop.parent;
  const local = parent.worldToLocal(world.clone());
  if (offset) local.add(offset);
  if (bounds) { local.x = Math.max(bounds.x0, Math.min(bounds.x1, local.x)); local.z = Math.max(bounds.z0, Math.min(bounds.z1, local.z)); }
  a.prop.position.x = local.x; a.prop.position.z = local.z;
  a.t = 1; // "has been moved"
}
