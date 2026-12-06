// The accusation: pick the culprit and the method; one chance.
import { h, md, esc, sheet, toast, confirmSheet, haptic } from './ui.js';
import { portraitURL } from './portraits.js';

export function accuseSheet({ store, kase, onDone = () => {} }) {
  const s = store.caseState(kase.id) || {};
  const left = kase.evidence.length - Object.keys(s.evidence || {}).length;
  const a = kase.accuse;
  const body = h('div', h('p', { html: md(a.q) }), left ? h('p.small.warn-text', { text: `${left} evidence item${left > 1 ? 's' : ''} not analysed yet. Vale would wait.` }) : null);
  const opts = h('div.opts');
  a.options.forEach((o, i) => {
    const p = kase.suspects.find((x) => x.id === o.suspect);
    const pic = p?.look ? `<img class="suspect-av portrait" src="${portraitURL({ bg: kase.portraitBg || '#221d24', ...p.look })}" alt="">` : '';
    opts.append(h('button.opt.accuse-opt', { type: 'button', html: `${pic}<span><b>${esc(p?.name || o.suspect)}</b> — ${md(o.method)}</span>`, onclick: async () => {
      if (!(await confirmSheet({ title: `Write “${p?.name}”?`, text: 'Once written, the name cannot be erased.', ok: 'Write it' }))) return;
      const right = i === a.answer;
      store.setCaseState(kase.id, { solved: true, verdict: right ? 'right' : 'wrong', chosen: i });
      store.recordAttempt({ id: `case:${kase.id}:verdict`, kind: 'case', result: right ? 'correct' : 'wrong', prompt: a.q, expected: a.options[a.answer].method });
      haptic(right ? 'success' : 'error');
      sh.close();
      toast(right ? 'Correct. The Ledger has one more name in it.' : 'Wrong suspect. The real culprit walks out into the rain.', { type: right ? 'good' : 'bad', ms: 3500 });
      onDone(right);
    } }));
  });
  body.append(opts);
  const sh = sheet({ title: 'The accusation', body, cls: 'sheet-tall' });
  return sh;
}
