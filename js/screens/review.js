// Mistakes ledger.
import { h, md, esc, icon, pageHeader, empty, confirmSheet } from '../ui.js';

export function render(root, ctx) {
  const { store, content } = ctx;
  const open = store.mistakes();
  root.append(pageHeader({ title: 'Mistakes ledger', sub: 'An entry is struck out after two correct answers in a row.', back: '#/more' }));
  if (!open.length) { root.append(empty('The ledger is clean. Mortis finds this suspicious.', { ic: 'quill' })); return; }
  root.append(h('a.btn.btn-primary.btn-lg', { href: '#/session/mistakes', html: `${icon('repeat', { size: 18 })} Practise ${Math.min(30, open.length)} mistakes` }));
  root.append(h('div.list', open.slice(0, 200).map((m) => {
    const t = m.topic ? content.topicMeta(m.topic) : null;
    const del = h('button.icon-btn', { 'aria-label': 'Strike out', html: icon('close', { size: 18 }), onclick: async (e) => { e.preventDefault(); if (await confirmSheet({ title: 'Strike out this entry?', ok: 'Strike out' })) { store.deleteMistake(m.id); row.remove(); } } });
    const row = h('div.mistake',
      h('div.m-top', h('span.small.muted', { text: t ? t.title : m.drill ? `Drill · ${m.drill}` : '' }), h('span.small.muted', { text: `×${m.count}` }), del),
      h('div.m-prompt', { html: md(m.prompt || '') }),
      m.given ? h('div.m-given', { text: m.given }) : null,
      h('div.m-exp', { html: `✓ ${md(m.expected || '')}` }));
    return row;
  })));
  void esc;
}
