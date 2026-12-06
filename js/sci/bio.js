// Genetic code, amino acids and nucleic-acid helpers.
const BASES = 'TCAG';
const AA = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
/** Standard genetic code, DNA codons (coding strand) → one-letter amino acid ('*' = stop). */
export const CODONS = {};
let k = 0;
for (const a of BASES) for (const b of BASES) for (const c of BASES) CODONS[a + b + c] = AA[k++];

export const AMINO = [
  ['A', 'Ala', 'Alanine', 'nonpolar', 89.09], ['R', 'Arg', 'Arginine', 'positive', 174.20], ['N', 'Asn', 'Asparagine', 'polar', 132.12],
  ['D', 'Asp', 'Aspartate', 'negative', 133.10], ['C', 'Cys', 'Cysteine', 'polar', 121.16], ['E', 'Glu', 'Glutamate', 'negative', 147.13],
  ['Q', 'Gln', 'Glutamine', 'polar', 146.15], ['G', 'Gly', 'Glycine', 'nonpolar', 75.07], ['H', 'His', 'Histidine', 'positive', 155.16],
  ['I', 'Ile', 'Isoleucine', 'nonpolar', 131.17], ['L', 'Leu', 'Leucine', 'nonpolar', 131.17], ['K', 'Lys', 'Lysine', 'positive', 146.19],
  ['M', 'Met', 'Methionine', 'nonpolar', 149.21], ['F', 'Phe', 'Phenylalanine', 'aromatic', 165.19], ['P', 'Pro', 'Proline', 'nonpolar', 115.13],
  ['S', 'Ser', 'Serine', 'polar', 105.09], ['T', 'Thr', 'Threonine', 'polar', 119.12], ['W', 'Trp', 'Tryptophan', 'aromatic', 204.23],
  ['Y', 'Tyr', 'Tyrosine', 'aromatic', 181.19], ['V', 'Val', 'Valine', 'nonpolar', 117.15],
].map(([one, three, name, cls, mw]) => ({ one, three, name, cls, mw }));
export const AA_BY_ONE = new Map(AMINO.map((a) => [a.one, a]));

const COMP = { A: 'T', T: 'A', G: 'C', C: 'G', U: 'A', N: 'N' };
export const complement = (s) => s.split('').map((c) => COMP[c] || c).join('');
export const reverseComplement = (s) => complement(s).split('').reverse().join('');
export const toRNA = (s) => s.replace(/T/g, 'U');
export function translate(dna) {
  let out = '';
  for (let i = 0; i + 3 <= dna.length; i += 3) out += CODONS[dna.slice(i, i + 3)] || '?';
  return out;
}
export const gcContent = (s) => (s.match(/[GC]/g) || []).length / s.length;
/** Wallace rule Tm (°C) for primers ≤ ~14–20 nt: 2(A+T) + 4(G+C). */
export const wallaceTm = (s) => 2 * (s.match(/[AT]/g) || []).length + 4 * (s.match(/[GC]/g) || []).length;
