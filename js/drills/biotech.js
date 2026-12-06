// Biotechnology drills.
import { numEx, choiceEx, round, sig, sci, sup } from './util.js';

export default [
  {
    id: 'growth', subject: 'biotech', title: 'Growth rate & doubling time', blurb: 'μ = ln(N/N₀)/t, td = ln2/μ.', topics: ['biotech-microbial-growth', 'biotech-bioprocess', 'biotech-cell-culture'],
    make(rng) {
      const org = rng.pick([['E. coli', 0.33, 0.66], ['S. cerevisiae', 1.5, 2.5], ['CHO cells', 16, 30], ['HEK293 cells', 20, 36]]);
      const td = rng.range(org[1], org[2], 2); const mu = Math.LN2 / td;
      const t = round(td * rng.range(2, 6, 1), 2); const N0 = sig(rng.range(1, 9, 1) * Math.pow(10, rng.between(4, 6)), 2);
      const N = N0 * Math.exp(mu * t);
      if (rng.chance(0.5)) return numEx(`${org[0]} grow exponentially from ${sci(N0)} to ${sci(N, 3)} cells/mL in ${t} h. Doubling time in h? (3 sig. figs)`, sig(td, 3), { unit: 'h', tol: 0.02, steps: [`μ = ln(N/N₀)/t = ln(${sig(N / N0, 4)})/${t} = ${sig(mu, 4)} h⁻¹`, `td = ln2/μ = ${sig(td, 3)} h`] });
      return numEx(`${org[0]}: doubling time ${td} h, N₀ = ${sci(N0)} cells/mL. Density after ${t} h of exponential growth? (cells/mL, 3 sig. figs)`, sig(N, 3), { tol: 0.02, steps: [`generations = ${t}/${td} = ${sig(t / td, 4)}`, `N = N₀·2^(t/td) = ${sci(N0)} × ${sig(2 ** (t / td), 4)} = ${sci(N, 3)}`] });
    },
  },
  {
    id: 'michaelis', subject: 'biotech', title: 'Michaelis–Menten & inhibition', blurb: 'v = Vmax[S]/(Km + [S]) and apparent Km.', topics: ['biotech-enzymes'],
    make(rng) {
      const Vmax = rng.pick([50, 80, 120, 200]); const Km = rng.pick([0.5, 1, 2, 5, 10]); const S = rng.pick([0.5, 1, 2, 5, 10, 20, 50]);
      const mode = rng.int(3);
      if (mode === 0) { const v = (Vmax * S) / (Km + S); return numEx(`Vmax = ${Vmax} µM/min, Km = ${Km} mM, [S] = ${S} mM. Initial rate v (µM/min)? (3 sig. figs)`, sig(v, 3), { unit: 'µM/min', tol: 0.01, d: 1, steps: ['v = Vmax[S]/(Km + [S])', `= ${Vmax} × ${S} / (${Km} + ${S}) = ${sig(v, 3)}`] }); }
      if (mode === 1) {
        const I = rng.pick([1, 2, 5]), Ki = rng.pick([0.5, 1, 2]); const Kapp = Km * (1 + I / Ki); const v = (Vmax * S) / (Kapp + S);
        return numEx(`Competitive inhibitor: [I] = ${I} mM, Ki = ${Ki} mM. Vmax = ${Vmax} µM/min, Km = ${Km} mM, [S] = ${S} mM. v (µM/min)? (3 sig. figs)`, sig(v, 3), { unit: 'µM/min', tol: 0.01, d: 3, steps: [`Km,app = Km(1 + [I]/Ki) = ${Km} × ${1 + I / Ki} = ${sig(Kapp, 4)} mM`, `v = Vmax[S]/(Km,app + [S]) = ${sig(v, 3)} µM/min (Vmax unchanged)`] });
      }
      const frac = rng.pick([0.5, 0.75, 0.9, 0.25, 0.8]); const Sn = (frac * Km) / (1 - frac);
      return numEx(`Km = ${Km} mM. What [S] (mM) gives v = ${frac * 100} % of Vmax? (3 sig. figs)`, sig(Sn, 3), { unit: 'mM', tol: 0.01, d: 2, steps: ['v/Vmax = [S]/(Km + [S]) = f → [S] = f·Km/(1 − f)', `= ${frac} × ${Km} / ${round(1 - frac, 2)} = ${sig(Sn, 3)} mM`] });
    },
  },
  {
    id: 'a280', subject: 'biotech', title: 'Protein concentration (A280)', blurb: 'From absorbance and extinction coefficient to mg/mL.', topics: ['biotech-purification'],
    make(rng) {
      const p = rng.pick([['BSA', 43824, 66430], ['lysozyme', 38940, 14300], ['an IgG1 antibody', 210000, 148000], ['GFP', 21890, 26900], ['a His-tagged kinase', 52370, 41200]]);
      const A = rng.range(0.15, 1.4, 3); const dil = rng.pick([1, 1, 5, 10]);
      const M = (A / p[1]) * dil; const mgml = M * p[2];
      return numEx(`${p[0]} (ε₂₈₀ = ${p[1]} M⁻¹cm⁻¹, MW = ${p[2]} g/mol): A₂₈₀ = ${A} in a 1 cm cuvette${dil > 1 ? ` after a 1:${dil} dilution` : ''}. Concentration of the ${dil > 1 ? 'undiluted ' : ''}sample in mg/mL? (3 sig. figs)`, sig(mgml, 3), { unit: 'mg/mL', tol: 0.015, steps: [`c = A/(εl) = ${A}/${p[1]} = ${sci(A / p[1], 3)} M${dil > 1 ? ` × ${dil} = ${sci(M, 3)} M` : ''}`, `× MW: ${sci(M, 3)} × ${p[2]} = ${sig(mgml, 3)} g/L = mg/mL`] });
    },
  },
  {
    id: 'cfu', subject: 'biotech', title: 'Plate counts & serial dilutions', blurb: 'CFU/mL from colonies, dilution and plated volume.', topics: ['biotech-microbial-growth'],
    make(rng) {
      const colonies = rng.between(30, 300); const exp = rng.between(4, 8); const vol = rng.pick([0.1, 0.1, 0.05, 0.2]);
      const cfu = colonies / vol * Math.pow(10, exp);
      return numEx(`${colonies} colonies grow on a plate spread with **${vol * 1000} µL** of the **10${sup(-exp)}** dilution. CFU/mL in the original culture? (3 sig. figs)`, sig(cfu, 3), { tol: 0.01, steps: ['CFU/mL = colonies / (volume plated × dilution)', `= ${colonies} / (${vol} mL × 10${sup(-exp)}) = ${sci(cfu, 3)} CFU/mL`, 'Only plates with 30–300 colonies are statistically reliable.'] });
    },
  },
  {
    id: 'od600', subject: 'biotech', title: 'OD600 & culture density', blurb: 'Back-dilutions and cell estimates.', topics: ['biotech-microbial-growth', 'biotech-expression'],
    make(rng) {
      if (rng.chance(0.5)) {
        const od = rng.range(1.2, 4, 2), target = rng.pick([0.05, 0.1, 0.1, 0.2]), V = rng.pick([50, 100, 500, 1000]);
        const v1 = (target * V) / od;
        return numEx(`Overnight culture OD₆₀₀ = ${od}. Volume (mL) to inoculate ${V} mL of fresh medium to a starting OD₆₀₀ of ${target}? (3 sig. figs)`, sig(v1, 3), { unit: 'mL', tol: 0.015, steps: ['C₁V₁ = C₂V₂', `V₁ = ${target} × ${V} / ${od} = ${sig(v1, 3)} mL`] });
      }
      const od = rng.range(0.2, 0.9, 2), dil = rng.pick([1, 10]);
      const cells = od * dil * 8e8;
      return numEx(`E. coli: ${dil > 1 ? `a 1:${dil} dilution` : 'the culture'} reads OD₆₀₀ = ${od}. Using 1 OD₆₀₀ ≈ 8×10⁸ cells/mL, estimate cells/mL in the culture. (3 sig. figs)`, sig(cells, 3), { tol: 0.015, d: 1, steps: [`OD of culture = ${od} × ${dil} = ${round(od * dil, 2)}`, `cells/mL ≈ ${round(od * dil, 2)} × 8×10⁸ = ${sci(cells, 3)}`, 'The conversion factor is strain- and instrument-specific — calibrate it with plate counts.'] });
    },
  },
  {
    id: 'yield', subject: 'biotech', title: 'Process yields', blurb: 'Step yields multiply through a purification train.', topics: ['biotech-downstream', 'biotech-purification'],
    make(rng) {
      const steps = rng.shuffle([['Clarification', rng.range(0.9, 0.98, 2)], ['Protein A capture', rng.range(0.85, 0.97, 2)], ['Low-pH viral inactivation', rng.range(0.92, 0.99, 2)], ['Cation exchange', rng.range(0.8, 0.95, 2)], ['Anion exchange (flow-through)', rng.range(0.88, 0.98, 2)], ['UF/DF', rng.range(0.9, 0.98, 2)]]).slice(0, rng.between(3, 5));
      const total = steps.reduce((p, [, y]) => p * y, 1);
      const titre = rng.pick([1.5, 3, 5]), vol = rng.pick([200, 2000, 12000]);
      return numEx(`Bioreactor: ${vol} L at ${titre} g/L mAb. Step yields: ${steps.map(([n, y]) => `${n} ${round(y * 100)} %`).join(', ')}. Grams of purified mAb? (3 sig. figs)`, sig(titre * vol * total, 3), { unit: 'g', tol: 0.01, d: 2, steps: [`Overall yield = ${steps.map(([, y]) => y).join(' × ')} = ${sig(total, 4)}`, `${titre} × ${vol} × ${sig(total, 4)} = ${sig(titre * vol * total, 3)} g`] });
    },
  },
  {
    id: 'restriction', subject: 'biotech', title: 'Restriction enzymes', blurb: 'Recognition sites and end types.', topics: ['biotech-recombinant-dna'],
    make(rng) {
      const E = [['EcoRI', 'G^AATTC', "5′ overhang (AATT)"], ['BamHI', 'G^GATCC', "5′ overhang (GATC)"], ['HindIII', 'A^AGCTT', "5′ overhang (AGCT)"], ['NotI', 'GC^GGCCGC', "5′ overhang (GGCC)"], ['PstI', 'CTGCA^G', "3′ overhang (TGCA)"], ['KpnI', 'GGTAC^C', "3′ overhang (GTAC)"], ['SmaI', 'CCC^GGG', 'blunt'], ['EcoRV', 'GAT^ATC', 'blunt'], ['XhoI', 'C^TCGAG', "5′ overhang (TCGA)"], ['NdeI', 'CA^TATG', "5′ overhang (TA)"]];
      const e = rng.pick(E);
      if (rng.chance(0.5)) return choiceEx(`Recognition site of **${e[0]}** (^ = cut on the top strand)?`, e[1], E.map((x) => x[1]), rng, { d: 1, why: `${e[0]}: ${e[1]} → ${e[2]}. Type II sites are palindromic (read the same 5′→3′ on both strands).` });
      return choiceEx(`What ends does **${e[0]}** (${e[1]}) leave?`, e[2], ['blunt', ...E.map((x) => x[2])], rng, { d: 2, why: `Cut position relative to the palindrome's centre decides: before the centre → 5′ overhang, after → 3′ overhang, in the centre → blunt.` });
    },
  },
];
