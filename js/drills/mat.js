// Materials science drills.
import { numEx, choiceEx, round, sig } from './util.js';

const NA = 6.022e23;
const METALS = [['Fe (α, BCC)', 'BCC', 2.866, 55.845], ['Cr', 'BCC', 2.884, 51.996], ['W', 'BCC', 3.165, 183.84], ['Mo', 'BCC', 3.147, 95.95], ['Nb', 'BCC', 3.300, 92.906],
  ['Cu', 'FCC', 3.615, 63.546], ['Al', 'FCC', 4.049, 26.982], ['Ni', 'FCC', 3.524, 58.693], ['Au', 'FCC', 4.078, 196.97], ['Ag', 'FCC', 4.086, 107.87], ['Pt', 'FCC', 3.924, 195.08], ['Pb', 'FCC', 4.950, 207.2]];
const ATOMS = { SC: 1, BCC: 2, FCC: 4 };

const allowed = (s, h, k, l) => (s === 'BCC' ? (h + k + l) % 2 === 0 : s === 'FCC' ? [h, k, l].every((x) => x % 2 === 0) || [h, k, l].every((x) => Math.abs(x) % 2 === 1) : true);
const PLANES = [[1, 0, 0], [1, 1, 0], [1, 1, 1], [2, 0, 0], [2, 1, 0], [2, 1, 1], [2, 2, 0], [3, 1, 0], [3, 1, 1], [2, 2, 2], [3, 2, 1], [4, 0, 0]];

export default [
  {
    id: 'cubic-d', subject: 'mat', title: 'Interplanar spacing', blurb: 'd = a/√(h² + k² + l²) for cubic crystals.', topics: ['mat-xrd'],
    make(rng) {
      const m = rng.pick(METALS); const [h, k, l] = rng.pick(PLANES);
      const d = m[2] / Math.sqrt(h * h + k * k + l * l);
      return numEx(`${m[0]} has a = ${m[2]} Å. Spacing d of the (${h}${k}${l}) planes in Å? (4 sig. figs)`, sig(d, 4), { unit: 'Å', tol: 0.003, d: 1, steps: ['d = a / √(h² + k² + l²)', `= ${m[2]} / √${h * h + k * k + l * l} = ${sig(d, 4)} Å`] });
    },
  },
  {
    id: 'bragg', subject: 'mat', title: "Bragg's law", blurb: 'nλ = 2d sin θ with Cu Kα radiation.', topics: ['mat-xrd', 'mat-characterisation'],
    make(rng) {
      const lam = 1.5406; const m = rng.pick(METALS);
      const planes = PLANES.filter(([h, k, l]) => allowed(m[1], h, k, l));
      const [h, k, l] = rng.pick(planes.slice(0, 4));
      const d = m[2] / Math.sqrt(h * h + k * k + l * l);
      const twoTheta = 2 * (Math.asin(lam / (2 * d)) * 180) / Math.PI;
      if (rng.chance(0.6)) return numEx(`Cu Kα (λ = 1.5406 Å) on ${m[0]} (a = ${m[2]} Å). At what 2θ (degrees) does the (${h}${k}${l}) reflection appear? (2 decimals)`, round(twoTheta, 2), { unit: '°', abstol: 0.05, d: 2, steps: [`d = a/√${h * h + k * k + l * l} = ${sig(d, 5)} Å`, `sin θ = λ/2d = ${sig(lam / (2 * d), 5)} → θ = ${round(twoTheta / 2, 3)}°`, `2θ = ${round(twoTheta, 2)}°`] });
      return numEx(`A peak appears at 2θ = ${round(twoTheta, 2)}° with Cu Kα (λ = 1.5406 Å). d-spacing in Å? (4 sig. figs)`, sig(d, 4), { unit: 'Å', tol: 0.003, steps: [`θ = ${round(twoTheta / 2, 3)}°`, `d = λ/(2 sin θ) = 1.5406 / (2 × ${sig(Math.sin((twoTheta / 2) * Math.PI / 180), 5)}) = ${sig(d, 4)} Å`] });
    },
  },
  {
    id: 'extinction', subject: 'mat', title: 'Allowed reflections', blurb: 'Which (hkl) appear for BCC and FCC.', topics: ['mat-xrd'],
    make(rng) {
      const s = rng.pick(['BCC', 'FCC']);
      const ok = PLANES.filter(([h, k, l]) => allowed(s, h, k, l)).map((p) => `(${p.join('')})`);
      const no = PLANES.filter(([h, k, l]) => !allowed(s, h, k, l)).map((p) => `(${p.join('')})`);
      return choiceEx(`Which reflection is **allowed** (non-zero structure factor) for a **${s}** lattice?`, rng.pick(ok), no, rng, { d: 2, why: s === 'BCC' ? 'BCC: reflections appear only when h + k + l is even.' : 'FCC: reflections appear only when h, k, l are all odd or all even (unmixed).' });
    },
  },
  {
    id: 'density', subject: 'mat', title: 'Density from the unit cell', blurb: 'ρ = nA / (Vc·Nₐ).', topics: ['mat-crystals'],
    make(rng) {
      const m = rng.pick(METALS); const n = ATOMS[m[1]];
      const Vc = Math.pow(m[2] * 1e-8, 3); const rho = (n * m[3]) / (Vc * NA);
      return numEx(`${m[0].split(' ')[0]} is ${m[1]} with a = ${m[2]} Å and A = ${m[3]} g/mol. Theoretical density in g/cm³? (3 sig. figs)`, sig(rho, 3), { unit: 'g/cm³', tol: 0.01, steps: [`${m[1]}: n = ${n} atoms per cell`, `Vc = a³ = (${m[2]}×10⁻⁸ cm)³ = ${sig(Vc, 4)} cm³`, `ρ = nA/(Vc·Nₐ) = ${n} × ${m[3]} / (${sig(Vc, 4)} × 6.022×10²³) = ${sig(rho, 3)} g/cm³`] });
    },
  },
  {
    id: 'cell-facts', subject: 'mat', title: 'Cubic cells at a glance', blurb: 'Atoms per cell, coordination, APF, a–R relation.', topics: ['mat-crystals'],
    make(rng) {
      const F = {
        SC: { atoms: '1', cn: '6', apf: '0.52', aR: 'a = 2R' }, BCC: { atoms: '2', cn: '8', apf: '0.68', aR: 'a = 4R/√3' }, FCC: { atoms: '4', cn: '12', apf: '0.74', aR: 'a = 2√2·R' },
      };
      const s = rng.pick(Object.keys(F)); const prop = rng.pick(['atoms', 'cn', 'apf', 'aR']);
      const label = { atoms: 'atoms per unit cell', cn: 'coordination number', apf: 'atomic packing factor', aR: 'relation between lattice parameter a and atomic radius R' }[prop];
      return choiceEx(`**${s}**: ${label}?`, F[s][prop], Object.values(F).map((x) => x[prop]), rng, { d: 1, why: `SC: 1 atom, CN 6, APF 0.52, a = 2R · BCC: 2, CN 8, APF 0.68, a = 4R/√3 (touch along body diagonal) · FCC: 4, CN 12, APF 0.74, a = 2√2R (touch along face diagonal). HCP is also CN 12 / 0.74.` });
    },
  },
  {
    id: 'stress-strain', subject: 'mat', title: 'Stress, strain & modulus', blurb: 'σ = F/A₀, ε = σ/E, ΔL = εL₀.', topics: ['mat-mechanical'],
    make(rng) {
      const m = rng.pick([['steel', 207], ['aluminium alloy', 69], ['titanium alloy', 110], ['copper', 110], ['magnesium alloy', 45]]);
      const dmm = rng.pick([5, 8, 10, 12.7, 15, 20]); const F = rng.pick([5, 10, 15, 20, 30]) * 1000;
      const A = Math.PI * (dmm / 2) ** 2; const sigma = F / A; // N/mm² = MPa
      const L0 = rng.pick([100, 250, 500, 1000]);
      const eps = sigma / (m[1] * 1000); const dL = eps * L0;
      if (rng.chance(0.5)) return numEx(`A ${m[0]} rod, diameter ${dmm} mm, carries ${F / 1000} kN in tension. Engineering stress in MPa? (3 sig. figs)`, sig(sigma, 3), { unit: 'MPa', tol: 0.01, d: 1, steps: [`A₀ = π(d/2)² = ${sig(A, 4)} mm²`, `σ = F/A₀ = ${F} N / ${sig(A, 4)} mm² = ${sig(sigma, 3)} MPa`] });
      return numEx(`A ${m[0]} rod (E = ${m[1]} GPa), diameter ${dmm} mm, length ${L0} mm, carries ${F / 1000} kN elastically. Elongation in mm? (3 sig. figs)`, sig(dL, 3), { unit: 'mm', tol: 0.015, steps: [`σ = ${F}/${sig(A, 4)} = ${sig(sigma, 4)} MPa`, `ε = σ/E = ${sig(sigma, 4)}/${m[1] * 1000} = ${sig(eps, 4)}`, `ΔL = εL₀ = ${sig(dL, 3)} mm`] });
    },
  },
  {
    id: 'lever', subject: 'mat', title: 'Lever rule', blurb: 'Phase fractions in a two-phase field.', topics: ['mat-phase-diagrams'],
    make(rng) {
      const Ca = rng.between(2, 25), Cb = rng.between(60, 97); const C0 = rng.between(Ca + 5, Cb - 5);
      const fa = (Cb - C0) / (Cb - Ca);
      return numEx(`An alloy of overall composition C₀ = ${C0} wt% B sits in an α + β field. Tie line: Cα = ${Ca} wt% B, Cβ = ${Cb} wt% B. Mass fraction of α (%)? (1 decimal)`, round(fa * 100, 1), { unit: '%', abstol: 0.15, steps: ['Wα = (Cβ − C₀)/(Cβ − Cα) — the arm OPPOSITE the phase', `= (${Cb} − ${C0})/(${Cb} − ${Ca}) = ${round(fa * 100, 1)} %`] });
    },
  },
  {
    id: 'hall-petch', subject: 'mat', title: 'Hall–Petch strengthening', blurb: 'σy = σ₀ + k·d^(−½).', topics: ['mat-strengthening'],
    make(rng) {
      const s0 = rng.pick([25, 70, 150]), k = rng.pick([0.12, 0.25, 0.74]); const dum = rng.pick([1, 5, 10, 25, 50, 100]);
      const dm = dum * 1e-6; const sigma = s0 + k / Math.sqrt(dm); // k in MPa·m^½, d in m
      return numEx(`σ₀ = ${s0} MPa, k = ${k} MPa·m^½. Yield strength for a grain size of ${dum} µm? (3 sig. figs)`, sig(sigma, 3), { unit: 'MPa', tol: 0.01, steps: [`d = ${dum} µm = ${dm.toExponential(1)} m → d^(−½) = ${sig(1 / Math.sqrt(dm), 4)} m^(−½)`, `σy = ${s0} + ${k} × ${sig(1 / Math.sqrt(dm), 4)} = ${sig(sigma, 3)} MPa`] });
    },
  },
  {
    id: 'semiconductor', subject: 'mat', title: 'Doping & conductivity', blurb: 'σ = nqμ for extrinsic silicon.', topics: ['mat-electronic'],
    make(rng) {
      const type = rng.pick(['n', 'p']); const N = rng.pick([1, 2, 5]) * Math.pow(10, rng.between(15, 18));
      const mu = type === 'n' ? 1350 : 480; // cm²/Vs, Si at low doping (textbook)
      const sigma = N * 1.602e-19 * mu;
      if (rng.chance(0.4)) return choiceEx(`Silicon doped with **${type === 'n' ? rng.pick(['phosphorus', 'arsenic']) : rng.pick(['boron', 'aluminium', 'gallium'])}** becomes …`, `${type}-type (majority ${type === 'n' ? 'electrons' : 'holes'})`, ['n-type (majority electrons)', 'p-type (majority holes)', 'intrinsic', 'a metal'], rng, { d: 1, why: 'Group 15 dopants donate an electron (n-type); group 13 dopants accept one, leaving holes (p-type).' });
      return numEx(`${type}-type Si with ${N.toExponential(0).replace('e+', '×10^')} cm⁻³ fully ionised ${type === 'n' ? 'donors' : 'acceptors'}; μ${type === 'n' ? 'e' : 'h'} = ${mu} cm²/(V·s). Conductivity in S/cm? (3 sig. figs)`, sig(sigma, 3), { unit: 'S/cm', tol: 0.01, d: 2, steps: [`σ ≈ N·q·μ (majority carriers only)`, `= ${N.toExponential(0)} × 1.602×10⁻¹⁹ × ${mu} = ${sig(sigma, 3)} S/cm`] });
    },
  },
];
