// Molecular biology drills.
import { numEx, choiceEx, textEx, round, sig } from './util.js';
import { CODONS, AMINO, AA_BY_ONE, reverseComplement, complement, toRNA, translate, gcContent, wallaceTm } from '../sci/bio.js';

const SENSE = Object.keys(CODONS).filter((c) => CODONS[c] !== '*' && c !== 'ATG');
const randSeq = (rng, n) => Array.from({ length: n }, () => rng.pick('ACGT')).join('');

export default [
  {
    id: 'translate', subject: 'molbio', title: 'Translate an ORF', blurb: 'DNA coding strand → protein (one-letter code).', topics: ['molbio-translation'],
    make(rng) {
      const n = rng.between(3, 6);
      const orf = 'ATG' + Array.from({ length: n }, () => rng.pick(SENSE)).join('') + rng.pick(['TAA', 'TAG', 'TGA']);
      const prot = translate(orf).replace('*', '');
      const asTemplate = rng.chance(0.35);
      const shown = asTemplate ? reverseComplement(orf) : orf;
      return textEx(`Translate this ${asTemplate ? '**template (antisense) strand**, written 5′→3′' : '**coding strand**'} into protein (one-letter code, no stop):\n\n**5′-${shown}-3′**`, [prot, prot.split('').join('-')], {
        d: asTemplate ? 3 : 2,
        why: `${asTemplate ? `Reverse-complement first → coding strand ${orf}. ` : ''}mRNA 5′-${toRNA(orf)}-3′ → codons ${orf.match(/.../g).join(' ')} → **${prot}** + stop.`,
      });
    },
  },
  {
    id: 'revcomp', subject: 'molbio', title: 'Reverse complement', blurb: 'Primer design reflex: 5′→3′ always.', topics: ['molbio-dna-structure', 'molbio-techniques'],
    make(rng) {
      const s = randSeq(rng, rng.between(8, 14));
      const rc = reverseComplement(s);
      return textEx(`Reverse complement (5′→3′) of **5′-${s}-3′**?`, [rc], { d: 1, why: `Complement ${complement(s)} (3′→5′), then read it backwards: 5′-${rc}-3′. Primers and probes are always written 5′→3′.` });
    },
  },
  {
    id: 'codon', subject: 'molbio', title: 'Genetic code', blurb: 'Codon → amino acid, start and stop.', topics: ['molbio-translation'],
    make(rng) {
      const codon = rng.pick(Object.keys(CODONS)); const aa = CODONS[codon];
      const name = (x) => (x === '*' ? 'Stop' : `${AA_BY_ONE.get(x).three} (${x})`);
      const ds = AMINO.map((a) => name(a.one)).concat(['Stop']);
      return choiceEx(`Which amino acid does mRNA codon **5′-${toRNA(codon)}-3′** encode?`, name(aa), ds, rng, {
        d: 2,
        why: `${toRNA(codon)} → ${aa === '*' ? 'stop (UAA, UAG, UGA)' : AA_BY_ONE.get(aa).name}. ${Object.keys(CODONS).filter((c) => CODONS[c] === aa).length} codons encode it (degeneracy, mostly in the 3rd position).`,
      });
    },
  },
  {
    id: 'amino', subject: 'molbio', title: 'Amino acids', blurb: 'One-letter codes and side-chain classes.', topics: ['molbio-biomolecules', 'biotech-protein-eng'],
    make(rng) {
      const a = rng.pick(AMINO);
      if (rng.chance(0.5)) return textEx(`One-letter code of **${a.name}**?`, [a.one], { d: 1, why: `${a.name} = ${a.three} = **${a.one}**.` });
      const CLS = { nonpolar: 'nonpolar / hydrophobic', polar: 'polar uncharged', positive: 'positively charged (basic)', negative: 'negatively charged (acidic)', aromatic: 'aromatic' };
      return choiceEx(`At pH 7.4, the side chain of **${a.name} (${a.three}, ${a.one})** is best classed as …`, CLS[a.cls], Object.values(CLS), rng, { d: 2, why: `${a.name}: ${CLS[a.cls]}.${a.one === 'H' ? ' (His pKa ≈ 6 — only partly protonated at 7.4, often classed as basic.)' : ''}${a.one === 'C' ? ' (Cys can form disulfide bonds.)' : ''}${a.one === 'G' ? ' (Gly has only H as side chain — flexible, achiral.)' : ''}` });
    },
  },
  {
    id: 'primer', subject: 'molbio', title: 'Primer Tm & GC content', blurb: 'Wallace rule and GC%.', topics: ['molbio-techniques'],
    make(rng) {
      const s = randSeq(rng, rng.between(14, 20));
      if (rng.chance(0.5)) {
        const at = (s.match(/[AT]/g) || []).length, gc = s.length - at;
        return numEx(`Estimate the Tm (°C) of primer **5′-${s}-3′** with the Wallace rule.`, wallaceTm(s), { unit: '°C', abstol: 0.5, d: 1, steps: [`A+T = ${at}, G+C = ${gc}`, `Tm = 2(A+T) + 4(G+C) = ${2 * at} + ${4 * gc} = ${wallaceTm(s)} °C`, 'A rough rule for short oligos; nearest-neighbour models are used in practice.'] });
      }
      return numEx(`GC content (%) of **5′-${s}-3′**? (1 decimal)`, round(gcContent(s) * 100, 1), { unit: '%', abstol: 0.1, d: 1, steps: [`${(s.match(/[GC]/g) || []).length} G/C of ${s.length} bases`, `= ${round(gcContent(s) * 100, 1)} %`] });
    },
  },
  {
    id: 'dna-moles', subject: 'molbio', title: 'DNA mass ↔ moles', blurb: 'Cloning maths: µg ↔ pmol, insert:vector ratios.', topics: ['molbio-techniques', 'biotech-recombinant-dna'],
    make(rng) {
      if (rng.chance(0.5)) {
        const bp = rng.pick([500, 1000, 1500, 2686, 3000, 4361, 5400, 7000]); const ng = rng.pick([50, 100, 200, 500, 1000]);
        const pmol = (ng * 1000) / (bp * 650);
        return numEx(`How many pmol are in **${ng} ng** of a **${bp} bp** dsDNA? (use 650 g/mol per bp; 3 sig. figs)`, sig(pmol, 3), { unit: 'pmol', tol: 0.01, steps: ['pmol = ng × 1000 / (bp × 650)', `= ${ng} × 1000 / (${bp} × 650) = ${sig(pmol, 3)} pmol`] });
      }
      const vec = rng.pick([2686, 3000, 5400]), ins = rng.pick([600, 900, 1200, 1800]), vng = rng.pick([50, 100]), r = rng.pick([3, 5]);
      const ing = (vng * ins * r) / vec;
      return numEx(`Ligation: ${vng} ng of a ${vec} bp vector, ${r}:1 insert:vector molar ratio, insert ${ins} bp. ng of insert? (3 sig. figs)`, sig(ing, 3), { unit: 'ng', tol: 0.01, steps: ['ng insert = ng vector × (insert bp / vector bp) × ratio', `= ${vng} × (${ins}/${vec}) × ${r} = ${sig(ing, 3)} ng`] });
    },
  },
  {
    id: 'qpcr', subject: 'molbio', title: 'qPCR ΔΔCt', blurb: 'Relative expression from Ct values.', topics: ['molbio-techniques', 'molbio-omics'],
    make(rng) {
      const refC = rng.range(16, 20, 1), refT = round(refC + rng.range(-0.6, 0.6, 1), 1);
      const tgtC = rng.range(22, 30, 1), tgtT = round(tgtC + rng.range(-4, 4, 1), 1);
      const ddct = (tgtT - refT) - (tgtC - refC);
      const fold = Math.pow(2, -ddct);
      return numEx(`qPCR (100 % efficiency). Control: target Ct ${tgtC}, reference Ct ${refC}. Treated: target Ct ${tgtT}, reference Ct ${refT}. Fold change of the target (treated vs control)? (3 sig. figs)`, sig(fold, 3), { tol: 0.02, d: 3, steps: [`ΔCt(control) = ${tgtC} − ${refC} = ${round(tgtC - refC, 1)}`, `ΔCt(treated) = ${tgtT} − ${refT} = ${round(tgtT - refT, 1)}`, `ΔΔCt = ${round(ddct, 1)} → fold = 2^(−ΔΔCt) = ${sig(fold, 3)}`] });
    },
  },
];
