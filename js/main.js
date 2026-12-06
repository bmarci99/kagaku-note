// Boot: theme, content, router, tab bar, symbol bar, service worker, store events.
import { loadContent } from './content.js';
import { store } from './store.js';
import { route, start, render as rerender } from './router.js';
import { applyTheme, h, icon, initKeyboard, toast, closeAllSheets } from './ui.js';
import { initProgress, loadAllTopicsInBackground } from './progress.js';

const S = (name) => () => import(`./screens/${name}.js`);
route('home', S('home'), { tab: 'home' });
route('notebook', S('notebook'), { tab: 'notebook' });
route('subject/:id', S('notebook'), { tab: 'notebook' });
route('topic/:id', S('topic'), { tab: 'notebook' });
route('practice/:id', S('session'), { chrome: false });
route('drill/:id', S('session'), { chrome: false });
route('session/:kind', S('session'), { chrome: false });
route('lab', S('lab'), { tab: 'lab' });
route('cases', S('cases'), { tab: 'cases' });
route('case/:id', S('case'), { tab: 'cases' });
route('case/:id/scene', S('scene'), { tab: 'cases', chrome: false });
route('case/:id/:who', S('interrogate'), { tab: 'cases', chrome: false });
route('spatter', S('spatter'), { tab: 'lab', chrome: false });
route('mentor', S('mentor'), { tab: 'lab', chrome: false });
route('more', S('more'), { tab: 'more' });
route('reference', S('reference'), { tab: 'more' });
route('reference/:kind', S('reference'), { tab: 'more' });
route('review', S('review'), { tab: 'more' });
route('stats', S('stats'), { tab: 'more' });
route('settings', S('settings'), { tab: 'more' });

const TABS = [
  { id: 'home', label: 'Tonight', icon: 'home', href: '#/home' },
  { id: 'notebook', label: 'Notebook', icon: 'book', href: '#/notebook' },
  { id: 'lab', label: 'Lab', icon: 'flask', href: '#/lab' },
  { id: 'cases', label: 'Cases', icon: 'case', href: '#/cases' },
  { id: 'more', label: 'More', icon: 'more', href: '#/more' },
];

function buildTabbar() {
  document.getElementById('tabbar').replaceChildren(...TABS.map((tb) => h('a.tab', { href: tb.href, dataset: { tab: tb.id }, html: `${icon(tb.icon, { size: 24 })}<span class="tab-label">${tb.label}</span>` })));
}

function onRoute(parsed) {
  closeAllSheets();
  const meta = parsed.route?.meta || {};
  document.documentElement.classList.toggle('no-chrome', meta.chrome === false);
  for (const a of document.querySelectorAll('#tabbar .tab')) {
    const on = a.dataset.tab === meta.tab;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

function registerSW() {
  if (!('serviceWorker' in navigator) || ['localhost', '127.0.0.1'].includes(location.hostname)) return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const offer = () => {
      if (!reg.waiting || !navigator.serviceWorker.controller) return;
      toast('A new edition of the notebook is ready — tap to update', { icon: 'sparkles', ms: 8000 });
      document.querySelector('#toast-root .toast:last-child')?.addEventListener('click', () => reg.waiting?.postMessage({ type: 'SKIP_WAITING' }));
    };
    offer();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offer));
    let reloaded = false;
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  }).catch(() => {});
}

const busy = () => document.documentElement.classList.contains('no-chrome');
function wireStore() {
  let last = store.settings.colorScheme;
  store.on('settings', ({ settings }) => {
    applyTheme(settings);
    if (settings.colorScheme !== last && !busy()) rerender(true);
    last = settings.colorScheme;
  });
  store.on('change', (what) => { if (what === 'import' && !busy()) rerender(true); });
  store.on('goal', () => toast('Daily goal reached. Mortis grudgingly approves.', { type: 'good', icon: 'target', ms: 3200 }));
  store.on('streak', ({ current }) => { if (current > 1) toast(`🕯 ${current} nights in a row`, { type: 'good', ms: 2600 }); });
  store.on('error', () => toast('Could not save — storage full?', { type: 'bad', icon: 'alert' }));
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme(store.settings));
}

async function boot() {
  applyTheme(store.settings);
  buildTabbar();
  initKeyboard();
  wireStore();
  store.persist();
  const content = await loadContent();
  if (content.errors?.length) console.warn('content problems:', content.errors);
  initProgress(content);
  window.__kn = { content, store };
  start({ root: document.getElementById('view'), ctx: { content, store }, onChange: onRoute });
  if (!location.hash) history.replaceState(null, '', '#/home');
  (window.requestIdleCallback || ((fn) => setTimeout(fn, 400)))(() => loadAllTopicsInBackground());
  registerSW();
  if (!store.persistent) setTimeout(() => toast('Private mode: progress will not be saved.', { type: 'bad', icon: 'alert', ms: 5000 }), 800);
}

boot().catch((e) => {
  console.error(e);
  document.getElementById('view').innerHTML = `<div class="screen"><div class="empty"><p>The notebook would not open.</p><pre class="err">${String(e && e.message)}</pre></div></div>`;
});
