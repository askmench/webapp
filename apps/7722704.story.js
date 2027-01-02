// App 7722704 on mench.com: a story, what several articles tell of one thing, side by side. What Mench is, in full: https://mench.com/about
'use strict';
/* A story is an intent that references @ArticlesSideBySide (the entity Story) and leads to ideas taken from articles (7722704.snap.js):

     B.C. lets towns leave its Airbnb rules sooner
     @ArticlesSideBySide
     #KelownaGoesFirst
     #ATownQualifiesWith

   Each idea is there once, with every article that says it behind it: on a line of its own, or in the reply of whoever found it in another article. So who says
   a thing and who leaves it out shows by itself, by counting. Nothing here says who is right, or whom to believe.

     mark    the entity Story, by its number: what an intent that is one references
     of      the table under such an intent: its ideas, the outlets of their articles, and which of them says which
     tells   once an article is on Mench: the others that share names with it and are of about the same day, and the stories they stand in
     make    a story of them, or one more article in a story of theirs

   An article is a page inside a website (apps/7722709.js), an outlet the website it stands under, and its day the value of that link. */
const mench = require('../interactions');
const together = require('../together'), standard = require('./7880038'), { LEADS } = require('../listorder'), { inert, oneLine } = require('./7663199');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const SAID = require('../named')({ by: 'SaidBy' });            // what the link to who says an idea says (7722704.snap.js)

const { MENTION, INCLUDE, NEXT, REPLY } = require('../ids'), N = Number, BORN = 'ArticlesSideBySide';
const MOST = require('../numbers')({ ideas: 'IdeasOfAStory', days: 'DaysBetweenArticlesOfAStory', names: 'NamesTwoArticlesShare', share: ['PercentOfNamesTwoArticlesShare', 0.01], offered: 'ArticlesOfferedAsOneStory', title: 'CharactersInTheTitleOfAKeptPage' });
const READ = 300, INSIDE = "~ '^https?://[^/[:space:]]+/[^[:space:]]'", FRONT = "~ '^https?://[^/[:space:]]+/?([[:space:]]|$)'";      // READ: how many intents of one entity are looked through; a page inside a website, and a website by its front page

/* How much two articles are about the same: the share of the names of the one with fewer that the other has too, where there are so many they share at all */
const alike = (a, b) => { const both = a.filter(x => b.includes(x)).length; return both < MOST.names ? 0 : both / Math.min(a.length, b.length); };

/* q, pool, pub, ids(...births), bodies(rows, me): as 7722704.snap.js has them; readersOf, versionOf, sealed: its own; site: the name of a website by its address */
module.exports = ({ q, pool, pub, ids, bodies, readersOf, versionOf, sealed, moved = () => {} }) => {
  const { Say } = pub, first = words => String(words || '').split('\n').find(l => l.trim()) || '', limits = words => String(words || '').split('\n').filter(l => /^\s*[:;.,][@#]\d+\s*$/.test(l)).map(l => l.trim()).sort().join(' ');

  // The articles that say each of these ideas, as this member may read it: Map(idea → [page]), and each page once: Map(page → { id, handle, title, site: { key, handle, name, cover }, day })
  async function articles(ideas, me) {
    const [list] = await ids('WebPages'), says = new Map(ideas.map(i => [N(i), new Set()])), pages = new Map(); if (!list || !ideas.length) return { says, pages };
    const rows = await q(`SELECT x.idea, a.id, a.hashtag, a.body, a.entity_creator AS creator, u.id AS page, u.handle, coalesce(nullif(u.name, ''), u.handle) AS title, split_part(u.bio, E'\\n', 1) AS at FROM (
        SELECT i AS idea, i AS at FROM unnest($1::bigint[]) AS i UNION SELECT r.intent_out, r.intent_in FROM mench.active_links r WHERE r.intent_out = ANY($1::bigint[]) AND r.entity_type = ${REPLY} AND r.intent_in IS NOT NULL) x
      JOIN mench.active_intents a ON a.id = x.at AND a.body IS NOT NULL JOIN mench.active_links m ON m.intent_in = a.id AND m.entity_type = ${MENTION} AND m.entity_in IS NOT NULL AND m.entity_out IS NULL AND m.intent_out IS NULL
      JOIN mench.active_entities u ON u.id = m.entity_in AND u.bio ${INSIDE} WHERE EXISTS (SELECT 1 FROM mench.active_links w WHERE w.entity_in = $2 AND w.entity_out = u.id AND w.entity_type = ${INCLUDE} AND w.intent_in IS NULL AND w.intent_out IS NULL) ORDER BY m.id LIMIT 4000`, [ideas.map(N), list]);
    const open = await bodies([...new Map(rows.map(r => [String(r.id), r])).values()], me), may = r => open.get(String(r.id)) ?? open.get(N(r.id));
    for (const r of rows) if (may(r)) { says.get(N(r.idea)).add(N(r.page)); if (!pages.has(N(r.page))) pages.set(N(r.page), { id: N(r.page), handle: r.handle, title: r.title, at: r.at, day: '' }); }
    for (const h of pages.size ? await q(`SELECT DISTINCT ON (h.entity_out) h.entity_out AS page, h.value, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.active_links h JOIN mench.active_entities u ON u.id = h.entity_in AND u.bio ${FRONT}
        WHERE h.entity_out = ANY($1::bigint[]) AND h.entity_type = ${INCLUDE} AND h.intent_in IS NULL AND h.intent_out IS NULL ORDER BY h.entity_out, h.id`, [[...pages.keys()]]) : []) Object.assign(pages.get(N(h.page)), { day: /^\d{4}-\d{2}-\d{2}/.test(h.value || '') ? h.value.slice(0, 10) : '', site: { key: 's' + h.id, handle: h.handle, name: h.name, cover: h.cover } });
    for (const p of pages.values()) if (!p.site) { let host = p.title; try { host = new URL(p.at).hostname.replace(/^www\./, ''); } catch (e) { /* as it is titled */ } p.site = { key: host, handle: '', name: host, cover: '' }; }
    return { says, pages };
  }

  /* ---------- the table under a story ---------- */
  const mark = async () => (await ids(BORN))[0];
  // { mark: what the entity Story is referenced by today, articles, outlets: [{ handle, name, cover, articles: [{ handle, title, day }] }], rows: [{ hashtag, title, kind, by, who, at: [places in outlets] }] }
  // `by`: who says it, as words; `who`: { handle, name } where they are an entity, and `by` is then what they are
  async function of(me, id) {
    const story = await mark(), [m] = await mench.entities(q, { id: story }, 'handle'), whoOf = words => String(words).split('\n').map(l => /^@(\d+) (@\d+(?: .*)?)$/.exec(l.trim())).find(x => x && SAID.of(x[2]) === 'by');
    const rows = await q(`SELECT p.id, p.hashtag, p.body, p.entity_creator AS creator FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_out AND p.body IS NOT NULL WHERE l.intent_in = $1 AND l.entity_type = ${NEXT} AND l.entity_in IS NULL AND l.entity_out IS NULL ORDER BY ${LEADS('l')} LIMIT $2`, [id, MOST.ideas]);
    const open = await bodies(rows, me), read = rows.map(p => ({ p, words: open.get(String(p.id)) ?? open.get(N(p.id)) })).filter(x => x.words), speak = [...new Set(read.map(x => whoOf(x.words)).filter(Boolean).map(x => N(x[1])))], [{ says, pages }, kinds, names, who] = await Promise.all([articles(read.map(x => N(x.p.id)), me), standard.kindsOf(q), pub.lookup(q, read.map(x => first(x.words)), []),
      speak.length ? mench.entities(q, { id: speak }, `id, handle, coalesce(nullif(name, ''), handle) AS name`).then(rows => new Map(rows.map(u => [N(u.id), { handle: u.handle, name: u.name }]))) : new Map()]);
    const outlets = new Map(); for (const p of pages.values()) { if (!outlets.has(p.site.key)) outlets.set(p.site.key, { ...p.site, articles: [], n: 0 }); outlets.get(p.site.key).articles.push({ handle: p.handle, title: p.title, day: p.day }); }
    const lines = read.map(({ p, words }) => { const has = new Set([...says.get(N(p.id))].map(x => pages.get(x).site.key)), at = String(words).split('\n').map(l => l.trim()), k = kinds.find(x => at.includes('@' + x.id)), by = whoOf(words), said = by ? by[2] : at.find(l => SAID.of(l) === 'by'); for (const s of has) outlets.get(s).n++;
      return { hashtag: p.hashtag, title: pub.named(first(words), names).trim(), kind: k ? k.name : '', by: SAID.rest(said), who: by && who.get(N(by[1])), has }; });
    const cols = [...outlets.values()].sort((a, b) => b.n - a.n);      // who says most of it first
    return { mark: m ? m.handle : '', articles: pages.size, outlets: cols.map(({ key, n, ...s }) => s), rows: lines.map(({ has, ...r }) => ({ ...r, at: cols.map((s, i) => (has.has(s.key) ? i : -1)).filter(i => i >= 0) })).sort((a, b) => b.at.length - a.at.length) };
  }

  /* ---------- which others tell of the same ---------- */
  // the ideas taken from these pages: [{ id, hashtag, body, words, creator, page }], as this member may read them. One that is a reply says what the idea it answers says: that one stands for it
  async function ideasOf(pages, me) {
    const rows = await q(`SELECT DISTINCT ON (p.id, x.page) p.id, p.hashtag, p.body, p.entity_creator AS creator, x.page, (SELECT r.intent_out FROM mench.active_links r WHERE r.intent_in = p.id AND r.entity_type = ${REPLY} AND r.intent_out IS NOT NULL ORDER BY r.id LIMIT 1) AS answers
        FROM unnest($1::bigint[]) AS x(page) CROSS JOIN LATERAL (SELECT m.intent_in FROM mench.active_links m WHERE m.entity_in = x.page AND m.entity_type = ${MENTION} AND m.intent_in IS NOT NULL ORDER BY m.intent_in DESC LIMIT ${READ}) m JOIN mench.active_intents p ON p.id = m.intent_in AND p.body IS NOT NULL`, [pages.map(N)]);
    const open = await bodies([...new Map(rows.map(r => [String(r.id), r])).values()], me); return rows.map(r => ({ ...r, id: N(r.id), page: N(r.page), answers: N(r.answers) || 0, words: open.get(String(r.id)) ?? open.get(N(r.id)) })).filter(r => r.words);
  }
  /* page: the article that was just put; names: what its ideas are about, by their numbers; day: its own. Back comes null where nothing tells of the same, else
     { articles: [{ handle, title, site, day }], stories: [{ hashtag, title, mine }], title: what a story of them might be called } */
  async function tells(me, { page, names, day }) {
    const [mark, list] = await ids(BORN, 'WebPages'), own = [...new Set(names.map(N))].filter(x => x && x !== N(page)).slice(0, 24); if (!mark || !list || !day || own.length < MOST.names) return null;
    const near = (await q(`SELECT m.entity_in AS page, array_agg(DISTINCT n.name) AS shared FROM (SELECT e.name, l.intent_in FROM unnest($1::bigint[]) AS e(name) CROSS JOIN LATERAL (SELECT k.intent_in FROM mench.active_links k WHERE k.entity_in = e.name AND k.entity_type = ${MENTION} AND k.intent_in IS NOT NULL ORDER BY k.intent_in DESC LIMIT ${READ}) l) n
        JOIN mench.active_links m ON m.intent_in = n.intent_in AND m.entity_type = ${MENTION} AND m.entity_in IS NOT NULL AND m.entity_in <> $2 JOIN mench.active_entities u ON u.id = m.entity_in AND u.bio ${INSIDE}
        JOIN mench.active_links h ON h.entity_out = m.entity_in AND h.entity_type = ${INCLUDE} AND h.intent_in IS NULL AND h.intent_out IS NULL AND h.value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' AND abs(h.value::date - $3::date) <= $4
       GROUP BY 1 HAVING count(DISTINCT n.name) >= $5 ORDER BY count(DISTINCT n.name) DESC LIMIT ${2 * MOST.offered}`, [own, page, day, MOST.days, MOST.names])).map(r => N(r.page)); if (!near.length) return null;
    const theirs = await ideasOf(near, me), skip = new Set([list, ...(await standard.kindsOf(q)).map(k => N(k.id))]), of$ = theirs.length ? await mench.links(q, { with: { u: 'entity_in' }, intent_in: theirs.map(x => x.id), entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: `(coalesce(l.value, '') = '' OR ${SAID.at('l.value', 'by')}) AND coalesce(u.bio, '') !${INSIDE}` }, 'DISTINCT l.intent_in AS idea, l.entity_in AS name') : [];
    const about = new Map(); for (const x of theirs) for (const n of of$) if (N(n.idea) === x.id && !skip.has(N(n.name))) about.set(x.page, [...new Set([...(about.get(x.page) || []), N(n.name)])]);
    const with$ = near.filter(p => about.has(p) && alike(own, about.get(p)) >= MOST.share).slice(0, MOST.offered); if (!with$.length) return null;
    const { pages } = await articles([...new Set(theirs.filter(x => with$.includes(x.page)).map(x => x.id))], me), told = [...new Set(theirs.filter(x => with$.includes(x.page)).map(x => x.answers || x.id))];
    const stories = await q(`SELECT DISTINCT s.id, s.hashtag, s.body, s.entity_creator AS creator FROM mench.active_links n JOIN mench.active_links k ON k.intent_in = n.intent_in AND k.entity_in = $2 AND k.entity_type = ${MENTION} JOIN mench.active_intents s ON s.id = n.intent_in AND s.body IS NOT NULL WHERE n.intent_out = ANY($1::bigint[]) AND n.entity_type = ${NEXT} ORDER BY s.id DESC LIMIT ${MOST.offered}`, [told, mark]), open = await bodies(stories, me);
    const seen = stories.filter(s => open.get(String(s.id)) ?? open.get(N(s.id))), names$ = await pub.lookup(q, [...seen.map(s => first(s.body)), ...theirs.map(x => first(x.words))], []), both = theirs.find(x => x.answers === 0 && x.page === with$[0]);
    return { articles: with$.map(p => pages.get(p)).filter(Boolean).map(p => ({ handle: p.handle, title: p.title, site: p.site.name, day: p.day })), stories: seen.map(s => ({ hashtag: s.hashtag, title: pub.named(first(s.body), names$).trim().slice(0, 200), mine: N(s.creator) === N(me.id) || undefined })), title: both ? pub.named(first(both.words), names$).trim().slice(0, 120).replace(/[.]$/, '') : '' };
  }

  /* ---------- a story of them ---------- */
  // { pages: [handles], at: a story of theirs that takes them, or title: what a new one is called, who }
  async function make(site, me, b) {
    const { limits: lines } = await readersOf(me, b.who), title = oneLine(b.title, MOST.title), [mark] = await ids(BORN), handles = (Array.isArray(b.pages) ? b.pages : []).map(h => String(h || '').replace(/^@/, '').toLowerCase()).slice(0, 20), at = String(b.at || '').replace(/^#/, '').toLowerCase();
    const pages = handles.length ? (await q(`SELECT id FROM mench.active_entities WHERE lower(handle) = ANY($1::text[]) AND bio ${INSIDE}`, [handles])).map(u => N(u.id)) : []; if (!mark || !pages.length) throw new Say(Sx('SayPutTheArticleOnMenchFirst1uwk', "Put the article on {Mench} first"));
    const [had] = at ? await mench.intents(q, { named: at, entity_creator: me.id, body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator, version') : [], text = had && (await bodies([had], me)).get(String(had.id)); if (at && !text) throw new Say(Sx('SayOnlyWhoeverWroteAStoryAddsAnArticleToIt', "Only whoever wrote a story adds an article to it"));
    if (!at && title.length < 3) throw new Say(Sx('SaySayWhatTheStoryIs', "Say what the story is"));
    // what everybody who reads the story may read: open, or limited to the same readers. What more of the articles say comes first
    const mine = lines.join(' '), kept = at ? limits(text) : mine, all = await ideasOf(pages, me), roots = [...new Set(all.map(x => x.answers).filter(x => x && !all.some(o => o.id === x)))], more = roots.length ? await mench.intents(q, { id: roots, body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator') : [], open = await bodies(more, me);
    const fits = words => !!words && (!limits(words) || limits(words) === kept), ideas = [...new Set(all.map(x => (x.answers ? (all.find(o => o.id === x.answers) || more.find(o => N(o.id) === x.answers) || {}).id : x.id)).filter(Boolean).map(N))].filter(id => { const x = all.find(o => o.id === id), m = more.find(o => N(o.id) === id); return fits(x ? x.words : m && (open.get(String(m.id)) ?? open.get(N(m.id)))); });
    if (!ideas.length) throw new Say(Sx('SayKeepAnIdeaFirst', "Keep an idea first")); const { says } = await articles(ideas, me), order = ideas.sort((a, b) => says.get(b).size - says.get(a).size || a - b).slice(0, MOST.ideas), rec = { me: me.id, at: Date.now(), intents: [], entities: [], links: [], edits: [] };
    const out = await together(pool, async run => {
      rec.intents = []; rec.edits = []; const write = (words, edit) => pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: words, ...(edit ? { edit } : {}) });
      if (text) { const fresh = order.filter(id => !new RegExp('#' + id + '(?![0-9])').test(text)); if (fresh.length) { await write([text.replace(/\s+$/, ''), ...fresh.map(id => '#' + id)].join('\n'), N(had.id)); rec.edits.push([N(had.id), N(had.version), await versionOf(run, had.id)]); } return had.hashtag; }
      const r = await write([inert(title), ...lines, '@' + mark, ...order.map(id => '#' + id)].join('\n')); if (lines.length && !r.limited) throw new Error('A story was not limited to its readers'); rec.intents.push(N(r.id)); return r.hashtag;
    });
    moved(); return { ok: true, at: out, undo: await sealed(rec) };
  }
  return { mark, of, tells, make };
};
Object.assign(module.exports, { BORN, alike, MOST });
