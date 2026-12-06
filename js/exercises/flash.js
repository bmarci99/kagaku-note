// flash: key-term flashcard. Definition shown → think of the term → reveal → self-grade (Again / Hard / Good / Easy).
import { h, md } from '../ui.js';

export default function flash(ex, api) {
  let grade = null;
  const back = h('div.flash-back', { hidden: true, html: `<div class="flash-term">${md(ex.back)}</div>` });
  const grades = h('div.grades', { hidden: true }, ...[['again', 'Again'], ['hard', 'Hard'], ['good', 'Good'], ['easy', 'Easy']].map(([g, label]) =>
    h('button.btn.grade', { type: 'button', class: `g-${g}`, text: label, onclick: () => { if (grade) return; grade = g; api.submit(); } })));
  const reveal = h('button.btn.btn-secondary.flash-reveal', { type: 'button', text: 'Reveal the term', onclick: () => { back.hidden = false; grades.hidden = false; reveal.hidden = true; } });
  return {
    el: h('div.ex.ex-flash', h('div.kicker', { text: 'Which term is this?' }), h('div.flash-front', { html: md(ex.front) }), back, reveal, grades),
    auto: true,
    canSubmit: () => grade != null,
    response: () => grade,
    reveal() { grades.hidden = true; },
  };
}
