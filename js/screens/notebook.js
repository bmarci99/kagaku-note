// Notebook: #/notebook = subjects; #/subject/<id> = units and topics of one subject.
import { h, md, esc, pageHeader, levelBadge, LEVEL_NAME, pct, icon } from '../ui.js';
import { topicMastery, subjectMastery, MASTERED } from '../progress.js';

export function render(root, ctx) {
  const { content, store, params } = ctx;
  if (!params.id) {
    root.append(pageHeader({ title: 'The Notebook' }),
      h('div.sgrid', content.subjects.map((s) => {
        const ts = content.topicsBySubject[s.id] || [];
        const m = subjectMastery(s.id);
        return h('a.scard', { href: `#/subject/${s.id}`, dataset: { s: s.id } },
          h('div.scard-art', h('img', { src: `img/${s.id}.png`, alt: '', loading: 'lazy' })),
          h('div.scard-title', { text: s.title }),
          h('div.scard-meta', { text: `${ts.length} topics${m > 0 ? ` · ${pct(m)}` : ''}` }));
      })));
    return;
  }
  const s = content.subject(params.id);
  if (!s) { root.append(h('div.empty', { text: 'No such book.' })); return; }
  root.dataset.s = s.id;
  const ts = content.topicsBySubject[s.id] || [];
  root.append(pageHeader({ title: '', back: '#/notebook' }),
    h('section.shero',
      h('img.shero-art', { src: `img/${s.id}.png`, alt: '' }),
      h('h1.shero-title', { text: s.title }),
      h('p.shero-sub', { text: s.blurb }),
      h('div.pills',
        h('div.pill', h('b', { text: String(ts.length) }), h('span', { text: 'topics' })),
        h('div.pill', h('b', { text: String(ts.filter((t) => topicMastery(t.id) >= MASTERED).length) }), h('span', { text: 'mastered' })),
        h('div.pill', h('b', { text: pct(subjectMastery(s.id)) }), h('span', { text: 'overall' }))),
      h('div.shero-actions',
        h('a.pill-btn', { href: `#/session/mix?s=${s.id}`, text: 'Mixed review' }),
        h('a.pill-btn.ghost', { href: `#/drill/subject:${s.id}`, text: 'Drills' }))));
  let lastLevel = null;
  for (const u of content.unitsOf(s.id)) {
    if (u.level !== lastLevel) { root.append(h('h2.sec-title.level-head', { html: `${esc(LEVEL_NAME[u.level] || u.level)} ${levelBadge(u.level)}` })); lastLevel = u.level; }
    root.append(h('div.unit-title', { text: u.unit }));
    root.append(h('div.plain-list', u.topics.map((t) => {
      const tm = topicMastery(t.id);
      const started = !!store.state.topics[t.id];
      return h('a.plain-row', { href: `#/topic/${t.id}` },
        h('span.grow', { html: md(t.title) }),
        tm >= MASTERED ? h('span.mk-ok', { text: '✓' }) : started ? h('span.muted.small', { text: pct(tm) }) : null);
    })));
  }
}
