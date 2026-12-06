import { h, icon, pageHeader } from '../ui.js';

export function render(root) {
  const row = (href, title) => h('a.plain-row', { href }, h('span.grow', { text: title }), h('span.chev', { html: icon('chevron', { size: 18 }) }));
  root.append(pageHeader({ title: 'More' }),
    h('div.plain-list',
      row('#/review', 'Mistakes ledger'),
      row('#/stats', 'Statistics')),
    h('h2.sec-title', { text: 'Reference' }),
    h('div.plain-list',
      row('#/reference/periodic', 'Periodic table'),
      row('#/reference/codons', 'Genetic code'),
      row('#/reference/constants', 'Constants & conversions')),
    h('div.plain-list', row('#/settings', 'Settings')));
}
