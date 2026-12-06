// Session runner: one item at a time, instant feedback, SRS grading, re-queue of wrong items, summary.
// Routes: #/practice/<topic>?m=20|all|mistakes|endless · #/drill/<id>?n= · #/session/<daily|mix|weak|mistakes|subject>
import { buildSource } from '../sources.js';
import { mountExercise, checkExercise, promptText, expectedText, givenText, TYPE_LABEL } from '../exercises/index.js';
import { XP } from '../store.js';
import { h, md, esc, icon, t, bar, ring, toast, xpBurst, haptic, levelBadge, reducedMotion, confirmSheet, stripMd } from '../ui.js';
import { quip, MORTIS_SVG } from '../mortis.js';

const SOURCE_LABEL = { due: 'Review', new: 'New term', weak: 'Weak spot', mistake: 'Mistake', drill: 'Drill', endless: null, mix: null };

export async function render(root, ctx) {
  const { content, store, nav } = ctx;
  root.innerHTML = `<div class="sess"><div class="sess-top"><button class="icon-btn sess-close" aria-label="Close">${icon('close')}</button>${bar(0)}</div><div class="empty"><p>Turning the pages …</p></div></div>`;
  root.querySelector('.sess-close').onclick = () => ctx.back();
  let src;
  try { src = await buildSource(ctx); } catch (e) { console.error(e); src = { title: 'Practice', items: [], empty: `Could not load: ${e.message}` }; }
  if (!ctx.token()) return;
  return run(root, ctx, src);
}

/** Run a session from a source object (see sources.js). Exported so other screens can embed it. */
export function run(root, ctx, src) {
  const { store, nav } = ctx;
  const backTo = () => (src.back ? nav(src.back) : ctx.back());
  const queue = [...(src.items || [])];
  let pos = 0;                 // index of the current item in queue
  let answered = 0, firstCorrect = 0, firstSeen = 0, xpTotal = 0, streak = 0, bestStreak = 0;
  const mistakes = [];         // {item, given, expected, prompt}
  const requeued = new Map();  // item → times re-queued
  const seenOnce = new Set();  // items answered at least once
  let ctl = null, startedAt = 0, current = null, fb = null, fbKey = null, done = false, loadingMore = false;
  const t0 = Date.now();
  let cleanupNext = null;   // cleanup of a restarted run ("Fehler nochmal üben")

  // ---------- chrome
  const closeBtn = h('button.icon-btn.sess-close', { 'aria-label': 'Close', html: icon('close') });
  const pbarWrap = h('div', { style: { flex: 1 }, html: bar(0) });
  const streakEl = h('div.sess-streak.zero', { html: `${icon('flame', { size: 18, fill: true })}<span>0</span>`, title: 'Streak' });
  const countEl = h('div.sess-count');
  const top = h('div.sess-top', closeBtn, pbarWrap, streakEl, countEl);
  const titleEl = h('div.sess-title');
  const body = h('div.sess-body');
  const foot = h('div.sess-foot');
  const wrap = h('div.sess', top, titleEl, body);
  root.replaceChildren(wrap);
  document.body.appendChild(foot); // outside .screen: its enter-animation transform would break position:fixed

  closeBtn.onclick = async () => {
    if (done) return backTo();
    if (answered === 0) return backTo();
    if (src.endless) return finish();
    const left = queue.length - pos;
    const ok = await confirmSheet({ title: 'Close the notebook?', text: `${left} items left. Everything so far is saved.`, ok: 'Close', cancel: 'Keep going' });
    if (ok) finish();
  };

  if (!queue.length) {
    titleEl.textContent = src.title || '';
    body.replaceChildren(h('div.empty', { html: `${icon('sparkles', { size: 36 })}<p>${md(src.empty || 'Nothing to practise.')}</p>` }, h('button.btn.btn-secondary', { text: 'Back', onclick: backTo })));
    return cleanup;
  }

  function progress() {
    if (src.endless) { pbarWrap.innerHTML = bar(((answered % 10) || (answered ? 10 : 0)) / 10, {}); countEl.innerHTML = `${icon('infinity', { size: 16 })} ${answered}`; }
    else { const total = queue.length; pbarWrap.innerHTML = bar(pos / total); countEl.textContent = `${Math.min(pos + 1, total)}/${total}`; }
    streakEl.classList.toggle('zero', streak === 0);
    streakEl.querySelector('span').textContent = streak;
    streakEl.hidden = !(src.streak || src.endless) && streak < 3;
  }

  function setTitle(item) {
    const ex = item.exercise;
    const parts = [];
    const tm = item.topicId ? ctx.content.topicMeta(item.topicId) : null;
    parts.push(`<span>${esc(src.title || '')}</span>`);
    const lab = SOURCE_LABEL[item.source];
    if (lab && item.source !== src.kind) parts.push(`<span class="badge ${item.source === 'due' ? '' : item.source === 'new' ? 'good' : 'warn'}">${esc(lab)}</span>`);
    if (tm && tm.title !== src.title) parts.push(`<span class="badge">${esc(tm.title.length > 28 ? tm.title.slice(0, 26) + '…' : tm.title)}</span>`);
    if (tm?.level) parts.push(levelBadge(tm.level));
    titleEl.innerHTML = parts.join('');
  }

  // ---------- item display
  async function next() {
    hideFeedback();
    if (src.endless && src.more && queue.length - pos < 3 && !loadingMore) {
      loadingMore = true;
      try { const more = await src.more(); queue.push(...more); } catch (e) { console.error(e); }
      loadingMore = false;
    }
    if (pos >= queue.length) return finish();
    current = queue[pos];
    if (window.__kn) window.__kn.sessionItem = current; // debug / smoke tests
    progress();
    setTitle(current);
    showExercise(current);
  }

  function showExercise(item) {
    const ex = item.exercise;
    try { ctl?.destroy?.(); } catch { /* ignore */ }
    try {
      ctl = mountExercise(ex, { submit: () => submit(false), changed: updateFoot });
    } catch (e) {
      console.error(e);
      pos++; return next();
    }
    const kind = h('div.ex-kind', { html: `${esc(TYPE_LABEL[ex.type] || '')}${ex.d ? ` · ${'●'.repeat(ex.d)}${'○'.repeat(Math.max(0, 3 - ex.d))}` : ''}` });
    const card = h('div.sess-card', kind, ctl.el);
    body.replaceChildren(card);
    startedAt = Date.now();
    const checkBtn = h('button.btn.btn-primary.btn-lg', { text: t('check'), onclick: () => submit(false) });
    const skip = h('button.btn.btn-ghost', { text: t('dontKnow'), onclick: () => submit(true), style: { flex: 'none', paddingInline: '12px' } });
    foot.replaceChildren(...[skip, ctl.auto ? null : checkBtn].filter(Boolean));
    if (ctl.auto) skip.style.flex = '1';
    if (ex.type === 'flash') skip.remove();
    updateFoot();
    unbindEnter();
    if (!('ontouchstart' in window)) { const mine = ctl; setTimeout(() => { if (ctl === mine && !fb) ctl.focus?.(); }, reducedMotion() ? 0 : 340); }
    window.scrollTo({ top: 0 });
  }

  function updateFoot() {
    const b = foot.querySelector('.btn-primary');
    if (b && ctl) b.disabled = !ctl.canSubmit();
  }

  // ---------- answer
  function submit(dontKnow) {
    if (!ctl || fb || !current) return;
    if (!dontKnow && !ctl.canSubmit()) return;
    const ex = current.exercise;
    const response = ctl.response();
    let res;
    try { res = checkExercise(ex, response); } catch (e) { console.error(e); res = { result: 'wrong', score: 0 }; }
    if (dontKnow) res = { ...res, result: 'wrong', score: 0, dontKnow: true };
    const ms = Date.now() - startedAt;
    ctl.reveal(res);
    haptic(res.result === 'correct' ? 'success' : res.result === 'wrong' ? 'error' : 'light');
    showFeedback(current, res, response, ms);
  }

  function showFeedback(item, res, response, ms) {
    const ex = item.exercise;
    let result = res.result;
    let overridden = false;
    const okIc = { correct: 'check', almost: 'alert', wrong: 'x' };
    const title = ex.type === 'flash' ? ({ again: 'Again soon', hard: 'Hard — shorter interval', good: 'Good', easy: 'Easy' }[response] || '') : result === 'correct' ? t('correct') : result === 'almost' ? t('almost') : t('wrong');
    const head = h('div.fb-head', h('div.fb-ic', { html: icon(okIc[result], { size: 20 }) }), h('div.fb-title', { text: title }), h('div.fb-xp', { text: `+${XP[result]} XP` }));
    const parts = [head];
    if (store.settings.mentorVoice !== false && ex.type !== 'flash' && Math.random() < 0.35) parts.push(h('div.mortis-line', { html: `${MORTIS_SVG}<span>${esc(quip(result))}</span>` }));
    if (res.notice) parts.push(h('div.fb-notice', { html: `${icon('info', { size: 16 })}<span>${md(res.notice)}</span>` }));
    if (result !== 'correct' && ['choice', 'multi', 'text', 'numeric'].includes(ex.type) && ex.type !== 'flash') {
      parts.push(h('div.fb-label', { text: 'Answer' }), h('div.fb-answer', { html: md(expectedText(ex)) }));
    }
    if (ex.steps?.length) parts.push(h('div.fb-label', { text: 'Worked solution' }), h('ol.fb-steps', ex.steps.map((st) => h('li', { html: md(st) }))));
    if (ex.why && ex.type !== 'flash') parts.push(h('div.fb-why', { html: md(ex.why) }));
    if (ex.type === 'flash') parts.push(h('div.fb-why', { html: md(ex.why) }));

    const nextBtn = h('button.btn.btn-primary.btn-lg', { text: t('next') });
    const actions = h('div.fb-actions');
    if (result !== 'correct' && !res.dontKnow && ['text', 'numeric'].includes(ex.type)) {
      const ovr = h('button.btn.btn-secondary.fb-override', {
        html: `${icon('check', { size: 16 })} I was right`,
        onclick: () => {
          overridden = true; result = 'correct';
          fbEl.className = 'fb in correct';
          head.querySelector('.fb-title').textContent = 'Counted as correct';
          head.querySelector('.fb-ic').innerHTML = icon('check', { size: 20 });
          head.querySelector('.fb-xp').textContent = `+${XP.correct} XP`;
          ovr.remove();
        },
      });
      actions.appendChild(ovr);
    }
    actions.appendChild(nextBtn);
    parts.push(actions);

    const fbEl = h('div.fb', { class: result, role: 'dialog', 'aria-label': title }, h('div.fb-inner', parts));
    document.body.appendChild(fbEl);
    fb = fbEl;
    requestAnimationFrame(() => requestAnimationFrame(() => fbEl.classList.add('in')));
    foot.style.visibility = 'hidden';
    body.style.paddingBottom = '60dvh';

    const proceed = () => {
      if (!fb) return;
      record(item, ex, res, response, result, overridden, ms);
      pos++;
      next();
    };
    nextBtn.onclick = proceed;
    setTimeout(() => nextBtn.focus({ preventScroll: true }), 60);
    bindEnter(proceed, 200);
  }

  function record(item, ex, res, response, result, overridden, ms) {
    const first = !seenOnce.has(item);
    seenOnce.add(item);
    const given = res.dontKnow ? "(didn't know)" : givenText(ex, response);
    const expected = stripMd(expectedText(ex));
    const prompt = promptText(ex);
    const id = item.cardId || `${item.kind}:${item.topicId || ''}:${ex.id}`;
    let out = { xp: 0 };
    try {
      out = store.recordAttempt({
        id, card: item.cardId || undefined, topic: item.topicId || undefined, exId: item.kind === 'exercise' ? ex.id : undefined,
        drill: ex.drill || item.drillId || undefined, kind: item.kind, result, score: overridden ? 1 : res.score,
        given, expected, prompt, why: ex.why, ms, grade: overridden ? 3 : res.grade,
      });
    } catch (e) { console.error(e); }
    xpTotal += out.xp || 0;
    xpBurst(out.xp, streakEl);
    answered++;
    if (first) { firstSeen++; if (result === 'correct') firstCorrect++; }
    if (result === 'correct') { streak++; bestStreak = Math.max(bestStreak, streak); streakEl.classList.add('bump'); setTimeout(() => streakEl.classList.remove('bump'), 250); if (streak > 0 && streak % 10 === 0) toast(store.settings.mentorVoice !== false ? quip('streak') : `${streak} in a row!`, { icon: 'flame', type: 'good', ms: 2600 }); }
    else streak = 0;
    if (result !== 'correct' && ex.type !== 'flash') {
      if (first) mistakes.push({ item, given, expected, prompt });
      const n = requeued.get(item) || 0;
      if (n < 2) {
        requeued.set(item, n + 1);
        if (src.endless) queue.splice(Math.min(queue.length, pos + 4), 0, item);
        else queue.push(item);
      }
    }
  }

  function hideFeedback() {
    unbindEnter();
    foot.style.visibility = '';
    body.style.paddingBottom = '';
    if (!fb) return;
    const el = fb; fb = null;
    el.classList.remove('in');
    setTimeout(() => el.remove(), 320);
  }

  function bindEnter(fn, delay = 0) {
    unbindEnter();
    const k = (e) => { if (e.key === 'Enter' && !e.isComposing && !e.repeat) { e.preventDefault(); fn(); } };
    const timer = setTimeout(() => { fbKey = k; document.addEventListener('keydown', k); }, delay);
    fbKey = { timer };
  }
  function unbindEnter() {
    if (!fbKey) return;
    if (typeof fbKey === 'function') document.removeEventListener('keydown', fbKey);
    else clearTimeout(fbKey.timer);
    fbKey = null;
  }

  // ---------- summary
  function finish() {
    if (done) return;
    done = true;
    hideFeedback();
    try { ctl?.destroy?.(); } catch { /* ignore */ }
    const acc = firstSeen ? firstCorrect / firstSeen : 0;
    const ms = Date.now() - t0;
    if (answered) store.finishSession({ topic: src.topicId, score: acc, ms });
    const perfect = firstSeen >= 3 && firstCorrect === firstSeen;
    const headline = perfect ? 'Flawless page' : acc >= 0.8 ? 'Well written' : acc >= 0.5 ? 'A decent page' : 'The ink is still wet';
    const mins = Math.max(1, Math.round(ms / 60000));
    top.querySelector('.pbar')?.remove();
    pbarWrap.innerHTML = bar(1);
    countEl.textContent = '';
    titleEl.innerHTML = '';
    foot.replaceChildren();

    const sum = h('div.summary.sess-card',
      frag(MORTIS_SVG),
      h('div', { html: ring(acc, { size: 132, stroke: 12, label: `${Math.round(acc * 100)}%`, sub: 'first try', color: acc >= 0.8 ? 'var(--good)' : acc >= 0.5 ? 'var(--accent)' : 'var(--warn)' }) }),
      h('h1', { text: headline }),
      store.settings.mentorVoice !== false ? h('p.mortis-quote', { text: `“${quip(perfect ? 'perfect' : 'end')}” — Mortis` }) : null,
      h('p.muted', { text: `${src.title || ''}${src.kicker ? ' · ' + src.kicker : ''}` }),
      h('div.sum-stats',
        h('div.sum-stat', h('b', { text: `+${xpTotal}` }), h('span', { text: 'XP' })),
        h('div.sum-stat', h('b', { text: `${firstCorrect}/${firstSeen}` }), h('span', { text: 'first try' })),
        h('div.sum-stat', h('b', { text: bestStreak ? `${bestStreak}` : `${mins}′` }), h('span', { text: bestStreak ? 'best streak' : 'minutes' }))));

    if (mistakes.length) {
      sum.appendChild(h('div.sec-head', h('h2', { text: `Mistakes (${mistakes.length})` })));
      const list = h('div.list.sum-mistakes');
      for (const m of mistakes.slice(0, 30)) {
        list.appendChild(h('div.mistake',
          h('div.m-prompt', { html: md(m.prompt) }),
          m.given ? h('div.m-given', { text: m.given }) : null,
          h('div.m-exp', { text: `✓ ${m.expected}` })));
      }
      sum.appendChild(list);
    }
    const actions = h('div.sum-actions');
    if (mistakes.length) actions.appendChild(h('button.btn.btn-primary.btn-lg', { html: `${icon('repeat', { size: 18 })} Retry mistakes`, onclick: () => restartWith(mistakes.map((m) => ({ ...m.item, _introShown: true }))) }));
    actions.appendChild(h('button.btn.btn-lg', { class: mistakes.length ? 'btn-secondary' : 'btn-primary', html: `${icon('play', { size: 18 })} ${src.endless ? 'Keep going' : 'Again'}`, onclick: () => ctx.nav(location.hash, null, {}) }));
    actions.appendChild(h('button.btn.btn-ghost', { text: 'Done', onclick: backTo }));
    sum.appendChild(actions);
    body.replaceChildren(sum);
    window.scrollTo({ top: 0 });
    if (perfect && !reducedMotion()) confetti();
  }

  function restartWith(items) {
    cleanup();
    const again = run(root, ctx, { ...src, items, endless: false, more: null, kicker: 'Retrying mistakes' });
    // the router still holds this run's cleanup → forward it to the new run
    cleanupNext = again;
  }

  function cleanup() {
    if (cleanupNext) { const c = cleanupNext; cleanupNext = null; c(); }
    unbindEnter();
    try { ctl?.destroy?.(); } catch { /* ignore */ }
    if (fb) { fb.remove(); fb = null; }
    foot.remove();
  }

  next();
  return cleanup;
}

// ---------- helpers
const frag = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };

function confetti() {
  const c = document.createElement('div');
  c.className = 'confetti';
  const colors = ['#c8102e', '#e8e2d0', '#8a0b1f', '#d4a017'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i');
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${Math.random() * 0.6}s`;
    p.style.animationDuration = `${1.4 + Math.random() * 1.2}s`;
    c.appendChild(p);
  }
  document.body.appendChild(c);
  setTimeout(() => c.remove(), 3200);
}
