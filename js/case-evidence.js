// Evidence analysis sheet, shared by the case file and the 3D crime scene:
// 3D inspector (if the item has a model) → lab report → the science task → what it means for the case.
import { h, md, esc, sheet, haptic } from './ui.js';
import { mountExercise, checkExercise, expectedText, givenText, promptText } from './exercises/index.js';

/** Open the analysis sheet. Calls onClose() when the sheet closes. */
export function analyseEvidence({ store, kase, ev, content = null, onClose = () => {} }) {
  const st = () => store.caseState(kase.id) || store.setCaseState(kase.id, {});
  const s0 = st();
  const prev = s0.evidence?.[ev.id];
  const task = { ...ev.task, id: `${kase.id}-${ev.id}` };
  let insp = null;
  const body = h('div.ev-sheet');
  if (ev.model) {
    const box = h('div.insp-box');
    body.append(box);
    const found = new Set(s0.hot?.[ev.id] || []);
    import('./scene/inspect.js').then(({ mountInspector }) => {
      if (!box.isConnected && !document.body.contains(box)) { /* sheet may still be animating in */ }
      insp = mountInspector(box, ev.model, {
        found, esc,
        onFind: () => { const cs = st(); store.setCaseState(kase.id, { hot: { ...(cs.hot || {}), [ev.id]: [...found] } }); haptic('light'); },
      });
    }).catch(() => { box.replaceChildren(h('div.insp-fallback', { text: '3D view unavailable.' })); });
  }
  body.append(h('p.small.muted', { html: md(ev.found) }));
  if (ev.data?.length) body.append(h('div.lab-data', h('div.l-tag', { text: 'Lab report' }), ev.data.map((d) => h('div', { html: md(d) }))));
  let ctl;
  const fbBox = h('div.ev-fb');
  const check = h('button.btn.btn-primary', { text: 'Submit analysis', disabled: true });
  const finishTask = () => {
    if (!ctl.canSubmit()) return;
    const res = checkExercise(task, ctl.response());
    ctl.reveal(res);
    check.remove();
    haptic(res.result === 'correct' ? 'success' : 'error');
    fbBox.replaceChildren(
      h('div.fb-head', { class: res.result }, h('b', { text: res.result === 'correct' ? 'Analysis confirmed.' : res.result === 'almost' ? 'Close — Vale raises an eyebrow.' : 'The lab disagrees.' })),
      res.result !== 'correct' ? h('div.fb-answer', { html: `Answer: ${md(expectedText(task))}` }) : null,
      task.steps?.length ? h('ol.fb-steps', task.steps.map((x) => h('li', { html: md(x) }))) : null,
      h('div.fb-why', { html: md(task.why) }),
      h('div.l-note.case', h('div.l-tag', { text: 'What it means' }), h('div', { html: md(ev.reveals) })),
      learnLinks());
    if (!prev) {
      store.recordAttempt({ id: `case:${kase.id}:${ev.id}`, kind: 'case', topic: kase.topics?.[0], result: res.result, score: res.score, prompt: promptText(task), given: givenText(task, ctl.response()), expected: expectedText(task), why: task.why });
      const cs = st();
      store.setCaseState(kase.id, { evidence: { ...(cs.evidence || {}), [ev.id]: res.result } });
    }
  };
  // "Learn the science": the lessons behind this analysis (evidence topics, else the case's topics).
  const learnLinks = () => {
    const ids = (ev.topics?.length ? ev.topics : kase.topics || []).filter((id) => !content || content.topicMeta(id));
    if (!ids.length) return null;
    return h('div.l-note.learn', h('div.l-tag', { text: 'Learn the science' }),
      h('div.learn-links', ids.map((id) => h('a.learn-link', {
        href: `#/topic/${encodeURIComponent(id)}`,
        onclick: () => api?.close('nav'),
      }, h('span', { text: content?.topicMeta(id)?.title || id }), h('span.small.muted', { text: ' → lesson & exercises' })))));
  };
  ctl = mountExercise(task, { submit: finishTask, changed: () => { check.disabled = !ctl.canSubmit(); } });
  check.onclick = finishTask;
  body.append(ctl.el, ctl.auto ? null : check, fbBox);
  if (prev) body.prepend(h('p.small.badge', { text: `Already analysed — ${prev}. Re-answering is practice only.` }));
  const api = sheet({ title: ev.name, body, cls: 'sheet-tall', onClose: () => { ctl.destroy?.(); insp?.destroy(); onClose(); } });
  return api;
}
