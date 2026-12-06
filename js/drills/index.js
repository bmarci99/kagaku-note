// Drill registry. A drill = {id, subject, title, blurb, topics:[topicIds], make(rng) → exercise}.
// Every generated exercise is reproducible from its seed, so a missed item can be scheduled as an SRS card
// 'dr:<drillId>:<seed>' and re-created later by exerciseForCard().
import { makeRng, wrapRng } from './util.js';
import { cardId as makeCardId, parseCardId, weakness } from '../srs.js';
import chem from './chem.js';
import molbio from './molbio.js';
import biotech from './biotech.js';
import mat from './mat.js';
import quant from './quant.js';
import foren from './foren.js';

export { makeRng };
export const DRILLS = [...chem, ...molbio, ...biotech, ...mat, ...quant, ...foren];
const BY_ID = new Map(DRILLS.map((d) => [d.id, d]));
export const DRILL_META = DRILLS.map(({ id, subject, title, blurb, topics }) => ({ id, subject, title, blurb, topics }));
export const drillById = (id) => BY_ID.get(id) || null;
export const drillsForTopic = (topicId) => DRILLS.filter((d) => d.topics.includes(topicId)).map((d) => d.id);
export const drillsForSubject = (s) => DRILLS.filter((d) => d.subject === s);

function makeOne(d, seed) {
  const ex = d.make(makeRng(seed));
  if (!ex) return null;
  const card = makeCardId.drill(d.id, String(seed));
  return { id: `dr-${d.id}-${seed}`, ...ex, drill: d.id, card, key: String(seed), d: ex.d || 2 };
}

/**
 * generate(id, {n=10, rng|seed, cards, now}) → exercises. Previously missed items that are due come first (SRS),
 * then fresh items.
 */
export function generate(id, opts = {}) {
  const d = BY_ID.get(id);
  if (!d) throw new Error(`unknown drill ${id}`);
  const rng = opts.rng ? wrapRng(opts.rng) : makeRng(opts.seed ?? Date.now());
  const n = opts.n ?? 10, now = opts.now ?? Date.now();
  const out = [];
  const prefix = `dr:${id}:`;
  const old = Object.values(opts.cards || {}).filter((c) => c.id.startsWith(prefix) && c.state !== 'new' && c.due <= now)
    .sort((a, b) => weakness(b, now) - weakness(a, now)).slice(0, Math.floor(n / 3));
  for (const c of old) { const ex = makeOne(d, Number(c.id.slice(prefix.length))); if (ex) out.push(ex); }
  let guard = 0;
  while (out.length < n && guard++ < n * 5) {
    try { const ex = makeOne(d, rng.int(2 ** 31)); if (ex && !out.some((o) => o.q === ex.q)) out.push(ex); }
    catch (e) { if (opts.debug) throw e; }
  }
  return out;
}

/** Mixed session from several drills (round-robin). */
export function generateMixed(ids, opts = {}) {
  const rng = opts.rng ? wrapRng(opts.rng) : makeRng(opts.seed ?? Date.now());
  const n = opts.n ?? 12;
  const per = Math.ceil(n / Math.max(1, ids.length));
  const lists = rng.shuffle(ids).map((id) => generate(id, { ...opts, rng, n: per }));
  const out = [];
  for (let i = 0; out.length < n && lists.some((l) => i < l.length); i++) for (const l of lists) if (l[i] && out.length < n) out.push(l[i]);
  return out;
}

/** Re-create an exercise for a drill SRS card id 'dr:<drill>:<seed>'. */
export function exerciseForCard(id) {
  const p = parseCardId(id);
  if (!p || p.kind !== 'drill') return null;
  const d = BY_ID.get(p.drillId);
  return d ? makeOne(d, Number(p.key)) : null;
}
