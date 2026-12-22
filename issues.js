// Issues (@HomeIssues): what went wrong in a home, from the report to the fix. Its files carry this working name until the app's user has its id on mench.com.
/* Issues (Shervin, 18 December 2026, 6:07 am, and 22 December 2026, 1:18 pm: "Build the 18 December menu as it is"). The rule it
   follows is his of September 2026: his company does no repairs itself. What a guest reports is written down, the homeowner is
   told and decides how it is fixed, and it is followed until it is. What Mench is: https://mench.com/about

   An issue is a task, so it is in Tasks too, with its people, its comments, its photos and its due date:
       <what is wrong>
       <more words>
       @<the home>
       @<the stay it was found in>          (where one is chosen)
       @HomeIssues  @todo
       ;@<the team>                         (the team whose connection brought the home in: its people alone read it)
   Where it stands is a link of the hidden type @IssueStep from a member to the issue, its value what they said: `stage:told`,
   `fixer:owner`, `payer:guest`, `cost:120.50`. The newest of each stands, and each says who said it and when. An issue is fixed when
   its task is finished, and dropped when its task is cancelled, here or in Tasks.

     reported   written down; the owner has not been told
     told       the owner knows, and has yet to decide
     fixing     decided: who fixes it
     fixed, dropped

   The number beside it in the menu: the issues still open. Today counts the ones whose owner has not been told. */
'use strict';
const Sx = require('./say');
const C = require('./checkout');
const N = Number;
const BORN = ['HomeIssues', 'IssueStep'];
const STAGES = ['reported', 'told', 'fixing'], FIXERS = ['owner', 'hired', 'team'], PAYERS = ['owner', 'guest', 'site', 'team'];
const MOST = { title: 160, words: 4000, cost: 1000000 };
// a member's words, made inert: a sign before a name keeps a zero-width space after it, so no word of theirs becomes a reference (Supply Orders does the same)
const inert = v => String(v || '').replace(/[ \t]+/g, ' ').trim().replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b');
const REFERENCE = /^\s*(?:[;,_~+=!-]*[@#])[A-Za-z0-9_]+/;          // a line that only references: the home, the stay, the team

// what the links say of an issue, oldest first: { stage, fixer, payer, cost, said: [{ what, value, by, at }] }
function stands(links) {
  const out = { stage: 'reported', fixer: '', payer: '', cost: null, said: [] };
  for (const l of links) {
    const m = /^(stage|fixer|payer|cost):(.*)$/.exec(String(l.value || '')); if (!m) continue;
    const [, what, value] = m;
    if (what === 'stage' && !STAGES.includes(value) || what === 'fixer' && !FIXERS.includes(value) || what === 'payer' && value && !PAYERS.includes(value)) continue;
    out[what] = what === 'cost' ? (value === '' ? null : N(value)) : value; out.said.push({ what, value, by: N(l.user_in), at: l.at });
  }
  return out;
}

module.exports = ({ q, pub, tasks, portfolio, skills, born, now = Date.now, log = () => {} }) => {
  const { Say } = pub;
  const ids = async () => { const m = await born.idsOf(q, BORN); return Object.fromEntries(BORN.map(h => [h, N(m[h.toLowerCase()]) || 0])); };
  // the homes the member may report for, each with the team that holds it: Map(handle in lower case → { h, t, parent, team })
  async function homesOf(me) {
    const out = new Map(); let known = true;
    for (const p of await skills.projectsOf(me)) { if (!p.listings) known = false; for (const l of p.listings || []) if (!out.has(l.h.toLowerCase())) out.set(l.h.toLowerCase(), { h: l.h, t: l.t, parent: l.parent || '', team: { h: p.handle, name: p.name } }); }
    return { homes: out, known };
  }
  // every issue the member may open: what tasks.mapped gives of it, with where it stands
  async function all(me) {
    const U = await ids(); if (!U.HomeIssues || !U.IssueStep) return null;
    const { tasks: list } = await tasks.mapped(me, { refs: [U.HomeIssues] }); if (!list.length) return [];
    const by = new Map(list.map(t => [t.id, []]));
    for (const l of await q(`SELECT l.post_out, l.user_in, l.value, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.type = $1 AND l.post_out = ANY($2::bigint[]) AND l.user_in = l.creator AND l.user_out IS NULL AND l.post_in IS NULL ORDER BY l.id`, [U.IssueStep, [...by.keys()]])) by.get(N(l.post_out)).push(l);
    return list.map(t => ({ ...t, ...stands(by.get(t.id)), stage: t.state === 'Finished' ? 'fixed' : t.state === 'Cancelled' ? 'dropped' : stands(by.get(t.id)).stage }));
  }

  // GET /api/homeissues: the open ones and the closed ones, and the homes one can be reported for
  async function page(me) {
    if (!me) return { signin: true };
    const [list, { homes, known }, book] = await Promise.all([all(me), homesOf(me), portfolio.stayBook(me, 4000).catch(() => null)]);
    if (!list) return { ok: true, ready: false, homes: [], issues: [] };
    if (!homes.size && known) return { ok: true, none: true };
    const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set(list.flatMap(t => t.refs))]])).map(u => [N(u.id), u.handle]));
    const of = new Map(((book && book.homes) || []).map(h => [h.h.toLowerCase(), h])), stays = new Map(((book && book.stays) || []).map(s => [s.h.toLowerCase(), s]));
    const issues = list.map(t => {
      const refs = t.refs.map(id => String(handles.get(id) || '').toLowerCase()), home = homes.get(refs.find(h => homes.has(h))) || null, stay = stays.get(refs.find(h => stays.has(h))) || null, place = home && of.get(home.h.toLowerCase());
      const said = [...t.said].reverse().find(s => s.what === 'stage'), words = String(t.text || '').split('\n').filter(l => !REFERENCE.test(l)).join('\n').trim().split('\n').slice(1).join('\n').trim();
      return { hashtag: t.hashtag, title: t.title, words, stage: t.stage, closed: t.closed, fixer: t.fixer, payer: t.payer, cost: t.cost, cur: (place && place.cur) || '', time: t.time, by: t.author, people: t.people,
        since: t.closed ? t.stateAt : said ? said.at : t.time, home: home ? { h: home.h, t: home.t, parent: home.parent } : null, owners: place ? place.owners : [], stay: stay ? { h: stay.h, guest: stay.guest || stay.code, in: stay.in, out: stay.out, ch: stay.ch } : null };
    });
    const at = i => STAGES.indexOf(i.stage);
    issues.sort((a, b) => a.closed - b.closed || (a.closed ? String(b.since).localeCompare(String(a.since)) : at(a) - at(b) || String(a.since).localeCompare(String(b.since))));
    return { ok: true, ready: true, issues, open: issues.filter(i => !i.closed).length, untold: issues.filter(i => i.stage === 'reported').length, homes: [...homes.values()].sort((a, b) => a.t.localeCompare(b.t, undefined, { numeric: true })), stays: near(book, homes), loading: !known || undefined };
  }
  // the stays an issue may have been found in: the ones under way, and the ones that ended within a month, the newest first
  function near(book, homes) {
    if (!book || book.none) return [];
    const today = C.todayIn(now()), since = C.addDays(today, -30), at = new Map(book.homes.filter(h => homes.has(h.h.toLowerCase())).map(h => [h.id, h.h]));
    return book.stays.filter(s => at.has(s.at) && s.in <= today && s.out >= since).sort((a, b) => b.in.localeCompare(a.in)).map(s => ({ home: at.get(s.at), h: s.h, guest: s.guest || s.code, in: s.in, out: s.out }));
  }
  const untold = async me => { const list = await all(me); return list ? list.filter(i => !i.closed && i.stage === 'reported').length : 0; };
  const count = async me => { const list = await all(me); return list ? list.filter(i => !i.closed).length : null; };

  // POST { do: 'add', home, stay, text }: an issue written down, as the member
  async function add(site, me, body) {
    const { homes, known } = await homesOf(me), home = homes.get(String(body.home || '').replace(/^@/, '').toLowerCase());
    if (!home) throw new Say(known ? Sx('SayChooseAHomeFromTheList', "Choose a home from the list") : Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your listings are still being read. Try again in a moment"));
    const lines = String(body.text || '').replace(/\r\n?/g, '\n').split('\n').map(inert), title = lines.shift() || '', words = lines.join('\n').trim();
    if (!title) throw new Say(Sx('SaySayWhatIsWrong', "Say what is wrong"));
    if (title.length > MOST.title) throw new Say(Sx('SayTheFirstLineIsItsTitleCharactersAtMost0sar', "The first line is its title: {} characters at most", MOST.title));
    if (words.length > MOST.words) throw new Say(Sx('SayThatIsTooLongCharactersAtMost2jtm', "That is too long: {} characters at most", MOST.words));
    let stay = '';
    if (body.stay) { const s = near(await portfolio.stayBook(me), homes).find(x => x.home === home.h && x.h.toLowerCase() === String(body.stay).replace(/^@/, '').toLowerCase()); if (!s) throw new Say(Sx('SayChooseAStayOfThisHome', "Choose a stay of this home")); stay = s.h; }
    const app = await q(`SELECT handle FROM mench.users WHERE id = $1`, [(await ids()).HomeIssues]); if (!app.length) throw new Say(Sx('SayIssuesIsNotReadyOnThisSiteYet', "Issues is not ready on this site yet"));
    const text = [title, ...(words ? ['', words] : []), '', '@' + home.h, ...(stay ? ['@' + stay] : []), '@' + app[0].handle, ';@' + home.team.h].join('\n');
    const made = await tasks.create(site, me, { text, private: true });
    log('[issues] member ' + me.id + ' reported an issue: #' + made.hashtag);
    return { ok: true, hashtag: made.hashtag };
  }
  // POST { do: 'say', issue, what: 'stage' | 'fixer' | 'payer' | 'cost', value }: where it stands, as the member says it. Fixed and dropped are its task's
  async function say(site, me, body) {
    const U = await ids(), i = ((await all(me)) || []).find(x => x.hashtag.toLowerCase() === String(body.issue || '').replace(/^#/, '').toLowerCase());
    if (!i) throw new Say(Sx('SayThatIssueIsNotOpenToYou', "That issue is not open to you"));
    const what = String(body.what || ''); let value = String(body.value ?? '').trim();
    if (what === 'stage' && ['fixed', 'dropped'].includes(value)) { const r = await tasks.setState(site, me, { task: i.hashtag, state: value === 'fixed' ? 'Finished' : 'Cancelled' }); return r.ok ? { ok: true } : r; }
    if (what === 'stage' && i.closed) { const r = await tasks.setState(site, me, { task: i.hashtag, state: 'Pending' }); if (!r.ok) return r; }
    const good = { stage: () => STAGES.includes(value), fixer: () => FIXERS.includes(value), payer: () => value === '' || PAYERS.includes(value), cost: () => { if (value === '') return true; const v = N(value.replace(/[, ]/g, '')); value = String(Math.round(v * 100) / 100); return Number.isFinite(v) && v >= 0 && v <= MOST.cost; } }[what];
    if (!good || !good()) throw new Say(what === 'cost' ? Sx('SayTheCostIsANumberSuchAs120Or895064bc', "The cost is a number, such as 120 or 89.50") : Sx('SayChooseFromTheList', "Choose from the list"));
    const write = v => q(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_out => $4, p_value => $5)`, [site.id, me.id, U.IssueStep, i.id, v]);
    await write(what + ':' + value);
    if (what === 'fixer' && i.stage !== 'fixing') await write('stage:fixing');      // who fixes it is decided: it is being fixed
    log('[issues] member ' + me.id + ' said ' + what + ' of issue ' + i.id);
    return { ok: true };
  }
  async function act(site, me, body = {}) {
    if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first"));
    if (body.do === 'add') return add(site, me, body);
    if (body.do === 'say') return say(site, me, body);
    throw new Say(Sx('SayNothingToDo', "Nothing to do"));
  }
  return { page, count, untold, act };
};
Object.assign(module.exports, { stands, BORN, STAGES, FIXERS, PAYERS });
