// Answer checking for science exercises (docs/CONTENT_SPEC.md §2.2).
// Every check returns {result: 'correct'|'almost'|'wrong', score, notice?, ...details}.
export const SCORE = { correct: 1, almost: 0.5, wrong: 0 };

// ---------------------------------------------------------------- text
/** Fold for comparison: NFKC (H₂O → H2O, ² → 2, µ → μ), unify dashes/quotes, drop spaces/hyphens/final dots. */
export function foldText(s, { keepCase = false } = {}) {
  let t = String(s ?? '').normalize('NFKC')
    .replace(/[‐‑‒–—−]/g, '-')
    .replace(/[“”„"]/g, '').replace(/[‘’‚'`´]/g, '')
    .replace(/μ/g, 'u')
    .replace(/[\s\-_·•]+/g, '')
    .replace(/[.,;:!?]+$/g, '')
    .replace(/^the(?=[a-z])/i, '');
  if (!keepCase) t = t.toLowerCase();
  // British/American: -ise/-yse/-our/ae
  if (!keepCase) t = t.replace(/isation/g, 'ization').replace(/ise(s|d)?$/g, 'ize$1').replace(/yse(s|d)?$/g, 'yze$1').replace(/our/g, 'or').replace(/ae/g, 'e').replace(/sulph/g, 'sulf');
  return t;
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** checkText(given, answers, {formula}) — formula: case-sensitive (Co ≠ CO). */
export function checkText(given, answers, { formula = false } = {}) {
  const g = foldText(given, { keepCase: formula });
  if (!g) return { result: 'wrong', score: 0, expected: answers[0] };
  for (const a of answers) if (foldText(a, { keepCase: formula }) === g) return { result: 'correct', score: 1, expected: a };
  if (formula) {
    for (const a of answers) if (foldText(a).toLowerCase() === g.toLowerCase()) return { result: 'wrong', score: 0, expected: answers[0], notice: 'Case matters in formulas: Co is cobalt, CO is carbon monoxide.' };
    return { result: 'wrong', score: 0, expected: answers[0] };
  }
  // spelling slip on a longer word → almost
  let best = null;
  for (const a of answers) {
    const f = foldText(a);
    if (f.length < 5) continue;
    const d = levenshtein(g, f);
    const allowed = f.length >= 10 ? 2 : 1;
    if (d <= allowed && (!best || d < best.d)) best = { d, a };
  }
  if (best) return { result: 'almost', score: SCORE.almost, expected: best.a, notice: `Spelling: **${best.a}**` };
  return { result: 'wrong', score: 0, expected: answers[0] };
}

// ---------------------------------------------------------------- numbers
/**
 * Parse a typed number: '6.02e23', '6.02×10^23', '6.02 x 10^-3', '1.5·10⁻³', '−0.25', '3,5', '45 %', '1/2', '2.3 kJ'.
 * → number or NaN.
 */
export function parseNumber(input) {
  let s = String(input ?? '').normalize('NFKC').trim()
    .replace(/[−–—‒]/g, '-')
    .replace(/\s+/g, '')
    .replace(/[·⋅∙*]/g, '×');
  if (!s) return NaN;
  // decimal comma: '3,5' → 3.5 ; thousands '1,234,567' → 1234567
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(/(\d),(\d)/, '$1.$2');
  s = s.replace(/%$/, '');
  // fraction
  let m = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s);
  if (m) return Number(m[1]) / Number(m[2]);
  // a × 10^b  /  a x10b / 10^b
  m = /^(-?\d*\.?\d+)?(?:[×xX])?10\^?\(?([+-]?\d+)\)?/.exec(s);
  if (m && /10/.test(s) && (m[1] || /^10\^/.test(s)) && /[×xX^]/.test(s)) {
    const mant = m[1] != null ? Number(m[1]) : 1;
    return mant * Math.pow(10, Number(m[2]));
  }
  m = /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s);
  return m ? Number(m[0]) : NaN;
}

/** checkNumber(given, ex) — ex: {answer, tol?, abstol?} */
export function checkNumber(given, ex) {
  const g = typeof given === 'number' ? given : parseNumber(given);
  const a = ex.answer;
  if (!Number.isFinite(g)) return { result: 'wrong', score: 0, expected: a, notice: given ? 'That is not a number I can read. Try 0.0123, 1.23e-2 or 1.23×10^-2.' : undefined };
  const within = (k = 1) => (ex.abstol != null ? Math.abs(g - a) <= ex.abstol * k : Math.abs(g - a) <= (ex.tol ?? 0.02) * Math.abs(a) * k + 1e-12);
  if (within()) return { result: 'correct', score: 1, expected: a, value: g };
  if (within(2.5)) return { result: 'almost', score: SCORE.almost, expected: a, value: g, notice: 'Close — check your rounding or the constants you used.' };
  let notice;
  if (a !== 0 && g !== 0) {
    const r = g / a;
    const k = Math.round(Math.log10(Math.abs(r)));
    if (k !== 0 && Math.abs(Math.abs(r) / Math.pow(10, k) - 1) <= (ex.tol ?? 0.02) * 2) notice = `Off by a factor of 10${toSup(k)} — check unit conversions (mL↔L, g↔kg, nm↔m …).`;
    else if (Math.abs(r + 1) <= (ex.tol ?? 0.02) * 2) notice = 'Right magnitude, wrong sign.';
    else if (Math.abs(r - 2) < 0.03 || Math.abs(r - 0.5) < 0.015) notice = 'Off by a factor of 2 — check the stoichiometry / diploid vs haploid / ½ factors.';
  }
  return { result: 'wrong', score: 0, expected: a, value: g, notice };
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const toSup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');

/** Pretty number for feedback: 0.000123 → '1.23×10⁻⁴', 1234.5 → '1234.5'. */
export function fmtNumber(x, sig = 5) {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= 6 || e <= -4) {
    const mant = x / Math.pow(10, e);
    return `${Number(mant.toPrecision(sig))}×10${toSup(e)}`;
  }
  return String(Number(x.toPrecision(sig)));
}

// ---------------------------------------------------------------- dispatch
/**
 * check(ex, response):
 *  choice → index · multi → [indexes] · numeric/text → string · order → [items in user order]
 *  match → [right chosen for each left, by left index] · flash → 'again'|'hard'|'good'|'easy' (self-graded)
 */
export function check(ex, response) {
  switch (ex.type) {
    case 'choice': {
      const ok = response === ex.answer;
      return { result: ok ? 'correct' : 'wrong', score: ok ? 1 : 0 };
    }
    case 'multi': {
      const got = new Set(response || []), want = new Set(ex.answers);
      let wrong = 0;
      for (let i = 0; i < ex.options.length; i++) if (got.has(i) !== want.has(i)) wrong++;
      const result = wrong === 0 ? 'correct' : wrong === 1 && ex.options.length >= 4 ? 'almost' : 'wrong';
      return { result, score: SCORE[result], notice: result === 'almost' ? 'One option off.' : undefined };
    }
    case 'numeric': return checkNumber(response, ex);
    case 'text': return checkText(response, ex.answers, { formula: !!ex.formula });
    case 'order': {
      const resp = response || [];
      const positions = ex.items.map((it, i) => resp[i] === it);
      const n = positions.filter(Boolean).length;
      const result = n === ex.items.length ? 'correct' : n >= ex.items.length - 2 && ex.items.length >= 4 ? 'almost' : 'wrong';
      return { result, score: SCORE[result], positions };
    }
    case 'match': {
      const resp = response || [];
      const positions = ex.pairs.map(([, r], i) => resp[i] === r);
      const n = positions.filter(Boolean).length;
      const result = n === ex.pairs.length ? 'correct' : n >= ex.pairs.length - 2 && ex.pairs.length >= 5 ? 'almost' : 'wrong';
      return { result, score: SCORE[result], positions };
    }
    case 'flash': {
      const result = response === 'again' ? 'wrong' : response === 'hard' ? 'almost' : 'correct';
      return { result, score: SCORE[result], grade: { again: 1, hard: 2, good: 3, easy: 4 }[response] || 3 };
    }
    default: return { result: 'wrong', score: 0 };
  }
}
