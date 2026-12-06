// Ask Mortis: AI tutor. Pick a topic (or free study); Mortis explains and quizzes; wrong answers go to the ledger.
import { h, md, esc, icon, pageHeader, toast } from '../ui.js';
import { ai } from '../ai.js';
import { chatView } from '../chatui.js';
import { MORTIS_SVG } from '../mortis.js';

let session = null; // {topicId, history, msgs:[{role, html, cls}]} — kept while the app is open

export function render(root, ctx) {
  const { content, store, query } = ctx;
  const st = ai.status();
  if (!st.ready) {
    root.append(pageHeader({ title: 'Ask Mortis', back: '#/lab' }), h('div.empty', { html: `${icon('lock', { size: 32 })}<p>The AI tutor is not configured on this build.</p>` }));
    return;
  }
  const topicId = query.t ?? session?.topicId;
  if (topicId === undefined) return picker(root, ctx);
  const topic = topicId ? content.topicMeta(topicId) : null;
  if (!session || session.topicId !== topicId) session = { topicId, history: [], msgs: [] };
  const catalogue = content.topics.map((t) => `${t.id} — ${t.title}`).join('\n');
  const known = (id) => !!content.topicMeta(id);
  const chat = chatView({ title: 'Mortis', sub: topic ? topic.title : 'Free study', avatar: MORTIS_SVG, placeholder: 'Answer, or ask anything…', back: () => { session = null; ctx.nav('mentor', { t: undefined }); } });
  root.append(chat.el);
  for (const m of session.msgs) chat.add(m.role, m.html, m.cls);
  ai.warm();

  async function say(text, { hidden = false } = {}) {
    if (!hidden) { const html = esc(text); chat.add('me', html); session.msgs.push({ role: 'me', html }); }
    chat.lock(true); chat.typing(true); chat.setHints([]);
    try {
      const { data, user, entry } = await ai.mentor({ topic, history: session.history, text, catalogue, knownTopic: known });
      session.history.push(user, entry);
      chat.typing(false);
      if (data.verdict !== 'none') {
        const cls = data.verdict;
        const html = `<b>${{ correct: '✓ Correct', partial: '◐ Partly right', wrong: '✗ Not quite' }[data.verdict]}</b>${data.correction ? ` — ${md(data.correction)}` : ''}`;
        chat.add('verdict', html, cls); session.msgs.push({ role: 'verdict', html, cls });
        const prev = session.history.at(-4)?.parts?.[0]?.text;
        let q = ''; try { q = JSON.parse(prev || '{}').reply || ''; } catch { /* ignore */ }
        store.recordAttempt({ id: `chat:${Date.now()}`, kind: 'chat', topic: data.topic || topicId || undefined, result: data.verdict === 'correct' ? 'correct' : data.verdict === 'partial' ? 'almost' : 'wrong', prompt: q.slice(0, 300) || 'Mortis question', given: text, expected: data.correction, why: data.correction });
      }
      const html = md(data.reply);
      chat.add('them', html); session.msgs.push({ role: 'them', html });
      chat.setHints(data.hints);
    } catch (e) {
      chat.typing(false);
      toast(e.message || 'AI error', { type: 'bad', icon: 'alert', ms: 4000 });
      if (hidden && !session.msgs.length) chat.add('sys', esc(e.message));
    } finally { chat.lock(false); }
  }
  chat.onSend((t) => say(t));
  if (!session.history.length) say('[START]', { hidden: true });
  else chat.setHints(['Give me a harder one', 'Explain that again, simpler']);
}

function picker(root, ctx) {
  const { content, store } = ctx;
  const recent = content.topics.filter((t) => store.state.topics[t.id]?.lastAt).sort((a, b) => store.state.topics[b.id].lastAt - store.state.topics[a.id].lastAt).slice(0, 5);
  const sel = h('select.select', h('option', { value: '', text: 'Choose a topic…' }), content.subjects.map((s) => h('optgroup', { label: s.title }, (content.topicsBySubject[s.id] || []).map((t) => h('option', { value: t.id, text: t.title })))));
  root.append(pageHeader({ title: 'Ask Mortis', sub: 'An AI tutor with a death god’s patience (limited). He explains, then interrogates you. Needs internet; uses the free Gemini quota.', back: '#/lab' }),
    h('div.mortis-card', { html: `${MORTIS_SVG}<div><b>Mortis</b><p>“Choose a Rule. I will find the gaps in your understanding. It is what I do instead of sleeping.”</p></div>` }),
    h('div.card.set-card', sel, h('button.btn.btn-primary.btn-lg', { text: 'Begin the lesson', onclick: () => sel.value && ctx.nav('mentor', { t: sel.value }) }), h('button.btn.btn-secondary', { text: 'Free study — just ask questions', onclick: () => ctx.nav('mentor', { t: '' }) })),
    recent.length ? h('div.sec-head', h('h2', { text: 'Recent topics' })) : null,
    recent.length ? h('div.list', recent.map((t) => h('a.drill-row', { href: `#/mentor?t=${t.id}` }, h('div.grow', { html: md(t.title) }), h('span', { html: icon('chevron', { size: 18 }) })))) : null);
}
