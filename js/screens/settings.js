// Settings: theme, goals, level, symbol bar, Mortis, backup/restore, reset.
import { h, pageHeader, segmented, toast, confirmSheet, icon } from '../ui.js';

export function render(root, ctx) {
  const { store } = ctx;
  const s = store.settings;
  const row = (label, control, sub = '') => h('div.set-row', h('div.grow', h('div', { text: label }), sub ? h('div.small.muted', { text: sub }) : null), control);
  const toggle = (key) => { const b = h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(s[key] !== false), onclick: () => { const v = !(store.settings[key] !== false); store.setSetting(key, v); b.setAttribute('aria-checked', String(v)); } }); return b; };
  const fileIn = h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: async () => {
    const f = fileIn.files[0]; if (!f) return;
    try { store.import(await f.text()); toast('Progress restored.', { type: 'good', icon: 'check' }); } catch (e) { toast(`Import failed: ${e.message}`, { type: 'bad' }); }
  } });
  root.append(pageHeader({ title: 'Settings', back: '#/more' }),
    h('div.card.set-card',
      row('Notebook', segmented([{ value: 'dark', label: 'Black' }, { value: 'light', label: 'Parchment' }, { value: 'auto', label: 'Auto' }], s.colorScheme, (v) => store.setSetting('colorScheme', v))),
      row('Daily goal', segmented([50, 100, 150, 250, 400].map((v) => ({ value: v, label: String(v) })), s.dailyGoal, (v) => store.setSetting('dailyGoal', v)), 'XP per day'),
      row('New key terms per day', segmented([0, 4, 8, 15, 25].map((v) => ({ value: v, label: String(v) })), s.newTermsPerDay, (v) => store.setSetting('newTermsPerDay', v))),
      row('Highest level in mixes', segmented([{ value: 'F', label: 'F' }, { value: 'B', label: 'B' }, { value: 'M', label: 'M' }], s.level, (v) => store.setSetting('level', v)), 'Foundations · Bachelor · Master'),
      row('Mortis comments', toggle('mentorVoice')),
      row('Symbol bar', toggle('symbolBar'), '₂ ³⁺ → ⇌ Δ µ above the keyboard')),
    h('div.card.set-card',
      h('button.btn.btn-secondary', { html: `${icon('down', { size: 16 })} Export progress (JSON)`, onclick: () => {
        const a = h('a', { href: URL.createObjectURL(new Blob([store.export()], { type: 'application/json' })), download: `kagaku-note-${new Date().toISOString().slice(0, 10)}.json` });
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } }),
      h('button.btn.btn-secondary', { html: `${icon('repeat', { size: 16 })} Import progress`, onclick: () => fileIn.click() }), fileIn,
      h('button.btn.btn-danger', { text: 'Erase everything', onclick: async () => { if (await confirmSheet({ title: 'Erase all progress?', text: 'This cannot be undone. Export first if unsure.', ok: 'Erase', danger: true })) { store.reset(); toast('The notebook is blank again.'); } } })),
    h('p.small.muted.center', { text: 'Kagaku Note — progress is stored only on this device. iOS may evict web-app data after long disuse: export now and then.' }));
}
