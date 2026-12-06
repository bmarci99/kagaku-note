// Service worker (generated into dist/sw.js by tools/build.mjs — do not edit dist/sw.js).
// Cache-first, versioned. A new version installs in the background and waits; the page asks it to
// take over with postMessage({type: 'SKIP_WAITING'}) (or the string 'skipWaiting').
const VERSION = 'b945b06e8a';
const CACHE = `kn-${VERSION}`;
// voice recordings are content-addressed (audio/<hash>.bin|mp3): one cache that survives app updates
const AUDIO_CACHE = 'voice-v1';
const EXT_CACHE = 'ext-v1'; // third-party, versioned files (Firebase SDK for the AI chat)
const HANDS_CACHE = 'hands-v1'; // hand tracker (vendor/mediapipe, ~23 MB): fetched on first use of hand mode, kept across app updates
const isAudio = (url) => /\/audio\/[0-9a-z]+\.(mp3|bin)$/.test(url.pathname);
const PRECACHE = ["./","./css/app.css","./icons/apple-touch-icon.png","./icons/favicon-32.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./img/biotech.png","./img/cases.png","./img/chem.png","./img/foren.png","./img/mat.png","./img/molbio.png","./img/mortis.png","./img/quant.png","./index.html","./js/ai.js","./js/case-accuse.js","./js/case-evidence.js","./js/chatui.js","./js/checker.js","./js/content.js","./js/drills/biotech.js","./js/drills/chem.js","./js/drills/foren-more.js","./js/drills/foren.js","./js/drills/index.js","./js/drills/mat.js","./js/drills/molbio.js","./js/drills/quant.js","./js/drills/util.js","./js/exercises/choice.js","./js/exercises/flash.js","./js/exercises/index.js","./js/exercises/input.js","./js/exercises/match.js","./js/exercises/multi.js","./js/exercises/order.js","./js/firebase-config.js","./js/main.js","./js/mortis.js","./js/portraits.js","./js/progress.js","./js/router.js","./js/scene/ar.js","./js/scene/h0.png","./js/scene/h1.png","./js/scene/h2.png","./js/scene/h3.png","./js/scene/h4.png","./js/scene/hands-mode.js","./js/scene/inspect.js","./js/scene/interact.js","./js/scene/kit.js","./js/scene/props.js","./js/scene/rand.js","./js/scene/room.js","./js/scene/spatter-sim.js","./js/scene/stains.js","./js/sci/bio.js","./js/sci/elements.js","./js/screens/case.js","./js/screens/cases.js","./js/screens/home.js","./js/screens/ia5.png","./js/screens/interrogate.js","./js/screens/lab.js","./js/screens/mentor.js","./js/screens/more.js","./js/screens/notebook.js","./js/screens/reference.js","./js/screens/review.js","./js/screens/scene.js","./js/screens/session.js","./js/screens/settings.js","./js/screens/spatter.js","./js/screens/stats.js","./js/screens/topic.js","./js/sources.js","./js/srs.js","./js/store.js","./js/ui.js","./manifest.webmanifest","./vendor/three.bundle.js","./content/topics/chem-atoms.json","./content/topics/chem-bonding.json","./content/topics/chem-stoich.json","./content/topics/chem-acids-bases.json","./content/topics/chem-thermo.json","./content/topics/chem-kinetics.json","./content/topics/chem-equilibrium.json","./content/topics/chem-electrochem.json","./content/topics/chem-quantum-chem.json","./content/topics/chem-org-structure.json","./content/topics/chem-stereo.json","./content/topics/chem-subst-elim.json","./content/topics/chem-carbonyl.json","./content/topics/chem-aromatic.json","./content/topics/chem-spectroscopy.json","./content/topics/chem-separations.json","./content/topics/chem-coordination.json","./content/topics/chem-catalysis.json","./content/topics/molbio-biomolecules.json","./content/topics/molbio-cell.json","./content/topics/molbio-dna-structure.json","./content/topics/molbio-replication.json","./content/topics/molbio-repair.json","./content/topics/molbio-transcription.json","./content/topics/molbio-translation.json","./content/topics/molbio-prok-regulation.json","./content/topics/molbio-euk-regulation.json","./content/topics/molbio-protein-fate.json","./content/topics/molbio-signaling.json","./content/topics/molbio-cell-cycle.json","./content/topics/molbio-techniques.json","./content/topics/molbio-omics.json","./content/topics/molbio-ncrna.json","./content/topics/biotech-enzymes.json","./content/topics/biotech-microbial-growth.json","./content/topics/biotech-recombinant-dna.json","./content/topics/biotech-expression.json","./content/topics/biotech-purification.json","./content/topics/biotech-bioprocess.json","./content/topics/biotech-downstream.json","./content/topics/biotech-antibodies.json","./content/topics/biotech-crispr.json","./content/topics/biotech-synbio.json","./content/topics/biotech-cell-culture.json","./content/topics/biotech-biologics.json","./content/topics/biotech-gene-cell-therapy.json","./content/topics/biotech-mrna-vaccines.json","./content/topics/biotech-protein-eng.json","./content/topics/biotech-gmp.json","./content/topics/mat-bonding-solids.json","./content/topics/mat-crystals.json","./content/topics/mat-xrd.json","./content/topics/mat-defects.json","./content/topics/mat-diffusion.json","./content/topics/mat-phase-diagrams.json","./content/topics/mat-mechanical.json","./content/topics/mat-strengthening.json","./content/topics/mat-fracture.json","./content/topics/mat-polymers.json","./content/topics/mat-ceramics.json","./content/topics/mat-composites.json","./content/topics/mat-electronic.json","./content/topics/mat-corrosion.json","./content/topics/mat-magnetic-optical.json","./content/topics/mat-nano.json","./content/topics/mat-biomaterials.json","./content/topics/mat-characterisation.json","./content/topics/quant-qm-basics.json","./content/topics/quant-qubits.json","./content/topics/quant-linear-algebra.json","./content/topics/quant-gates.json","./content/topics/quant-entanglement.json","./content/topics/quant-algorithms.json","./content/topics/quant-noise.json","./content/topics/quant-qkd.json","./content/topics/quant-hardware.json","./content/topics/quant-qec.json","./content/topics/quant-sensing.json","./content/topics/quant-simulation.json","./content/topics/quant-quantum-materials.json","./content/topics/foren-principles.json","./content/topics/foren-microscopy.json","./content/topics/foren-serology.json","./content/topics/foren-dna.json","./content/topics/foren-toxicology.json","./content/topics/foren-drugs.json","./content/topics/foren-trace.json","./content/topics/foren-fingerprints.json","./content/topics/foren-firearms.json","./content/topics/foren-bloodstain.json","./content/topics/foren-bloodstain-adv.json","./content/topics/foren-reconstruction.json","./content/topics/foren-documents.json","./content/topics/foren-fire.json","./content/topics/foren-pathology.json","./content/topics/foren-entomology.json","./content/topics/foren-anthropology.json","./content/topics/foren-statistics.json","./content/topics/foren-genomics.json","./content/topics/foren-botany.json","./content/topics/foren-expert.json","./content/cases/case-01.json","./content/cases/case-02.json","./content/cases/case-03.json","./content/cases/case-04.json","./content/cases/case-05.json","./content/cases/case-06.json","./content/cases/case-07.json","./content/cases/case-08.json","./content/cases/case-09.json","./content/cases/case-10.json","./content/cases/case-11.json","./content/bundle.json"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((p) => new Request(p, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('kn-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const d = event.data;
  if (d === 'skipWaiting' || (d && d.type === 'SKIP_WAITING')) self.skipWaiting();
  if (d && d.type === 'GET_VERSION' && event.source) event.source.postMessage({ type: 'VERSION', version: VERSION });
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firebase SDK for the Verhör chat: versioned, immutable URLs → cache-first in a cache that survives app updates
  if (url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    event.respondWith((async () => {
      const cache = await caches.open(EXT_CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/vendor/mediapipe/')) {
    event.respondWith((async () => {
      const cache = await caches.open(HANDS_CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  if (isAudio(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(AUDIO_CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const shell = await cache.match('./index.html') || await cache.match('./');
      if (shell) return shell;
    }
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (e) {
      if (req.mode === 'navigate') { const shell = await cache.match('./index.html'); if (shell) return shell; }
      throw e;
    }
  })());
});
