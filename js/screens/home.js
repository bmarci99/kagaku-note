// Tonight: hero card for the daily session, subject chips + a carousel of pages to read, one Mortis card.
import { h, md, esc, icon, greeting } from '../ui.js';
import { recommendedTopic, topicMastery, MASTERED } from '../progress.js';
import { quip } from '../mortis.js';

export const subjImg = (id) => `img/${id}.png`;

function pagesToRead(content, store, subj) {
  const unread = (t) => !store.state.topics[t.id]?.lessonRead || topicMastery(t.id) < MASTERED;
  if (subj) return (content.topicsBySubject[subj] || []).filter(unread).slice(0, 8);
  const out = [];
  const rec = recommendedTopic();
  if (rec) out.push(rec);
  for (const s of content.subjects) {
    if (s.id === rec?.subject) continue;
    const t = (content.topicsBySubject[s.id] || []).find(unread);
    if (t) out.push(t);
  }
  return out;
}

export function topicCard(t, content) {
  const s = content.subject(t.subject);
  const m = topicMastery(t.id);
  return h('a.tcard', { href: `#/topic/${t.id}`, dataset: { s: t.subject } },
    h('div.tcard-art', h('img', { src: subjImg(t.subject), alt: '', loading: 'lazy' })),
    h('div.tcard-body',
      h('div.tcard-title', { html: md(t.title) }),
      h('div.tcard-meta', { text: `${s?.title || ''}${m > 0 ? ` · ${Math.round(m * 100)} %` : ''}` })));
}

export function render(root, ctx) {
  const { content, store } = ctx;
  const today = store.today();
  const goal = store.settings.dailyGoal;
  const streak = store.streak();
  const cc = store.cardCounts();
  const rec = recommendedTopic();
  const done = Math.min(1, today.xp / goal);

  const title = cc.due ? `${cc.due} review${cc.due > 1 ? 's' : ''} are waiting` : 'A new page awaits';

  // chips + carousel
  let current = '';
  const rail = h('div.rail');
  const chips = h('div.chips', [{ id: '', title: 'All' }, ...content.subjects].map((s) => {
    const c = h('button.chip-tab', { type: 'button', text: s.short || s.title.replace('Molecular ', 'Mol. ').replace(' Technology', '').replace(' Science', ''), 'aria-selected': String(s.id === current) });
    c.addEventListener('click', () => { current = s.id; chips.querySelectorAll('.chip-tab').forEach((x) => x.setAttribute('aria-selected', String(x === c))); fill(); });
    return c;
  }));
  const fill = () => { rail.replaceChildren(...pagesToRead(content, store, current).map((t) => topicCard(t, content))); rail.scrollLeft = 0; };
  fill();

  root.append(
    h('header.home-top',
      h('div.grow', h('div.hello-sub', { text: new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) }), h('h1.title-gothic', { text: greeting() })),
      h('a.avatar', { href: '#/stats', 'aria-label': 'Statistics', html: `<img src="img/mortis.png" alt="">` })),

    h('a.hero', { href: '#/session/daily', dataset: { s: rec?.subject || 'foren' } },
      h('div.hero-text',
        h('div.hero-k', { text: 'Tonight’s page' }),
        h('div.hero-title', { text: title }),
        h('div.hero-meta', { text: `${today.xp} / ${goal} XP${streak.current ? ` · ${streak.current}-night streak` : ''}` }),
        h('div.thin-bar', h('i', { style: `width:${(done * 100).toFixed(1)}%` })),
        h('span.pill-btn', { html: `${icon('play', { size: 14, fill: true })} Begin` })),
      h('img.hero-art', { src: subjImg(rec?.subject || 'chem'), alt: '' })),

    h('section.block',
      h('div.block-head', h('h2', { text: 'Pages to read' }), h('a', { href: '#/notebook', text: 'See all' })),
      chips, rail),

    h('a.promo', { href: '#/mentor' },
      h('div.promo-text',
        h('div.promo-title', { text: 'Ask Mortis' }),
        h('p', { text: store.settings.mentorVoice !== false ? quip('home') : 'An AI tutor that explains, then quizzes you.' }),
        h('span.pill-btn', { text: 'Ask' })),
      h('img.promo-art', { src: 'img/mortis.png', alt: '' })),
  );
  void esc;
}
