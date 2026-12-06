// Case files list.
import { h, esc, icon, pageHeader, empty } from '../ui.js';

export function render(root, ctx) {
  const { content, store } = ctx;
  root.append(h('section.shero.left', h('img.shero-art', { src: 'img/cases.png', alt: '' }), h('h1.shero-title', { text: 'Unit Nocturne' }), h('p.shero-sub', { text: 'Case files from Velmora. Analyse the evidence, question the suspects, name the culprit.' })));
  if (!content.cases.length) { root.append(empty('No case files yet — the Unit is still writing them up.', { ic: 'case' })); return; }
  root.append(h('div.plain-list', content.cases.map((c, i) => {
    const st = store.caseState(c.id);
    const status = st?.solved ? (st.verdict === 'right' ? 'Solved' : 'Closed') : st ? 'In progress' : '';
    return h('a.plain-row.tall', { href: `#/case/${c.id}` },
      h('span.case-no', { text: String(i + 1).padStart(2, '0') }),
      h('span.grow', h('span.row-title', { text: c.title }), h('span.row-sub', { html: `${'☠'.repeat(c.difficulty)}${status ? ` · <span class="case-st ${st?.solved ? (st.verdict === 'right' ? 'good' : 'bad') : ''}">${esc(status)}</span>` : ''}` })),
      h('span.chev', { html: icon('chevron', { size: 18 }) }));
  })));
}
