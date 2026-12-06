// multi: select all that apply, then check.
import { h, md } from '../ui.js';

export default function multi(ex, api) {
  const sel = new Set();
  let locked = false;
  const opts = h('div.opts', { role: 'group', 'aria-label': 'Options (several can be right)' });
  ex.options.forEach((o, i) => {
    const b = h('button.opt.opt-multi', { type: 'button', 'aria-pressed': 'false', html: `<span class="box" aria-hidden="true"></span><span>${md(o)}</span>` });
    b.addEventListener('click', () => {
      if (locked) return;
      if (sel.has(i)) sel.delete(i); else sel.add(i);
      b.classList.toggle('sel', sel.has(i)); b.setAttribute('aria-pressed', String(sel.has(i)));
      api.changed();
    });
    opts.appendChild(b);
  });
  return {
    el: h('div.ex.ex-multi', h('div.ex-q', { html: md(ex.q) }), h('p.ex-instr', { text: 'Select all that apply.' }), opts),
    canSubmit: () => sel.size > 0,
    response: () => [...sel].sort((a, b) => a - b),
    reveal() {
      locked = true;
      opts.classList.add('done');
      [...opts.children].forEach((b, i) => {
        const want = ex.answers.includes(i);
        b.classList.add(want && sel.has(i) ? 'ok' : want ? 'missed' : sel.has(i) ? 'no' : 'dim');
      });
    },
  };
}
