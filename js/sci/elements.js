// Periodic table: Z, symbol, name, standard atomic weight (IUPAC abridged; [n] = mass number of the longest-lived
// isotope for elements without a standard weight), Pauling electronegativity (null = n/a).
const RAW = `H Hydrogen 1.008 2.20|He Helium 4.0026 -|Li Lithium 6.94 0.98|Be Beryllium 9.0122 1.57|B Boron 10.81 2.04|C Carbon 12.011 2.55|N Nitrogen 14.007 3.04|O Oxygen 15.999 3.44|F Fluorine 18.998 3.98|Ne Neon 20.180 -|Na Sodium 22.990 0.93|Mg Magnesium 24.305 1.31|Al Aluminium 26.982 1.61|Si Silicon 28.085 1.90|P Phosphorus 30.974 2.19|S Sulfur 32.06 2.58|Cl Chlorine 35.45 3.16|Ar Argon 39.948 -|K Potassium 39.098 0.82|Ca Calcium 40.078 1.00|Sc Scandium 44.956 1.36|Ti Titanium 47.867 1.54|V Vanadium 50.942 1.63|Cr Chromium 51.996 1.66|Mn Manganese 54.938 1.55|Fe Iron 55.845 1.83|Co Cobalt 58.933 1.88|Ni Nickel 58.693 1.91|Cu Copper 63.546 1.90|Zn Zinc 65.38 1.65|Ga Gallium 69.723 1.81|Ge Germanium 72.630 2.01|As Arsenic 74.922 2.18|Se Selenium 78.971 2.55|Br Bromine 79.904 2.96|Kr Krypton 83.798 3.00|Rb Rubidium 85.468 0.82|Sr Strontium 87.62 0.95|Y Yttrium 88.906 1.22|Zr Zirconium 91.224 1.33|Nb Niobium 92.906 1.6|Mo Molybdenum 95.95 2.16|Tc Technetium [98] 1.9|Ru Ruthenium 101.07 2.2|Rh Rhodium 102.91 2.28|Pd Palladium 106.42 2.20|Ag Silver 107.87 1.93|Cd Cadmium 112.41 1.69|In Indium 114.82 1.78|Sn Tin 118.71 1.96|Sb Antimony 121.76 2.05|Te Tellurium 127.60 2.1|I Iodine 126.90 2.66|Xe Xenon 131.29 2.6|Cs Caesium 132.91 0.79|Ba Barium 137.33 0.89|La Lanthanum 138.91 1.10|Ce Cerium 140.12 1.12|Pr Praseodymium 140.91 1.13|Nd Neodymium 144.24 1.14|Pm Promethium [145] -|Sm Samarium 150.36 1.17|Eu Europium 151.96 -|Gd Gadolinium 157.25 1.20|Tb Terbium 158.93 -|Dy Dysprosium 162.50 1.22|Ho Holmium 164.93 1.23|Er Erbium 167.26 1.24|Tm Thulium 168.93 1.25|Yb Ytterbium 173.05 -|Lu Lutetium 174.97 1.27|Hf Hafnium 178.49 1.3|Ta Tantalum 180.95 1.5|W Tungsten 183.84 2.36|Re Rhenium 186.21 1.9|Os Osmium 190.23 2.2|Ir Iridium 192.22 2.20|Pt Platinum 195.08 2.28|Au Gold 196.97 2.54|Hg Mercury 200.59 2.00|Tl Thallium 204.38 1.62|Pb Lead 207.2 2.33|Bi Bismuth 208.98 2.02|Po Polonium [209] 2.0|At Astatine [210] 2.2|Rn Radon [222] -|Fr Francium [223] 0.7|Ra Radium [226] 0.9|Ac Actinium [227] 1.1|Th Thorium 232.04 1.3|Pa Protactinium 231.04 1.5|U Uranium 238.03 1.38|Np Neptunium [237] 1.36|Pu Plutonium [244] 1.28|Am Americium [243] 1.3|Cm Curium [247] 1.3|Bk Berkelium [247] 1.3|Cf Californium [251] 1.3|Es Einsteinium [252] 1.3|Fm Fermium [257] 1.3|Md Mendelevium [258] 1.3|No Nobelium [259] 1.3|Lr Lawrencium [266] -|Rf Rutherfordium [267] -|Db Dubnium [268] -|Sg Seaborgium [269] -|Bh Bohrium [270] -|Hs Hassium [269] -|Mt Meitnerium [278] -|Ds Darmstadtium [281] -|Rg Roentgenium [282] -|Cn Copernicium [285] -|Nh Nihonium [286] -|Fl Flerovium [289] -|Mc Moscovium [290] -|Lv Livermorium [293] -|Ts Tennessine [294] -|Og Oganesson [294] -`;

const NOBLE = new Set([2, 10, 18, 36, 54, 86, 118]);
const HALO = new Set([9, 17, 35, 53, 85, 117]);
const METALLOID = new Set([5, 14, 32, 33, 51, 52]);
const NONMETAL = new Set([1, 6, 7, 8, 15, 16, 34]);
const POST = new Set([13, 31, 49, 50, 81, 82, 83, 84, 113, 114, 115, 116]);

function category(z) {
  if (NOBLE.has(z)) return 'noble';
  if (HALO.has(z)) return 'halogen';
  if (METALLOID.has(z)) return 'metalloid';
  if (NONMETAL.has(z)) return 'nonmetal';
  if ([3, 11, 19, 37, 55, 87].includes(z)) return 'alkali';
  if ([4, 12, 20, 38, 56, 88].includes(z)) return 'alkaline';
  if (z >= 57 && z <= 71) return 'lanthanide';
  if (z >= 89 && z <= 103) return 'actinide';
  if (POST.has(z)) return 'post';
  return 'transition';
}
/** Grid position: {period, group} (lanthanides/actinides on rows 8/9, group 3…17). */
function position(z) {
  const starts = [1, 3, 11, 19, 37, 55, 87, 119];
  let period = 1;
  while (period < 7 && z >= starts[period]) period++;
  const i = z - starts[period - 1];
  if (period === 1) return { period, group: z === 1 ? 1 : 18 };
  if (period <= 3) return { period, group: i < 2 ? i + 1 : i + 10 };
  if (period <= 5) return { period, group: i + 1 };
  if (i < 2) return { period, group: i + 1 };
  if (i >= 2 && i <= 16) return { period: period + 3, group: i + 1, f: true }; // f-block row
  return { period, group: i - 13 };
}

export const ELEMENTS = RAW.split('|').map((row, idx) => {
  const [sym, name, mass, en] = row.split(' ');
  const z = idx + 1;
  const isotope = mass.startsWith('[');
  return { z, sym, name, mass: Number(mass.replace(/[[\]]/g, '')), isotope, en: en === '-' ? null : Number(en), cat: category(z), ...position(z) };
});
export const BY_SYMBOL = new Map(ELEMENTS.map((e) => [e.sym, e]));

/**
 * Parse a formula into element counts. Supports parentheses/brackets, hydrates (CuSO4·5H2O), Unicode subscripts and
 * trailing charges (SO4^2-, Fe³⁺ — ignored). → Map(sym → count). Throws on unknown symbols.
 */
export function parseFormula(f) {
  let s = String(f).normalize('NFKC').replace(/\s+/g, '').replace(/\^?\d*[+-]$/, '');
  const parts = s.split(/[·*.•]/);
  const total = new Map();
  for (let part of parts) {
    let mult = 1;
    const lead = /^(\d+)(?=[A-Z(\[])/.exec(part);
    if (lead) { mult = Number(lead[1]); part = part.slice(lead[0].length); }
    const stack = [new Map()];
    let i = 0;
    const num = () => { const m = /^\d+/.exec(part.slice(i)); if (m) { i += m[0].length; return Number(m[0]); } return 1; };
    while (i < part.length) {
      const ch = part[i];
      if (ch === '(' || ch === '[') { stack.push(new Map()); i++; }
      else if (ch === ')' || ch === ']') {
        i++; const n = num(); const top = stack.pop();
        for (const [k, v] of top) stack[stack.length - 1].set(k, (stack[stack.length - 1].get(k) || 0) + v * n);
      } else {
        const m = /^[A-Z][a-z]?/.exec(part.slice(i));
        if (!m || !BY_SYMBOL.has(m[0])) throw new Error(`Unknown element in ${f}`);
        i += m[0].length; const n = num();
        stack[stack.length - 1].set(m[0], (stack[stack.length - 1].get(m[0]) || 0) + n);
      }
    }
    for (const [k, v] of stack[0]) total.set(k, (total.get(k) || 0) + v * mult);
  }
  return total;
}
export function molarMass(f) {
  let m = 0;
  for (const [sym, n] of parseFormula(f)) m += BY_SYMBOL.get(sym).mass * n;
  return m;
}
/** 'H2SO4' → 'H₂SO₄' */
export const prettyFormula = (f) => String(f).replace(/(\d+)/g, (d, _x, off, str) => (off > 0 && /[A-Za-z)\]]/.test(str[off - 1]) ? d.split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join('') : d)).replace(/\*/g, '·');
