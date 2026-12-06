// Forensic science drills, part 2: death investigation, trace, toxicology, DNA interpretation, isotopes, QA.
import { numEx, choiceEx, round, sig, sci } from './util.js';

const fmt = (x) => x.toLocaleString('en-GB');

/** Henssge (ambient ≤ 23 °C): Q = (Tr − Ta)/(37.2 − Ta) = 1.25·e^(Bt) − 0.25·e^(5Bt), B = −1.2815·M^−0.625 + 0.0284. */
const henssgeQ = (t, B) => 1.25 * Math.exp(B * t) - 0.25 * Math.exp(5 * B * t);
function henssgeT(Q, B) {
  let lo = 0, hi = 200;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (henssgeQ(mid, B) > Q) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

export default [
  {
    id: 'henssge', subject: 'foren', title: 'Henssge nomogram (time since death)', blurb: 'Two-exponential cooling with body mass, clothing and ambient temperature.', topics: ['foren-pathology'],
    make(rng) {
      const M = rng.between(55, 110); const Ta = rng.between(8, 20);
      const cond = rng.pick([[1.0, 'naked, dry, still air'], [1.1, 'one or two thin layers, still air'], [1.2, 'two or three layers, still air'], [0.75, 'naked, moving air']]);
      const Mc = cond[0] * M;
      const B = -1.2815 * Math.pow(Mc, -0.625) + 0.0284;
      const tTrue = rng.range(4, 18, 1);
      const Tr = round(Ta + (37.2 - Ta) * henssgeQ(tTrue, B), 1);
      const Q = (Tr - Ta) / (37.2 - Ta);
      const t = henssgeT(Q, B);
      return numEx(`Rectal temperature ${Tr} °C, ambient ${Ta} °C, body mass ${M} kg, found ${cond[1]} (Henssge corrective factor ${cond[0]}). Using Henssge’s model for ambient ≤ 23 °C, estimate the time since death in hours. (1 decimal)`, round(t, 1), {
        unit: 'h', abstol: 0.3, d: 3,
        steps: [
          `Corrected mass = ${cond[0]} × ${M} = ${round(Mc, 1)} kg`,
          `B = −1.2815 × ${round(Mc, 1)}^−0.625 + 0.0284 = ${sig(B, 4)} h⁻¹`,
          `Q = (Tr − Ta)/(37.2 − Ta) = (${Tr} − ${Ta})/(37.2 − ${Ta}) = ${sig(Q, 4)}`,
          `Solve Q = 1.25·e^(Bt) − 0.25·e^(5Bt) numerically → t ≈ ${round(t, 1)} h`,
          'Report it as an interval: ±2.8 h (95 %) under standard conditions, wider (±4.5 h or more) once corrective factors are used. The e^(5Bt) term models the initial plateau.',
        ],
      });
    },
  },
  {
    id: 'gsr', subject: 'foren', title: 'GSR particle classification', blurb: 'SEM-EDX composition → characteristic, consistent with, or not GSR.', topics: ['foren-firearms'],
    make(rng) {
      const P = [
        ['Pb–Sb–Ba, spheroidal, 1.8 µm', 'Characteristic of GSR', 'The three-element Pb–Sb–Ba combination in a fused, spheroidal particle is the classic signature of lead styphnate + antimony sulfide + barium nitrate primer.'],
        ['Pb–Sb–Ba with traces of Al and Si, spheroidal', 'Characteristic of GSR', 'Minor elements such as Al, Si, Cu, Sn or S do not remove a Pb–Sb–Ba particle from the characteristic class.'],
        ['Ba–Ca–Si (with trace S), spheroidal', 'Consistent with GSR', 'Two-element and Ba–Ca–Si particles also arise from other sources, so they are only "consistent with" GSR.'],
        ['Sb–Ba, spheroidal', 'Consistent with GSR', 'Two of the three primer elements: consistent with, but not characteristic of, GSR.'],
        ['Pb–Ba, spheroidal', 'Consistent with GSR', 'Pb–Ba can come from primers without antimony, but also from other sources.'],
        ['Pb only, irregular flake', 'Commonly associated, not probative alone', 'Single-element Pb is common in the environment (old paint, batteries, solder) and is weak evidence by itself.'],
        ['Fe–Cr–Ni, angular', 'Not indicative of GSR', 'Fe–Cr–Ni is stainless steel (wear or grinding debris), not primer residue.'],
        ['Ba–S, angular', 'Not indicative of GSR', 'Barium sulfate (barite) appears in brake linings, paints and fillers. Angular Ba–S is a known non-GSR source.'],
        ['Gd–Ti–Zn, spheroidal (lead-free ammunition known in case)', 'Consistent with GSR', 'Lead-free primers leave Ti–Zn(–Gd) particles. They support GSR only when matched to the ammunition used in the case.'],
      ];
      const x = rng.pick(P);
      return choiceEx(`An SEM-EDX particle from a suspect’s hand stub: **${x[0]}**. Classify it (ASTM E1588-style categories).`, x[1], ['Characteristic of GSR', 'Consistent with GSR', 'Commonly associated, not probative alone', 'Not indicative of GSR'], rng, {
        d: 2, why: `${x[2]} Even characteristic particles show only that the person was near a discharge, handled a gun or was contaminated (transfer). GSR cannot say who fired.`,
      });
    },
  },
  {
    id: 'glass-ri', subject: 'foren', title: 'Glass refractive index comparison', blurb: 'Is a recovered fragment within the control window?', topics: ['foren-trace'],
    make(rng) {
      const mean = rng.range(1.5150, 1.5230, 4); const sd = rng.pick([0.00002, 0.00003, 0.00004, 0.00005]);
      const z0 = rng.pick([rng.range(-1.8, 1.8, 2), rng.range(2.2, 6, 2) * (rng.chance(0.5) ? 1 : -1)]);
      const x = round(mean + z0 * sd, 5);
      const z = (x - mean) / sd;
      return numEx(`Ten control fragments from a broken window: mean RI = ${mean.toFixed(5)}, s = ${sd.toFixed(5)}. A fragment from the suspect’s jacket has RI = ${x.toFixed(5)} (GRIM, same temperature). How many standard deviations is it from the control mean? (|z|, 2 decimals)`, round(Math.abs(z), 2), {
        abstol: 0.06, d: 2,
        steps: [`z = (x − x̄)/s = (${x.toFixed(5)} − ${mean.toFixed(5)})/${sd.toFixed(5)} = ${round(z, 2)}`, Math.abs(z) <= 3 ? `|z| ≤ 3 → indistinguishable from the control on RI (a common working criterion).` : `|z| > 3 → excluded on RI: it is not from this window, or from a different pane.`, 'Indistinguishable ≠ same source. Its value depends on how common that RI is (frequency databases). Elemental LA-ICP-MS adds far more discrimination.'],
      });
    },
  },
  {
    id: 'halflife-back', subject: 'foren', title: 'Back-extrapolating a drug level', blurb: 'First-order elimination: C₀ = C·2^(t/t½).', topics: ['foren-toxicology'],
    make(rng) {
      const t12 = rng.pick([2, 3, 4, 6, 8, 12]); const dt = rng.pick([2, 3, 4, 5, 6, 8, 10, 12]); const C = rng.range(10, 400, 0);
      const C0 = C * Math.pow(2, dt / t12);
      return numEx(`A blood sample taken ${dt} h after an incident contains ${C} ng/mL of a drug with an elimination half-life of ${t12} h. Assuming first-order elimination and complete absorption before the incident, estimate the concentration at the time of the incident (ng/mL, 3 sig. figs).`, sig(C0, 3), {
        unit: 'ng/mL', tol: 0.02, d: 2,
        steps: [`k = ln2/t½ = ${sig(Math.LN2 / t12, 3)} h⁻¹`, `C₀ = C·e^(k·t) = ${C} × 2^(${dt}/${t12}) = ${sig(C0, 3)} ng/mL`, 'Half-lives vary several-fold between people (genotype, age, liver function, interactions), so courts expect a range, not a point value.'],
      });
    },
  },
  {
    id: 'retro-bac', subject: 'foren', title: 'Retrograde alcohol extrapolation', blurb: 'BAC at the time of driving from a later test.', topics: ['foren-toxicology'],
    make(rng) {
      const bac = rng.range(0.3, 1.6, 2); const dt = rng.range(1, 4, 1);
      const lo = bac + 0.10 * dt, hi = bac + 0.25 * dt;
      const which = rng.pick(['lowest', 'highest']);
      const ans = which === 'lowest' ? lo : hi;
      return numEx(`A driver’s blood alcohol is ${bac} g/kg (‰), measured ${dt} h after the stop. Drinking ended well before the stop, so the driver was post-absorptive. With an elimination rate β between 0.10 and 0.25 g/kg per hour, what is the **${which}** plausible BAC at the time of driving? (g/kg, 2 decimals)`, round(ans, 2), {
        unit: 'g/kg', abstol: 0.02, d: 2,
        steps: [`BAC(stop) = BAC(test) + β·Δt`, `Lowest: ${bac} + 0.10 × ${dt} = ${round(lo, 2)} g/kg`, `Highest: ${bac} + 0.25 × ${dt} = ${round(hi, 2)} g/kg`, 'If drinking was recent (still absorbing), BAC may have been rising, and retrograde extrapolation can overestimate the level at the stop. State the assumption.'],
      });
    },
  },
  {
    id: 'noc', subject: 'foren', title: 'Mixtures: minimum contributors', blurb: 'Maximum allele count ÷ 2, rounded up.', topics: ['foren-dna', 'foren-statistics'],
    make(rng) {
      // realistic integer allele ranges per locus (common alleles only)
      const R = { D3S1358: [12, 19], vWA: [13, 21], D16S539: [8, 15], CSF1PO: [7, 15], TPOX: [6, 13], D8S1179: [8, 18], D21S11: [27, 35], D18S51: [10, 22], D2S441: [9, 16], D19S433: [11, 17], TH01: [5, 10], FGA: [18, 27], D22S1045: [10, 18], D5S818: [7, 14] };
      const loci = rng.shuffle(Object.keys(R)).slice(0, 6);
      const k = rng.between(2, 3);
      const rows = loci.map((l) => {
        const [a, b] = R[l];
        const pool = Array.from({ length: b - a + 1 }, (_, i) => a + i);
        const n = rng.between(1, Math.min(2 * k, pool.length));
        return [l, rng.shuffle(pool).slice(0, n).sort((x, y) => x - y)];
      });
      const max = Math.max(...rows.map((r) => r[1].length));
      const nmin = Math.ceil(max / 2);
      return numEx(`Alleles above the analytical threshold in a crime-stain profile:\n${rows.map(([l, a]) => `• ${l}: ${a.join(', ')}`).join('\n')}\n\nMinimum number of contributors (maximum allele count method)?`, nmin, {
        abstol: 0.4, d: 2,
        steps: [`Largest allele count at one locus = ${max}`, `Each person carries at most 2 alleles per autosomal STR → ⌈${max}/2⌉ = ${nmin}`, 'This is a lower bound. Shared alleles, drop-out and stutter mean the true number can be higher; probabilistic genotyping software also tests NoC ± 1.'],
      });
    },
  },
  {
    id: 'paternity', subject: 'foren', title: 'Paternity index', blurb: 'PI = 0.5/p or 1/p per locus; CPI by product.', topics: ['foren-statistics', 'foren-dna'],
    make(rng) {
      const n = rng.between(3, 4); let cpi = 1; const rows = [], steps = [];
      for (let i = 0; i < n; i++) {
        const p = rng.range(0.04, 0.25, 2); const hom = rng.chance(0.3);
        const pi = hom ? 1 / p : 0.5 / p; cpi *= pi;
        rows.push(`Locus ${i + 1}: obligate paternal allele frequency ${p}; alleged father is ${hom ? 'homozygous' : 'heterozygous'} for it`);
        steps.push(`Locus ${i + 1}: PI = ${hom ? `1/${p}` : `0.5/${p}`} = ${sig(pi, 3)}`);
      }
      const W = cpi / (cpi + 1);
      return numEx(`Mother–child–alleged father trio (unambiguous obligate paternal alleles):\n${rows.map((r) => `• ${r}`).join('\n')}\n\nCombined paternity index? (3 sig. figs)`, sig(cpi, 3), {
        tol: 0.02, d: 2,
        steps: [...steps, `CPI = product = ${sig(cpi, 3)}`, `With 50 % prior odds, probability of paternity W = CPI/(CPI + 1) = ${round(W * 100, 2)} %. The prior is an assumption; report the CPI as the evidence.`],
      });
    },
  },
  {
    id: 'delta-iso', subject: 'foren', title: 'Stable isotope δ values', blurb: 'δ = (R_sample/R_standard − 1) × 1000 ‰.', topics: ['foren-genomics', 'foren-anthropology'],
    make(rng) {
      const o = rng.chance(0.5);
      const Rstd = o ? 2005.20e-6 : 155.76e-6; const d = o ? rng.range(-16, -2, 1) : rng.range(-120, -15, 0);
      const R = Rstd * (1 + d / 1000);
      const iso = o ? '¹⁸O/¹⁶O' : '²H/¹H', sym = o ? 'δ¹⁸O' : 'δ²H';
      return numEx(`A hair keratin / tap water sample has ${iso} = ${(R * 1e6).toFixed(o ? 3 : 4)} × 10⁻⁶. VSMOW has ${iso} = ${(Rstd * 1e6).toFixed(2)} × 10⁻⁶. Calculate ${sym} (‰ vs VSMOW, ${o ? '1 decimal' : 'nearest whole number'}).`, round(d, o ? 1 : 0), {
        unit: '‰', abstol: o ? 0.15 : 1, d: 2,
        steps: [`${sym} = (R_sample/R_VSMOW − 1) × 1000`, `= (${(R * 1e6).toFixed(o ? 3 : 4)}/${(Rstd * 1e6).toFixed(2)} − 1) × 1000 = ${round(d, 1)} ‰`, 'Negative = depleted in the heavy isotope. Precipitation gets more negative with latitude, altitude and distance inland, and that is what lets drinking-water isoscapes point to a region of origin.'],
      });
    },
  },
  {
    id: 'ppv', subject: 'foren', title: 'Error rates & base rates (PPV)', blurb: 'How often is a reported "match" a true match?', topics: ['foren-expert', 'foren-statistics'],
    make(rng) {
      const sens = rng.pick([0.9, 0.95, 0.98, 0.99]); const fpr = rng.pick([0.001, 0.005, 0.01, 0.02, 0.05]); const prev = rng.pick([0.01, 0.05, 0.1, 0.2, 0.5]);
      const ppv = (sens * prev) / (sens * prev + fpr * (1 - prev));
      return numEx(`A comparison method has sensitivity ${sens} and false-positive rate ${fpr} (from black-box studies). In the comparisons a lab receives, ${round(prev * 100, 0)} % of questioned items truly come from the reference source. What fraction of reported "identifications" are correct (PPV, %, 3 sig. figs)?`, sig(ppv * 100, 3), {
        unit: '%', tol: 0.02, d: 3,
        steps: ['PPV = sens·π / (sens·π + FPR·(1 − π))', `= ${sens}×${prev} / (${sens}×${prev} + ${fpr}×${round(1 - prev, 2)})`, `= ${sig(sens * prev, 4)} / ${sig(sens * prev + fpr * (1 - prev), 4)} = ${sig(ppv * 100, 3)} %`, 'The same error rate gives very different reliability at different base rates, as in database trawls (low π) versus a single suspect with strong other evidence.'],
      });
    },
  },
  {
    id: 'stature', subject: 'foren', title: 'Stature from the femur', blurb: 'Regression estimate with its error.', topics: ['foren-anthropology'],
    make(rng) {
      const F = rng.range(40, 52, 1);
      const S = 2.38 * F + 61.41;
      const lim = rng.chance(0.5);
      return numEx(`A complete femur measures ${F} cm (maximum length). Using the Trotter–Gleser regression for males of European ancestry, stature = 2.38 × F + 61.41 ± 3.27 cm, estimate ${lim ? 'the upper end of the ±2 SE (~95 %) interval' : 'living stature'} (cm, 1 decimal).`, round(lim ? S + 2 * 3.27 : S, 1), {
        unit: 'cm', abstol: 0.15, d: 1,
        steps: [`S = 2.38 × ${F} + 61.41 = ${round(S, 1)} cm`, ...(lim ? [`Upper ~95 % limit = ${round(S, 1)} + 2 × 3.27 = ${round(S + 6.54, 1)} cm`] : []), 'Use the formula for the right population and sex. Applying the wrong reference sample biases the estimate, so it is reported as a range, never a point.'],
      });
    },
  },
  {
    id: 'purity', subject: 'foren', title: 'Seized drug purity', blurb: 'Quantitation result → % purity, salt vs base.', topics: ['foren-drugs'],
    make(rng) {
      const m = rng.range(8, 25, 1); const V = rng.pick([10, 20, 25, 50]); const c = rng.range(0.03, (m / V) * 0.9, 3);
      const salt = c * V / m * 100;
      const base = rng.chance(0.5);
      const f = 303.35 / 339.81;
      const ans = base ? salt * f : salt;
      return numEx(`${m} mg of a seized powder is dissolved to ${V} mL. Calibrated GC-FID (internal standard) gives ${c} mg/mL cocaine **hydrochloride**. Report purity as % cocaine ${base ? '**base** (M(base) = 303.35, M(HCl salt) = 339.81 g/mol)' : 'hydrochloride'} (1 decimal).`, round(ans, 1), {
        unit: '%', abstol: 0.15, d: base ? 3 : 2,
        steps: [`Mass of salt = ${c} × ${V} = ${round(c * V, 2)} mg → ${round(salt, 1)} % as HCl salt`, ...(base ? [`× 303.35/339.81 = ${sig(f, 4)} → ${round(ans, 1)} % as base`] : []), 'Always state whether purity is reported as base or salt. Legislation and sentencing guidelines differ, and a 10 % discrepancy can matter.'],
      });
    },
  },
  {
    id: 'retention-index', subject: 'foren', title: 'GC retention index', blurb: 'Linear (van den Dool–Kratz) RI against n-alkanes.', topics: ['foren-fire', 'foren-drugs'],
    make(rng) {
      const n = rng.between(8, 20); const tn = rng.range(3, 20, 2); const gap = rng.range(0.8, 2.2, 2); const tn1 = round(tn + gap, 2);
      const tx = rng.range(tn + 0.05, tn1 - 0.05, 2);
      const I = 100 * (n + (tx - tn) / (tn1 - tn));
      return numEx(`Temperature-programmed GC: n-C${n} elutes at ${tn} min, n-C${n + 1} at ${tn1} min, and an unknown peak at ${tx} min. Linear retention index (nearest whole number)?`, Math.round(I), {
        abstol: 1, d: 2,
        steps: ['I = 100·[n + (t_x − t_n)/(t_{n+1} − t_n)]', `= 100·[${n} + (${tx} − ${tn})/(${tn1} − ${tn})] = ${round(I, 1)}`, 'Retention indices transfer between instruments far better than raw retention times. Combined with the mass spectrum, they are how ignitable-liquid components and drugs are identified against libraries.'],
      });
    },
  },
];
