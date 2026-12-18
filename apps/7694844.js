// App 7694844 on mench.com: Share Results (@ShareResults).
'use strict';
// Share Results (Shervin chose it on 15 December 2026, the nineteenth of the twenty context ideas, and greenlit it on
// 16 December): "Share a chat, an answer or a whole run with only you, a project, named people or everyone, with or
// without the context behind it. A shared copy never carries private context."
//
// Sharing here never changes who may read what exists: it writes a copy, a post of the member's own, and the audience
// they choose is that copy's limits. The posts it was made from stay as they were, so taking a share back is removing
// the copy, and nothing else moves.
//
// What goes into a copy, by fixed rules (no model is asked anything):
//   the member's own posts in what they point at; the answers AI models wrote for them; and what anyone wrote in the
//   open. A post somebody else wrote for a few (a message to the member, a post limited to a project) is never copied:
//   it is not the member's to open. It is counted, and the copy says how many were left out.
//   An answer is copied by its own words, without the lines that account for it.
//   "With the context behind it": the copy leads on to the context posts those answers were told (@AITold) that are open
//   to everyone. A context post with a limit on it is never led to and never copied: it is counted, and said.
// Making words that not everyone can read today readable by more people is asked once more before it is done.
//
// On the ledger:
//   the copy          a post by its member that references @ShareResults, limited to whom they chose (`;@` each)
//   @SharedCopy       a hidden type of link, a view: the member at the copy. Its number is the post the copy was made
//                     from, its value whom it was shared with (me, project, people, everyone) and whether with context.
// Not built: sharing by a link to somebody who has no account, and a copy as a document or a PDF.
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const { idsOf } = require('../born');
const { inert, oneLine, whole } = require('./7663199');        // a text made safe to stand in a post: no sign in it references anything
const { wordsOf } = require('./7694832');                      // an answer's own words, without the lines at its foot that only reference

const N = Number, NEXT = 4228, REPLIES = [31834, 42337, 1734047];
const BORN = { app: 'ShareResults', type: 'SharedCopy', told: 'AITold' };
const SCOPES = ['post', 'chat', 'run'], AUDIENCES = ['me', 'project', 'people', 'everyone'];
const MOST = { posts: 200, each: 6000, copy: 18000, people: 20, list: 60, title: 120, context: 30, sample: 500 };
const TYPE = { handle: BORN.type, name: 'Shared Copy', cover: 'far fa-share-from-square', bio: 'A hidden link from a member to a copy they shared with Share Results. Its number is the post the copy was made from, and its value says whom it was shared with and whether it leads to the context behind it.', under: [['Views'], ['HiddenTransaction']] };
const SPEC = { users: [{ ...TYPE }], place: [['apps', 'ShareResults', null, null], ['InputsNothing', 'ShareResults', null, null]] };
// what it says of itself now that it is built: [handle, as it read, as it reads] (registry.reword: only where the ledger still says the first)
const REWORD = [['ShareResults', 'Share a chat, an answer or a whole run with only you, a project, named people or everyone, with or without the context behind it. A shared copy never carries private context.',
  'Share a chat, an answer or a whole run with only you, a project, named people or everyone, with or without the context behind it. What you share is a copy of your own: what it was made from stays as it was, and a shared copy never carries private context or words somebody else wrote for a few.']];

/* ---------- what needs no ledger ---------- */
// A post's words as they are copied: an answer without its accounting, and no line that is only a reference (what it replies to, whom it is limited to, what it leads to)
const shownWords = text => wordsOf(text).split('\n').filter(l => !/^[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+$/.test(l.trim())).join('\n').replace(/\n{3,}/g, '\n\n').trim();
// The parts that fit one post, in their order: { kept, over }
function fitting(parts, most = MOST.copy) { const kept = []; let size = 0; for (const p of parts) { const n = p.name.length + p.words.length + 4; if (size + n > most) break; kept.push(p); size += n; } return { kept, over: parts.length - kept.length }; }
// The copy as a post: its name, its limits right under it, what it is, the open context it leads to, then each part under who wrote it, and a line in words
const copyText = ({ title, limits, app, leads, parts, said }) => [inert(oneLine(title, MOST.title)).replace(/^[\s`~]+/, '') || '-', ...limits.map(id => ';@' + N(id)), '@' + N(app), ...leads.map(id => '#' + N(id)), '',
  ...parts.map(p => inert(oneLine(p.name, 80)) + ':\n' + inert(p.words) + '\n'), inert(said)].join('\n');
// The value of a member's link to a copy, and the same read back: { to, context }
const valueOf = (to, context) => to + (context ? ':c' : '');
const valueRead = v => { const m = /^(me|project|people|everyone)(:c)?$/.exec(String(v || '')); return m ? { to: m[1], context: !!m[2] } : null; };

module.exports = ({ pool, q, pub, manage, ai, projects = async () => [], LIMITS = [], log = () => {} }) => {
  const { Say } = pub;
  async function write(work) {                               // one change, under the ledger's writer lock
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  let held = { at: 0, v: null };
  async function known() {
    if (held.v && Date.now() - held.at < 60000) return held.v;
    const at = await idsOf(q, Object.values(BORN)), v = Object.fromEntries(Object.entries(BORN).map(([k, b]) => [k, N(at[b.toLowerCase()]) || 0]));
    if (v.app && v.type) held = { at: Date.now(), v };
    return v;
  }
  const ready = async () => { const k = await known(); if (!k.app || !k.type) throw new Say(Sx('SayShareResultsIsNotSetUpOnThisLedgerYet0pdn', "Share Results is not set up on this ledger yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  // the limits each of these posts carries: Map post -> [the users it is limited to]
  async function limitsOf(ids, run = q) { const out = new Map(); if (!ids.length) return out;
    for (const r of await run(`SELECT post_in, user_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND type = ANY($2::bigint[]) AND post_out IS NULL`, [ids, LIMITS])) { const k = N(r.post_in); if (!out.has(k)) out.set(k, []); out.get(k).push(N(r.user_in) || 0); }
    return out; }

  // What the member points at, post by post: { root, title, parts: [{ id, name, words }], closed, limited, answers }
  async function gather(me, typed, scope) {
    const tag = String(typed || '').trim().replace(/^#/, '');
    if (!/^[A-Za-z0-9]{1,60}$/.test(tag)) throw new Say(Sx('SayPointItAtAPostByItsHashtag2v7l', "Point it at a post by its #hashtag"));
    const [p] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [tag]);
    if (!p) throw new Say(Sx('SayThereIsNoPost1fme', "There is no post #{}", tag));
    const chain = scope === 'chat' ? await ai.chainUp(N(p.id)) : [N(p.id)], root = chain[chain.length - 1], order = [root], seen = new Set(order);
    if (scope !== 'post') for (let i = 0; i < order.length && order.length < MOST.posts; i++) {
      const kids = await q(`SELECT x FROM (SELECT l.post_in AS x, l.id FROM mench.links l WHERE l.post_out = $1 AND l.type = ANY($2::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL
        UNION ALL SELECT l.post_out AS x, l.id FROM mench.links l WHERE l.post_in = $1 AND l.type = $3 AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL) k ORDER BY id`, [order[i], REPLIES, NEXT]);
      for (const k of kids) { const id = N(k.x); if (!seen.has(id) && order.length < MOST.posts) { seen.add(id); order.push(id); } }
    }
    const rows = await q(`SELECT b.id, b.hashtag, b.body, b.creator, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.posts b JOIN mench.users u ON u.id = b.creator WHERE b.id = ANY($1::bigint[])`, [order]), by = new Map(rows.map(r => [N(r.id), r]));
    const lim = await limitsOf(order), forMe = await ai.answeredFor(me, order), parts = [], answers = []; let closed = 0, limited = false, title = '';
    for (const id of order) { const r = by.get(id), words = r ? await ai.readAs(r, me) : null; if (words === null) { if (r) closed++; continue; }
      const own = N(r.creator) === me.id, l = lim.get(id) || [], mine = forMe.has(id) && l.every(u => u === me.id);
      if (!own && !mine && l.length) { closed++; continue; }      // somebody else's words, written for a few: not the member's to open
      if (!title) title = oneLine(String(words).split('\n')[0].replace(/[@#]/g, ''), MOST.title);
      const shown = shownWords(words).slice(0, MOST.each); if (!shown) continue;
      parts.push({ id, name: r.name, words: shown }); if (l.length) limited = true; if (forMe.has(id)) answers.push(id); }
    if (!parts.length) throw new Say(Sx('SayNothingInThatPostIsYoursToShare', "Nothing in that post is yours to share"));
    return { root, tag: (by.get(root) || {}).hashtag || tag, title, parts, closed, limited, answers };
  }
  // Whom it is shared with: { kind, limits: [user ids], names: [...] }
  async function audienceOf(me, to) {
    const kind = AUDIENCES.includes(to && to.kind) ? to.kind : 'me';
    if (kind === 'me') return { kind, limits: [me.id], names: [] };
    if (kind === 'everyone') return { kind, limits: [], names: [] };
    if (kind === 'project') { const mine = await projects(me), p = mine.find(x => String(x.handle).toLowerCase() === String(to.project || '').replace(/^@/, '').toLowerCase());
      if (!p) throw new Say(Sx('SayChooseOneOfYourProjects', "Choose one of your projects")); return { kind, limits: [N(p.id)], names: [p.name] }; }
    const typed = [...new Set((Array.isArray(to.people) ? to.people : String(to.people || '').split(/[\s,;]+/)).map(h => String(h).trim().replace(/^@/, '').toLowerCase()).filter(Boolean))];
    if (!typed.length) throw new Say(Sx('SayNameThePeopleToShareItWithByTheirHandles7lzu', "Name the people to share it with, by their @handles"));
    if (typed.length > MOST.people) throw new Say(Sx('SayPeopleAtTheMost1cj0', "{} people at the most", MOST.people));
    const found = await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE lower(handle) = ANY($1::text[])`, [typed]), missing = typed.filter(h => !found.some(u => u.handle.toLowerCase() === h));
    if (missing.length) throw new Say(Sx('SayThereIsNo6ulg', "There is no @{}", missing[0]));
    const others = found.filter(u => N(u.id) !== me.id); if (!others.length) throw new Say(Sx('SayNameSomebodyOtherThanYourselfOrChooseOnlyYou5edp', "Name somebody other than yourself, or choose only you"));
    return { kind, limits: others.map(u => N(u.id)), names: others.map(u => u.name) };
  }
  const audienceSaid = a => a.kind === 'me' ? Sx('SayOnlyYou87xm', "only you") : a.kind === 'everyone' ? Sx('SayEveryone2erj', "everyone") : a.kind === 'project' ? Sx('SayTheMembersOf4ssg', "the members of {}", a.names[0]) : a.names.join(', ');
  // The context behind the answers: the posts they were told that are open to everyone, and how many were not
  async function contextOf(me, k, answers) {
    if (!k.told || !answers.length) return { open: [], closed: 0 };
    const ids = (await q(`SELECT DISTINCT l.post_out FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.creator = $2 AND l.num = ANY($3::bigint[]) AND l.post_out IS NOT NULL`, [k.told, me.id, answers])).map(r => N(r.post_out));
    const lim = await limitsOf(ids), open = ids.filter(id => !(lim.get(id) || []).length);
    return { open: open.slice(0, MOST.context), closed: ids.length - open.length };
  }
  async function plan(me, body) {
    const k = await ready(), scope = SCOPES.includes(body.scope) ? body.scope : 'post', src = await gather(me, body.from, scope), aud = await audienceOf(me, body.to || {});
    const fit = fitting(src.parts), ctx = body.context ? await contextOf(me, k, src.answers.filter(id => fit.kept.some(p => p.id === id))) : { open: [], closed: 0 };
    const said = [fit.kept.length === 1 ? Sx('SaySharedWithShareResultsACopyOfOnePost89w2', "Shared with Share Results: a copy of one post.") : Sx('SaySharedWithShareResultsACopyOfPosts7y9k', "Shared with Share Results: a copy of {} posts.", fit.kept.length),
      src.closed ? Sx('SayMoreWereWrittenForAFewBySomebodyElseAndAreNo6ve2', "{} more were written for a few by somebody else, and are not in it.", src.closed) : '', fit.over ? Sx('SayMoreDidNotFitOnePost1ess', "{} more did not fit one post.", fit.over) : '',
      body.context ? Sx('SayItLeadsToTheOpenContextPostsTheAnswersWereTo1gxi', "It leads to the {} open context posts the answers were told.", ctx.open.length) + (ctx.closed ? ' ' + Sx('SayContextPostsAreNotOpenToEveryoneAndAreNotInI4ol6', "{} context posts are not open to everyone, and are not in it.", ctx.closed) : '') : ''].filter(Boolean).join(' ');
    const text = copyText({ title: src.title, limits: aud.limits, app: k.app, leads: ctx.open, parts: fit.kept, said });
    return { k, scope, src, aud, fit, ctx, text, wider: src.limited && aud.kind !== 'me' };
  }
  // What would be shared, with whom: nothing is written
  async function read(site, me, body) {
    mayUse(me);
    const p = await plan(me, body);
    return { ok: true, from: p.src.tag, title: p.src.title, posts: p.fit.kept.length, closed: p.src.closed, over: p.fit.over, chars: p.fit.kept.reduce((t, x) => t + x.words.length, 0), to: { kind: p.aud.kind, said: audienceSaid(p.aud) },
      context: !!body.context, open: p.ctx.open.length, held: p.ctx.closed, wider: p.wider, sample: p.fit.kept.map(x => x.name + ':\n' + x.words).join('\n\n').slice(0, MOST.sample) };
  }
  async function share(site, me, body) {
    mayUse(me);
    const p = await plan(me, body);
    if (p.wider && body.confirmed !== true) return { ok: false, ask: Sx('SaySomeOfThisCanBeReadOnlyByYouOrByAFewTodayThe8g1i', "Some of this can be read only by you or by a few today. The copy will be readable by {}. Share it?", audienceSaid(p.aud)) };
    const done = await write(async run => {
      const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: p.text });
      if (p.aud.limits.length && !res.limited) throw new Error('A copy shared with a few was not limited to them');      // never written in the open by mistake: the whole change is taken back
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, p.k.type, me.id, res.id, p.src.root, valueOf(p.aud.kind, !!body.context)]);
      return res; });
    log('member ' + me.id + ' shared a copy of ' + p.fit.kept.length + ' posts with ' + p.aud.kind + (body.context ? ', with ' + p.ctx.open.length + ' open context posts' : ''));
    return { ok: true, post: done.hashtag, posts: p.fit.kept.length, to: { kind: p.aud.kind, said: audienceSaid(p.aud) } };
  }
  // The copies a member shared, the newest first
  async function mine(me, k, only = 0) {
    const rows = await q(`SELECT l.id AS link, l.value, l.num, p.id, p.hashtag, p.body, p.creator, (SELECT o.hashtag FROM mench.posts o WHERE o.id = l.num) AS origin FROM mench.links l JOIN mench.posts p ON p.id = l.post_out
      WHERE l.type = $1 AND l.user_in = $2 AND l.creator = $2 AND p.creator = $2 AND l.user_out IS NULL AND l.post_in IS NULL AND ($3 = 0 OR p.id = $3) ORDER BY l.id DESC LIMIT $4`, [k.type, me.id, only, MOST.list]);
    const lim = await limitsOf(rows.map(r => N(r.id))), all = [...new Set([...lim.values()].flat())].filter(u => u && u !== me.id);
    const names = new Map(all.length ? (await q(`SELECT id, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [all])).map(r => [N(r.id), r.name]) : []), out = [];
    for (const r of rows) { const v = valueRead(r.value); if (!v) continue; const words = await ai.readAs(r, me);
      out.push({ id: N(r.id), post: r.hashtag, title: oneLine(String(words || '').split('\n')[0].replace(/[@#]/g, ''), MOST.title), to: v.to, context: v.context, names: (lim.get(N(r.id)) || []).filter(u => u !== me.id).map(u => names.get(u) || '').filter(Boolean), origin: r.origin || '' }); }
    return out;
  }
  async function page(site, me) {
    mayUse(me);
    const k = await known(), [app] = k.app ? await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about FROM mench.users WHERE id = $1`, [k.app]) : [];
    const ps = await projects(me).catch(() => []), list = k.app && k.type ? await mine(me, k) : [];
    return { ok: true, app: app || { handle: BORN.app, name: BORN.app, about: '' }, projects: ps.map(p => ({ handle: p.handle, name: p.name })), most: { people: MOST.people, posts: MOST.posts },
      list: list.map(x => ({ post: x.post, title: x.title, to: x.to, context: x.context, names: x.names, origin: x.origin })) };
  }
  const count = async me => { if (!me || me.viaKey) return 0; const k = await known(); if (!k.type) return 0;
    return N((await q(`SELECT count(*)::int AS n FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = $2 AND post_out IS NOT NULL`, [k.type, me.id]))[0].n); };
  // Take a share back: asked once more, then the copy is removed. What it was made from was never changed
  async function remove(site, me, body) {
    mayUse(me);
    const k = await ready(), [p] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(body.post || '').replace(/^#/, '')]), [d] = p ? await mine(me, k, N(p.id)) : [];
    if (!d) throw new Say(Sx('SayThatIsNotACopyYouShared', "That is not a copy you shared"));
    if (body.confirmed !== true) return { ok: false, ask: Sx('SayTakeBackTheCopyIsRemovedForEverybodyWhoCould0u4m', "Take {} back? The copy is removed for everybody who could read it. What it was made from stays as it is.", d.title) };
    const r = await manage.removePost(site, { id: me.id, admin: false }, String(d.id), { confirm: '#' + d.post });
    log('member ' + me.id + ' took a shared copy back');
    return { ok: true, removed: true, chains: r.chains };
  }
  async function act(site, me, body) {
    mayUse(me); body = body && typeof body === 'object' ? body : {};
    if (body.do === 'read') return read(site, me, body);
    if (body.do === 'share') return share(site, me, body);
    if (body.do === 'remove') return remove(site, me, body);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { page, count, act, gather, known, MOST };
};
Object.assign(module.exports, { SPEC, REWORD, BORN, MOST, SCOPES, AUDIENCES, shownWords, fitting, copyText, valueOf, valueRead });
