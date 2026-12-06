// Lab: a short list of modes, then each subject's drills folded away.
import { h, icon, pageHeader, pct } from '../ui.js';
import { drillsForSubject } from '../drills/index.js';

export function render(root, ctx) {
  const { content, store } = ctx;
  const row = (href, title, sub) => h('a.plain-row.tall', { href }, h('span.grow', h('span.row-title', { text: title }), h('span.row-sub', { text: sub })), h('span.chev', { html: icon('chevron', { size: 18 }) }));
  root.append(pageHeader({ title: 'The Lab', sub: 'Generated problems — every number is fresh.' }),
    h('div.plain-list',
      row('#/session/mix', 'Grand mix', 'Exercises from every book'),
      row('#/session/weak', 'Weak spots', 'Your least accurate topics'),
      row('#/drill/all?endless=1', 'Endless drills', 'Every generator, forever'),
      row('#/spatter', 'Spatter lab', '3D bloodstain reconstruction — measure, string, reveal'),
      row('#/mentor', 'Ask Mortis', 'AI tutor · online')),
    h('h2.sec-title', { text: 'Drills by book' }));
  const folds = h('div.folds');
  root.append(folds);
  for (const s of content.subjects) {
    const ds = drillsForSubject(s.id);
    if (!ds.length) continue;
    folds.append(h('details.fold', { dataset: { s: s.id } },
      h('summary', h('img.thumb', { src: `img/${s.id}.png`, alt: '' }), h('span.grow', { text: s.title }), h('span.muted.small', { text: `${ds.length}` })),
      h('div.plain-list.inset',
        h('a.plain-row', { href: `#/drill/subject:${s.id}` }, h('span.grow.accent-text', { text: `Mix all ${s.title.toLowerCase()} drills` })),
        ds.map((d) => {
          const st = store.state.drills[d.id];
          return h('a.plain-row', { href: `#/drill/${d.id}` }, h('span.grow', { text: d.title }), st ? h('span.small.muted', { text: pct(st.correct / st.attempts) }) : null);
        }))));
  }
}
