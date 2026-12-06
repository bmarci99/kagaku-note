// Topic page: the lesson ("a page of the notebook") with numbered Rules, then practice options.
import { h, md, esc, icon, pageHeader, levelBadge, LEVEL_NAME, roman, pct, toast } from '../ui.js';
import { topicMastery, noteTopic } from '../progress.js';
import { drillsForTopic, drillById } from '../drills/index.js';
import { topicTerms } from '../srs.js';
import { quip } from '../mortis.js';

function block(b, n) {
  switch (b.type) {
    case 'h': return h('h2.l-h', { html: md(b.text) });
    case 'p': return h('p.l-p', { html: md(b.text) });
    case 'rule': return h('div.l-rule', h('div.rule-num', { text: `Rule ${roman(n.rule)}` }), h('div.rule-text', { html: md(b.text) }));
    case 'eq': return h('div.l-eq', h('div.eq', { html: md(b.text) }), b.note ? h('div.eq-note', { html: md(b.note) }) : null);
    case 'table': return h('div.l-table', h('table', b.caption ? h('caption', { html: md(b.caption) }) : null,
      h('thead', h('tr', b.head.map((c) => h('th', { html: md(c) })))), h('tbody', b.rows.map((r) => h('tr', r.map((c) => h('td', { html: md(c) })))))));
    case 'list': return h('ul.l-list', b.items.map((i) => h('li', { html: md(i) })));
    case 'example': {
      const steps = h('ol.ex-steps', { hidden: true }, b.steps.map((s) => h('li', { html: md(s) })), h('div.ex-ans', { html: `⇒ ${md(b.answer)}` }));
      const btn = h('button.btn.btn-ghost.btn-sm', { type: 'button', text: 'Show the working', onclick: () => { steps.hidden = !steps.hidden; btn.textContent = steps.hidden ? 'Show the working' : 'Hide'; } });
      return h('div.l-example', h('div.l-tag', { text: 'Worked problem' }), h('div.ex-qtext', { html: md(b.q) }), btn, steps);
    }
    case 'tip': return h('div.l-note.tip', h('div.l-tag', { text: 'Margin note' }), h('div', { html: md(b.text) }));
    case 'pitfall': return h('div.l-note.pitfall', h('div.l-tag', { html: `${icon('skull', { size: 14 })} Trap` }), h('div', { html: md(b.text) }));
    case 'case': return h('div.l-note.case', h('div.l-tag', { text: 'In the field' }), h('div', { html: md(b.text) }));
    case 'terms': return h('div.l-terms', h('h2.l-h', { text: 'Key terms' }), h('dl', b.items.flatMap((t) => [h('dt', { html: md(t.term) }), h('dd', { html: md(t.def) })])));
    default: return null;
  }
}

export async function render(root, ctx) {
  const { content, store, params } = ctx;
  const meta = content.topicMeta(params.id);
  if (!meta) { root.append(h('div.empty', { text: 'No such page.' })); return; }
  const subj = content.subject(meta.subject);
  root.dataset.s = meta.subject;
  const topic = await content.getTopic(params.id);
  if (!ctx.token()) return;
  root.append(pageHeader({ title: meta.title, kicker: `${esc(subj?.title || '')} ${levelBadge(meta.level)}`, back: `#/subject/${meta.subject}`,
    right: topic ? h('a.btn.btn-secondary.btn-sm', { href: `#/practice/${meta.id}?m=20`, text: 'Practise' }) : null }));
  if (!topic) {
    root.append(h('div.empty', { html: `${icon('quill', { size: 32 })}<p>This page of the notebook is still blank — the ink is drying.</p><p class="small muted">${esc(meta.summary)}</p>` }));
    return;
  }
  noteTopic(topic);
  const tm = topicMastery(meta.id);
  const nEx = topic.exercises?.length || 0;
  const mistakes = store.mistakes({ topic: meta.id }).length;
  const drills = drillsForTopic(meta.id);
  const cases = (content.cases || []).filter((c) => c.topics?.includes(meta.id));
  const practice = h('section.practice',
    h('h2.sec-title', { text: 'Practise' }),
    h('p.muted.small', { text: `${nEx} exercises · ${pct(tm)} mastered · ${LEVEL_NAME[meta.level]}` }),
    h('a.btn.btn-primary.btn-lg', { href: `#/practice/${meta.id}?m=20`, html: `${icon('play', { size: 16, fill: true })} 20 questions` }),
    h('div.text-links',
      h('a', { href: `#/practice/${meta.id}?m=all`, text: `All ${nEx}` }),
      h('a', { href: `#/practice/${meta.id}?m=endless`, text: 'Endless' }),
      h('a', { href: `#/practice/${meta.id}?m=terms`, text: `Key terms (${topicTerms(topic).length})` }),
      mistakes ? h('a', { href: `#/practice/${meta.id}?m=mistakes`, text: `Mistakes (${mistakes})` }) : null),
    drills.length ? h('div.text-links', h('span.muted', { text: 'Drills:' }), drills.map((id) => h('a', { href: `#/drill/${id}`, text: drillById(id).title }))) : null,
    cases.length ? h('div.text-links', h('span.muted', { text: 'Cases:' }), cases.map((c) => h('a', { href: `#/case/${c.id}`, text: c.title }))) : null);

  const n = { rule: 0 };
  const lesson = h('article.lesson', h('p.l-summary', { html: md(topic.summary) }));
  for (const b of topic.lesson || []) { if (b.type === 'rule') n.rule++; const el = block(b, n); if (el) lesson.append(el); }
  const read = store.state.topics[meta.id]?.lessonRead;
  const seal = h('button.btn.btn-primary.btn-lg.seal', { type: 'button', html: read ? `${icon('check', { size: 18 })} Page sealed` : `${icon('quill', { size: 18 })} Seal this page`, disabled: !!read,
    onclick: () => { store.markLessonRead(meta.id); seal.disabled = true; seal.innerHTML = `${icon('check', { size: 18 })} Page sealed`; toast(`“${quip('lesson')}” — its key terms now join your reviews.`, { type: 'good', ms: 3000 }); } });
  const next = content.nextTopic(meta.id);
  root.append(lesson, h('div.lesson-end', seal, practice, next ? h('a.next-topic', { href: `#/topic/${next.id}`, html: `Next page: <b>${md(next.title)}</b> ${icon('chevron', { size: 16 })}` }) : null));
}
