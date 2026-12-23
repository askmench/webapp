// App 5734145 on mench.com: Teams (@Teams, born @Workspaces). Its page is apps/5734145.page.js.
'use strict';
/* Teams (Shervin, 11 December 2026, 6:57 pm; as a tree since 18 December): the teams a member opens, as the page draws them, and
   everything that is changed about one. Who is in a team, what that opens and who runs it is teams.js, and nothing here works it
   out again.

   Who changes what (22 December 2026, 1:28 pm: "a team's administrator can reorganize and rename it. Someone who is only a member
   can see the teams and change nothing. Each person's screen shows only what they can do, and the server refuses the rest"):

     a member            sees the team, its people and the teams under it; leaves it; sorts the teams at the top of their own list
     an administrator    renames it, adds people, takes them out, lets in who asks, makes administrators, adds teams under it and
                         sorts them, sets its currency and language, puts it away. The same in every team under it
     moving a team       takes who runs the team it leaves (at the top, the team itself) and the team it joins
     closing a team      takes an administrator of the team itself
     whoever made it     is its first administrator, and steps down or leaves like any other. Somebody always runs a team
     adding somebody     who is placed in teams under it asks whether those places go, since they open all of these from here


   Until that day a parent's administrator could change nothing in the teams under it, a subteam's could take it out with nobody's
   word, whoever made a team ran it for ever, and nobody could leave one by themselves. */
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const teams = require('../teams');
const ledgerOrder = require('../ledgerorder');

const N = Number, IN = teams.IN, VOID = 44395, USER = 12274, KEPT = 27984, MOST = 60;      // (KEPT: Includes Any, `;@`, what keeps a note to a team)
const BORN = ['Workspaces', 'workspace', 'SubTeam', 'TeamOrder', 'ClosedTeams', 'ArchivedTasks', 'ProjectCurrency', 'ProjectLanguage'];
/* The number that puts one at a place in a list its numbers order: the numbers of the others, in order (0 is none, and those
   come after the ones that have one), and the place. A thousand past the last, or before the first; between two, halfway. Only
   where there is no room, or one before it has no number, are they numbered again, a thousand apart. Answers its number and
   theirs: { num, nums } */
function seat(nums, at) {
  const lo = at ? nums[at - 1] : null, hi = nums[at] || null, n = i => (i + 1) * 1000;
  if (nums.slice(0, at).every(Boolean)) {
    const num = lo === null ? (hi === null ? 1000 : hi - 1000 || -1) : hi === null ? lo + 1000 || 1 : Math.floor((lo + hi) / 2);
    if (num && (lo === null || num > lo) && (hi === null || num < hi)) return { num, nums }; }
  return { num: n(at), nums: nums.map((x, i) => i < at ? n(i) : x && n(i + 1)) };
}
const BARE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const bare = h => String(h || '').replace(/^@/, '').trim();

/* freeHandle  a handle nobody has, made from a name            isMember     has this source an account?
   connections the connections a member reads (apps/3900164.js) staff        who the connections brought into these teams: Map(team → [ids]), null while they are read
   paying      which of these teams have a payroll set (apps/7687070.js): a Set
   changed     told when who reads which connections changed    home         the home site's own team, which stands for the whole platform */
module.exports = ({ pool, q, pub, Refuse, idsOf, freeHandle, admins = new Set(), isMember = async () => true, connections = async () => [], staff = async () => null, paying = async () => new Set(), moved = () => {}, changed = () => {}, home = 0, log = () => {}, now = Date.now }) => {
  const { Say } = pub;
  const made = new Map();                                      // changes an hour by one member
  const within = (id, most) => { const t = now(), had = (made.get(id) || []).filter(x => t - x < 3600000); if (had.length >= most) return false; if (made.size > 5000) made.clear(); made.set(id, [...had, t]); return true; };
  const ids = () => idsOf(q, BORN);
  async function write(work) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); moved(); return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  const add = async (run, site, me, type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
    [site.id, me.id, type, c.user_in ?? null, c.user_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
  const take = (run, site, me, id) => add(run, site, me, VOID, { voids: N(id) });

  // sources by their ids, as a page shows them: Map(id → { id, handle, name, cover })
  async function named(list) {
    const want = [...new Set([...list].map(N).filter(Boolean))];
    return new Map((want.length ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [want]) : []).map(u => [N(u.id), { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }]));
  }
  const shown = t => ({ id: t.id, handle: t.handle, name: t.name, cover: t.cover });
  const find = teams.find;
  const signIn = me => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };

  /* ---------- what a page shows ---------- */
  /* The teams a member opens, in the order they are drawn: each team, then the teams under it. A team whose team above the member
     does not open is drawn at the top. A closed team under one of theirs is listed too, with nothing but its name and its count.
       members   everyone in it and in the teams under it who has an account, each once; direct: placed in the team itself
       staff     who the connections brought in, the same way: they have no account, and read nothing
       under     the nearest team above it that they open; level, below: where it stands in the whole tree
       reach     with `reads`: who can open a note kept to it, { n, in, under, above, signed, site } as `reach` below says them, and
                 `used`, how many of the newest four hundred notes that name the team are this member's, kept to it */
  async function list(me, { find: typed = '', reads = false } = {}) {
    signIn(me);
    const p = await teams.now(), how = await teams.of(me), see = new Set([...how.opens, ...how.shut]), say = oneLine(bare(typed), 60).toLowerCase();
    // looking for a team to join: the ones by that name they do not open, and nothing else
    if (say) return { ok: true, found: say.length < 2 ? [] : [...p.byId.values()].filter(t => !see.has(t.id) && !t.archived && (t.name.toLowerCase().includes(say) || t.handle.toLowerCase().includes(say))).slice(0, 10).map(t => ({ ...shown(t), asked: t.asking.includes(me.id) })) };
    const crew = await staff(me, [...how.opens]).catch(() => null), out = [];
    const up = id => { let t = p.byId.get(id); while (t && t.up && !how.opens.has(t.up)) t = p.byId.get(t.up); return t ? t.up : 0; };
    const row = (id, depth) => { const t = p.byId.get(id), shut = !how.opens.has(id), all = [id, ...teams.under(p, id, true)], kids = shut ? [] : t.kids.filter(k => see.has(k));
      out.push({ ...shown(t), under: up(id), level: teams.level(p, id), below: teams.height(p, id) - 1, depth, kids: kids.length, members: teams.everyone(p, id).size,
        ...(shut ? { shut: true } : { role: how.in.get(id) || '', direct: t.people.size, ...(crew ? { staff: new Set(all.flatMap(x => crew.get(x) || [])).size } : {}) }),
        ...(how.runs.has(id) ? { runs: true, asking: t.asking.length || undefined } : {}), ...(t.closed ? { closed: true } : {}), ...(t.archived ? { archived: true } : {}), ...(id === N(home) ? { everywhere: true } : {}) });
      for (const k of kids) row(k, depth + 1); };
    for (const t of top(p, how, await sorted(me))) row(t.id, 0);
    if (reads) {
      const mine = out.filter(w => !w.shut), often = new Map((await q(`SELECT t.id, count(*) AS n FROM unnest($1::bigint[]) t(id), LATERAL (SELECT l.creator, l.type FROM mench.links l WHERE l.user_in = t.id AND l.post_in IS NOT NULL ORDER BY l.post_in DESC LIMIT 400) x
          WHERE x.creator = $2 AND x.type = ${KEPT} GROUP BY t.id`, [mine.map(w => w.id), me.id])).map(r => [N(r.id), N(r.n)]));
      for (const w of mine) { w.reach = await reached(me, [w.id]); w.used = often.get(w.id) || 0; }
    }
    return { ok: true, list: out, asked: [...p.byId.values()].filter(t => t.asking.includes(me.id)).map(shown), deepest: teams.DEEPEST };
  }
  /* The teams drawn at the top for a member: those with no team above them that they open. Everyone sees the teams under one in
     the same order; the order of the ones at the top is each member's own, by the numbers on their links of the type
     @TeamOrder, and what they never sorted stands after, as the list of teams has it. [{ id, num, link }] */
  const sorted = async me => { const at = await ids(); return new Map(!at.teamorder ? [] : (await q(`SELECT id, user_out, num FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND ${BARE('mench.links')} ORDER BY id`, [at.teamorder, me.id])).map(l => [N(l.user_out), { id: N(l.user_out), num: N(l.num) || 0, link: N(l.id) }])); };
  function top(p, how, mine) {
    const rows = [...p.byId.values()].filter(t => how.opens.has(t.id) && !teams.above(p, t.id).some(a => how.opens.has(a))), own = t => mine.get(t.id) || { id: t.id, num: 0, link: 0 };
    const [sorted, rest] = [t => own(t).num, t => !own(t).num].map(f => rows.filter(f)), order = (list, at) => ledgerOrder.under(list.map(t => ({ ...at(t), t }))).map(x => own(x.t));      // (two with one number: the newer first, as in every list)
    return [...order(sorted, t => ({ id: own(t).link, num: own(t).num })), ...order(rest, t => t.place || { id: t.id, num: 0 })];
  }

  // the same as ids alone, for a list drawn elsewhere: Tasks (apps/3897375.js)
  const order = async me => !me ? [] : top(await teams.now(), await teams.of(me), await sorted(me)).map(x => x.id);

  // The teams a member opens, lightly, in that order, each team before the teams under it: what the shape already says (role:
  // placed in the team itself, and as what)
  async function brief(me) {
    if (!me) return [];
    const p = await teams.now(), how = await teams.of(me), out = [], walk = id => { const t = p.byId.get(id); if (how.opens.has(id)) out.push({ ...shown(t), runs: how.runs.has(id), role: how.in.get(id) || '', direct: t.people.size, archived: t.archived }); t.kids.forEach(walk); };
    (await order(me)).forEach(walk);
    return out;
  }
  /* The same, each with its own people and its connections, in one reading: what Reimbursements, Supplies, Skills and Unassign
     go through. members: who is placed in the team itself (a payroll pays nobody else); runners: everyone who runs it, by a
     team above it too */
  async function mine(me, only = null) {
    signIn(me);
    const p = await teams.now(), how = await teams.of(me), want = only ? [p.byId.get(only)] : (await brief(me)).map(t => p.byId.get(t.id));
    if (!want.length) return [];
    const at = await ids(), conns = await connections(me), who = await named(want.flatMap(t => [...t.people.keys()]));
    const set = new Map(); for (const l of await q(`SELECT l.type, l.user_in AS team, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = ANY($1::bigint[]) AND l.type = ANY($2::bigint[]) AND ${BARE('l')} ORDER BY l.id`,
      [want.map(t => t.id), [at.projectcurrency, at.projectlanguage].map(N).filter(Boolean)])) set.set(N(l.type) + ':' + N(l.team), { id: N(l.id), handle: l.handle, name: l.name, cover: l.cover });
    return want.map(t => ({ ...shown(t), creator: t.creator, site: t.site, closed: t.closed, archived: t.archived, up: t.up, runs: how.runs.has(t.id), role: how.in.get(t.id) || '', runners: [...teams.runners(p, t.id)],
      members: [...t.people].map(([id, role]) => ({ ...who.get(id), role })).filter(m => m.id), currency: set.get(N(at.projectcurrency) + ':' + t.id) || null, language: set.get(N(at.projectlanguage) + ':' + t.id) || null,
      connections: conns.filter(c => (c.workspaces || []).map(N).includes(t.id)).map(c => ({ id: N(c.id), kin: (c.kin || []).map(N), handle: c.handle, name: c.name, app: c.app ? c.app.name : '' })) }));
  }
  /* One team as whoever opens it sees it (Shervin, 22 December 2026, 6:21 pm: "show me who is able to access that team because they
     already have access to the parent team. Also, show me who doesn't have access to that team that belongs to a child team"):
       members   placed in it, each with their role. `also`: a team above it they are in too; `places`: how many teams under it
       above     who opens it from a team above it (`via`), for whoever runs it
       below     who is only in teams under it, and so does not open it: `via` the first of them, and `places` how many */
  async function one(me, handle) {
    signIn(me);
    const p = await teams.now(), t = find(p, handle), how = await teams.of(me);
    if (!t) throw new Say(Sx('SayThatIsNotATeam', "That is not a team"));
    if (!how.opens.has(t.id) && !how.runs.has(t.id)) throw new Say(Sx('SayYouDoNotBelongToThatTeam', "You do not belong to that team"));
    const [w] = await mine(me, t.id), all = teams.everyone(p, t.id), over = teams.over(p, t.id), who = await named([...all.keys(), ...(w.runs ? over.keys() : []), ...t.others, ...t.asking]), lists = await choices();
    const at = id => shown(p.byId.get(id)), places = id => teams.placed(p, t.id, id).length || undefined;
    const under = t.kids.map(id => p.byId.get(id)).map(k => ({ ...shown(k), members: teams.everyone(p, k.id).size, closed: k.closed || undefined }));
    const below = [...all].filter(([id]) => !t.people.has(id) && !over.has(id) && who.has(id)).map(([id, from]) => ({ ...who.get(id), via: at(from), places: places(id) }));
    const above = !w.runs ? [] : [...over].filter(([id]) => !t.people.has(id) && who.has(id)).map(([id, from]) => ({ ...who.get(id), role: p.byId.get(from).people.get(id), via: at(from) }));
    return { ok: true, project: { ...shown(t), creator: t.creator, site: t.site, closed: t.closed, archived: t.archived, up: t.up ? shown(p.byId.get(t.up)) : null, canClose: t.people.get(me.id) === 'admin' || how.boss }, runs: w.runs, role: w.role,
      members: w.members.map(m => ({ ...m, places: places(m.id), ...(w.runs && over.has(m.id) ? { also: at(over.get(m.id)) } : {}) })), above, below, subteams: under, sources: t.others.map(id => who.get(id)).filter(Boolean), asking: w.runs ? t.asking.map(id => who.get(id)).filter(Boolean) : [],
      currency: w.currency, language: w.language, currencies: lists.currencies, languages: lists.languages, connections: w.connections };
  }
  // (sources: what is placed in it that has no account, and so is in no team: `others` is Payroll's, the staff it could take)
  // Which of these sources are teams; whether a member runs one; how many a member has (the number beside Teams in the left menu)
  const among = async list => { const p = await teams.now(); return new Set((list || []).map(N).filter(id => p.byId.has(id))); };
  const runsTeam = async (me, u) => !!me && !!u && (await among([u.id])).size > 0 && (await teams.of(me)).runs.has(N(u.id));
  const count = async me => { if (!me) return 0; const p = await teams.now(); return [...(await teams.of(me)).opens].filter(id => !p.byId.get(id).archived).length; };
  /* Who can read a note kept to these teams (New Note): how many, and who they are: placed in one of them, only in a team under,
     in a team above, signed up on its site, or an administrator of the whole site (`site`), who can open any note. `only`: the
     note goes no further than its team */
  async function reach(me, handles, { only = false } = {}) {
    signIn(me);
    const p = await teams.now(), how = await teams.of(me);
    return { ok: true, ...await reached(me, [...new Set((handles || []).map(h => find(p, h)).filter(t => t && how.opens.has(t.id)).map(t => t.id))].slice(0, 20), only) };
  }
  async function reached(me, list, only = false) {
    const who = await teams.readers(list, { only }), by = { in: 0, under: 0, above: 0, signed: 0, site: 0 }; if (list.length) { if (!who.has(me.id)) who.set(me.id, 'in'); for (const a of admins) if (!who.has(a)) who.set(a, 'site'); }      // whoever writes a note reads it, and so does who administers the site
    for (const w of who.values()) by[w]++;
    return { n: who.size, ...by };
  }

  /* ---------- what is changed ---------- */
  const only = Sx => { throw new Refuse(Sx); };
  /* Where teams go, one after the other: steps [{ t, to, before }]. `to` is the team it goes under, null the top, and left out
     where it is only sorted among the teams it stands with; `before` the team it then stands before, null the last place, and
     left out for the place the ledger's own order has it at. Worked out on a copy of the shape, so that each step stands on the
     ones before it, and nothing at all is written where one of them may not be. Under a team the order is everyone's, and who
     runs that team sets it; at the top of a member's list it is their own.
     Answers { hang: [the teams under another, or taken out from under one: { id, up, num, moved }], own: [the places in their own list],
     gone: [the links that gave a place at the top to a team that now stands under one they open] } */
  function arrange(p, how, mine, steps) {
    const s = { byId: new Map([...p.byId].map(([id, t]) => [id, { ...t, kids: [...t.kids], hung: { num: 0, ...t.hung } }])) }, runs = t => how.runs.has(t.id);
    const tops = top(p, how, mine).map(x => ({ ...x }));
    for (const { t, to, before } of steps) {
      const x = s.byId.get(t.id), from = x.up ? s.byId.get(x.up) : null, own = tops.findIndex(o => o.id === x.id);
      if (to !== undefined) {
        // whoever runs the team it leaves (at the top, the team itself), and the team it joins
        if (from ? !runs(from) : !runs(x)) only(from ? Sx('SayIsUnderOnlyWhoRunsTakesItOut2ql0', "{} is under {}. Only who runs {} takes it out", x.name, from.name, from.name) : Sx('SayOnlyAnAdministratorOfDoesThat0lpt', "Only an administrator of {} does that", x.name));
        if (to && !runs(to)) only(Sx('SayOnlyWhoRunsPutsATeamUnderIt21ta', "Only who runs {} puts a team under it", to.name));
        if (to && (to.id === x.id || teams.above(s, to.id).includes(x.id))) throw new Say(Sx('SayATeamDoesNotGoUnderItselfOrATeamUnderIt', "A team does not go under itself or a team under it"));
        if (to && teams.level(s, to.id) + teams.height(s, x.id) > teams.DEEPEST) throw new Say(Sx('SayTeamsGoLevelsDeepAtMost45uc', "Teams go {} levels deep at most", teams.DEEPEST));
        if (before === undefined && x.up === (to ? to.id : 0)) continue;      // there already
        if (from) from.kids = from.kids.filter(k => k !== x.id);
        x.up = to ? to.id : 0; if (own >= 0 && to) tops.splice(own, 1); if (own < 0 && !to && x.people.has(how.id)) tops.push({ id: x.id, num: 0, link: 0, ...mine.get(x.id) });
      } else if (own < 0 && (!from || !runs(from))) only(Sx('SayOnlyAnAdministratorOfDoesThat0lpt', "Only an administrator of {} does that", (from || x).name));
      const up = to === undefined && own >= 0 ? null : x.up ? s.byId.get(x.up) : null;
      if (!up && (before === undefined || !tops.some(o => o.id === x.id))) continue;
      const list = (up ? up.kids.map(k => s.byId.get(k)) : tops).filter(o => o.id !== x.id), i = before ? list.findIndex(o => o.id === before.id) : list.length, slot = o => up ? o.hung : o;
      if (i < 0) throw new Say(Sx('SayThatTeamStandsSomewhereElse', "That team stands somewhere else"));
      const me = up ? x : tops.find(o => o.id === x.id), put = seat(list.map(o => slot(o).num), i); list.forEach((o, k) => { slot(o).num = put.nums[k]; }); slot(me).num = put.num; list.splice(i, 0, me);
      if (up) up.kids = list.map(o => o.id); else tops.splice(0, tops.length, ...list);
    }
    return { hang: [...s.byId.values()].map(x => ({ id: x.id, up: x.up, num: x.hung.num, moved: x.up !== p.byId.get(x.id).up })).filter(x => x.moved || (x.up && x.num !== p.byId.get(x.id).hung.num)), own: tops.filter(x => x.num && x.num !== (mine.get(x.id) || {}).num),
      gone: [...mine.values()].filter(x => x.link && s.byId.has(x.id) && teams.above(s, x.id).some(a => how.opens.has(a))).map(x => x.link) };
  }
  async function place(run, site, me, at, { hang, own, gone = [] }) {
    if ((hang.length && !at.subteam) || (own.length && !at.teamorder)) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    const had = new Map(); for (const l of hang.length ? await run(`SELECT id, user_out FROM mench.links WHERE type = $1 AND user_out = ANY($2::bigint[]) AND user_in IS NOT NULL AND ${BARE('mench.links')} ORDER BY id`, [at.subteam, hang.map(x => x.id)]) : []) had.set(N(l.user_out), [...(had.get(N(l.user_out)) || []), N(l.id)]);
    let n = 0;
    for (const x of hang) { const old = had.get(x.id) || [];
      for (const l of x.up ? old.slice(0, -1) : old) { await take(run, site, me, l); n++; }
      if (x.up) { await add(run, site, me, at.subteam, { user_in: x.up, user_out: x.id, num: x.num, voids: old[old.length - 1] || null }); n++; } }
    for (const x of own) { await add(run, site, me, at.teamorder, { user_in: me.id, user_out: x.id, num: x.num, voids: x.link || null }); n++; }
    for (const l of gone) { await take(run, site, me, l); n++; }
    return n;
  }
  async function act(site, me, body = {}) {
    signIn(me);
    const at = await ids(), what = String(body.do || '');
    if (!at.workspaces) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    if (!within(me.id, 1200)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const p = await teams.now(), how = await teams.of(me), runs = t => how.runs.has(t.id), done = (line, out = {}) => { changed(); log('[teams] member ' + me.id + ' ' + line); return { ok: true, ...out }; };
    const team = h => { const t = find(p, h); if (!t) throw new Say(Sx('SayThatIsNotATeam', "That is not a team")); return t; };
    const mustRun = t => { if (!runs(t)) only(Sx('SayOnlyAnAdministratorOfDoesThat0lpt', "Only an administrator of {} does that", t.name)); return t; };
    const above = body.under && (what === 'new' || what === 'adopt') ? mustRun(team(body.under)) : null; if (above && teams.level(p, above.id) >= teams.DEEPEST) throw new Say(Sx('SayTeamsGoLevelsDeepAtMost45uc', "Teams go {} levels deep at most", teams.DEEPEST));
    // a team that has just been made or found, in its place: the last under the team it goes under, or the first of this member's own
    const settle = async (run, id, mine) => { const t = { id, name: '', up: 0, hung: null, kids: [], people: new Map([[me.id, 'admin']]) }, s = { byId: new Map(p.byId).set(id, t) }, tops = above ? [] : top(p, how, mine), first = tops[0];
      if (!above && (!first || (!first.num && !((p.byId.get(first.id).place || {}).num)))) return 0;      // (the newest stands first by itself, until something there is numbered)
      return place(run, site, me, at, arrange(s, { ...how, id: me.id, runs: new Set([...how.runs, id]), opens: new Set([...how.opens, id]) }, mine, [above ? { t, to: above, before: null } : { t, before: first }])); };

    // A team made on the spot: all it needs is a name. Whoever makes it is its first administrator
    if (what === 'new') {
      const name = oneLine(body.name, MOST), want = bare(body.handle);
      if (name.length < 2) throw new Say(Sx('SayGiveTheTeamAName', "Give the team a name"));
      if (want && (!/^[A-Za-z0-9]{1,55}$/.test(want) || !/[A-Za-z]/.test(want))) throw new Say(Sx('SayAHandleIsLettersAndDigitsWithAtLeastOneLette2u8b', "A handle is letters and digits, with at least one letter"));
      const mine = await sorted(me), out = await write(async run => {
        if (want && (await run(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1) LIMIT 1`, [want])).length) throw new Say(Sx('SayIsTaken0p99', "@{} is taken", want));
        const handle = want || await freeHandle(run, name), id = await add(run, site, me, USER, { value: '@' + handle + '\n' + (await coverOf(run, body.cover)) + '\n' + name + (body.bio ? '\n' + String(body.bio).replace(/\r/g, '').trim().slice(0, 2000) : '') });
        await add(run, site, me, IN, { user_in: at.workspaces, user_out: id });
        await add(run, site, me, IN, { user_in: id, user_out: me.id, value: 'admin' });
        return { id, handle, chains: 3 + await settle(run, id, mine) }; });
      return done('made team ' + out.id + (above ? ' under ' + above.id : ''), { workspace: out.handle, handle: out.handle, name, id: out.id, chains: out.chains });
    }
    // A source that exists made a team, by whoever made it or a site administrator. It keeps its name and everything it holds; who
    // is placed under it is in it from then on, which is asked once more when there are some
    if (what === 'adopt') {
      const h = bare(body.user), [u] = h ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, creator FROM mench.users WHERE lower(handle) = lower($1)`, [h]) : [];
      if (!u) throw new Say(Sx('SayNoSourceHasTheHandle8m8h', "No source has the handle @{}", h.slice(0, 55)));
      const id = N(u.id), had = p.byId.get(id), listed = !!had && (await q(`SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = ${IN} AND ${BARE('l')} LIMIT 1`, [at.workspaces, id])).length > 0;
      if (id === me.id || await isMember(id)) throw new Say(Sx('SayAMemberIsNotMadeATeamMakeATeamAndAddThemToIt088v', "A member is not made a team. Make a team and add them to it"));
      if (!how.boss && N(u.creator) !== me.id) only(Sx('SayOnlyWhoeverMadeOrAnAdministratorMakesItATeam72fe', "Only whoever made @{}, or an administrator, makes it a team", u.handle));
      if (listed) throw new Say(Sx('SayIsATeamAlready9fpm', "{} is a team already", u.name));
      if (!had) { const [holds] = await q(`SELECT count(DISTINCT m.user_out) AS n FROM mench.links m WHERE m.user_in = $1 AND m.type = ${IN} AND m.user_out IS NOT NULL AND m.user_out <> $1 AND ${BARE('m')}`, [id]);
        if (N(holds.n) && body.confirmed !== true) return { ok: false, ask: Sx('SayAlreadyHoldsSourcesAsATeamTheOnesItsMakerOrA6ve8', "{} already holds {} sources. As a team, the ones its maker or an administrator placed there are its members.", u.name, N(holds.n)) }; }
      const mine = await sorted(me);
      await write(async run => { await add(run, site, me, IN, { user_in: at.workspaces, user_out: id }); if (!had && N(u.creator) !== me.id) await add(run, site, me, IN, { user_in: id, user_out: me.id, value: 'admin' }); if (!had) await settle(run, id, mine); });
      return done('made source ' + id + ' a team' + (above ? ' under ' + above.id : ''), { workspace: u.handle, handle: u.handle, name: u.name, id });
    }
    /* Put somewhere else: one team ({ workspace, under, before }) or several, each { workspace, under, before } in `steps`, all of
       them or none. `under` a team, or empty for the top; left out, it is only sorted. `before` the team it stands before, or
       empty for the last place. The answer says how many people can open a team they could not before, and how many no longer can */
    if (what === 'move') {
      const said = Array.isArray(body.steps) ? body.steps.slice(0, 200) : [body], steps = said.map(x => ({ t: team(x.workspace), to: x.under === undefined ? undefined : x.under ? team(x.under) : null, before: x.before === undefined ? undefined : x.before ? team(x.before) : null }));
      const plan = arrange(p, { ...how, id: me.id }, await sorted(me), steps); if (!plan.hang.length && !plan.own.length) return { ok: true, already: true };
      // at the top, a team is run by its own administrators and nobody above: there has to be one, and whoever gives it up is asked
      const up = plan.hang.filter(x => x.moved), free = up.filter(x => !x.up).map(x => p.byId.get(x.id)), lone = free.find(t => !t.site && ![...t.people.values()].includes('admin'));
      if (lone) throw new Say(Sx('SayGiveAnAdministratorFirstNobodyWouldRunItAtTh3low', "Give {} an administrator first: nobody would run it at the top", lone.name));
      const gone = free.filter(t => !t.people.has(me.id) || (t.people.get(me.id) !== 'admin' && !how.boss));
      if (gone.length && body.confirmed !== true) return { ok: false, ask: Sx('SayAtTheTopIsRunByItsOwnAdministratorsAlone9ulq', "At the top, {} is run by its own administrators alone.", gone.map(t => t.name).join(', ')) + (gone.some(t => !t.people.has(me.id)) ? ' ' + Sx('SayYouNoLongerOpenIt5tf0', "You no longer open it.") : '') };
      const open = async () => { const out = new Map(); for (const x of up) out.set(x.id, await teams.readers([x.id], { only: true })); return out; }, was = await open();
      const chains = await write(run => place(run, site, me, at, plan)), is = await open(), more = new Set(), fewer = new Set();
      for (const x of up) { for (const w of is.get(x.id).keys()) if (!was.get(x.id).has(w)) more.add(w); for (const w of was.get(x.id).keys()) if (!is.get(x.id).has(w)) fewer.add(w); }
      return done((up.length ? 'moved' : 'sorted') + ' team ' + steps.map(x => x.t.id + (x.to ? ' under ' + x.to.id : x.to === null ? ' to the top' : '')).join(', '), { chains, gained: more.size, lost: fewer.size });
    }
    const t = team(body.workspace);
    if (what === 'join') {
      if (how.in.has(t.id)) return { ok: true, already: true };
      // asking: the member places themself under it, saying so. It opens nothing (teams.js)
      if (!t.asking.includes(me.id)) await write(run => add(run, site, me, IN, { user_in: t.id, user_out: me.id, value: 'join' }));
      return done('asked to join team ' + t.id, { asked: t.handle });
    }
    if (what === 'close' || what === 'open') {
      if (!at.closedteams) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
      if (t.people.get(me.id) !== 'admin' && !how.boss) only(Sx('SayOnlyAnAdministratorPlacedInItselfClosesOrOpe23un', "Only an administrator placed in {} itself closes or opens it", t.name));
      if (t.closed === (what === 'close')) return { ok: true, already: true };
      if (what === 'close' && ![...t.people.values()].includes('admin')) throw new Say(Sx('SayGiveAnAdministratorOfItsOwnFirst1g29', "Give {} an administrator of its own first", t.name));
      await write(async run => { if (what === 'close') return add(run, site, me, IN, { user_in: at.closedteams, user_out: t.id });
        for (const l of await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = ${IN} AND ${BARE('mench.links')}`, [at.closedteams, t.id])) await take(run, site, me, l.id); });
      return done((what === 'close' ? 'closed' : 'opened') + ' team ' + t.id);
    }
    if (what === 'archive' || what === 'unarchive') {
      mustRun(t); if (!at.archivedtasks) throw new Say(Sx('SayArchivingIsBeingPreparedTryAgainInAMinute117y', "Archiving is being prepared. Try again in a minute"));
      if (t.archived === (what === 'archive')) return { ok: true, already: true, handle: t.handle, chains: 0 };
      const chains = await write(async run => { if (what === 'archive') { await add(run, site, me, at.archivedtasks, { user_in: me.id, user_out: t.id }); return 1; }
        const rows = await run(`SELECT id FROM mench.links WHERE type = $1 AND user_out = $2 AND user_in IS NOT NULL AND ${BARE('mench.links')}`, [at.archivedtasks, t.id]); for (const l of rows) await take(run, site, me, l.id); return rows.length; });
      return done((what === 'archive' ? 'put away' : 'brought back') + ' team ' + t.id, { handle: t.handle, chains });
    }
    // A new team like this one: its name (and "copy"), picture and description, and the same people, under the same team where
    // whoever makes it runs that one
    if (what === 'duplicate') {
      mustRun(t); const up = t.up && how.runs.has(t.up) ? p.byId.get(t.up).handle : '', [u] = await q(`SELECT name, cover, bio FROM mench.users WHERE id = $1`, [t.id]), out = await act(site, me, { do: 'new', under: up, name: String(u.name).slice(0, MOST - 5) + ' copy', cover: u.cover || '', bio: String(u.bio || '').split('\n').slice(0, 20).join('\n') });
      const folk = [...t.people].filter(([id]) => id !== me.id);
      if (folk.length) await write(async run => { for (const [id, role] of folk) await add(run, site, me, IN, { user_in: out.id, user_out: id, value: role }); });
      return done('made team ' + out.id + ' like team ' + t.id, { handle: out.handle, id: out.id, chains: out.chains + folk.length });
    }
    // Taken off the ledger: every link to and from it, then the source itself. Its tasks stay, without it, and the teams under it
    // go up to the very place it stood at
    if (what === 'delete') {
      mustRun(t); if (body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
      if (t.site || (await connections(me)).some(c => (c.workspaces || []).map(N).includes(t.id))) throw new Say(Sx('SayIsAlsoASiteOrHasConnectionsPutItAwayInstead6t4j', "{} is also a site, or has connections: put it away instead", t.name));
      const to = t.up ? p.byId.get(t.up) : null, plan = to && t.kids.length ? arrange(p, { ...how, id: me.id, runs: new Set(p.byId.keys()) }, new Map(), t.kids.map(k => ({ t: p.byId.get(k), to, before: t }))) : { hang: [], own: [] };
      const chains = await write(async run => { let n = await place(run, site, me, at, { ...plan, own: [] });
        for (const l of await run(`SELECT id FROM mench.links WHERE (user_in = $1 OR user_out = $1) AND ${BARE('mench.links')} ORDER BY id`, [t.id])) { await take(run, site, me, l.id); n++; }
        const [u] = await run(`SELECT version FROM mench.users WHERE id = $1`, [t.id]); if (u && u.version) { await take(run, site, me, u.version); n++; }
        return n; });
      return done('took team ' + t.id + ' off the ledger', { handle: t.handle, chains });
    }
    if (what === 'settings') {
      mustRun(t); const lists = await choices(), want = [], pick = (handle, list) => { const h = bare(handle).toLowerCase(); if (!h) return 0; const u = list.find(x => x.handle.toLowerCase() === h); if (!u) throw new Say(Sx('SayThatIsNotOneOfTheChoices', "That is not one of the choices")); return u.id; };
      if ('currency' in body) want.push([at.projectcurrency, pick(body.currency, lists.currencies)]);
      if ('language' in body) want.push([at.projectlanguage, pick(body.language, lists.languages)]);
      if (!want.length) throw new Say(Sx('SayNothingToChange', "Nothing to change"));
      if (want.some(([type]) => !type)) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
      await write(async run => { for (const [type, to] of want) { const had = await run(`SELECT id, user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND ${BARE('mench.links')} ORDER BY id`, [type, t.id]);
        if (had.length === 1 && N(had[0].user_out) === to) continue; for (const l of had) await take(run, site, me, l.id); if (to) await add(run, site, me, type, { user_in: t.id, user_out: to }); } });
      return done('set the currency or the language of team ' + t.id);
    }
    /* Its people. add { member, role, below }, role { member, role }, letin { member, below }, decline { member, confirmed }, remove { member, confirmed }, and
       leave, which is remove of oneself. Every link is written by who does it; the newest word on somebody replaces the ones before.

       Whoever is added opens every team under this one from here, so a place of theirs in one of those opens nothing more. Whoever
       adds them says whether these places go: `below` is 'out' or 'keep', and without it nothing is written and the answer is the
       places, to be asked about (Shervin, 22 December 2026, 6:21 pm: "explicitly ask me if I want to remove that person from all the
       child ... If yes then you need to recursively go through that entire team tree ... count the total number of child
       references"). A team closed to the ones above it is not opened from here, so a place there always stays */
    if (['add', 'role', 'letin', 'decline', 'remove', 'leave'].includes(what)) {
      const h = what === 'leave' ? me.handle : bare(body.member), [u] = h ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE lower(handle) = lower($1)`, [h]) : [];
      if (!u) throw new Say(Sx('SayNoMemberHasThatHandle', "No member has that handle"));
      const id = N(u.id), self = id === me.id, has = t.people.get(id), out = what === 'remove' || what === 'leave', role = body.role === 'admin' ? 'admin' : 'member';
      if (!(self && out)) mustRun(t);
      if ((what === 'letin' || what === 'decline') && !t.asking.includes(id)) throw new Say(Sx('SayThatMemberHasNotAskedToJoin', "That member has not asked to join"));
      if ((what === 'role' || out) && !has && !t.others.includes(id)) throw new Say(Sx('SayThatMemberIsNotInThisTeam', "That member is not in this team"));
      if ((what === 'decline' || out) && body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
      if (what === 'add' && !(await isMember(id))) throw new Say(Sx('SayOnlyAMemberOfMenchCanBeAddedToATeam2nkq', "Only a member of Mench can be added to a team"));
      const places = what === 'add' || what === 'letin' ? teams.placed(p, t.id, id) : [], go = places.filter(x => !x.shut);
      if (go.length && !['out', 'keep'].includes(body.below)) { const pays = await paying(places.map(x => x.id)).catch(() => new Set());
        return { ok: false, name: u.name, places: places.map(x => ({ ...shown(p.byId.get(x.id)), role: x.role, ...(x.shut ? { shut: true } : {}), ...(pays.has(x.id) ? { pays: true } : {}) })),
          ask: go.length === 1 ? Sx('SayIsPlacedIn1TeamUnderAndOpensItFromTooSayWhet80de', "{} is placed in 1 team under {}, {}, and opens it from {} too. Say whether that place goes.", u.name, t.name, p.byId.get(go[0].id).name, t.name) : Sx('SayIsPlacedInTeamsUnderAndOpensThemAllFromTooSa1xdv', "{} is placed in {} teams under {}, and opens them all from {} too. Say whether those places go.", u.name, go.length, t.name, t.name) }; }
      const out$ = body.below === 'out' ? go.map(x => p.byId.get(x.id)) : [];
      if (what === 'add' && has && has === role && !out$.length) return { ok: true, already: true };
      // a team keeps somebody who runs it: another administrator of its own, or whoever runs a team above it
      const last = has === 'admin' && ![...t.people].some(([x, r]) => x !== id && r === 'admin'), over = !!t.up && !t.closed && [...teams.runners(p, t.up)].some(x => !admins.has(x));
      if (last && (out || (what === 'role' && role === 'member')) && !over) throw new Say(Sx('SayMakeSomebodyElseAnAdministratorFirstSomebody06ik', "Make somebody else an administrator first: somebody has to run {}", t.name));
      // what a team says of them, said anew: a role, or nothing; whoever made a team and leaves it is said to be out of it, or it would be theirs again
      const say = async (run, x, value, which = () => true) => { value = value || (which === ASKED || id !== x.creator ? null : 'out');
        const old = (await run(`SELECT id, value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = ${IN} AND ${BARE('mench.links')} ORDER BY id`, [x.id, id])).filter(l => (!x.site || ['member', 'admin', 'join', 'out'].includes(l.value)) && which(l)).map(l => N(l.id));      // (a site's own links to who signed up are not Teams' to take)
        for (const l of value ? old.slice(0, -1) : old) await take(run, site, me, l);
        if (value) await add(run, site, me, IN, { user_in: x.id, user_out: id, value, voids: old[old.length - 1] || null }); };
      await write(async run => {
        // whoever made a team runs it while nobody is said to: said now, when somebody else is made an administrator, so they go on running it
        const [mk] = !self && role === 'admin' && (what === 'add' || what === 'role') && t.people.get(t.creator) === 'admin' && t.creator !== id ? await run(`SELECT count(*) FILTER (WHERE value = 'admin') AS said FROM mench.links WHERE user_in = $1 AND type = ${IN} AND user_out IS NOT NULL AND ${BARE('mench.links')}`, [t.id]) : [];
        if (mk && !N(mk.said)) await add(run, site, me, IN, { user_in: t.id, user_out: t.creator, value: 'admin' });
        if (what === 'decline') await say(run, t, null, ASKED); else if (!(has === role && what === 'add')) await say(run, t, out ? null : what === 'letin' ? 'member' : role);
        for (const x of out$) await say(run, x, null);
      });
      // taken out of the team itself, they may still open it from a team above, and still be listed from one under it
      const left = out ? [...teams.above(p, t.id), ...teams.under(p, t.id, true)].map(x => p.byId.get(x)).filter(x => x.people.has(id)).map(shown) : undefined;
      return done({ add: 'added', role: 'changed the role of', letin: 'let in', decline: 'declined', remove: 'took out', leave: 'took out' }[what] + ' member ' + id + (value$(what, role)) + ': team ' + t.id + (out$.length ? ', and out of ' + out$.length + ' under it' : ''), { name: u.name, still: left && left.length ? left : undefined, out: out$.length || undefined });
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this app does"));
  }
  const ASKED = l => l.value === 'join';
  const value$ = (what, role) => what === 'add' || what === 'role' ? ' as ' + role : '';
  // its picture: an emoji, icon classes, the https address of an image, or @ and the handle of a photo on Mench
  async function coverOf(run, wanted, none = 'far fa-building') {
    let c = oneLine(wanted, 400) || none;
    if (/^@[A-Za-z0-9]{1,60}$/.test(c)) { const [f] = await run(`SELECT cover FROM mench.users WHERE lower(handle) = lower($1)`, [c.slice(1)]); c = f && /^https:\/\//.test(f.cover || '') ? f.cover : none; }
    return /^(https:\/\/\S+|(fa[a-z-]* )?fa-[a-z0-9-]+( fa-[a-z0-9-]+)*|\S{1,16})$/u.test(c) ? c : none;
  }
  // the choices a team's settings take: the sources under @Currency and under @Languages, by name
  let kept = null;
  async function choices() {
    if (kept && now() - kept.at < 600000) return kept;
    const [cur] = await q(`SELECT id FROM mench.users WHERE lower(handle) = 'currency' ORDER BY id LIMIT 1`);
    const under = async (id, most) => id ? (await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = ${IN} AND ${BARE('l')} ORDER BY u.name LIMIT ${most}`, [id])).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover })) : [];
    kept = { at: now(), currencies: await under(cur ? N(cur.id) : 0, 60), languages: await under(pub.LANGUAGES || 0, 300) };
    return kept;
  }
  return { Refuse, list, order, brief, mine, one, act, among, runsTeam, count, reach, choices };
};
module.exports.seat = seat;
