// numeric + text: one typed answer. Numeric fields get the number symbol bar (−, ×10^, e).
import { h, md, answerInput } from '../ui.js';
import { fmtNumber } from '../checker.js';

export function numeric(ex, api) {
  const input = answerInput({ placeholder: 'number', numeric: true, label: 'Your answer' });
  input.addEventListener('input', () => api.changed());
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && input.value.trim()) { e.preventDefault(); api.submit(); } });
  const row = h('div.num-row', input, ex.unit ? h('span.unit', { html: md(ex.unit) }) : null);
  return {
    el: h('div.ex.ex-numeric', h('div.ex-q', { html: md(ex.q) }), row),
    canSubmit: () => input.value.trim().length > 0,
    response: () => input.value,
    focus: () => input.focus({ preventScroll: true }),
    reveal(res) {
      input.readOnly = true;
      input.classList.add(res.result === 'correct' ? 'ok' : res.result === 'almost' ? 'almost' : 'no');
      if (res.result !== 'correct') row.after(h('div.solution', { html: `Answer: <b>${fmtNumber(ex.answer)}</b>${ex.unit ? ` ${md(ex.unit)}` : ''}` }));
    },
  };
}

export function text(ex, api) {
  const input = answerInput({ placeholder: ex.formula ? 'formula' : 'answer', label: 'Your answer' });
  input.addEventListener('input', () => api.changed());
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && input.value.trim()) { e.preventDefault(); api.submit(); } });
  return {
    el: h('div.ex.ex-text', h('div.ex-q', { html: md(ex.q) }), input),
    canSubmit: () => input.value.trim().length > 0,
    response: () => input.value,
    focus: () => input.focus({ preventScroll: true }),
    reveal(res) {
      input.readOnly = true;
      input.classList.add(res.result === 'correct' ? 'ok' : res.result === 'almost' ? 'almost' : 'no');
      if (res.result !== 'correct') input.after(h('div.solution', { html: `Answer: <b>${md(ex.answers[0])}</b>${ex.answers.length > 1 ? ` <small>(also: ${ex.answers.slice(1, 4).map((a) => md(a)).join(', ')})</small>` : ''}` }));
    },
  };
}
