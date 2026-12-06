// Reference: periodic table, genetic code, amino acids, constants.
import { h, esc, pageHeader, segmented, sheet, md } from '../ui.js';
import { ELEMENTS } from '../sci/elements.js';
import { CODONS, AMINO, AA_BY_ONE } from '../sci/bio.js';

const CAT = { alkali: 'Alkali metal', alkaline: 'Alkaline earth', transition: 'Transition metal', post: 'Post-transition metal', metalloid: 'Metalloid', nonmetal: 'Nonmetal', halogen: 'Halogen', noble: 'Noble gas', lanthanide: 'Lanthanide', actinide: 'Actinide' };
const CONSTANTS = [
  ['Avogadro constant', 'Nₐ = 6.022 140 76 × 10²³ mol⁻¹'], ['Gas constant', 'R = 8.314 J mol⁻¹ K⁻¹ = 0.08206 L atm mol⁻¹ K⁻¹'], ['Faraday constant', 'F = 96 485 C mol⁻¹'],
  ['Planck constant', 'h = 6.626 × 10⁻³⁴ J s ; ħ = 1.055 × 10⁻³⁴ J s'], ['Boltzmann constant', 'k_B = 1.381 × 10⁻²³ J K⁻¹ = 8.617 × 10⁻⁵ eV K⁻¹'], ['Speed of light', 'c = 2.998 × 10⁸ m s⁻¹'],
  ['Elementary charge', 'e = 1.602 × 10⁻¹⁹ C'], ['Electron mass', 'mₑ = 9.109 × 10⁻³¹ kg'], ['Proton mass', 'mₚ = 1.673 × 10⁻²⁷ kg'], ['Vacuum permittivity', 'ε₀ = 8.854 × 10⁻¹² F m⁻¹'],
  ['Kw (25 °C)', '1.0 × 10⁻¹⁴'], ['RT/F (25 °C)', '0.02569 V ; 2.303 RT/F = 0.05916 V'], ['Cu Kα₁ wavelength', '1.5406 Å'], ['1 eV', '1.602 × 10⁻¹⁹ J = 96.49 kJ/mol'],
  ['1 Å', '10⁻¹⁰ m = 0.1 nm'], ['1 atm', '101 325 Pa = 1.01325 bar = 760 mmHg'], ['0 °C', '273.15 K'], ['dsDNA', '≈ 650 g/mol per bp ; 1 A₂₆₀ ≈ 50 µg/mL'],
  ['ssDNA / RNA', '1 A₂₆₀ ≈ 33 / 40 µg/mL'], ['Protein (average)', '≈ 110 g/mol per amino acid'], ['E. coli OD₆₀₀', '1.0 ≈ 8 × 10⁸ cells/mL (instrument-dependent)'], ['Ethanol density', '0.789 g/mL'],
];

export function render(root, ctx) {
  const kind = ctx.params.kind || 'periodic';
  root.append(pageHeader({ title: 'Reference', back: '#/more' }), segmented([{ value: 'periodic', label: 'Elements' }, { value: 'codons', label: 'Genetic code' }, { value: 'constants', label: 'Constants' }], kind, (v) => ctx.nav(`reference/${v}`, null, { replace: true })));
  if (kind === 'periodic') {
    const grid = h('div.ptable');
    for (const e of ELEMENTS) {
      const b = h('button.el', { type: 'button', class: `c-${e.cat}`, style: { gridRow: e.period + (e.f ? 1 : 0), gridColumn: e.group }, html: `<small>${e.z}</small><b>${e.sym}</b>` });
      b.onclick = () => sheet({ title: `${e.name} (${e.sym})`, body: `<div class="el-info"><div class="el-big c-${e.cat}"><small>${e.z}</small><b>${e.sym}</b></div><dl><dt>Atomic number</dt><dd>${e.z}</dd><dt>${e.isotope ? 'Mass number (longest-lived isotope)' : 'Standard atomic weight'}</dt><dd>${e.mass}</dd><dt>Electronegativity (Pauling)</dt><dd>${e.en ?? '—'}</dd><dt>Category</dt><dd>${CAT[e.cat]}</dd><dt>Period / group</dt><dd>${e.f ? `${e.period - 3} / f-block` : `${e.period} / ${e.group}`}</dd></dl></div>` });
      grid.append(b);
    }
    root.append(h('div.ptable-wrap', grid), h('div.legend', Object.entries(CAT).map(([k, v]) => h('span', { class: `c-${k}`, text: v }))));
  } else if (kind === 'codons') {
    const B = 'UCAG';
    const tbl = h('table.codon-table', h('thead', h('tr', h('th', { text: '1st ↓ 2nd →' }), [...B].map((b) => h('th', { text: b })))));
    const body = h('tbody');
    for (const a of B) {
      const tr = h('tr', h('th', { text: a }));
      for (const b of B) tr.append(h('td', [...B].map((c) => { const aa = CODONS[(a + b + c).replace(/U/g, 'T')]; return h('div', { html: `${a}${b}${c} <b>${aa === '*' ? 'Stop' : AA_BY_ONE.get(aa).three}</b>`, class: aa === '*' ? 'stop' : aa === 'M' ? 'start' : '' }); })));
      body.append(tr);
    }
    tbl.append(body);
    root.append(h('div.table-scroll', tbl), h('h2.l-h', { text: 'Amino acids' }),
      h('div.l-table', h('table', h('thead', h('tr', ['1', '3', 'Name', 'Side chain', 'M (g/mol)'].map((x) => h('th', { text: x })))), h('tbody', AMINO.map((a) => h('tr', [a.one, a.three, a.name, a.cls, a.mw].map((x) => h('td', { text: String(x) }))))))));
  } else {
    root.append(h('div.l-table', h('table', h('tbody', CONSTANTS.map(([k, v]) => h('tr', h('th', { text: k }), h('td', { html: md(v) })))))));
  }
  void esc;
}
