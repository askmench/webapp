// @ts-check
// App 6287 on mench.com: Marketplace (@Marketplace). What each update of the site changed. What Mench is, in full: https://mench.com/about
'use strict';
/* An update is a commit of the code this site runs. Each stands on Mench as an intent from the minute a server runs it (`look`, the work of @JobSiteUpdates), from the first one on. So what changed in an app, when, and by
   which AI model is read like anything else, by people and by AI models:

     its words                                  what the commit says of itself, for whoever uses the site, without the lines Git keeps for itself. No sign in them references anything
     @SiteUpdates 2026-12-31 21:43 b4e6e081     that it is an update, when it was made (UTC), and which commit it is
     @TasksChat @MadeInThisChat                 the chat of Claude that made it, where its last lines name one that stands under @ClaudeChats ("Mench-Chat: TasksChat"). So the page of a chat lists what it made
     @Tasks @ChangedByAnUpdate                  a line for each entity whose files it changed (6287.code.js), the one it changed most first. It brings no context to an AI model that is told of that entity

   What it was made for is a link from there to the update, on the list @WentLiveWith: a step of a task, say, named in its last lines by its number alone ("Mench-Step: 11257699"), since the code is open and a step may not be.
   It is an intent of the AI model its last lines name, as whatever an AI wrote is, or else of the site. Its lines are written by the site, which nobody else can be: so `of`, what the page of an app lists, takes no other
   for an update. GitHub is asked through the connection of whoever runs Mench that reaches the code, and without one as anybody may ask it: the code is open. Once the newest is written, nothing is asked until a server runs another. */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), code = require('./6287.code'), { TITLE_PLAIN } = require('../publish'), { inert } = /** @type {any} */ (require('./7663199')), { MENTION, INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const LINE = require('../named')({ changed: 'ChangedByAnUpdate', chat: 'MadeInThisChat' }, { marks: true }), MOST = require('../numbers')({ once: 'UpdatesWrittenAtOnce', names: 'AppsAnUpdateNames', shown: 'UpdatesShownOfAnApp' });
const N = Number, REPO = code.REPO.replace('https://github.com/', ''), APP = 'SiteUpdates', CHATS = 'ClaudeChats', LIVE = 'WentLiveWith';

/** What a commit says of itself: its title, its words, each paragraph on one line, and what its last lines say: who wrote it, in which chat, and for what, by number. Pure @param {any} message */
function read(message) {
  const lines = String(message || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, '')), last = (/** @type {RegExp} */ re) => (re.exec(lines.join('\n')) || [])[1] || '';
  const by = last(/^Co-Authored-By:\s*([^<\n]+?)\s*</im), chat = last(/^Mench-Chat:\s*@?(\w{2,60})\s*$/im), steps = (last(/^Mench-Step:\s*([\d, ]+)$/im).match(/\d{1,15}/g) || []).map(Number);
  while (lines.length && (!lines[lines.length - 1] || /^[A-Z][A-Za-z]*(-[A-Za-z]+)+: \S/.test(lines[lines.length - 1]))) lines.pop();
  const [title = '', ...rest] = lines, out = /** @type {string[]} */ ([]);
  for (const l of rest) { const before = out[out.length - 1]; if (l && before && !/^\s*([-*•]|\d+[.)])\s/.test(l)) out[out.length - 1] = before + ' ' + l.trim(); else out.push(l); }
  return { title: title.trim(), words: out.join('\n').trim(), by, chat, steps };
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
  // the commits that stand here already, each the once it is written. One that two servers wrote at a time stands twice: the later goes
  async function written(/** @type {number} */ app) {
    const had = new Set(), twice = /** @type {number[]} */ ([]);
    for (const l of await mench.links(q, { entity_in: app, entity_type: MENTION, entity_creator: home(), entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'l.intent_in AS id, l.value', 'l.id')) { const c = String(l.value).split(' ').pop() || ''; if (had.has(c)) twice.push(N(l.id)); else had.add(c); }
    if (twice.length) await together(pool, async (/** @type {any} */ run) => { const on = await mench.links(run, { if: '(l.intent_in = ANY(:twice) OR l.intent_out = ANY(:twice))', given: { twice } }, 'l.id'), them = await mench.intents(run, { id: twice }, 'version'); await mench.takeBack(run, home(), home(), [...on.map(l => N(l.id)), ...them.map(p => N(p.version))]); log(twice.length + ' updates stood twice, and stand once now'); });
    return had;
  }
  async function write(/** @type {number} */ app, /** @type {any} */ c) {
    const { title, words, by, chat, steps } = read(c.commit.message), ids = whose(c.files, held), there = new Set((ids.length ? await mench.entities(q, { id: ids }, 'id') : []).map(r => N(r.id))), hand = await maker(by), at = await born.idsOf(q, [CHATS, LIVE]), live = N(at[LIVE.toLowerCase()]);
    const [its] = chat && N(at[CHATS.toLowerCase()]) && LINE.id('chat') ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: at[CHATS.toLowerCase()], entity_type: INCLUDE, alone: true, 'u.named': chat }, 'u.id') : [];
    const text = [inert(title) || '-', ...(words ? ['', inert(words)] : []), '', '@' + app + ' ' + String(new Date(c.commit.committer.date).toISOString()).slice(0, 16).replace('T', ' ') + ' ' + c.sha.slice(0, 8), ...(its ? ['@' + its.id + ' ' + LINE.chat] : []), ...ids.filter(id => there.has(id)).slice(0, MOST.names).map(id => '@' + id + ' ' + LINE.changed)].join('\n');
    await together(pool, async (/** @type {any} */ run) => { const made = await pub.writeOne(run, { site: { id: home() }, me: { id: home() }, as: hand || undefined, text });
      if (live && steps.length) await mench.writeAll(run, home(), hand || home(), (await mench.intents(run, { id: steps }, 'id', 'id')).map(p => ({ type: LISTED, entity_out: live, intent_in: N(p.id), intent_out: N(made.id) }))); });
  }
  /** The updates up to `sha`, the commit this server runs, that Mench does not hold yet, each written in its turn, the oldest first. Says how many @param {string} sha */
  async function look(sha) {
    if (!sha || whole === sha) return ''; const app = N(await born.idOf(q, APP)) || 0; if (!app || !LINE.id('changed')) return '';
    const had = await written(app); if (had.has(sha.slice(0, 8))) { whole = sha; return ''; }      // (so a server that runs an older one than another did writes nothing again)
    const ask = await asker(), list = [];
    // back to a page that has none left to write. (One that only joins two lines of work changed nothing itself, and lets some in that are older than what stands)
    for (let page = 1, more = true; more; page++) { const got = await ask('/commits?sha=' + sha + '&per_page=100&page=' + page), left = got.filter((/** @type {any} */ c) => (c.parents || []).length < 2 && !had.has(c.sha.slice(0, 8))); list.push(...left); more = left.length > 0 && got.length === 100; }
    const next = list.reverse(), now = next.slice(0, MOST.once);
    for (const c of now) await write(app, await ask('/commits/' + c.sha));
    if (now.length === next.length) whole = sha; log(now.length + ' updates written, ' + (next.length - now.length) + ' to go');
    return now.length ? now.length + (now.length === 1 ? ' update written' : ' updates written') : '';
  }
  /** What the last night said that tried something: { last: { at, ok, says, page } or null, since: the day of the oldest that was looked at, page: the newest }. A night speaks through the lines its tool leaves with the run (annotations that
      name the tool's file): what did not work, each with its title, or that all of it does. One that left none tried nothing, and the one before it is asked. `events`: what started the runs that count: the clock, and for what is tried after
      every push as well, 'push': the newest of them all speaks. A run GitHub took back before it began, as where a newer push came while it waited for the one before it, tried nothing and is not one of them
      @param {string} file its workflow @param {string} tool @param {number} [back] how many are looked at @param {string[]} [events] */
  async function nights(file, tool, back = 10, events = ['schedule']) {
    const ask = await asker(), runs = (await Promise.all(events.map(e => ask('/actions/workflows/' + file + '/runs?branch=main&event=' + e + '&status=completed&per_page=' + back * 3)))).flatMap(r => (r || {}).workflow_runs || []).filter((/** @type {any} */ r) => !['cancelled', 'skipped'].includes(r.conclusion)).sort((/** @type {any} */ a, /** @type {any} */ b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, back);
    for (const r of runs) for (const job of ((await ask('/actions/runs/' + r.id + '/jobs')) || {}).jobs || []) {
      const lines = ((await ask('/check-runs/' + job.id + '/annotations')) || []).filter((/** @type {any} */ a) => a.path === tool), wrong = lines.filter((/** @type {any} */ a) => a.annotation_level === 'failure'); if (!lines.length) continue;
      return { last: { at: r.created_at, ok: !wrong.length, page: r.html_url, says: (wrong.length ? wrong : lines).map((/** @type {any} */ a) => ((wrong.length ? a.title + ': ' : '') + a.message).replace(/\s+/g, ' ').slice(0, 200)).slice(0, 3).join('; ') }, since: runs[runs.length - 1].created_at, page: runs[0].html_url };
    }
    return { last: null, since: runs.length ? runs[runs.length - 1].created_at : '', page: runs.length ? runs[0].html_url : '' };
  }
  /** What changed in one entity, the newest first: [{ hashtag, title, at }]. Of a chat (`how`: 'chat') what was made in it @param {number} id @param {'changed' | 'chat'} [how] */
  async function of(id, how = 'changed') {
    const app = N(await born.idOf(q, APP)) || 0; if (!app || !LINE.id(how)) return [];
    return (await mench.links(q, { with: { p: 'intent_in' }, entity_in: id, entity_type: MENTION, entity_creator: home(), entity_out: mench.NONE, intent_out: mench.NONE, value: LINE[how], given: { app } }, `p.hashtag, ${TITLE_PLAIN('p.body')} AS title, (SELECT s.value FROM mench.active_links s WHERE s.intent_in = l.intent_in AND s.entity_in = :app AND s.entity_creator = l.entity_creator LIMIT 1) AS made`, 'l.id DESC', MOST.shown))
      .map(r => ({ hashtag: r.hashtag, title: r.title, at: String(r.made || '').slice(0, 16).replace(' ', 'T') + 'Z' }));
  }
  return { look, of, nights, LINE, REPO };
};
Object.assign(module.exports, { read, whose, LINE, REPO });
