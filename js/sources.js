// Session sources: turn a route into {title, items:[{cardId, kind, source, exercise, topicId?}], endless?, more?, back?, topicId?}
//  #/practice/<topicId>?m=20|all|mistakes|endless|terms
//  #/drill/<drillId>?n=10 · #/drill/subject:<id> (mixed drills of a subject) · #/drill/all
//  #/session/daily · #/session/mix?s=<subject>&lvl=F|B|M · #/session/weak · #/session/mistakes
import { cardId, buildDailySession, itemForCard, topicTerms, termExercise } from './srs.js';
import { generate, generateMixed, drillById, DRILLS } from './drills/index.js';
import { noteTopic } from './progress.js';

const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const exItem = (topicId, e, source = 'topic') => { const id = cardId.exercise(topicId, e.id); return { cardId: id, kind: 'exercise', topicId, source, exercise: { ...e, card: id, topic: topicId } }; };
const drillItem = (ex) => ({ cardId: ex.card, kind: 'drill', drillId: ex.drill, source: 'drill', exercise: ex });

/** Pick n exercises from a topic: unmastered first, easy → hard, a little shuffle within difficulty. */
function pickFromTopic(topic, scores, n) {
  const ex = topic.exercises || [];
  const open = ex.filter((e) => (scores[e.id] ?? -1) < 1);
  const pool = open.length >= Math.min(n, ex.length) ? open : ex;
  const byD = [1, 2, 3].flatMap((d) => shuffle(pool.filter((e) => (e.d || 1) === d)));
  return byD.slice(0, n);
}

export async function buildSource(ctx) {
  const { content, store, params, query, path } = ctx;
  const head = path.split('/')[0];
  const state = store.state;

  if (head === 'practice') {
    const topic = await content.getTopic(params.id);
    const meta = content.topicMeta(params.id);
    if (!topic) return { title: meta?.title || 'Topic', items: [], empty: 'This topic has not been written yet — its page in the notebook is still blank.' };
    noteTopic(topic);
    const scores = state.topics[params.id]?.ex || {};
    const m = query.m || '20';
    const base = { title: topic.title, topicId: topic.id, back: `topic/${topic.id}` };
    if (m === 'terms') return { ...base, kicker: 'Key terms', items: shuffle(topicTerms(topic).map((_, i) => ({ cardId: cardId.term(topic.id, i), kind: 'term', topicId: topic.id, source: 'new', exercise: termExercise(topic, i) }))) };
    if (m === 'mistakes') {
      const ids = new Set(store.mistakes({ topic: topic.id }).map((x) => x.id));
      const items = (topic.exercises || []).filter((e) => ids.has(cardId.exercise(topic.id, e.id))).map((e) => exItem(topic.id, e, 'mistake'));
      return { ...base, kicker: 'Mistakes', items, empty: 'No open mistakes in this topic.' };
    }
    if (m === 'all') return { ...base, items: [1, 2, 3].flatMap((d) => shuffle((topic.exercises || []).filter((e) => (e.d || 1) === d))).map((e) => exItem(topic.id, e)) };
    if (m === 'endless') {
      const drills = DRILLS.filter((d) => d.topics.includes(topic.id)).map((d) => d.id);
      const more = async () => {
        const ex = pickFromTopic(topic, store.state.topics[topic.id]?.ex || {}, 6).map((e) => exItem(topic.id, e));
        const dr = drills.length ? generateMixed(drills, { n: 3, cards: store.state.cards }).map(drillItem) : [];
        return shuffle([...ex, ...dr]);
      };
      return { ...base, endless: true, streak: true, more, items: await more() };
    }
    return { ...base, items: pickFromTopic(topic, scores, Number(m) || 20).map((e) => exItem(topic.id, e)) };
  }

  if (head === 'drill') {
    const id = params.id;
    const n = Number(query.n) || 12;
    const opts = { n, cards: state.cards };
    if (id === 'all' || id.startsWith('subject:')) {
      const s = id.split(':')[1];
      const ids = DRILLS.filter((d) => !s || d.subject === s).map((d) => d.id);
      const subj = s ? content.subject(s) : null;
      const more = async () => generateMixed(ids, { ...opts, n: 8 }).map(drillItem);
      return { title: subj ? `${subj.title} drills` : 'All drills', endless: query.endless === '1', more, items: generateMixed(ids, opts).map(drillItem), back: 'practice' };
    }
    const d = drillById(id);
    if (!d) return { title: 'Drill', items: [], empty: 'Unknown drill.' };
    const more = async () => generate(id, { ...opts, n: 8 }).map(drillItem);
    return { title: d.title, kicker: d.blurb, endless: query.endless === '1', streak: true, more, items: generate(id, opts).map(drillItem), back: 'practice' };
  }

  // #/session/<kind>
  const kind = params.kind;
  if (kind === 'daily') {
    const { items, counts } = await buildDailySession({ content, store });
    // nothing due? top up with a short mix from recently studied topics
    if (items.length < 6) items.push(...(await mixItems(ctx, { n: 10 - items.length, recent: true })));
    return { title: 'Tonight’s page', kind: 'daily', items, kicker: `${counts.due} reviews · ${counts.new} new terms · ${counts.weak} weak spots`, empty: 'Nothing due. Read a lesson first — its key terms and exercises feed your reviews.' };
  }
  if (kind === 'mistakes') {
    const open = store.mistakes().slice(0, 30);
    const items = (await Promise.all(open.map((m) => (m.card ? itemForCard(m.card, { content }) : null)))).filter(Boolean).map((it) => ({ ...it, source: 'mistake' }));
    return { title: 'Mistakes', items, empty: 'No open mistakes. Suspicious.' };
  }
  if (kind === 'weak') {
    const weak = store.weakTopics(4);
    const items = [];
    for (const w of weak) {
      const topic = await content.getTopic(w.id);
      if (topic) items.push(...pickFromTopic(topic, state.topics[w.id]?.ex || {}, 5).map((e) => exItem(w.id, e, 'weak')));
    }
    return { title: 'Weak spots', items: shuffle(items), empty: 'No weak topics yet — practise a few topics first.' };
  }
  if (kind === 'mix') {
    const s = query.s ? content.subject(query.s) : null;
    return { title: s ? `${s.title} mix` : 'Grand mix', kicker: query.lvl ? `Level ${query.lvl}` : 'Interleaved', items: await mixItems(ctx, { n: 20, subject: query.s, level: query.lvl }), empty: 'No written topics match yet.' };
  }
  return { title: 'Practice', items: [], empty: 'Unknown session.' };
}

/** Interleaved exercises across topics (studied ones if recent=true), plus a few drills. */
async function mixItems(ctx, { n = 20, subject, level, recent = false }) {
  const { content, store } = ctx;
  let metas = content.topics.filter((t) => (!subject || t.subject === subject) && (!level || t.level === level));
  if (recent) metas = metas.filter((t) => store.state.topics[t.id]?.lastAt).sort((a, b) => store.state.topics[b.id].lastAt - store.state.topics[a.id].lastAt).slice(0, 6);
  const picked = shuffle(metas).slice(0, 8);
  const items = [];
  for (const m of picked) {
    const topic = await content.getTopic(m.id);
    if (topic) items.push(...pickFromTopic(topic, store.state.topics[m.id]?.ex || {}, Math.ceil(n / Math.max(1, picked.length))).map((e) => exItem(m.id, e, 'mix')));
  }
  const drills = DRILLS.filter((d) => picked.some((m) => d.topics.includes(m.id))).map((d) => d.id);
  if (drills.length) items.push(...generateMixed(drills, { n: Math.ceil(n / 4), cards: store.state.cards }).map(drillItem));
  return shuffle(items).slice(0, n);
}
