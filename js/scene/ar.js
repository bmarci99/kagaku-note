// AR on iPhone/iPad: AR Quick Look (Safari) with a USDZ of the crime scene.
//  - 'diorama': a 1:16 miniature on a wooden plinth with a brass nameplate — stand it on a table and peer in.
//  - 'life':    the open cut-away set at 1:1 — place it on the floor and walk through it.
// A pre-built file (ar/<case>-<mode>.usdz, made by tools/make-ar.mjs) is used when present; otherwise the
// USDZ is exported on the device from the same scene builder.
import { THREE, MAT, G, put, canvasTex } from './kit.js';
import { buildScene } from './room.js';

export const DIORAMA_SCALE = 1 / 16;

/** True on devices whose browser can open AR Quick Look. */
export function arSupported() {
  try { return document.createElement('a').relList.supports('ar'); } catch { return false; }
}

/** The AR model (a THREE.Group, metres) for a case. */
export function buildARModel(kase, mode = 'diorama') {
  const built = buildScene(kase.scene3d, { mode: 'ar', evidence: kase.evidence });
  const room = built.room;
  const root = new THREE.Group(); root.name = `${kase.id}-${mode}`;
  // flatten multi-material meshes (USDZ wants one material per mesh): keep the visible top face
  built.root.traverse((o) => { if (o.isMesh && Array.isArray(o.material)) o.material = o.material[2] || o.material[0]; });
  if (mode === 'diorama') {
    for (const m of built.markers) { m.tent.scale.setScalar(2.4); m.tent.position.multiplyScalar(1.8); }
    const s = DIORAMA_SCALE;
    const base = new THREE.Group();
    const pw = room.w + 0.5, pd = room.d + 0.5;
    put(base, G.box(pw, 0.5, pd), MAT.wood('#24150c', 0.35), [0, -0.25, 0]);
    put(base, G.box(pw + 0.12, 0.12, pd + 0.12), MAT.wood('#1a0f08', 0.3), [0, -0.56, 0]);
    put(base, G.box(pw - 0.1, 0.02, pd - 0.1), MAT.paint('#0d0b0a', 0.9), [0, 0.001, 0]);
    const plate = canvasTex(`plate${kase.id}`, 1024, 192, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e6c56a'); gr.addColorStop(0.5, '#b8902f'); gr.addColorStop(1, '#8a6a1f');
      g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a4210'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#2a1d06'; g.textAlign = 'center'; g.font = 'bold 74px Georgia, serif'; g.fillText(kase.title.toUpperCase(), w / 2, 100, w - 60);
      g.font = 'italic 38px Georgia, serif'; g.fillText('Unit Nocturne · Velmora', w / 2, 158);
    });
    put(base, G.plane(Math.min(pw * 0.6, 3.2), Math.min(pw * 0.6, 3.2) * 0.1875), new THREE.MeshStandardMaterial({ map: plate, metalness: 0.6, roughness: 0.35 }), [0, -0.25, pd / 2 + 0.002]);
    root.add(base, built.root);
    root.scale.setScalar(s);
    root.position.y = 0.62 * s; // plinth stands on the table
  } else {
    root.add(built.root);
  }
  root.userData.markers = built.markers; root.userData.room = room; root.userData.acts = built.acts || [];
  root.updateMatrixWorld(true);
  return root;
}

/** USDZ bytes for a case (Uint8Array). */
export async function exportUSDZ(kase, mode = 'diorama') {
  const { USDZExporter } = await import('../../vendor/three.bundle.js');
  const model = buildARModel(kase, mode);
  const scene = new THREE.Scene(); scene.add(model);
  return new USDZExporter().parseAsync(scene, { quickLookCompatible: true, maxTextureSize: 512, ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'horizontal' } } });
}

const ready = new Map(); // `${case}-${mode}` → Promise<href>
/** Get the USDZ ready ahead of the tap (Safari only opens Quick Look from a fresh user gesture). */
export function prepareAR(kase, mode = 'diorama') {
  const k = `${kase.id}-${mode}`;
  if (!ready.has(k)) ready.set(k, (async () => {
    const file = `ar/${k}.usdz`;
    const pre = await fetch(file, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
    if (pre) return file;
    const bytes = await exportUSDZ(kase, mode);
    return URL.createObjectURL(new Blob([bytes], { type: 'model/vnd.usdz+zip' }));
  })());
  return ready.get(k);
}

/** Open AR Quick Look with a prepared href (call synchronously inside the tap handler). */
export function launchAR(href, mode = 'diorama') {
  const a = document.createElement('a');
  a.rel = 'ar';
  a.href = `${href}#allowsContentScaling=${mode === 'diorama' ? 1 : 0}`;
  a.append(document.createElement('img'));
  document.body.append(a); a.click(); a.remove();
  return href;
}
