// Shared helpers for procedural drills: seedable RNG, option building, number rounding, exercise builders.
/** Deterministic RNG (mulberry32). makeRng(seed) → {random(), int(n), range(a,b), pick(a), shuffle(a), chance(p)} */
export function makeRng(seed = Date.now()) {
  let a = typeof seed === 'string' ? hashStr(seed) : seed >>> 0;
  const random = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return wrapRng(random);
}
export function wrapRng(random) {
  if (random && random.pick) return random;
  const r = typeof random === 'function' ? random : random && random.random ? () => random.random() : Math.random;
  return {
    random: r,
    int: (n) => Math.floor(r() * n),
    /** integer in [a, b] */
    between: (a, b) => a + Math.floor(r() * (b - a + 1)),
    /** float in [a, b] rounded to `dp` decimals */
    range: (a, b, dp = 2) => round(a + r() * (b - a), dp),
    pick: (arr) => arr[Math.floor(r() * arr.length)],
    chance: (p) => r() < p,
    shuffle: (arr) => { const x = [...arr]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; },
  };
}
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const round = (x, dp = 2) => { const f = Math.pow(10, dp); return Math.round(x * f) / f; };
/** Round to significant figures. */
export const sig = (x, n = 3) => (x === 0 ? 0 : Number(x.toPrecision(n)));
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** −7 → '⁻⁷' */
export const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');
/** 0.00123 → '1.23×10⁻³' (or plain when 0.01 ≤ |x| < 10⁵) */
export function sci(x, n = 3) {
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e < 5) return String(sig(x, n));
  return `${sig(x / Math.pow(10, e), n)}×10${String(e).split('').map((c) => SUP[c]).join('')}`;
}

/** Choice options: correct + unique distractors, shuffled → {options, answer} */
export function choiceOptions(correct, distractors, rng, max = 4) {
  const ds = [...new Set(distractors.filter((d) => d != null && d !== correct))];
  const options = rng.shuffle([correct, ...rng.shuffle(ds).slice(0, max - 1)]);
  return { options, answer: options.indexOf(correct) };
}

// ---- exercise builders (same shapes as content exercises)
export const numEx = (q, answer, { unit, tol, abstol, steps, why, d = 2 } = {}) =>
  ({ type: 'numeric', q, answer, unit, tol, abstol, steps, why: why || (steps ? steps[steps.length - 1] : ''), d });
export const choiceEx = (q, correct, distractors, rng, { why, d = 1, max = 4 } = {}) =>
  ({ type: 'choice', q, ...choiceOptions(correct, distractors, rng, max), why, d });
export const textEx = (q, answers, { why, formula, d = 2 } = {}) => ({ type: 'text', q, answers, formula, why, d });
