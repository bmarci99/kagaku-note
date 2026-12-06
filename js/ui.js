// UI toolkit: DOM helpers, inline markup, icons, theme copy, toasts, sheets, rings, science symbol bar.
// Vanilla, no dependencies.
import { store } from './store.js';

// ------------------------------------------------------------------ DOM helpers
/** Escape text for innerHTML. */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * h('div.card.big#id', {onclick, dataset:{x:1}, html:'<b>..</b>', text:'..', style:{}, attrs}, ...children)
 * children: Node | string (text) | array | null/false (skipped).
 */
export function h(sel, props = {}, ...children) {
  if (props == null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) { children.unshift(props); props = {}; }
  const m = /^([a-z0-9-]*)((?:[.#][\w-]+)*)$/i.exec(sel) || [];
  const el = document.createElement(m[1] || 'div');
  for (const part of (m[2] || '').match(/[.#][\w-]+/g) || []) {
    if (part[0] === '.') el.classList.add(part.slice(1)); else el.id = part.slice(1);
  }
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string' && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}
function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === true) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}
/** Parse an HTML string into a single element (or fragment if several roots). */
export function frag(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.childElementCount === 1 ? t.content.firstElementChild : t.content;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const pct = (x) => `${Math.round((x || 0) * 100)} %`;

/** Light haptic tick where supported (Android; iOS Safari ignores). */
export function haptic(kind = 'light') {
  try { navigator.vibrate?.(kind === 'error' ? [30, 40, 30] : kind === 'success' ? 18 : 8); } catch { /* ignore */ }
}

// ------------------------------------------------------------------ inline markup
const GAP_TOKEN = '\u0000GAP\u0000';
/**
 * Render the content markup to HTML: **bold**, _italic_, ==highlight==, ✗/✓ marks. Input is escaped first.
 * opts.gap: html to use for each ___ (default a blank chip). opts.strip: return plain text without markup.
 */
export function md(text, opts = {}) {
  let s = String(text ?? '');
  if (opts.strip) return stripMd(s);
  s = s.replace(/_{3,}/g, GAP_TOKEN);
  s = esc(s);
  s = s.replace(/_\{([^}]*)\}/g, '<sub>$1</sub>').replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>');
  // bare forms written by content authors: x^(…), x^-3, [C]^c, a_C
  s = s.replace(/\^\(([^()<>]{1,24})\)/g, '<sup>$1</sup>')
    .replace(/\^([−+-]?(?:[A-Za-z0-9½•Δ]+(?:\.\d+)?))/g, '<sup>$1</sup>')
    .replace(/([A-Za-z\])])_([A-Za-z0-9]{1,3})(?![A-Za-z0-9_])/g, '$1<sub>$2</sub>');
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/==(.+?)==/g, '<mark>$1</mark>');
  s = s.replace(/(^|[\s(„"“‚'>/—–-])_([^_\n]+?)_(?=$|[\s.,;:!?)"“”'’<…/—–-])/g, '$1<em>$2</em>');
  s = s.replace(/\n\n/g, '<br><br>').replace(/\n/g, '<br>');
  s = s.replace(/✗/g, '<span class="mk-x">✗</span>').replace(/✓/g, '<span class="mk-ok">✓</span>');
  s = s.replace(new RegExp(GAP_TOKEN, 'g'), opts.gap ?? '<span class="blank" aria-label="blank">&nbsp;</span>');
  return s;
}
/** Remove markup: '**der** ==Tisch==' → 'der Tisch'. */
export function stripMd(s) {
  return String(s ?? '').replace(/_\{([^}]*)\}/g, '$1').replace(/\^\{([^}]*)\}/g, '^$1').replace(/\*\*|==/g, '').replace(/(^|\s)_([^_]+?)_(?=\s|$|[.,;:!?])/g, '$1$2');
}

// ------------------------------------------------------------------ icons (stroke icons, 24×24, currentColor)
const P = {
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
  path: '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="6" cy="19" r="2"/><path d="M8 5h6a4 4 0 0 1 0 8H10a4 4 0 0 0 0 8"/>',
  practice: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  vocab: '<rect x="3" y="4" width="13" height="16" rx="2"/><path d="M16 7h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-1"/><path d="M7 9h5M7 13h4"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  review: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 2"/>',
  exam: '<path d="M9 3h6v3H9z"/><path d="M8 4.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1h-2"/><path d="m9 13 2 2 4-4"/>',
  reference: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  speaker: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  turtle: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  flame: '<path d="M12 22c4 0 7-2.7 7-6.8 0-3.6-2.4-5.6-4-8.2-.6 2-1.6 3-3 3.5.4-3-1-6.3-3.5-8.5C8.8 5.5 5 8.6 5 15.2 5 19.3 8 22 12 22z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  play: '<path d="M7 4.5v15a.8.8 0 0 0 1.2.7l12-7.5a.8.8 0 0 0 0-1.4l-12-7.5A.8.8 0 0 0 7 4.5z"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  infinity: '<path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  lightbulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  keyboard: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>',
  headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  magnifier: '<circle cx="10" cy="10" r="6.5"/><path d="m14.8 14.8 6 6" stroke-width="3"/><path d="M7 8.2a3.5 3.5 0 0 1 2.2-1.9" opacity=".6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>',
  chat: '<path d="M20 12.5a7.5 7.5 0 0 1-11 6.6L4 20.5l1.4-4.6A7.5 7.5 0 1 1 20 12.5z"/><path d="M9 12h.01M12.5 12h.01M16 12h.01" stroke-width="2.6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  send: '<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/>',
  atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  quill: '<path d="M20 3C12 4 7 9 5 17l-1 4 4-1c8-2 13-7 12-17z"/><path d="M5 19 14 10"/>',
  skull: '<path d="M12 3a8 8 0 0 0-8 8c0 2.6 1.3 4.6 3 5.8V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.2c1.7-1.2 3-3.2 3-5.8a8 8 0 0 0-8-8z"/><circle cx="9" cy="11.5" r="1.8"/><circle cx="15" cy="11.5" r="1.8"/><path d="M10 21v-2M14 21v-2"/>',
  dna: '<path d="M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12"/><path d="M8.5 7h7M8.5 17h7M10 12h4"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
  case: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  bowtie: '<path d="M2.5 7v10l7-3.2v-3.6zM21.5 7v10l-7-3.2v-3.6z" fill="currentColor" stroke-linejoin="round"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.2" fill="currentColor"/>',
};
/** Inline SVG icon markup. icon('speaker', {size: 20, cls: 'x'}) */
export function icon(name, { size = 24, cls = '', fill = false } = {}) {
  return `<svg class="ic ic-${name} ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name] || ''}</svg>`;
}
/** Same as icon(), as a DOM node. */
export const iconEl = (name, opts) => frag(icon(name, opts));

// ------------------------------------------------------------------ theme copy (notebook voice)
const COPY = {
  correct: ['Correct.', 'Precisely.', 'Written in ink.', 'As the Rules foretold.', 'Flawless.', 'Exactly so.'],
  almost: 'Almost — check the detail', wrong: 'Not quite',
  perfect: 'Not a single error. Mortis is almost impressed.', done: 'Page complete', summaryTitle: 'Session closed',
  check: 'Check', next: 'Continue', dontKnow: "I don't know", rule: 'Rule', tip: 'Margin note', pitfall: 'Trap',
};
/** Copy: t('correct') → random pick if the entry is a list. */
export function t(key) {
  const v = COPY[key] ?? key;
  return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v;
}
/** 1 → I, 4 → IV … (rules are numbered in Roman numerals). */
export function roman(n) {
  const R = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, r] of R) while (n >= v) { out += r; n -= v; }
  return out;
}

/** Resolve settings → <html data-theme data-scheme data-mode> + meta theme-color. */
export function applyTheme(settings = store.settings) {
  const r = document.documentElement;
  r.dataset.scheme = settings.colorScheme || 'auto';
  const dark = settings.colorScheme === 'dark' || (settings.colorScheme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  r.dataset.mode = dark ? 'dark' : 'light';
  r.classList.toggle('no-symbar', settings.symbolBar === false);
  const bar = getComputedStyle(r).getPropertyValue('--chrome').trim();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && bar) meta.setAttribute('content', bar);
}

// ------------------------------------------------------------------ progress ring / bar
/**
 * SVG progress ring. ring(0.42, {size:56, stroke:6, label:'42 %', sub:'', cls:'', color:'var(--accent)'})
 * Returns an HTML string.
 */
export function ring(value, { size = 56, stroke = 6, label = null, sub = null, cls = '', color = null, track = null } = {}) {
  const v = Math.max(0, Math.min(1, value || 0));
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const lab = label === null ? `${Math.round(v * 100)}` : label;
  return `<div class="ring ${cls}" style="--size:${size}px" role="img" aria-label="${esc(String(lab))}${sub ? ' ' + esc(sub) : ''}">
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" fill="none"${track ? ` style="stroke:${track}"` : ''}/>
<circle class="ring-val" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" fill="none" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - v)).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"${color ? ` style="stroke:${color}"` : ''}/></svg>
<div class="ring-label"><b>${esc(String(lab))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>`;
}
/** Thin progress bar HTML. */
export function bar(value, { cls = '', color = null } = {}) {
  const v = Math.max(0, Math.min(1, value || 0));
  return `<div class="pbar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(v * 100)}"><i style="width:${(v * 100).toFixed(1)}%${color ? `;background:${color}` : ''}"></i></div>`;
}
/** Colour for a mastery value (0..1). */
export function masteryColor(v) {
  if (v >= 0.8) return 'var(--good)';
  if (v >= 0.4) return 'var(--accent)';
  if (v > 0) return 'var(--warn)';
  return 'var(--muted-2)';
}

// ------------------------------------------------------------------ toasts
/** toast('Gespeichert', {icon:'check', type:'good'|'bad'|'info'|'xp', ms:2200}) */
export function toast(msg, { icon: ic = null, type = 'info', ms = 2200 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = h('div.toast', { class: `toast-${type}`, role: 'status', html: `${ic ? icon(ic, { size: 18 }) : ''}<span>${md(msg)}</span>` });
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
}

/** Floating "+10 XP" bubble near an element (or the top centre). */
export function xpBurst(n, anchor = null) {
  if (!n) return;
  const el = h('div.xp-burst', { text: `+${n} XP` });
  const r = anchor?.getBoundingClientRect?.();
  el.style.left = r ? `${r.left + r.width / 2}px` : '50%';
  el.style.top = r ? `${r.top}px` : '18%';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

// ------------------------------------------------------------------ sheets (bottom sheet / dialog)
let sheetStack = [];
/**
 * Bottom sheet. sheet({title, body: Node|string, actions:[{label, primary, danger, onClick(close)}], onClose, cls})
 * → {el, body, close()}. Escape / backdrop tap / close button dismiss it. Focus is trapped loosely (first button).
 */
export function sheet({ title = '', body = null, actions = [], onClose = null, cls = '', dismissible = true } = {}) {
  const root = document.getElementById('overlay-root') || document.body;
  const backdrop = h('div.sheet-backdrop');
  const bodyEl = h('div.sheet-body');
  if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
  const panel = h('div.sheet', { class: cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Dialog' },
    h('div.sheet-grip', { 'aria-hidden': 'true' }),
    title ? h('div.sheet-head', h('h2.sheet-title', { text: title }), dismissible ? h('button.icon-btn.sheet-x', { 'aria-label': 'Close', html: icon('close', { size: 20 }), onclick: () => close() }) : null) : null,
    bodyEl,
    actions.length ? h('div.sheet-actions', actions.map((a) => h('button.btn', {
      class: a.primary ? 'btn-primary' : a.danger ? 'btn-danger' : 'btn-secondary', text: a.label,
      onclick: () => a.onClick ? a.onClick(close) : close(),
    }))) : null);
  const wrap = h('div.sheet-wrap', backdrop, panel);
  let closed = false;
  function close(reason) {
    if (closed) return; closed = true;
    wrap.classList.remove('in'); wrap.classList.add('out');
    document.removeEventListener('keydown', onKey);
    sheetStack = sheetStack.filter((s) => s !== api);
    setTimeout(() => wrap.remove(), reducedMotion() ? 0 : 260);
    onClose && onClose(reason);
  }
  const onKey = (e) => { if (e.key === 'Escape' && dismissible && sheetStack[sheetStack.length - 1] === api) close('escape'); };
  if (dismissible) backdrop.addEventListener('click', () => close('backdrop'));
  document.addEventListener('keydown', onKey);
  // swipe down on the grip/head to dismiss
  let y0 = null;
  panel.addEventListener('touchstart', (e) => { if (panel.scrollTop <= 0 && dismissible) y0 = e.touches[0].clientY; }, { passive: true });
  panel.addEventListener('touchmove', (e) => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) panel.style.transform = `translateY(${dy}px)`; }, { passive: true });
  panel.addEventListener('touchend', (e) => {
    if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null;
    panel.style.transform = ''; if (dy > 90) close('swipe');
  });
  root.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('in'));
  const api = { el: panel, body: bodyEl, close };
  sheetStack.push(api);
  setTimeout(() => (panel.querySelector('.btn-primary, input, button') || panel).focus?.({ preventScroll: true }), 50);
  return api;
}
/** Promise-based confirm sheet → true/false. */
export function confirmSheet({ title, text = '', ok = 'OK', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    let res = false;
    sheet({
      title, body: `<p class="sheet-text">${md(text)}</p>`, onClose: () => resolve(res),
      actions: [{ label: cancel }, { label: ok, primary: !danger, danger, onClick: (close) => { res = true; close(); } }],
    });
  });
}
/** Close every open sheet (used on navigation). */
export function closeAllSheets() { [...sheetStack].forEach((s) => s.close('nav')); }

// ------------------------------------------------------------------ segmented control / chips
/**
 * segmented([{value, label}], current, onChange) → element (role=tablist). Keeps its own selection state.
 */
export function segmented(options, current, onChange, { cls = '' } = {}) {
  const el = h('div.segmented', { role: 'tablist', class: cls });
  for (const o of options) {
    const b = h('button.seg', { role: 'tab', type: 'button', 'aria-selected': String(o.value === current), html: o.html || esc(o.label), dataset: { value: o.value } });
    b.addEventListener('click', () => {
      for (const x of el.children) x.setAttribute('aria-selected', String(x === b));
      onChange(o.value);
    });
    el.appendChild(b);
  }
  return el;
}

// ------------------------------------------------------------------ text inputs + symbol bar
/** Standard answer input attributes (no autocorrect / autocapitalize / spellcheck). */
export function answerInput({ placeholder = '', multiline = false, cls = '', value = '', label = 'Answer', numeric = false } = {}) {
  const el = multiline ? h('textarea.answer', { rows: 1, class: cls }) : h('input.answer', { type: 'text', class: cls, enterkeyhint: 'done' });
  el.setAttribute('autocapitalize', 'off'); el.setAttribute('autocorrect', 'off'); el.setAttribute('autocomplete', 'off');
  el.setAttribute('spellcheck', 'false'); el.setAttribute('aria-label', label);
  if (numeric) el.setAttribute('inputmode', 'decimal');
  el.dataset.sym = numeric ? 'num' : '1';
  if (placeholder) el.placeholder = placeholder;
  if (value) el.value = value;
  if (multiline) {
    const grow = () => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; };
    el.addEventListener('input', grow);
    requestAnimationFrame(grow);
  }
  return el;
}

/** Insert text at the caret of an input/textarea and fire 'input'. */
export function insertAtCursor(el, text) {
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0, s) + text + el.value.slice(e);
  const p = s + text.length;
  try { el.setSelectionRange(p, p); } catch { /* ignore */ }
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

// symbol bar keys: plain inserts; with the ⇅ key on, digits/+/− become sub/superscript-capable (shift = superscript)
const SYM_TEXT = ['₂', '₃', '₄', '²⁺', '³⁺', '⁻', '→', '⇌', 'α', 'β', 'Δ', 'µ', '°', '·', '⟩'];
const SYM_NUM = ['−', '.', '×10^', 'e', '%'];
let activeInput = null;
/**
 * Global science symbol bar + keyboard tracking. Shows above the on-screen keyboard while an input with data-sym is
 * focused (numeric inputs get number helpers). Sets CSS vars --kb / --ub and classes .kb-open / .ub-open.
 */
export function initKeyboard() {
  const barEl = document.getElementById('symbar');
  const root = document.documentElement;
  const press = (b, fn) => {
    let viaPointer = false;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); viaPointer = true; fn(); });
    b.addEventListener('click', (e) => { e.preventDefault(); if (!viaPointer) fn(); viaPointer = false; });
  };
  const fill = (keys) => {
    barEl.replaceChildren(...keys.map((ch) => {
      const b = h('button.uml', { type: 'button', text: ch, 'aria-label': `insert ${ch}`, tabindex: '-1' });
      press(b, () => { if (activeInput) { insertAtCursor(activeInput, ch); haptic(); } });
      return b;
    }));
    barEl.dataset.kind = keys === SYM_NUM ? 'num' : 'text';
  };
  const isText = (el) => el && el.matches?.('input[data-sym]:not([readonly]), textarea[data-sym]:not([readonly])');
  let lastKb = -1, raf = 0;
  const update = () => {
    const vv = window.visualViewport;
    // The keyboard can only be up while a text field has focus. Without that check, pinch-zoom (which also shrinks the
    // visual viewport) looked like an open keyboard: the tab bar slid away and the bottom bars jumped on every scroll.
    const zoomed = vv && vv.scale > 1.05;
    const kb = vv && activeInput && !zoomed ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
    if (kb !== lastKb) { lastKb = kb; root.style.setProperty('--kb', `${kb}px`); root.classList.toggle('kb-open', kb > 80); }
    root.classList.toggle('vv-zoomed', !!zoomed);
    const show = !!activeInput && store.settings.symbolBar !== false;
    if (barEl) { barEl.hidden = !show; if (show) { const want = activeInput.dataset.sym === 'num' ? SYM_NUM : SYM_TEXT; if (barEl.dataset.kind !== (want === SYM_NUM ? 'num' : 'text')) fill(want); } }
    root.classList.toggle('ub-open', show);
    if (show && activeInput && kb > 80) {
      // keep the focused field visible above keyboard + bar
      const r = activeInput.getBoundingClientRect();
      const limit = (vv ? vv.height + vv.offsetTop : window.innerHeight) - 120;
      if (r.bottom > limit) activeInput.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  };
  document.addEventListener('focusin', (e) => { if (isText(e.target)) { activeInput = e.target; update(); } });
  document.addEventListener('focusout', () => {
    setTimeout(() => { if (!isText(document.activeElement)) { activeInput = null; update(); } }, 60);
  });
  // visualViewport fires on every frame while scrolling/zooming: coalesce to one update per frame
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); };
  window.visualViewport?.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('scroll', schedule);
  update();
}

// ------------------------------------------------------------------ misc components
/** Section header HTML. */
export const sectionHead = (title, extra = '') => `<div class="sec-head"><h2>${esc(title)}</h2>${extra}</div>`;

/** Empty-state block. */
export function empty(text, { ic = 'sparkles', action = null } = {}) {
  return h('div.empty', { html: `${icon(ic, { size: 32 })}<p>${md(text)}</p>` }, action);
}

/** Level badge HTML ('F' | 'B' | 'M'). */
export const LEVEL_NAME = { F: 'Foundations', B: 'Bachelor', M: 'Master' };
export const levelBadge = (lvl) => `<span class="lvl lvl-${esc(String(lvl).toLowerCase())}" title="${esc(LEVEL_NAME[lvl] || lvl)}">${esc(lvl)}</span>`;

export const num = (n) => Number(n || 0).toLocaleString('en-GB');

/** Greeting by local time (notebook voice). */
export function greeting(d = new Date()) {
  const hr = d.getHours();
  return hr < 5 ? 'The night is long' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
}

/** Page header with optional back button. Returns element. */
export function pageHeader({ title, sub = '', back = null, right = null, kicker = '' }) {
  return h('header.page-head',
    back ? h('button.icon-btn.back-btn', { 'aria-label': 'Back', html: icon('back'), onclick: () => (typeof back === 'function' ? back() : (history.length > 1 ? history.back() : (location.hash = back))) }) : null,
    h('div.page-head-text', kicker ? h('div.kicker', { html: kicker }) : null, h('h1', { html: md(title) }), sub ? h('p.page-sub', { html: md(sub) }) : null),
    right);
}
