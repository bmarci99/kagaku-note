// Interrogation of one suspect. Offline: the scripted interview (questions unlock as evidence is analysed —
// "Present: …"). Online: free questions to the AI actor as an extra. Revealed clues go into the case notebook.
import { h, md, esc, toast, haptic } from '../ui.js';
import { ai } from '../ai.js';
import { chatView } from '../chatui.js';
import { suspectAvatar } from './case.js';

export async function render(root, ctx) {
  const { content, store, params } = ctx;
  const kase = await content.getCase(params.id);
  if (!ctx.token()) return;
  const p = kase?.suspects.find((x) => x.id === params.who);
  if (!p) { root.append(h('div.empty', { text: 'No such suspect.' })); return; }
  const st = () => store.caseState(kase.id) || store.setCaseState(kase.id, {});
  const aiOk = ai.status().ready && navigator.onLine !== false;
  const script = p.interview || null;
  const chat = chatView({ title: p.name, sub: `${p.role} · ${kase.title}`, avatar: suspectAvatar(kase, p), placeholder: 'Ask anything (AI)…', back: () => ctx.nav(`case/${kase.id}`) });
  root.append(chat.el);
  const bar = chat.el.querySelector('.chat-bar');
  const hints = chat.el.querySelector('.chat-hints');
  if (script && !aiOk) bar.hidden = true;

  const noteClue = (i) => {
    const clues = new Set(st().clues || []);
    const id = `${p.id}:${i}`;
    if (clues.has(id)) return;
    clues.add(id); store.setCaseState(kase.id, { clues: [...clues] });
    chat.add('sys', `🕯 Noted in the case notebook: ${md(p.knows[i])}`);
    haptic('success');
  };

  /* ---------------- scripted interview (offline) */
  const asked = () => st().asked?.[p.id] || [];
  const evName = (id) => kase.evidence.find((e) => e.id === id)?.name || id;
  function replayScript() {
    for (const i of asked()) {
      const q = script[i];
      chat.add('me', q.needs ? `<span class="present">Presents: ${esc(evName(q.needs))}</span><br>${esc(q.q)}` : esc(q.q));
      chat.add('them', md(q.a));
    }
  }
  function questionList() {
    if (!script) return;
    const done = new Set(asked());
    const have = st().evidence || {};
    const items = script.map((q, i) => ({ q, i })).filter(({ q, i }) => !done.has(i));
    const open = items.filter(({ q }) => !q.needs || have[q.needs]);
    const locked = items.filter(({ q }) => q.needs && !have[q.needs]);
    const list = h('div.q-list',
      open.map(({ q, i }) => h('button.q-item', { type: 'button', class: q.needs ? 'present' : '', onclick: () => askScripted(i) },
        q.needs ? h('span.q-tag', { text: `Present: ${evName(q.needs)}` }) : null, h('span', { html: md(q.q) }))),
      locked.length ? h('div.q-locked.small.muted', { text: `${locked.length} more question${locked.length > 1 ? 's' : ''} unlock when you analyse the right evidence.` }) : null,
      !open.length && !locked.length ? h('div.q-locked.small.muted', { text: aiOk ? 'Nothing left in your notes — ask freely below (AI).' : 'You have asked everything. Back to the evidence.' }) : null);
    hints.replaceChildren(list);
    hints.classList.add('q-mode');
  }
  async function askScripted(i) {
    const q = script[i];
    chat.add('me', q.needs ? `<span class="present">Presents: ${esc(evName(q.needs))}</span><br>${esc(q.q)}` : esc(q.q));
    store.setCaseState(kase.id, { asked: { ...(st().asked || {}), [p.id]: [...asked(), i] } });
    hints.replaceChildren();
    chat.typing(true);
    await new Promise((r) => setTimeout(r, 450 + Math.min(1400, q.a.length * 12)));
    chat.typing(false);
    chat.add('them', md(q.a));
    if (q.clue != null) noteClue(q.clue);
    questionList();
  }

  /* ---------------- AI (online extra) */
  let history = st().chats?.[p.id] || [];
  const showAI = (entry) => {
    if (entry.role === 'user') { if (entry.parts[0].text !== '[START]') chat.add('me', esc(entry.parts[0].text)); return; }
    try { chat.add('them', md(JSON.parse(entry.parts[0].text.replace(/^\s*```(?:json)?|```\s*$/g, '')).reply)); } catch { /* ignore */ }
  };
  const save = () => store.setCaseState(kase.id, { chats: { ...(st().chats || {}), [p.id]: history.slice(-40) } });
  async function askAI(text) {
    if (text !== '[START]') chat.add('me', esc(text));
    chat.lock(true); chat.typing(true);
    try {
      const { data, user, entry } = await ai.interrogate({ kase, suspect: p, history, text });
      history = [...history, user, entry];
      save();
      chat.typing(false);
      chat.add('them', md(data.reply));
      for (const i of data.clues_found) noteClue(i);
    } catch (e) { chat.typing(false); toast(e.message || 'AI error', { type: 'bad', icon: 'alert', ms: 4000 }); }
    finally { chat.lock(false); }
  }

  if (script) {
    const opener = p.opener || script.opener;
    if (!asked().length) chat.add('them', md(opener || `_${p.name} sits down across the table and waits._`));
    replayScript();
    history.forEach(showAI);
    questionList();
    if (aiOk) { ai.warm(); chat.onSend(askAI); }
  } else {
    history.forEach(showAI);
    ai.warm();
    chat.setHints(['Where were you that night?', 'What was your relationship with the victim?', 'Who else had access?']);
    chat.onSend(askAI);
    if (!history.length) askAI('[START]');
  }
}
