// Forensic science drills.
import { numEx, choiceEx, round, sig, sci } from './util.js';
import MORE from './foren-more.js';

const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180;

export default [
  {
    id: 'widmark', subject: 'foren', title: 'Blood alcohol (Widmark)', blurb: 'BAC = A/(r·W) − β·t.', topics: ['foren-toxicology'],
    make(rng) {
      const drinks = rng.pick([[500, 5, 'beer (500 mL, 5 %)'], [175, 13, 'wine (175 mL, 13 %)'], [40, 40, 'spirit (40 mL, 40 %)'], [330, 4.5, 'lager (330 mL, 4.5 %)']]);
      const n = rng.between(2, 6); const sex = rng.pick(['male', 'female']); const r = sex === 'male' ? 0.68 : 0.55;
      const W = rng.between(55, 100); const t = rng.pick([0, 1, 2, 3, 4]); const beta = 0.15;
      const A = n * drinks[0] * (drinks[1] / 100) * 0.789;
      const bac = Math.max(0, A / (r * W) - beta * t);
      return numEx(`A ${W} kg ${sex} (Widmark r = ${r}) drank ${n} × ${drinks[2]}. Using ρ(ethanol) = 0.789 g/mL and β = 0.15 g/kg per hour, estimate BAC in g/kg (‰) ${t} h after drinking finished${t ? '' : ' (complete absorption, no elimination yet)'}. (2 decimals)`, round(bac, 2), { unit: 'g/kg', abstol: 0.02, d: 2, steps: [`Alcohol: ${n} × ${drinks[0]} mL × ${drinks[1] / 100} × 0.789 = ${round(A, 1)} g`, `Peak = A/(r·W) = ${round(A, 1)}/(${r} × ${W}) = ${round(A / (r * W), 3)} g/kg`, `− β·t = ${round(beta * t, 2)} → ${round(bac, 2)} g/kg`, 'Widmark estimates carry wide uncertainty (r and β vary between people).'] });
    },
  },
  {
    id: 'impact-angle', subject: 'foren', title: 'Bloodstain impact angle', blurb: 'sin α = W/L and area of origin height.', topics: ['foren-bloodstain', 'foren-bloodstain-adv', 'foren-reconstruction'],
    make(rng) {
      const alpha = rng.between(15, 80); const W = rng.range(2, 6, 1); const L = round(W / Math.sin(rad(alpha)), 1);
      const a = deg(Math.asin(W / L));
      if (rng.chance(0.5)) return numEx(`An elliptical bloodstain is ${W} mm wide and ${L} mm long. Impact angle α in degrees? (1 decimal)`, round(a, 1), { unit: '°', abstol: 0.3, d: 1, steps: ['sin α = W/L', `= ${W}/${L} = ${sig(W / L, 4)} → α = ${round(a, 1)}°`] });
      const dist = rng.range(40, 200, 0);
      const hgt = dist * Math.tan(rad(a));
      return numEx(`A stain (W = ${W} mm, L = ${L} mm) lies ${dist} cm from the area of convergence. Estimated height of the blood source above the surface (cm)? (tangent method, 3 sig. figs)`, sig(hgt, 3), { unit: 'cm', tol: 0.02, d: 2, steps: [`α = asin(${W}/${L}) = ${round(a, 1)}°`, `h = d·tan α = ${dist} × ${sig(Math.tan(rad(a)), 4)} = ${sig(hgt, 3)} cm`, 'The tangent method ignores gravity and drag on curved trajectories, so it overestimates the height.'] });
    },
  },
  {
    id: 'rmp', subject: 'foren', title: 'Random match probability', blurb: 'Product rule over STR loci (p², 2pq).', topics: ['foren-dna', 'foren-statistics'],
    make(rng) {
      const loci = ['D8S1179', 'D21S11', 'D7S820', 'CSF1PO', 'D3S1358', 'TH01', 'D13S317', 'D16S539', 'vWA', 'TPOX', 'D18S51', 'D5S818', 'FGA'];
      const chosen = rng.shuffle(loci).slice(0, rng.between(3, 5));
      let p = 1; const rows = [], steps = [];
      for (const l of chosen) {
        const hom = rng.chance(0.3);
        const f1 = rng.range(0.05, 0.3, 2), f2 = rng.range(0.05, 0.3, 2);
        const g = hom ? f1 * f1 : 2 * f1 * f2;
        p *= g;
        rows.push(hom ? `${l}: homozygous, allele freq ${f1}` : `${l}: heterozygous, allele freqs ${f1} and ${f2}`);
        steps.push(hom ? `${l}: p² = ${f1}² = ${sig(g, 3)}` : `${l}: 2pq = 2 × ${f1} × ${f2} = ${sig(g, 3)}`);
      }
      return numEx(`Profile (Hardy–Weinberg, independent loci):\n${rows.map((r) => `• ${r}`).join('\n')}\n\nRandom match probability? (give the number, e.g. 3.2e-5; 3 sig. figs)`, sig(p, 3), { tol: 0.03, d: 2, steps: [...steps, `Product = ${sci(p, 3)} (≈ 1 in ${Math.round(1 / p).toLocaleString('en-GB')})`] });
    },
  },
  {
    id: 'lr', subject: 'foren', title: 'Likelihood ratios & Bayes', blurb: 'Posterior odds = LR × prior odds; avoiding the prosecutor’s fallacy.', topics: ['foren-statistics'],
    make(rng) {
      if (rng.chance(0.5)) {
        const rmp = rng.pick([1e-3, 1e-4, 1e-5, 1e-6]); const pop = rng.pick([10000, 100000, 1000000, 5000000]);
        const LR = 1 / rmp; const prior = 1 / (pop - 1); const post = LR * prior; const P = post / (1 + post);
        return numEx(`A matching trace has RMP = ${sci(rmp)} (LR = ${sci(LR)}). Before the DNA, the suspect is one of ${pop.toLocaleString('en-GB')} equally likely people. Posterior probability that the suspect is the source (%)? (3 sig. figs)`, sig(P * 100, 3), { unit: '%', tol: 0.02, d: 3, steps: [`Prior odds = 1 : ${(pop - 1).toLocaleString('en-GB')}`, `Posterior odds = LR × prior = ${sci(LR)} / ${pop - 1} = ${sig(post, 4)}`, `P = odds/(1 + odds) = ${sig(P * 100, 3)} %`, 'Prosecutor’s fallacy: equating "1 in a million chance of a random match" with "1 in a million chance he is innocent".'] });
      }
      const pE_Hp = rng.pick([1, 0.9, 0.8]); const pE_Hd = rng.pick([0.01, 0.02, 0.05, 0.1, 0.001]);
      const LR = pE_Hp / pE_Hd;
      return numEx(`P(E | Hp) = ${pE_Hp}, P(E | Hd) = ${pE_Hd}. Likelihood ratio? (3 sig. figs)`, sig(LR, 3), { tol: 0.01, d: 1, steps: ['LR = P(E|Hp) / P(E|Hd)', `= ${pE_Hp}/${pE_Hd} = ${sig(LR, 3)}`, 'LR > 1 supports Hp; it says how much the evidence shifts the odds, not what the odds are.'] });
    },
  },
  {
    id: 'cooling', subject: 'foren', title: 'Body cooling estimate', blurb: 'Rule-of-thumb post-mortem interval from rectal temperature.', topics: ['foren-pathology'],
    make(rng) {
      const T = rng.range(24, 35.5, 1);
      const h = (37.0 - T) / 0.83;
      return numEx(`Rectal temperature ${T} °C at examination. Using the Glaister-type rule (≈0.83 °C lost per hour from 37.0 °C), estimate hours since death. (1 decimal)`, round(h, 1), { unit: 'h', abstol: 0.15, d: 1, steps: ['PMI ≈ (37.0 − T)/0.83', `= (37.0 − ${T})/0.83 = ${round(h, 1)} h`, 'A crude estimate: cooling is sigmoidal (plateau first) and depends on ambient temperature, body mass, clothing — Henssge’s nomogram corrects for these.'] });
    },
  },
  {
    id: 'adh', subject: 'foren', title: 'Forensic entomology (ADH)', blurb: 'Accumulated degree hours to estimate minimum PMI.', topics: ['foren-entomology', 'foren-pathology'],
    make(rng) {
      const need = rng.pick([1500, 2400, 3200, 4000, 5000]); const base = rng.pick([6, 8, 10]); const T = rng.range(14, 28, 1);
      const hours = need / (T - base);
      return numEx(`A blow fly species needs ${need} ADH (base temperature ${base} °C) to reach the stage found. Scene temperature has averaged ${T} °C. Minimum PMI in days? (1 decimal)`, round(hours / 24, 1), { unit: 'days', abstol: 0.1, d: 2, steps: [`Degree-hours per hour = ${T} − ${base} = ${round(T - base, 1)}`, `hours = ${need}/${round(T - base, 1)} = ${round(hours, 1)} h = ${round(hours / 24, 1)} days`, 'It is a minimum: it dates egg-laying, not death.'] });
    },
  },
  {
    id: 'rf', subject: 'foren', title: 'TLC Rf values', blurb: 'Retention factor for inks and drugs.', topics: ['foren-drugs', 'chem-separations'],
    make(rng) {
      const front = rng.range(5, 9, 1); const spot = rng.range(0.8, front - 0.5, 1);
      return numEx(`On a TLC plate the solvent front moved ${front} cm and a spot ${spot} cm from the origin. Rf? (2 decimals)`, round(spot / front, 2), { abstol: 0.01, d: 1, steps: ['Rf = distance of spot / distance of solvent front', `= ${spot}/${front} = ${round(spot / front, 2)}`, 'Rf depends on plate, solvent and temperature — always run standards alongside.'] });
    },
  },
  {
    id: 'presumptive', subject: 'foren', title: 'Presumptive & development tests', blurb: 'Which test, which target, which chemistry.', topics: ['foren-serology', 'foren-fingerprints', 'foren-drugs'],
    make(rng) {
      const T = [['Kastle–Meyer (phenolphthalein)', 'blood — peroxidase-like activity of haem'], ['Luminol', 'blood — chemiluminescence catalysed by haem iron'], ['Acid phosphatase test', 'semen'], ['Phadebas / starch–iodine', 'saliva (α-amylase)'],
        ['Ninhydrin', 'latent prints on paper — reacts with amino acids (Ruhemann’s purple)'], ['Cyanoacrylate fuming', 'latent prints on non-porous surfaces — polymerises on residue'], ['Marquis reagent', 'opioids / amphetamines (colour test)'], ['Duquenois–Levine', 'cannabinoids (colour test)'], ['Scott test (cobalt thiocyanate)', 'cocaine (colour test)']];
      const t = rng.pick(T);
      return choiceEx(`**${t[0]}** is used for …`, t[1], T.map((x) => x[1]), rng, { d: 1, why: `${t[0]} → ${t[1]}. Presumptive tests are sensitive but not specific; a positive must be confirmed (e.g. immunochromatographic test, microscopy, GC-MS).` });
    },
  },
  ...MORE,
];
