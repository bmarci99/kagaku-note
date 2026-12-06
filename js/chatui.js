// Shared chat view for the mentor and interrogations.
// chatView({title, sub, back, avatar, placeholder}) → {el, log, add(role, html, cls), typing(on), setHints([...]), onSend(fn), lock(on)}
import { h, md, icon, answerInput } from './ui.js';

export function chatView({ title, sub = '', back, avatar = '', placeholder = 'Write…' }) {
  const log = h('div.chat-log', { role: 'log', 'aria-live': 'polite' });
  const hints = h('div.chat-hints');
  const input = answerInput({ multiline: true, placeholder, label: 'Message' });
  const send = h('button.icon-btn.chat-send', { type: 'button', 'aria-label': 'Send', html: icon('send', { size: 20 }) });
  const bar = h('div.chat-bar', input, send);
  const el = h('div.chat',
    h('header.chat-head', h('button.icon-btn', { 'aria-label': 'Back', html: icon('back'), onclick: back }), avatar ? h('div.chat-av', { html: avatar }) : null,
      h('div.grow', h('div.chat-title', { text: title }), sub ? h('div.small.muted', { html: md(sub) }) : null)),
    log, h('div.chat-foot', hints, bar));
  let handler = () => {}, locked = false, typingEl = null;
  const fire = () => { const v = input.value.trim(); if (!v || locked) return; input.value = ''; input.dispatchEvent(new Event('input')); handler(v); };
  send.onclick = fire;
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); fire(); } });
  const scroll = () => requestAnimationFrame(() => log.lastElementChild?.scrollIntoView({ block: 'end', behavior: 'smooth' }));
  return {
    el, log, input,
    add(role, html, cls = '') { const m = h('div.msg', { class: `${role} ${cls}`, html }); log.append(m); scroll(); return m; },
    typing(on) { typingEl?.remove(); typingEl = on ? h('div.msg.them.typing', { html: '<i></i><i></i><i></i>' }) : null; if (typingEl) { log.append(typingEl); scroll(); } },
    setHints(list) { hints.replaceChildren(...(list || []).map((t) => h('button.chip', { type: 'button', html: md(t), onclick: () => { if (!locked) handler(t); } }))); },
    onSend(fn) { handler = fn; },
    lock(on) { locked = on; send.disabled = on; bar.classList.toggle('busy', on); },
  };
}
