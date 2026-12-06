// choice: tap one option (keys 1–6 on a keyboard).
import { h, md } from '../ui.js';

export default function choice(ex, api) {
  let picked = null;
  const short = ex.options.every((o) => o.length <= 16);
  const opts = h('div.opts', { class: short && ex.options.length % 2 === 0 ? 'cols2' : '', role: 'group', 'aria-label': 'Options' });
  ex.options.forEach((o, i) => {
    const b = h('button.opt', { type: 'button', html: `<span class="key">${i + 1}</span><span>${md(o)}</span>` });
    b.addEventListener('click', () => { if (picked != null) return; picked = i; b.classList.add('sel'); api.submit(); });
    opts.appendChild(b);
  });
  const onKey = (e) => {
    if (picked != null || e.target.matches?.('input, textarea')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= ex.options.length) opts.children[n - 1].click();
  };
  document.addEventListener('keydown', onKey);
  return {
    el: h('div.ex.ex-choice', h('div.ex-q', { html: md(ex.q) }), opts),
    auto: true,
    canSubmit: () => picked != null,
    response: () => picked,
    destroy: () => document.removeEventListener('keydown', onKey),
    reveal() {
      document.removeEventListener('keydown', onKey);
      opts.classList.add('done');
      [...opts.children].forEach((b, i) => b.classList.add(i === ex.answer ? 'ok' : i === picked ? 'no' : 'dim'));
    },
  };
}
