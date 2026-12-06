// One case file: briefing, the 3D crime scene, suspects (scripted interrogation offline, AI online),
// evidence (3D inspector + lab task), case notebook, accusation.
import { h, md, esc, icon, pageHeader, toast, confirmSheet } from '../ui.js';
import { ai } from '../ai.js';
import { MORTIS_SVG } from '../mortis.js';
import { analyseEvidence } from '../case-evidence.js';
import { portraitURL } from '../portraits.js';

export const suspectAvatar = (kase, p, cls = 'suspect-av') => {
  if (p.look) return `<img class="${cls} portrait" src="${portraitURL({ bg: kase.portraitBg || '#221d24', ...p.look })}" alt="">`;
  return `<div class="${cls}">${esc(p.name.split(' ').map((w) => w[0]).join('').slice(0, 2))}</div>`;
};

export async function render(root, ctx) {
  const { content, store, params } = ctx;
  const kase = await content.getCase(params.id);
  if (!ctx.token()) return;
  if (!kase) { root.append(h('div.empty', { text: 'Case file missing.' })); return; }
  const st = () => store.caseState(kase.id) || store.setCaseState(kase.id, {});
  st();
  const draw = () => { root.replaceChildren(...build()); };

  function build() {
    const s = st();
    const done = Object.keys(s.evidence || {}).length;
    const aiOk = ai.status().ready && navigator.onLine !== false;
    const out = [
      pageHeader({ title: kase.title, kicker: `Unit Nocturne · ${'☠'.repeat(kase.difficulty)}`, sub: kase.tagline, back: '#/cases' }),
      h('section.card.brief', h('div.l-tag', { text: 'Briefing — Inspector Aurelian Vale' }), kase.briefing.map((p) => h('p', { html: md(p) })),
        h('div.mortis-line', { html: `${MORTIS_SVG}<span>${esc(kase.mortis)}</span>` })),
    ];
    if (kase.scene3d) {
      const n = kase.scene3d.markers?.length || 0;
      out.push(h('a.scene-cta', { href: `#/case/${kase.id}/scene` },
        h('div.scene-cta-glow'),
        h('div.scene-cta-text',
          h('div.l-tag', { text: kase.scene3d.ar?.flagship ? 'Crime scene · 3D · AR' : 'Crime scene · 3D' }),
          h('div.scene-cta-title', { text: 'Enter the crime scene' }),
          h('div.small.muted', { text: `Walk the room, spray luminol, inspect ${n} marked item${n === 1 ? '' : 's'}${kase.scene3d.ar ? ' — or stand it on your table in AR' : ''}.` })),
        h('span.scene-cta-go', { html: icon('chevron', { size: 22 }) })));
    }
    out.push(
      h('section.card', h('div.l-tag', { text: 'Victim' }), h('p', { html: `<b>${esc(kase.victim.name)}</b> — ${md(kase.victim.about || '')}` }),
        h('div.l-tag', { text: 'At the scene' }), h('ul.l-list', kase.scene.map((x) => h('li', { html: md(x) })))),
      sciCard(),
      h('div.sec-head', h('h2', { text: 'Suspects' }), h('span.small.muted', { text: kase.suspects.some((p) => p.interview) ? 'Tap to interrogate' : aiOk ? 'Tap to interrogate (online)' : 'Interrogation needs the AI' })),
      h('div.suspect-grid', kase.suspects.map((p) => {
        const n = (s.clues || []).filter((c) => c.startsWith(`${p.id}:`)).length;
        const can = p.interview || aiOk;
        return h(can ? 'a.suspect-card' : 'div.suspect-card', { href: can ? `#/case/${kase.id}/${p.id}` : undefined },
          h('div.suspect-pic', { html: suspectAvatar(kase, p, 'suspect-big') }),
          h('div.suspect-name', { text: p.name }), h('div.small.muted', { text: p.role }),
          n ? h('span.badge.suspect-badge', { text: `${n} clue${n > 1 ? 's' : ''}` }) : null);
      })),
      h('div.sec-head', h('h2', { text: 'Evidence' }), h('span.small.muted', { text: `${done}/${kase.evidence.length} analysed` })),
      h('div.list', kase.evidence.map((ev) => {
        const r = s.evidence?.[ev.id];
        const mk = kase.scene3d?.markers?.find((m) => m.evidence === ev.id);
        return h('button.drill-row.ev-row', { type: 'button', onclick: () => analyseEvidence({ store, kase, ev, content, onClose: draw }) },
          h('span.row-ic', { class: r ? (r === 'correct' ? 'good' : 'warn') : '', html: mk ? `<b class="tent-no">${mk.n}</b>` : icon(r ? 'check' : 'flask') }),
          h('div.grow', h('div.drill-title', { html: `${esc(ev.name)}${ev.model ? ' <span class="chip-3d">3D</span>' : ''}${r ? ` <span class="ev-ok">${icon('check', { size: 14 })}</span>` : ''}` }), h('div.small.muted', { html: r ? md(ev.reveals) : md(ev.found) })),
          h('span', { html: icon('chevron', { size: 18 }) }));
      })),
    );
    const clues = (s.clues || []).map((c) => { const [sid, i] = c.split(':'); const p = kase.suspects.find((x) => x.id === sid); return p ? `**${p.name}:** ${p.knows?.[Number(i)] || ''}` : null; }).filter(Boolean);
    if (clues.length) out.push(h('div.sec-head', h('h2', { text: 'Case notebook' })), h('div.card.notebook-card', h('ul.l-list', clues.map((c) => h('li', { html: md(c) })))));
    if (s.solved) {
      out.push(h('section.card.verdict-card', { class: s.verdict === 'right' ? 'good' : 'bad' },
        h('div.verdict-stamp', { text: s.verdict === 'right' ? 'Case closed' : 'Unsolved' }),
        h('h2.title-gothic', { text: s.verdict === 'right' ? 'Case closed.' : 'The wrong name was written.' }),
        h('div.l-tag', { text: 'Vale’s solution' }), kase.solution.map((p) => h('p', { html: md(p) })),
        h('div.mortis-line', { html: `${MORTIS_SVG}<span>${esc(kase.mortisEnd)}</span>` }),
        h('button.btn.btn-ghost', { text: 'Reopen the case (reset)', onclick: async () => { if (await confirmSheet({ title: 'Reset this case?', ok: 'Reset', danger: true })) { store.resetCase(kase.id); draw(); } } })));
    } else {
      out.push(h('button.btn.btn-primary.btn-lg.accuse-btn', { html: `${icon('quill', { size: 18 })} Write the name`, onclick: accuse }));
    }
    return out;
  }

  // The lessons this case trains: read them before (or after) the analysis.
  function sciCard() {
    const ts = (kase.topics || []).map((id) => content.topicMeta(id)).filter(Boolean);
    if (!ts.length) return null;
    return h('section.card', h('div.l-tag', { text: 'Science in this case' }),
      h('p.small.muted', { text: 'The notebook pages behind the evidence. Read them first, or come back after a wrong analysis.' }),
      h('div.learn-links', ts.map((t) => h('a.learn-link', { href: `#/topic/${encodeURIComponent(t.id)}` },
        h('span', { text: t.title }), h('span.small.muted', { text: ` · ${t.level === 'M' ? 'Master' : t.level === 'B' ? 'Bachelor' : 'Foundations'}` })))));
  }

  async function accuse() {
    const { accuseSheet } = await import('../case-accuse.js');
    accuseSheet({ store, kase, onDone: () => { draw(); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); } });
  }

  draw();
}
