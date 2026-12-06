// Loads and indexes learning content (docs/CONTENT_SPEC.md, docs/CASES_SPEC.md).
// dist: content/bundle.json (curriculum + case index; topics lazily from content/topics/<id>.json).
// dev: curriculum.json + cases/index.json; topic and case files fetched lazily.
async function getJSON(fetchFn, url) {
  const res = await fetchFn(url);
  if (!res || !res.ok) throw new Error(`${url}: HTTP ${res ? res.status : '?'}`);
  return res.json();
}

export async function loadContent(opts = {}) {
  const base = opts.base ?? 'content/';
  const fetchFn = opts.fetch || ((u) => globalThis.fetch(u));
  const errors = [];
  let bundle = null;
  try { bundle = await getJSON(fetchFn, base + 'bundle.json'); } catch { bundle = null; }
  if (bundle) return new Content({ ...bundle, mode: 'bundle', base, fetchFn, errors });
  let curriculum = { subjects: [], levels: [], topics: [] }, cases = { cases: [] };
  try { curriculum = await getJSON(fetchFn, base + 'curriculum.json'); } catch (e) { errors.push(String(e.message || e)); }
  try { cases = await getJSON(fetchFn, base + 'cases/index.json'); } catch { /* no cases yet */ }
  return new Content({ curriculum, cases, mode: 'files', base, fetchFn, errors });
}

export class Content {
  constructor({ curriculum, cases, topics = {}, mode, base, fetchFn, errors, version }) {
    Object.assign(this, { mode, base, version: version || null, errors: errors || [] });
    this._fetch = fetchFn;
    this.subjects = curriculum.subjects || [];
    this.levels = curriculum.levels || [];
    this.topics = curriculum.topics || [];
    this.subjectById = new Map(this.subjects.map((s) => [s.id, s]));
    this._topicMeta = new Map(this.topics.map((t, i) => [t.id, { ...t, index: i }]));
    this.topicsBySubject = {};
    for (const t of this.topics) (this.topicsBySubject[t.subject] ||= []).push(t);
    this.cases = cases?.cases || [];
    this._cache = new Map(Object.entries(topics).map(([k, v]) => [`topics/${k}.json`, v]));
    this._pending = new Map();
  }
  topicMeta(id) { return this._topicMeta.get(id) || null; }
  subject(id) { return this.subjectById.get(id) || null; }
  nextTopic(id) {
    const m = this._topicMeta.get(id);
    if (!m) return null;
    return this.topics.slice(m.index + 1).find((t) => t.subject === m.subject) || null;
  }
  /** Units of a subject in curriculum order: [{unit, level, topics}] grouped by level then unit. */
  unitsOf(subject) {
    const out = [];
    for (const t of this.topicsBySubject[subject] || []) {
      let u = out.find((x) => x.unit === t.unit && x.level === t.level);
      if (!u) out.push((u = { unit: t.unit, level: t.level, topics: [] }));
      u.topics.push(t);
    }
    const L = this.levels.map((l) => l.id);
    return out.sort((a, b) => L.indexOf(a.level) - L.indexOf(b.level));
  }
  async getFile(path) {
    if (this._cache.has(path)) return this._cache.get(path);
    if (!this._fetch) return null;
    if (this._pending.has(path)) return this._pending.get(path);
    const p = getJSON(this._fetch, this.base + path)
      .then((d) => { this._cache.set(path, d); return d; })
      .catch((e) => { this.errors.push(String(e.message || e)); return null; })
      .finally(() => this._pending.delete(path));
    this._pending.set(path, p);
    return p;
  }
  hasTopicLoaded(id) { return this._cache.has(`topics/${id}.json`); }
  getTopic(id) { return this.getFile(`topics/${id}.json`); }
  getCase(id) { const c = this.cases.find((x) => x.id === id); return c ? this.getFile(`cases/${c.file || `${id}.json`}`) : Promise.resolve(null); }
  async loadAllTopics() {
    const out = {};
    await Promise.all(this.topics.map(async (t) => { out[t.id] = await this.getTopic(t.id); }));
    return out;
  }
}
