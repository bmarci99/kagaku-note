// Quantum technology drills. Single-qubit states are simulated with complex 2-vectors.
import { numEx, choiceEx, round, sig } from './util.js';

const S2 = Math.SQRT1_2;
const c = (re, im = 0) => ({ re, im });
const mul = (a, b) => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const add = (a, b) => c(a.re + b.re, a.im + b.im);
const abs2 = (a) => a.re * a.re + a.im * a.im;

const STATES = {
  '|0⟩': [c(1), c(0)], '|1⟩': [c(0), c(1)], '|+⟩': [c(S2), c(S2)], '|−⟩': [c(S2), c(-S2)],
  '|+i⟩': [c(S2), c(0, S2)], '|−i⟩': [c(S2), c(0, -S2)],
};
const GATES = {
  X: [[c(0), c(1)], [c(1), c(0)]], Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]], Z: [[c(1), c(0)], [c(0), c(-1)]],
  H: [[c(S2), c(S2)], [c(S2), c(-S2)]], S: [[c(1), c(0)], [c(0), c(0, 1)]],
};
const apply = (G, v) => [add(mul(G[0][0], v[0]), mul(G[0][1], v[1])), add(mul(G[1][0], v[0]), mul(G[1][1], v[1]))];
/** Same state up to a global phase: |⟨a|b⟩| = 1 */
function same(a, b) {
  const ip = add(mul(c(a[0].re, -a[0].im), b[0]), mul(c(a[1].re, -a[1].im), b[1]));
  return Math.abs(Math.sqrt(abs2(ip)) - 1) < 1e-9;
}
const nameOf = (v) => Object.keys(STATES).find((k) => same(STATES[k], v));

export default [
  {
    id: 'gate-apply', subject: 'quant', title: 'Single-qubit gates', blurb: 'Apply X, Y, Z, H, S to Pauli eigenstates.', topics: ['quant-gates', 'quant-qubits'],
    make(rng) {
      const s = rng.pick(Object.keys(STATES));
      const seq = Array.from({ length: rng.between(1, 3) }, () => rng.pick(Object.keys(GATES)));
      let v = STATES[s];
      for (const g of seq) v = apply(GATES[g], v);
      const res = nameOf(v);
      const circuit = seq.join(' then ');
      return choiceEx(`Apply **${circuit}** to **${s}**. Resulting state (up to a global phase)?`, res, Object.keys(STATES), rng, {
        d: seq.length > 1 ? 2 : 1, max: 4,
        why: `Track it step by step: X swaps |0⟩↔|1⟩ (and |±i⟩↔|∓i⟩ up to phase), Z flips the sign of |1⟩ (|+⟩↔|−⟩), H swaps the Z and X bases (|0⟩↔|+⟩, |1⟩↔|−⟩), S adds phase i to |1⟩ (|+⟩→|+i⟩). Result: ${res}.`,
      });
    },
  },
  {
    id: 'measure', subject: 'quant', title: 'Measurement probabilities', blurb: 'Born rule from amplitudes and Bloch angles.', topics: ['quant-qubits', 'quant-qm-basics'],
    make(rng) {
      if (rng.chance(0.5)) {
        const a2 = rng.pick([1 / 3, 1 / 4, 2 / 5, 1 / 5, 3 / 4, 2 / 3, 1 / 2]);
        const fr = { [1 / 3]: '1/3', [1 / 4]: '1/4', [2 / 5]: '2/5', [1 / 5]: '1/5', [3 / 4]: '3/4', [2 / 3]: '2/3', [1 / 2]: '1/2' }[a2];
        const phase = rng.pick(['', 'i', '−', 'e^{iπ/4}']);
        return numEx(`|ψ⟩ = √(${fr})|0⟩ + ${phase}√(1 − ${fr})|1⟩. Probability of measuring **1** (in %)? (1 decimal)`, round((1 - a2) * 100, 1), { unit: '%', abstol: 0.15, d: 1, steps: ['P(1) = |β|² — phases drop out', `= 1 − ${fr} = ${round((1 - a2) * 100, 1)} %`] });
      }
      const th = rng.pick([30, 45, 60, 90, 120, 135, 150]); const phi = rng.pick([0, 45, 90, 180]);
      const p0 = Math.cos((th * Math.PI) / 360) ** 2;
      return numEx(`A qubit on the Bloch sphere has θ = ${th}°, φ = ${phi}°. Probability of measuring **0** in the Z basis (%)? (1 decimal)`, round(p0 * 100, 1), { unit: '%', abstol: 0.15, d: 2, steps: ['|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩', `P(0) = cos²(${th / 2}°) = ${round(p0 * 100, 1)} %`, 'φ does not affect Z-basis statistics.'] });
    },
  },
  {
    id: 'cnot', subject: 'quant', title: 'Two-qubit circuits', blurb: 'CNOT on basis states and building Bell states.', topics: ['quant-gates', 'quant-entanglement'],
    make(rng) {
      if (rng.chance(0.5)) {
        const inp = rng.pick(['00', '01', '10', '11']);
        const out = inp[0] === '1' ? inp[0] + (inp[1] === '0' ? '1' : '0') : inp;
        return choiceEx(`CNOT with control = qubit 1 (left), target = qubit 2. Input |${inp}⟩ → ?`, `|${out}⟩`, ['|00⟩', '|01⟩', '|10⟩', '|11⟩'], rng, { d: 1, why: 'CNOT flips the target only when the control is 1.' });
      }
      const inp = rng.pick(['00', '01', '10', '11']);
      const BELL = { '00': '(|00⟩ + |11⟩)/√2  (Φ⁺)', '01': '(|01⟩ + |10⟩)/√2  (Ψ⁺)', 10: '(|00⟩ − |11⟩)/√2  (Φ⁻)', 11: '(|01⟩ − |10⟩)/√2  (Ψ⁻)' };
      return choiceEx(`Apply **H to qubit 1**, then **CNOT (1 → 2)** to |${inp}⟩. Output?`, BELL[inp], Object.values(BELL), rng, { d: 2, why: `H on the control makes (|0⟩ ± |1⟩)/√2 (sign from the first bit); CNOT copies it into a correlation, the second bit decides Φ (same) vs Ψ (opposite). |${inp}⟩ → ${BELL[inp]}.` });
    },
  },
  {
    id: 'coherence', subject: 'quant', title: 'T₁ and T₂ decay', blurb: 'Exponential relaxation and dephasing.', topics: ['quant-noise', 'quant-hardware'],
    make(rng) {
      const plat = rng.pick([['a superconducting transmon', 'µs', [50, 100, 200, 300]], ['a trapped-ion qubit', 's', [0.5, 1, 2, 10]], ['an NV centre (Hahn echo)', 'µs', [300, 600, 1000]]]);
      const T = rng.pick(plat[2]); const t = round(T * rng.pick([0.1, 0.25, 0.5, 1, 2]), 3);
      const kind = rng.pick(['T₁', 'T₂']);
      const left = Math.exp(-t / T);
      return numEx(`${plat[0]} has ${kind} = ${T} ${plat[1]}. After ${t} ${plat[1]}, what fraction of the ${kind === 'T₁' ? 'excited-state population' : 'coherence (off-diagonal element)'} remains (%)? (1 decimal)`, round(left * 100, 1), { unit: '%', abstol: 0.15, d: 1, steps: [`Assume simple exponential decay: e^(−t/${kind})`, `= e^(−${t}/${T}) = ${round(left * 100, 1)} %`] });
    },
  },
  {
    id: 'qkd', subject: 'quant', title: 'BB84 key distribution', blurb: 'Sifting, QBER and spotting an eavesdropper.', topics: ['quant-qkd'],
    make(rng) {
      const mode = rng.int(3);
      if (mode === 0) {
        const n = rng.pick([1000, 2000, 4096, 10000]);
        return numEx(`BB84 with random, independent basis choices: Alice sends ${n} qubits (no loss). Expected length of the sifted key?`, n / 2, { tol: 0.01, d: 1, steps: ['Bob picks the same basis as Alice with probability ½', `${n} × ½ = ${n / 2} bits`] });
      }
      if (mode === 1) {
        const f = rng.pick([1, 0.5, 0.2, 0.4]);
        return numEx(`Eve performs intercept–resend (random basis) on a fraction ${f} of the qubits. Expected QBER in the sifted key (%)?`, round(25 * f, 2), { unit: '%', abstol: 0.1, d: 2, steps: ['On intercepted qubits Eve picks the wrong basis ½ of the time; then Bob\'s result is random → error ½', `QBER = ${f} × ½ × ½ = ${round(25 * f, 2)} %`] });
      }
      const sample = rng.pick([200, 500, 1000]); const err = rng.between(5, 90);
      const q = (err / sample) * 100;
      return choiceEx(`Alice and Bob compare ${sample} sifted bits and find ${err} disagree (QBER ${round(q, 1)} %). For BB84 with one-way post-processing they should …`, q > 11 ? 'abort — too much noise / possible eavesdropping (above ≈11 %)' : 'continue with error correction and privacy amplification', ['abort — too much noise / possible eavesdropping (above ≈11 %)', 'continue with error correction and privacy amplification', 'ignore it — QKD is unconditionally secure', 'resend the same key unencrypted'], rng, { d: 2, why: 'The Shor–Preskill bound: a positive secret key rate is possible for QBER below ≈11 %; above it, abort.' });
    },
  },
  {
    id: 'grover', subject: 'quant', title: 'Grover iterations', blurb: '≈ (π/4)√(N/M) queries.', topics: ['quant-algorithms'],
    make(rng) {
      const n = rng.between(4, 20); const N = 2 ** n; const M = rng.pick([1, 1, 2, 4]);
      const k = Math.floor((Math.PI / 4) * Math.sqrt(N / M));
      return numEx(`Grover search over ${n} qubits (N = ${N} items) with ${M} marked item${M > 1 ? 's' : ''}. Optimal number of iterations ⌊(π/4)√(N/M)⌋?`, k, { abstol: 1, d: 2, steps: [`√(N/M) = √${N / M} = ${sig(Math.sqrt(N / M), 4)}`, `× π/4 = ${sig((Math.PI / 4) * Math.sqrt(N / M), 4)} → ${k}`, 'Classical search needs ~N/M queries: a quadratic speed-up.'] });
    },
  },
];
