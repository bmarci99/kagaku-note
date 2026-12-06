// Derived progress: mastery per topic / subject, recommendations. Exercise counts come from loaded topics or the
// bundle's `n` field so mastery % is exact without loading every topic.
import { store } from './store.js';

export const MASTERED = 0.8;
const EST = 40;
let content = null;
const counts = new Map();

export function initProgress(c) { content = c; }
export function loadAllTopicsInBackground() {
  if (!content) return;
  let i = 0;
  const next = () => {
    const t = content.topics[i++];
    if (!t) return;
    content.getTopic(t.id).then(noteTopic).finally(() => setTimeout(next, 30));
  };
  next();
}
export function noteTopic(topic) { if (topic?.id) counts.set(topic.id, (topic.exercises || []).length); }
export const exerciseCount = (id) => counts.get(id) ?? content?.topicMeta(id)?.n ?? EST;
export const topicMastery = (id) => store.topicMastery(id, exerciseCount(id));
export function avgMastery(metas) { return metas.length ? metas.reduce((s, t) => s + topicMastery(t.id), 0) / metas.length : 0; }
export const subjectMastery = (s) => avgMastery(content?.topicsBySubject?.[s] || []);
export const overallMastery = () => avgMastery(content?.topics || []);

/** Topic to continue: last touched unfinished topic, else first unmastered topic of the focused subjects. */
export function recommendedTopic() {
  const focus = store.settings.subjects;
  const pool = (content?.topics || []).filter((t) => !focus || focus.includes(t.subject));
  const touched = pool.map((t) => ({ t, at: store.state.topics[t.id]?.lastAt || 0 })).filter((x) => x.at && topicMastery(x.t.id) < MASTERED).sort((a, b) => b.at - a.at);
  if (touched.length) return touched[0].t;
  return pool.find((t) => topicMastery(t.id) < MASTERED) || pool[0] || null;
}
