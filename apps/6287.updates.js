// @ts-check
// App 6287 on mench.com: Marketplace (@Marketplace). What each update of the site changed. What Mench is, in full: https://mench.com/about
'use strict';
/* An update is a commit of the code this site runs. Each stands on Mench as an intent from the minute a server runs it (`look`, the work of @JobSiteUpdates), from the first one on. So what changed in an app, when, and by
   which AI model is read like anything else, by people and by AI models:

     its words                                  what the commit says of itself, for whoever uses the site, without the lines Git keeps for itself. No sign in them references anything
     @SiteUpdates 2026-12-31 21:43 b4e6e081     that it is an update, when it was made (UTC), and which commit it is
     @Tasks @ChangedByAnUpdate                  a line for each entity whose files it changed (6287.code.js), the one it changed most first. It brings no context to an AI model that is told of that entity

   It is an intent of the AI model its last lines name, as whatever an AI wrote is, or else of the site. Its lines are written by the site, which nobody else can be: so `of`, what the page of an app lists, takes no other
   for an update. GitHub is asked through the connection of whoever runs Mench that reaches the code, and without one as anybody may ask it: the code is open. Once the newest is written, nothing is asked until a server runs another. */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), code = require('./6287.code'), { TITLE_PLAIN } = require('../publish'), { inert } = /** @type {any} */ (require('./7663199')), { MENTION, INCLUDE } = require('../ids');
const LINE = require('../named')({ changed: 'ChangedByAnUpdate' }, { marks: true }), MOST = require('../numbers')({ once: 'UpdatesWrittenAtOnce', names: 'AppsAnUpdateNames', shown: 'UpdatesShownOfAnApp' });
const N = Number, REPO = code.REPO.replace('https://github.com/', ''), APP = 'SiteUpdates';

/** What a commit says of itself: its title, its words, each paragraph on one line, and who its last lines say wrote it. Pure @param {any} message */
function read(message) {
  const lines = String(message || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, '')), by = (/^Co-Authored-By:\s*([^<\n]+?)\s*</im.exec(lines.join('\n')) || [])[1] || '';
  while (lines.length && (!lines[lines.length - 1] || /^[A-Z][A-Za-z]*(-[A-Za-z]+)+: \S/.test(lines[lines.length - 1]))) lines.pop();
  const [title = '', ...rest] = lines, out = /** @type {string[]} */ ([]);
  for (const l of rest) { const last = out[out.length - 1]; if (l && last && !/^\s*([-*•]|\d+[.)])\s/.test(l)) out[out.length - 1] = last + ' ' + l.trim(); else out.push(l); }
  return { title: title.trim(), words: out.join('\n').trim(), by };
}
/** The entities whose files a commit changed, the one it changed most first. A test, a guide and the tray say nothing of what changed for whoever uses the site. Pure
    @param {{ filename: string, changes?: number }[]} files @param {Map<string, string>} held whose each file of today is */
function whose(files, held) {
  const n = new Map();
  for (const { filename: f, changes } of files || []) { const id = /(\.test\.\w+|\.md|^tray\.js)$/.test(f) ? 0 : N((/^apps\/(\d+)\./.exec(f) || [])[1] || held.get(f)); if (id) n.set(id, (n.get(id) || 0) + (N(changes) || 1)); }
  return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** @param {{ q: Mench.Query, pool: any, pub: any, home: () => number, bosses: () => Promise<any[]>, client: (connection: number) => Promise<any>, models: (ids: number[]) => Promise<{ id: number }[]>, fetch?: any, log?: (line: string) => void }} at
      bosses: who runs Mench; client: how a connection asks its service; models: which of these entities are AI models */
module.exports = ({ q, pool, pub, home, bosses, client, models, fetch: ask$ = globalThis.fetch, log = () => {} }) => {
  let whole = ''; const held = code.whose(), makers = new Map();      // (whole: the commit up to which every one is written, as far as this server knows)
  // How GitHub is asked for the code: (path) → what it answers
  async function asker() {
    const [at, all] = [await born.idsOf(q, ['PMSRepositories', 'PMSTitle']), await bosses()], of = (/** @type {string} */ h) => N(at[h.toLowerCase()]) || 0;
    const [c] = of('PMSTitle') && all.length ? await mench.links(q, { with: { u: 'entity_creator' }, entity_in: of('PMSTitle'), entity_type: INCLUDE, value: REPO, alone: true, 'u.entity_creator': all, if: 'EXISTS (SELECT 1 FROM mench.active_links r WHERE r.entity_in = :kind AND r.entity_out = l.entity_out AND r.intent_in IS NULL AND r.intent_out IS NULL)', given: { kind: of('PMSRepositories') } }, 'u.id', 'l.id DESC', 1) : [], gh = c ? await client(N(c.id)).catch(() => null) : null;
    return gh ? (/** @type {string} */ path) => gh.call('GET', '/repos/' + REPO + path) : async (/** @type {string} */ path) => { const r = await ask$('https://api.github.com/repos/' + REPO + path, { headers: { 'user-agent': 'mench.com', accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('GitHub answered ' + r.status); return r.json(); };
  }
  // the AI model a commit names as its writer: what goes by that name, where it is one
  async function maker(/** @type {string} */ by) {
    const h = by.replace(/[^A-Za-z0-9]/g, ''); if (!makers.has(h)) { const [u] = h ? await mench.entities(q, { named: [h] }, 'id') : []; makers.set(h, u && (await models([N(u.id)])).some(m => N(m.id) === N(u.id)) ? N(u.id) : 0); } return makers.get(h);
  }
  const newest = async (/** @type {number} */ app) => { const [l] = await mench.links(q, { entity_in: app, entity_type: MENTION, entity_creator: home(), entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'l.value', 'l.id DESC', 1); return l ? String(l.value).split(' ').pop() || '' : ''; };
  async function write(/** @type {number} */ app, /** @type {any} */ c) {
    const { title, words, by } = read(c.commit.message), ids = whose(c.files, held), there = new Set((ids.length ? await mench.entities(q, { id: ids }, 'id') : []).map(r => N(r.id))), hand = await maker(by);
    const text = [inert(title) || '-', ...(words ? ['', inert(words)] : []), '', '@' + app + ' ' + String(new Date(c.commit.committer.date).toISOString()).slice(0, 16).replace('T', ' ') + ' ' + c.sha.slice(0, 8), ...ids.filter(id => there.has(id)).slice(0, MOST.names).map(id => '@' + id + ' ' + LINE.changed)].join('\n');
    await together(pool, (/** @type {any} */ run) => pub.writeOne(run, { site: { id: home() }, me: { id: home() }, as: hand || undefined, text }));
  }
  /** The updates up to `sha`, the commit this server runs, that Mench does not hold yet, each written in its turn, the oldest first. Says how many @param {string} sha */
  async function look(sha) {
    if (!sha || whole === sha) return ''; const app = N(await born.idOf(q, APP)) || 0; if (!app || !LINE.id('changed')) return '';
    const known = await newest(app); if (known && sha.startsWith(known)) { whole = sha; return ''; }
    const ask = await asker(), list = [];
    for (let page = 1, more = true; more; page++) { const got = await ask('/commits?sha=' + sha + '&per_page=100&page=' + page), at = known ? got.findIndex((/** @type {any} */ c) => c.sha.startsWith(known)) : -1; list.push(...(at < 0 ? got : got.slice(0, at))); more = at < 0 && got.length === 100; }
    const next = list.filter(c => (c.parents || []).length < 2).reverse(), now = next.slice(0, MOST.once);      // (one that only joins two lines of work changed nothing itself)
    for (const c of now) await write(app, await ask('/commits/' + c.sha));
    if (now.length === next.length) whole = sha; log(now.length + ' updates written, ' + (next.length - now.length) + ' to go');
    return now.length ? now.length + (now.length === 1 ? ' update written' : ' updates written') : '';
  }
  /** Once: while the update of number `last` stands in the name of the site, all of them do, whichever AI model wrote them. They are taken back, with what hangs on them, and `look` writes each anew @param {number} last */
  async function anew(last) {
    const app = N(await born.idOf(q, APP)) || 0, its = { with: { p: 'intent_in' }, entity_in: app, entity_type: MENTION, entity_creator: home(), entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, 'p.entity_creator': home() };
    if (!app || !(await mench.links(q, { ...its, intent_in: last }, '1', '', 1)).length) return 0; const all = (await mench.links(q, its, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)).sort((a, b) => a - b); whole = '';
    // (that one last, so that what is cut short goes on at the next turn)
    for (const list = [...all.filter(id => id !== last), last]; list.length;) { const some = list.splice(0, 60); await together(pool, async (/** @type {any} */ run) => { const on = await mench.links(run, { if: '(l.intent_in = ANY(:some) OR l.intent_out = ANY(:some))', given: { some } }, 'l.id'), them = await mench.intents(run, { id: some }, 'version'); await mench.takeBack(run, home(), home(), [...on.map(l => N(l.id)), ...them.map(p => N(p.version))]); }); }
    log(all.length + ' updates taken back, to be written in the name of whoever made them'); return all.length;
  }
  /** What changed in one entity, the newest first: [{ hashtag, title, at }] @param {number} id */
  async function of(id) {
    const app = N(await born.idOf(q, APP)) || 0; if (!app || !LINE.id('changed')) return [];
    return (await mench.links(q, { with: { p: 'intent_in' }, entity_in: id, entity_type: MENTION, entity_creator: home(), entity_out: mench.NONE, intent_out: mench.NONE, value: LINE.changed, given: { app } }, `p.hashtag, ${TITLE_PLAIN('p.body')} AS title, (SELECT s.value FROM mench.active_links s WHERE s.intent_in = l.intent_in AND s.entity_in = :app AND s.entity_creator = l.entity_creator LIMIT 1) AS made`, 'l.id DESC', MOST.shown))
      .map(r => ({ hashtag: r.hashtag, title: r.title, at: String(r.made || '').slice(0, 16).replace(' ', 'T') + 'Z' }));
  }
  return { look, of, anew, LINE };
};
Object.assign(module.exports, { read, whose, LINE });
