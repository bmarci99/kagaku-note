// Chemistry drills.
import { numEx, choiceEx, round, sig, sci } from './util.js';
import { molarMass, prettyFormula, ELEMENTS, BY_SYMBOL } from '../sci/elements.js';

const R = 8.314, F = 96485;
const COMPOUNDS = ['H2O', 'CO2', 'NaCl', 'H2SO4', 'HNO3', 'NH3', 'CH4', 'C2H5OH', 'C6H12O6', 'CaCO3', 'NaHCO3', 'KMnO4', 'K2Cr2O7',
  'Ca3(PO4)2', 'CuSO4·5H2O', 'Fe2O3', 'Al2(SO4)3', 'Mg(OH)2', 'NaOH', 'HCl', 'KH2PO4', 'Na2HPO4', 'C12H22O11', 'CH3COOH',
  'C8H10N4O2', 'C9H8O4', 'NH4NO3', 'Ba(OH)2', 'AgNO3', 'Pb(NO3)2', 'C6H5OH', 'C3H8', 'SiO2', 'TiO2', 'MgCl2·6H2O', 'C4H11NO3',
  'Na2EDTA', 'C2H4O2', 'KCl', 'CaCl2'].filter((f) => { try { molarMass(f); return true; } catch { return false; } });

function config(z) {
  // Madelung order with the common Cr/Cu/Mo/Ag/Au exceptions (z ≤ 54 drills)
  const order = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p'];
  const cap = { s: 2, p: 6, d: 10 };
  let left = z; const out = [];
  for (const o of order) { if (!left) break; const n = Math.min(cap[o[1]], left); out.push([o, n]); left -= n; }
  if ([24, 29, 42, 47].includes(z)) {
    const s = out.find(([o]) => o === (z < 40 ? '4s' : '5s')); const d = out.find(([o]) => o === (z < 40 ? '3d' : '4d'));
    s[1] -= 1; d[1] += 1;
  }
  return out;
}
const SUPN = (n) => String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
const NOBLE = [[54, 'Xe'], [36, 'Kr'], [18, 'Ar'], [10, 'Ne'], [2, 'He']];
/** [['1s',2],…] → '[Ar] 3d⁵ 4s¹' (noble-gas core; remaining subshells by n, then l) */
const fmtConfig = (cfg, z) => {
  const core = NOBLE.find(([n]) => n < z);
  let rest = cfg, pre = '';
  if (core) {
    let count = 0, i = 0;
    while (i < cfg.length && count < core[0]) { count += cfg[i][1]; i++; }
    if (count === core[0]) { pre = `[${core[1]}] `; rest = cfg.slice(i); }
  }
  const sorted = rest.filter(([, n]) => n > 0).sort((a, b) => a[0][0] - b[0][0] || 'spdf'.indexOf(a[0][1]) - 'spdf'.indexOf(b[0][1]));
  return pre + sorted.map(([o, n]) => o + SUPN(n)).join(' ');
};

export default [
  {
    id: 'molar-mass', subject: 'chem', title: 'Molar mass', blurb: 'Formula → g/mol, including hydrates and brackets.', topics: ['chem-stoich'],
    make(rng) {
      const f = rng.pick(COMPOUNDS);
      const m = molarMass(f);
      return numEx(`Molar mass of **${prettyFormula(f)}**? (g/mol, 1 decimal)`, round(m, 2), { unit: 'g/mol', tol: 0.004, d: 1, steps: [`Sum the atomic masses of every atom in ${prettyFormula(f)}.`, `M = ${round(m, 2)} g/mol`] });
    },
  },
  {
    id: 'mass-moles', subject: 'chem', title: 'Mass ↔ moles ↔ particles', blurb: 'n = m/M and N = n·Nₐ.', topics: ['chem-stoich'],
    make(rng) {
      const f = rng.pick(COMPOUNDS.slice(0, 26)); const M = molarMass(f);
      const m = rng.range(0.5, 120, 2);
      if (rng.chance(0.6)) {
        const n = m / M;
        return numEx(`How many moles are in **${m} g** of ${prettyFormula(f)}? (M = ${round(M, 2)} g/mol)`, sig(n, 4), { unit: 'mol', tol: 0.01, steps: ['n = m / M', `n = ${m} / ${round(M, 2)} = ${sci(n, 4)} mol`] });
      }
      const N = (m / M) * 6.022e23;
      return numEx(`How many molecules (formula units) are in **${m} g** of ${prettyFormula(f)}? (M = ${round(M, 2)} g/mol)`, sig(N, 4), { tol: 0.01, steps: [`n = ${m}/${round(M, 2)} = ${sci(m / M, 4)} mol`, `N = n·Nₐ = ${sci(m / M, 4)} × 6.022×10²³ = ${sci(N, 4)}`] });
    },
  },
  {
    id: 'dilution', subject: 'chem', title: 'Dilutions (C₁V₁ = C₂V₂)', blurb: 'Stock → working solutions, the daily bench calculation.', topics: ['chem-stoich', 'molbio-techniques'],
    make(rng) {
      const C1 = rng.pick([1, 2, 5, 10, 0.5, 100]); const unit = C1 >= 100 ? 'mM' : 'M';
      const C2 = sig(C1 / rng.pick([4, 5, 10, 20, 25, 50, 100, 200]), 3);
      const V2 = rng.pick([50, 100, 250, 500, 1000]);
      const V1 = (C2 * V2) / C1;
      return numEx(`You need **${V2} mL** of ${C2} ${unit} solution from a ${C1} ${unit} stock. Volume of stock (mL)?`, sig(V1, 4), { unit: 'mL', tol: 0.01, d: 1, steps: ['V₁ = C₂V₂ / C₁', `V₁ = ${C2} × ${V2} / ${C1} = ${sig(V1, 4)} mL`, `Make up to ${V2} mL with solvent.`] });
    },
  },
  {
    id: 'ph-strong', subject: 'chem', title: 'pH of strong acids & bases', blurb: 'pH = −log[H⁺], pOH, Kw.', topics: ['chem-acids-bases'],
    make(rng) {
      const c = sig(rng.pick([1, 2, 2.5, 4, 5, 7.5]) * Math.pow(10, -rng.between(1, 5)), 2);
      const kind = rng.pick(['HCl', 'HNO₃', 'NaOH', 'KOH', 'Ba(OH)₂']);
      const ohs = kind === 'Ba(OH)₂' ? 2 : 1;
      if (kind.startsWith('H')) {
        const ph = -Math.log10(c);
        return numEx(`pH of **${sci(c)} M ${kind}** at 25 °C? (2 decimals)`, round(ph, 2), { abstol: 0.02, d: 1, steps: [`${kind} is a strong acid: [H⁺] = ${sci(c)} M`, `pH = −log(${sci(c)}) = ${round(ph, 2)}`] });
      }
      const poh = -Math.log10(c * ohs);
      return numEx(`pH of **${sci(c)} M ${kind}** at 25 °C? (2 decimals)`, round(14 - poh, 2), { abstol: 0.02, steps: [`[OH⁻] = ${ohs > 1 ? `2 × ${sci(c)} = ` : ''}${sci(c * ohs)} M`, `pOH = ${round(poh, 2)}`, `pH = 14.00 − ${round(poh, 2)} = ${round(14 - poh, 2)}`] });
    },
  },
  {
    id: 'weak-acid', subject: 'chem', title: 'pH of weak acids', blurb: '[H⁺] ≈ √(Ka·C) and when the approximation holds.', topics: ['chem-acids-bases', 'chem-equilibrium'],
    make(rng) {
      const acid = rng.pick([['acetic acid', 1.8e-5], ['formic acid', 1.8e-4], ['benzoic acid', 6.3e-5], ['HF', 6.8e-4], ['hypochlorous acid', 3.0e-8], ['lactic acid', 1.4e-4]]);
      const c = rng.pick([0.5, 0.25, 0.1, 0.05]);
      const h = (-acid[1] + Math.sqrt(acid[1] ** 2 + 4 * acid[1] * c)) / 2; // exact quadratic
      const ph = -Math.log10(h);
      return numEx(`pH of **${c} M ${acid[0]}** (Ka = ${sci(acid[1], 2)})? (2 decimals)`, round(ph, 2), { abstol: 0.03, steps: ['HA ⇌ H⁺ + A⁻ ; Ka = x²/(C − x)', `x ≈ √(Ka·C) = √(${sci(acid[1], 2)} × ${c}) = ${sci(Math.sqrt(acid[1] * c), 3)} M (x ≪ C, so the approximation holds)`, `pH = ${round(ph, 2)}`] });
    },
  },
  {
    id: 'buffer', subject: 'chem', title: 'Buffers (Henderson–Hasselbalch)', blurb: 'pH from ratio, ratio from target pH.', topics: ['chem-acids-bases'],
    make(rng) {
      const b = rng.pick([['acetate', 4.76], ['MES', 6.15], ['phosphate (H₂PO₄⁻/HPO₄²⁻)', 7.21], ['HEPES', 7.48], ['Tris', 8.07], ['ammonium', 9.25], ['carbonate (HCO₃⁻/CO₃²⁻)', 10.33]]);
      if (rng.chance(0.5)) {
        const base = rng.range(0.02, 0.5, 2), acid = rng.range(0.02, 0.5, 2);
        const ph = b[1] + Math.log10(base / acid);
        return numEx(`A **${b[0]}** buffer (pKa ${b[1]}) has [base] = ${base} M and [acid] = ${acid} M. pH? (2 decimals)`, round(ph, 2), { abstol: 0.02, steps: ['pH = pKa + log([A⁻]/[HA])', `= ${b[1]} + log(${base}/${acid}) = ${round(ph, 2)}`] });
      }
      const target = round(b[1] + rng.range(-0.8, 0.8, 1), 2);
      const ratio = Math.pow(10, target - b[1]);
      return numEx(`What ratio [base]/[acid] gives pH **${target}** with **${b[0]}** (pKa ${b[1]})? (3 sig. figs)`, sig(ratio, 3), { tol: 0.02, steps: [`log([A⁻]/[HA]) = pH − pKa = ${round(target - b[1], 2)}`, `ratio = 10^${round(target - b[1], 2)} = ${sig(ratio, 3)}`] });
    },
  },
  {
    id: 'gibbs', subject: 'chem', title: 'Gibbs energy & spontaneity', blurb: 'ΔG = ΔH − TΔS, crossover temperatures and K.', topics: ['chem-thermo', 'chem-equilibrium'],
    make(rng) {
      const dH = rng.between(-120, 120) || 15; const dS = rng.between(-250, 250) || 40; const T = rng.pick([273, 298, 310, 373, 500, 1000]);
      const mode = rng.int(3);
      if (mode === 0) {
        const dG = dH - (T * dS) / 1000;
        return numEx(`ΔH = ${dH} kJ/mol, ΔS = ${dS} J/(mol·K), T = ${T} K. ΔG in kJ/mol? (1 decimal)`, round(dG, 1), { unit: 'kJ/mol', abstol: 0.15, steps: ['Convert ΔS to kJ: ÷ 1000', `ΔG = ${dH} − ${T} × (${dS / 1000}) = ${round(dG, 1)} kJ/mol`, dG < 0 ? 'Negative → spontaneous (exergonic) at this T.' : 'Positive → non-spontaneous at this T.'] });
      }
      if (mode === 1) {
        const dG = rng.between(-40, 40) || -10; const K = Math.exp((-dG * 1000) / (R * 298.15));
        return numEx(`ΔG° = ${dG} kJ/mol at 298 K. Equilibrium constant K? (3 sig. figs)`, sig(K, 3), { tol: 0.03, d: 3, steps: ['ΔG° = −RT ln K → K = exp(−ΔG°/RT)', `K = exp(${-dG * 1000} / (8.314 × 298.15)) = ${sci(K, 3)}`] });
      }
      const h = Math.abs(dH) || 30, s = Math.abs(dS) || 60;
      const Tc = (h * 1000) / s;
      return numEx(`A reaction has ΔH = +${h} kJ/mol and ΔS = +${s} J/(mol·K). Above what temperature (K) does it become spontaneous? (nearest K)`, Math.round(Tc), { unit: 'K', tol: 0.005, steps: ['ΔG = 0 at T = ΔH/ΔS', `T = ${h * 1000} / ${s} = ${Math.round(Tc)} K`, 'Above this T the −TΔS term wins.'] });
    },
  },
  {
    id: 'first-order', subject: 'chem', title: 'First-order kinetics & half-lives', blurb: 't½ = ln2/k, [A] = [A]₀e^(−kt). Radioactive decay and drug elimination.', topics: ['chem-kinetics', 'foren-toxicology'],
    make(rng) {
      const t12 = rng.pick([2, 3.5, 5, 8, 12, 24, 5730, 6]); const unit = t12 === 5730 ? 'years' : 'h';
      const k = Math.LN2 / t12;
      if (rng.chance(0.5)) {
        const t = round(t12 * rng.range(0.5, 4, 1), 1);
        const frac = Math.exp(-k * t);
        return numEx(`A first-order process has t½ = ${t12} ${unit}. What percentage remains after ${t} ${unit}? (1 decimal)`, round(frac * 100, 1), { unit: '%', tol: 0.01, steps: [`k = ln2 / t½ = ${sig(k, 4)} ${unit}⁻¹`, `fraction = e^(−kt) = e^(−${sig(k, 4)} × ${t}) = ${sig(frac, 4)}`, `${round(frac * 100, 1)} % remains`] });
      }
      const pct = rng.pick([50, 25, 10, 5, 1]);
      const t = Math.log(100 / pct) / k;
      return numEx(`t½ = ${t12} ${unit}. How long until only ${pct} % remains? (3 sig. figs, in ${unit})`, sig(t, 3), { unit, tol: 0.01, steps: ['t = ln([A]₀/[A]) / k', `= ln(${100 / pct}) / (${sig(k, 4)}) = ${sig(t, 3)} ${unit}`] });
    },
  },
  {
    id: 'arrhenius', subject: 'chem', title: 'Arrhenius equation', blurb: 'How rates change with temperature.', topics: ['chem-kinetics', 'mat-diffusion'],
    make(rng) {
      const Ea = rng.pick([40, 50, 60, 75, 90, 120]); const T1 = rng.pick([288, 298, 310]); const T2 = T1 + rng.pick([10, 15, 20, 30, 50]);
      const ratio = Math.exp(((Ea * 1000) / R) * (1 / T1 - 1 / T2));
      return numEx(`Ea = ${Ea} kJ/mol. By what factor does k increase from ${T1} K to ${T2} K? (3 sig. figs)`, sig(ratio, 3), { tol: 0.02, steps: ['ln(k₂/k₁) = (Ea/R)(1/T₁ − 1/T₂)', `= (${Ea * 1000}/8.314)(1/${T1} − 1/${T2}) = ${sig(Math.log(ratio), 4)}`, `k₂/k₁ = ${sig(ratio, 3)}`] });
    },
  },
  {
    id: 'nernst', subject: 'chem', title: 'Electrochemistry & Nernst', blurb: 'Cell potentials away from standard conditions.', topics: ['chem-electrochem', 'mat-corrosion'],
    make(rng) {
      const cell = rng.pick([
        { name: 'Zn | Zn²⁺ ‖ Cu²⁺ | Cu', E0: 1.10, n: 2, Q: (a, b) => a / b, labels: ['[Zn²⁺]', '[Cu²⁺]'] },
        { name: 'Fe | Fe²⁺ ‖ Ag⁺ | Ag', E0: 1.24, n: 2, Q: (a, b) => a / (b * b), labels: ['[Fe²⁺]', '[Ag⁺]'] },
        { name: 'Ni | Ni²⁺ ‖ Cu²⁺ | Cu', E0: 0.59, n: 2, Q: (a, b) => a / b, labels: ['[Ni²⁺]', '[Cu²⁺]'] },
      ]);
      const a = rng.pick([0.001, 0.01, 0.1, 0.5, 1, 2]), b = rng.pick([0.001, 0.01, 0.1, 0.5, 1, 2]);
      const Q = cell.Q(a, b); const E = cell.E0 - (0.05916 / cell.n) * Math.log10(Q);
      if (rng.chance(0.3)) {
        const dG = -cell.n * F * cell.E0 / 1000;
        return numEx(`Standard cell ${cell.name}, E°cell = ${cell.E0} V. ΔG° in kJ/mol? (nearest kJ)`, Math.round(dG), { unit: 'kJ/mol', tol: 0.01, steps: ['ΔG° = −nFE°', `= −${cell.n} × 96485 × ${cell.E0} = ${Math.round(dG)} kJ/mol`] });
      }
      return numEx(`Cell ${cell.name} (E° = ${cell.E0} V, n = ${cell.n}) at 25 °C with ${cell.labels[0]} = ${a} M and ${cell.labels[1]} = ${b} M. Ecell in V? (3 decimals)`, round(E, 3), { unit: 'V', abstol: 0.003, d: 3, steps: [`Q = ${cell.labels[0]}/${cell.labels[1]}${cell.name.includes('Ag') ? '²' : ''} = ${sci(Q, 3)}`, `E = E° − (0.05916/n) log Q = ${cell.E0} − (0.05916/${cell.n}) × ${sig(Math.log10(Q), 3)}`, `E = ${round(E, 3)} V`] });
    },
  },
  {
    id: 'gas', subject: 'chem', title: 'Ideal gas law', blurb: 'PV = nRT with unit discipline.', topics: ['chem-stoich', 'chem-thermo'],
    make(rng) {
      const n = rng.range(0.1, 5, 2); const T = rng.pick([273.15, 298.15, 310.15, 350, 400]); const V = rng.range(1, 50, 1);
      const P = (n * R * T) / (V / 1000);
      return numEx(`${n} mol of an ideal gas at ${T} K occupy ${V} L. Pressure in kPa? (3 sig. figs)`, sig(P / 1000, 3), { unit: 'kPa', tol: 0.01, steps: ['P = nRT/V with V in m³ (1 L = 10⁻³ m³)', `P = ${n} × 8.314 × ${T} / ${V / 1000} = ${sig(P, 4)} Pa`, `= ${sig(P / 1000, 3)} kPa`] });
    },
  },
  {
    id: 'beer-lambert', subject: 'chem', title: 'Beer–Lambert law', blurb: 'A = εlc in spectrophotometry.', topics: ['chem-spectroscopy', 'biotech-purification'],
    make(rng) {
      const eps = rng.pick([6220, 15000, 43824, 1.1e4, 25000, 55000]); const l = rng.pick([1, 1, 1, 0.5]);
      const A = rng.range(0.1, 1.2, 3); const c = A / (eps * l);
      return numEx(`A = ${A} at λmax, ε = ${eps} M⁻¹cm⁻¹, path ${l} cm. Concentration in µM? (3 sig. figs)`, sig(c * 1e6, 3), { unit: 'µM', tol: 0.01, steps: ['c = A / (εl)', `= ${A} / (${eps} × ${l}) = ${sci(c, 3)} M`, `= ${sig(c * 1e6, 3)} µM`] });
    },
  },
  {
    id: 'electron-config', subject: 'chem', title: 'Electron configurations', blurb: 'Aufbau, Hund, and the Cr/Cu exceptions.', topics: ['chem-atoms'],
    make(rng) {
      const z = rng.between(3, 47);
      const el = ELEMENTS[z - 1];
      const right = fmtConfig(config(z), z);
      const plain = (() => { // naive Aufbau (wrong for exceptions)
        const order = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p']; const cap = { s: 2, p: 6, d: 10 };
        let left = z; const out = []; for (const o of order) { if (!left) break; const k = Math.min(cap[o[1]], left); out.push([o, k]); left -= k; } return out;
      })();
      const ds = [fmtConfig(config(z - 1), z - 1), fmtConfig(config(z + 1), z + 1), fmtConfig(plain, z)];
      return choiceEx(`Ground-state electron configuration of **${el.name} (${el.sym}, Z = ${z})**?`, right, ds, rng, { d: [24, 29, 42, 47].includes(z) ? 3 : 2, why: [24, 29, 42, 47].includes(z) ? `${el.sym} is an exception: a half-filled or filled d subshell is lower in energy, so one s electron moves into d.` : 'Fill by the Madelung (n + l) order: 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d …' });
    },
  },
  {
    id: 'oxidation', subject: 'chem', title: 'Oxidation states', blurb: 'Assign oxidation numbers in ions and compounds.', topics: ['chem-electrochem', 'chem-coordination'],
    make(rng) {
      const it = rng.pick([['Mn', 'KMnO₄', 7], ['Cr', 'K₂Cr₂O₇', 6], ['S', 'H₂SO₄', 6], ['S', 'Na₂S₂O₃', 2], ['N', 'HNO₃', 5], ['N', 'NH₄⁺', -3], ['N', 'NO₂', 4], ['C', 'CH₃OH', -2], ['C', 'HCOOH', 2],
        ['Cl', 'ClO₄⁻', 7], ['Cl', 'HOCl', 1], ['P', 'PO₄³⁻', 5], ['O', 'H₂O₂', -1], ['Co', '[Co(NH₃)₆]³⁺', 3], ['Fe', '[Fe(CN)₆]⁴⁻', 2], ['Pt', 'cisplatin, [PtCl₂(NH₃)₂]', 2], ['U', 'UO₂²⁺', 6]]);
      const fmt = (v) => (v > 0 ? `+${v}` : `${v}`);
      const ds = [it[2] + 1, it[2] - 1, it[2] + 2, -it[2], it[2] - 2].map(fmt);
      return choiceEx(`Oxidation state of **${it[0]}** in **${it[1]}**?`, fmt(it[2]), ds, rng, { d: 2, why: 'Sum of oxidation states = overall charge; O is −2 (except peroxides, −1), H is +1 with nonmetals, neutral ligands (NH₃) count 0, CN⁻ and Cl⁻ count −1.' });
    },
  },
  {
    id: 'electronegativity', subject: 'chem', title: 'Bond polarity', blurb: 'Pauling electronegativity differences → bond type.', topics: ['chem-bonding', 'mat-bonding-solids'],
    make(rng) {
      const pool = ELEMENTS.filter((e) => e.en && e.z <= 56);
      const nonmetals = pool.filter((e) => ['nonmetal', 'halogen'].includes(e.cat));
      const a = rng.pick(nonmetals); let b = rng.pick(pool); while (b === a) b = rng.pick(pool);
      const d = Math.abs(a.en - b.en);
      const right = d > 1.7 ? 'predominantly ionic' : d >= 0.4 ? 'polar covalent' : 'nonpolar covalent';
      return choiceEx(`χ(${a.sym}) = ${a.en}, χ(${b.sym}) = ${b.en}. The ${a.sym}–${b.sym} bond is best described as …`, right, ['predominantly ionic', 'polar covalent', 'nonpolar covalent'], rng, { why: `Δχ = ${round(d, 2)}. Rule of thumb: < 0.4 nonpolar, 0.4–1.7 polar covalent, > 1.7 largely ionic (a continuum, not a hard line; metal–metal pairs form metallic bonds instead).` });
    },
  },
];
export { BY_SYMBOL };
