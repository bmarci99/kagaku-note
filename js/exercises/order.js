// order: tap items in the right sequence; tap a placed item to send it back.
import { h, md } from '../ui.js';

function shuffled(n) {
  const idx = [...Array(n).keys()];
  for (let k = 0; k < 6; k++) {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    if (idx.some((v, i) => v !== i)) break;
  }
  return idx;
}

export default function order(ex, api) {
  const line = h('ol.order-line', { 'aria-label': 'Your order' });
  const bank = h('div.order-bank', { 'aria-label': 'Items' });
  const placed = [];
  let locked = false;
  const bankBtns = shuffled(ex.items.length).map((i) => {
    const b = h('button.tile', { type: 'button', html: md(ex.items[i]) });
    b.addEventListener('click', () => { if (locked || b.classList.contains('ghost')) return; b.classList.add('ghost'); placed.push(i); draw(); api.changed(); });
    bank.appendChild(b);
    return [i, b];
  });
  function draw() {
    line.replaceChildren(...placed.map((i, pos) => {
      const li = h('li', h('button.tile.placed', { type: 'button', html: md(ex.items[i]) }));
      li.firstChild.addEventListener('click', () => {
        if (locked) return;
        placed.splice(pos, 1);
        bankBtns.find(([k]) => k === i)[1].classList.remove('ghost');
        draw(); api.changed();
      });
      return li;
    }));
    line.classList.toggle('empty', !placed.length);
  }
  draw();
  const sol = h('ol.order-sol', { hidden: true });
  return {
    el: h('div.ex.ex-order', h('div.ex-q', { html: md(ex.q) }), line, bank, sol),
    canSubmit: () => placed.length === ex.items.length,
    response: () => placed.map((i) => ex.items[i]),
    reveal(res) {
      locked = true;
      [...line.children].forEach((li, k) => li.firstChild.classList.add(res.positions?.[k] ? 'ok' : 'no'));
      if (res.result !== 'correct') { sol.hidden = false; sol.replaceChildren(h('div.fb-label', { text: 'Correct order' }), ...ex.items.map((it) => h('li', { html: md(it) }))); }
    },
  };
}
