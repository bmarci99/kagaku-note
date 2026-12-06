// Statistics: streak, XP, last 30 days, accuracy, mastery per subject.
import { h, pageHeader, bar, pct, num, masteryColor } from '../ui.js';
import { subjectMastery, topicMastery, MASTERED } from '../progress.js';

export function render(root, ctx) {
  const { store, content } = ctx;
  const st = store.streak(), hist = store.history(30), cc = store.cardCounts();
  const tot = hist.reduce((a, d) => ({ ans: a.ans + d.answers, ok: a.ok + d.correct }), { ans: 0, ok: 0 });
  const max = Math.max(1, ...hist.map((d) => d.xp));
  root.append(pageHeader({ title: 'Statistics', back: '#/more' }),
    h('div.stat-grid',
      [['Streak', `${st.current}`], ['Best', `${st.best}`], ['Total XP', num(store.state.xp)], ['30-day accuracy', pct(tot.ans ? tot.ok / tot.ans : 0)], ['Cards', num(cc.total)], ['Due now', num(cc.due)]]
        .map(([k, v]) => h('div.card.stat', h('b', { text: v }), h('span', { text: k })))),
    h('div.sec-head', h('h2', { text: 'Last 30 nights' })),
    h('div.card.spark', hist.map((d) => h('i', { title: `${d.day}: ${d.xp} XP`, style: { height: `${(d.xp / max) * 100}%` }, class: d.goalMet ? 'met' : '' }))),
    h('div.sec-head', h('h2', { text: 'Books' })),
    h('div.list', content.subjects.map((s) => {
      const ts = content.topicsBySubject[s.id] || [];
      const m = subjectMastery(s.id);
      return h('div.drill-row', h('div.grow', h('div.drill-title', { text: `${s.glyph} ${s.title}` }), h('div', { html: bar(m, { color: masteryColor(m) }) }), h('div.small.muted', { text: `${pct(m)} · ${ts.filter((t) => topicMastery(t.id) >= MASTERED).length}/${ts.length} mastered · ${ts.filter((t) => store.state.topics[t.id]?.lessonRead).length} read` })));
    })));
}
