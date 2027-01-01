// App 7694844 on mench.com: Share Results (@ShareResults).
'use strict';
// Share Results: "Share a chat, an answer or a whole run with only you, a space, named people or everyone, with or
// without the context behind it. A shared copy never carries private context."
//
// Sharing here never changes who may read what exists: it writes a copy, an intent of the member's own, and the audience
// they choose is that copy's limits. The intents it was made from stay as they were, so taking a share back is removing
// the copy, and nothing else moves.
//
// What goes into a copy, by fixed rules (no model is asked anything):
//   the member's own intents in what they point at; the answers AI models wrote for them; and what anyone wrote in the
//   open. An intent somebody else wrote for a few (a message to the member, an intent limited to a space) is never copied:
//   it is not the member's to open. It is counted, and the copy says how many were left out.
//   An answer is copied by its own words, without the lines that account for it.
//   The photos, videos and voice notes those intents show are shown by the copy too, each where it stood.
//   "With the context behind it": the copy leads on to the context intents those answers were told (@AITold) that are open
//   to everyone. A context intent with a limit on it is never led to and never copied: it is counted, and said.
// Making words that not everyone can read today readable by more people is asked once more before it is done.
//
// On Mench:
//   the copy          an intent by its member that references @ShareResults, limited to whom they chose (`;@` each)
//   @SharedCopy       a list (listed.js): the copy stands on it for its member. Its number is the intent the copy was made
//                     from, its value whom it was shared with (me, space, people, link, everyone) and whether with context.
//   @SharedLink       a list: while the copy stands on it, whoever has its address reads the copy with no account,
//                     and may keep it as a Word file or a PDF (apps/7694844.outside.js). A copy shared by a link alone is
//                     limited to its member: nobody finds it on the site
const mench = require('../interactions');
const together = require('../together');
const { made } = require('../memory');
const { ANSWERS } = require('../readers');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { idsOf } = require('../born');
const { inert, oneLine } = require('./7663199');        // a text made safe to stand in an intent: no sign in it references anything
const { wordsOf } = require('./7694832');                      // an answer's own words, without the lines at its foot that only reference

const { NEXT, REMOVAL, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, REPLIES = ANSWERS;
const outsideOf = require('./7694844.outside');
const BORN = { app: 'ShareResults', copies: 'SharedCopy', told: 'AITold', link: 'SharedLink' };
const SCOPES = ['intent', 'chat', 'run'], AUDIENCES = ['me', 'space', 'people', 'link', 'everyone'];
const { MARK, mark, marked, unmarked } = outsideOf;
const MOST = require('../numbers')({ intents: 'IntentsSharedAtOnce', each: 'CharactersSharedOfEachIntent', copy: 'CharactersInASharedCopy', people: 'PeopleSharedWithAtOnce',
  list: 'SharedResultsListed', title: 'CharactersInTheTitleOfASharedCopy', context: 'EntitiesAndIntentsNamedInACopy',
  sample: 'CharactersShownBeforeSharing', files: 'PicturesInASharedCopy', shown: 'PicturesShownBeforeSharing',
  photo: ['LargestPictureToShareInMB', 1000000], embed: ['LargestPictureKeptAsItIsInMB', 1000000], photos: ['AllPicturesToShareInMB', 1000000] });

/* ---------- what needs no database ---------- */
// An intent's words as they are copied: an answer without its accounting, and no line that is only a reference (what it replies to, whom it is limited to, what it leads to)
const shownWords = text => wordsOf(text).split('\n').filter(l => !/^[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+(?: "[^"]*")?$/.test(l.trim())).join('\n').replace(/\n{3,}/g, '\n\n').trim();
// The same with the files the intent shows, each marked where it stands; one it names inside a sentence stands under the words
const shownWith = (text, files) => { const m = marked(text, files); return [shownWords(m.text), ...m.left.map(mark)].filter(Boolean).join('\n'); };
// The parts that fit one intent, in their order: { kept, over }
function fitting(parts, most = MOST.copy) { const kept = []; let size = 0; for (const p of parts) { const n = p.name.length + p.words.length + 4; if (size + n > most) break; kept.push(p); size += n; } return { kept, over: parts.length - kept.length }; }
// The copy as an intent: its name, its limits right under it, what it is, the open context it leads to, then each part under who wrote it, and a line in words
const copyText = ({ title, limits, app, leads, parts, said }) => [inert(oneLine(title, MOST.title)).replace(/^[\s`~]+/, '') || '-', ...limits.map(id => ';@' + N(id)), '@' + N(app), ...leads.map(id => '#' + N(id)), '',
  ...parts.map(p => inert(oneLine(p.name, 80)) + ':\n' + inert(p.words).split('\n').map(l => { const m = MARK.exec(l); return m ? '@' + N(m[1]) + (m[2] ? ' ' + m[2] : '') : l; }).join('\n') + '\n'), inert(said)].join('\n');      // (a file it shows is referenced again, by its number)
// The value of a member's link to a copy, and the same read back: { to, context }
const valueOf = (to, context) => to + (context ? ':c' : '');
const valueRead = v => { const [to, more, ...rest] = String(v || '').split(':'); return AUDIENCES.includes(to) && (more === undefined || more === 'c') && !rest.length ? { to, context: more === 'c' } : null; };

module.exports = ({ pool, q, pub, manage, ai, spaces = async () => [], LIMITS = [], sign = async () => '', files = { among: async () => new Map(), read: async () => null, shrink: async () => null, send: null }, log = () => {} }) => {
  const { Say } = pub;
  async function write(work) {                               // one change, under the writer lock
    return together(pool, work);
  }
  const known = () => made('the entities of Share Results', async () => {
    const at = await idsOf(q, Object.values(BORN)), v = Object.fromEntries(Object.entries(BORN).map(([k, b]) => [k, N(at[b.toLowerCase()]) || 0]));
    return v;
  });
  const outside = outsideOf({ q, sign, list: async () => (await known()).link });
  const ready = async () => { const k = await known(); if (!k.app || !k.copies) throw new Say(Sx('SayShareResultsIsNotSetUpOnThisMenchYet4j83', "{Share Results} is not set up on this {Mench} yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  // the limits each of these intents carries: Map intent -> [the entities it is limited to]
  async function limitsOf(ids, run = q) { const out = new Map(); if (!ids.length) return out;
    for (const r of await mench.links(run, { intent_in: ids, entity_type: LIMITS, intent_out: mench.NONE }, 'intent_in, entity_in')) { const k = N(r.intent_in); if (!out.has(k)) out.set(k, []); out.get(k).push(N(r.entity_in) || 0); }
    return out; }

  // The photos, videos and voice notes these intents show: Map(intent → Map(handle, small → { id, handle, url, kind, sealed }))
  async function filesAt(ids) {
    const out = new Map(); if (!ids.length) return out;
    const rows = await mench.links(q, { intent_in: ids, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in', 'id'), all = await files.among([...new Set(rows.map(r => N(r.entity_in)))]);
    for (const r of rows) { const f = all.get(N(r.entity_in)), k = N(r.intent_in); if (!f) continue; if (!out.has(k)) out.set(k, new Map()); out.get(k).set(f.handle.toLowerCase(), { ...f, id: N(r.entity_in) }); }
    return out;
  }

  // What the member points at, intent by intent: { root, title, parts: [{ id, name, words }], files: Map(id → a file its words mark), closed, limited, answers }
  async function gather(me, typed, scope) {
    const tag = String(typed || '').trim().replace(/^#/, '');
    if (!/^[A-Za-z0-9]{1,60}$/.test(tag)) throw new Say(Sx('SayPointItAtAnIntentByItsHashtag4j7n', "Point it at {an intent} by its #{hashtag}"));
    const [p] = await mench.intents(q, { named: tag }, 'id');
    if (!p) throw new Say(Sx('SayThereIsNoIntent3tfz', "There is no {intent} #{}", tag));
    const path = scope === 'chat' ? await ai.pathUp(N(p.id)) : [N(p.id)], root = path[path.length - 1], order = [root], seen = new Set(order);
    if (scope !== 'intent') for (let i = 0; i < order.length && order.length < MOST.intents; i++) {
      const kids = await q(`SELECT x FROM (SELECT l.intent_in AS x, l.id FROM mench.active_links l WHERE l.intent_out = $1 AND l.entity_type = ANY($2::bigint[]) AND l.entity_in IS NULL AND l.entity_out IS NULL
        UNION ALL SELECT l.intent_out AS x, l.id FROM mench.active_links l WHERE l.intent_in = $1 AND l.entity_type = $3 AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL) k ORDER BY id`, [order[i], REPLIES, NEXT]);
      for (const k of kids) { const id = N(k.x); if (!seen.has(id) && order.length < MOST.intents) { seen.add(id); order.push(id); } }
    }
    const rows = await mench.intents(q, { with: { u: 'entity_creator' }, id: order }, `p.id, p.hashtag, p.body, p.entity_creator AS creator, coalesce(nullif(u.name, ''), u.handle) AS name`), by = new Map(rows.map(r => [N(r.id), r]));
    const lim = await limitsOf(order), forMe = await ai.answeredFor(me, order), at = await filesAt(order), shows = new Map(), parts = [], answers = []; let closed = 0, limited = false, title = '';
    for (const id of order) { const r = by.get(id), words = r ? await ai.readAs(r, me) : null; if (words === null) { if (r) closed++; continue; }
      const own = N(r.creator) === me.id, l = lim.get(id) || [], mine = forMe.has(id) && l.every(u => u === me.id);
      if (!own && !mine && l.length) { closed++; continue; }      // somebody else's words, written for a few: not the member's to open
      if (!title) title = titleOf(words, at.get(id));
      const shown = shownWith(words.slice(0, MOST.each * 2), at.get(id)), long = shown.length > MOST.each ? shown.slice(0, MOST.each).replace(/\ue000\d*$/, '') : shown; if (!long) continue;
      for (const f of (at.get(id) || new Map()).values()) shows.set(f.id, f);
      parts.push({ id, name: r.name, words: long }); if (l.length) limited = true; if (forMe.has(id)) answers.push(id); }
    if (!parts.length) throw new Say(Sx('SayNothingInThatIntentIsYoursToShare', "Nothing in that {intent} is yours to share"));
    return { root, tag: (by.get(root) || {}).hashtag || tag, title, parts, files: shows, closed, limited, answers };
  }
  // An intent's title: its first line, or the first in words where that one only shows a photo
  const titleOf = (words, at) => oneLine((unmarked(marked(String(words), at).text).split('\n')[0] || String(words).split('\n')[0]).replace(/[@#]/g, ''), MOST.title);
  // Whom it is shared with: { kind, limits: [entity ids], names: [...] }
  async function audienceOf(me, to) {
    const kind = AUDIENCES.includes(to && to.kind) ? to.kind : 'me';
    if (kind === 'me' || kind === 'link') return { kind, limits: [me.id], names: [] };      // (by a link alone: on the site its member's own)
    if (kind === 'everyone') return { kind, limits: [], names: [] };
    if (kind === 'space') { const mine = await spaces(me), p = mine.find(x => String(x.handle).toLowerCase() === String(to.space || '').replace(/^@/, '').toLowerCase());
      if (!p) throw new Say(Sx('SayChooseOneOfYourSpaces', "Choose one of your {spaces}")); return { kind, limits: [N(p.id)], names: [p.name] }; }
    const typed = [...new Set((Array.isArray(to.people) ? to.people : String(to.people || '').split(/[\s,;]+/)).map(h => String(h).trim().replace(/^@/, '').toLowerCase()).filter(Boolean))];
    if (!typed.length) throw new Say(Sx('SayNameThePeopleToShareItWithByTheirHandles7lzu', "Name the people to share it with, by their @{handles}"));
    if (typed.length > MOST.people) throw new Say(Sx('SayPeopleAtTheMost1cj0', "{} people at the most", MOST.people));
    const found = await mench.entities(q, { named: typed }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), missing = typed.filter(h => !found.some(u => u.handle.toLowerCase() === h));
    if (missing.length) throw new Say(Sx('SayThereIsNo6ulg', "There is no @{}", missing[0]));
    const others = found.filter(u => N(u.id) !== me.id); if (!others.length) throw new Say(Sx('SayNameSomebodyOtherThanYourselfOrChooseOnlyYou5edp', "Name somebody other than yourself, or choose only you"));
    return { kind, limits: others.map(u => N(u.id)), names: others.map(u => u.name) };
  }
  const audienceSaid = a => a.kind === 'me' ? Sx('SayYouAndAdministrators5smg', "you and {administrators}") : a.kind === 'link' ? Sx('SayWhoeverHasItsLink5wz7', "whoever has its link") : a.kind === 'everyone' ? Sx('SayEveryone2erj', "everyone") : a.kind === 'space' ? Sx('SayTheMembersOf4ssg', "the {members} of {}", a.names[0]) : a.names.join(', ');
  // The context behind the answers: the intents they were told that are open to everyone, and how many were not
  async function contextOf(me, k, answers) {
    if (!k.told || !answers.length) return { open: [], closed: 0 };
    const ids = (await mench.links(q, { entity_type: LISTED, entity_out: k.told, entity_creator: me.id, intent_in: answers, intent_out: mench.SOME }, 'DISTINCT l.intent_out')).map(r => N(r.intent_out));
    const lim = await limitsOf(ids), open = ids.filter(id => !(lim.get(id) || []).length);
    return { open: open.slice(0, MOST.context), closed: ids.length - open.length };
  }
  async function plan(me, body) {
    const k = await ready(), scope = SCOPES.includes(body.scope) ? body.scope : 'intent', src = await gather(me, body.from, scope), aud = await audienceOf(me, body.to || {});
    const fit = fitting(src.parts); let pictures = 0; fit.kept = fit.kept.map(p => ({ ...p, words: p.words.split('\n').filter(l => !MARK.test(l) || ++pictures <= MOST.files).join('\n') })).filter(p => p.words.trim());
    const shows = fit.kept.flatMap(p => p.words.split('\n')).map(l => MARK.exec(l)).filter(Boolean).map(m => src.files.get(N(m[1]))).filter(Boolean), ctx = body.context ? await contextOf(me, k, src.answers.filter(id => fit.kept.some(p => p.id === id))) : { open: [], closed: 0 };
    const said = [fit.kept.length === 1 ? Sx('SaySharedWithShareResultsACopyOfOneIntent6qq5', "Shared with {Share Results}: a copy of one {intent}.") : Sx('SaySharedWithShareResultsACopyOfIntents7woy', "Shared with {Share Results}: a copy of {} {intents}.", fit.kept.length),
      src.closed ? Sx('SayMoreWereWrittenForAFewBySomebodyElseAndAreNo6ve2', "{} more were written for a few by somebody else, and are not in it.", src.closed) : '', fit.over ? Sx('SayMoreDidNotFitOneIntent9y0u', "{} more did not fit one {intent}.", fit.over) : '',
      body.context ? Sx('SayItLeadsToTheOpenContextIntentsTheAnswersWere5vpi', "It leads to the {} open {context} {intents} the answers were told.", ctx.open.length) + (ctx.closed ? ' ' + Sx('SayContextIntentsAreNotOpenToEveryoneAndAreNotI6aaz', "{} {context} {intents} are not open to everyone, and are not in it.", ctx.closed) : '') : ''].filter(Boolean).join(' ');
    const text = copyText({ title: src.title, limits: aud.limits, app: k.app, leads: ctx.open, parts: fit.kept, said });
    return { k, scope, src, aud, fit, shows, unshown: pictures - shows.length, ctx, text, wider: src.limited && aud.kind !== 'me' };
  }
  // What would be shared, with whom: nothing is written
  async function read(site, me, body) {
    mayUse(me);
    const p = await plan(me, body);
    return { ok: true, from: p.src.tag, title: p.src.title, intents: p.fit.kept.length, closed: p.src.closed, over: p.fit.over, chars: p.fit.kept.reduce((t, x) => t + unmarked(x.words).length, 0), files: p.shows.length, unshown: p.unshown, shows: p.shows.slice(0, MOST.shown).map(f => ({ url: f.url, kind: f.kind })), to: { kind: p.aud.kind, said: audienceSaid(p.aud) },
      context: !!body.context, open: p.ctx.open.length, held: p.ctx.closed, wider: p.wider, sample: p.fit.kept.map(x => x.name + ':\n' + unmarked(x.words)).join('\n\n').slice(0, MOST.sample) };
  }
  async function share(site, me, body) {
    mayUse(me);
    const p = await plan(me, body), byLink = p.aud.kind === 'link'; if (byLink && !p.k.link) throw new Say(Sx('SayShareResultsIsNotSetUpOnThisMenchYet4j83', "{Share Results} is not set up on this {Mench} yet"));
    if (p.wider && body.confirmed !== true) return { ok: false, ask: Sx('SaySomeOfThisCanBeReadOnlyByYouOrByAFewTodayThe8g1i', "Some of this can be read only by you or by a few today. The copy will be readable by {}. Share it?", audienceSaid(p.aud)) };
    const done = await write(async run => {
      const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: p.text });
      if (p.aud.limits.length && !res.limited) throw new Error('A copy shared with a few was not limited to them');      // never written in the open by mistake: the whole change is taken back
      await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: p.k.copies, intent_out: res.id, num: p.src.root, value: valueOf(p.aud.kind, !!body.context) });
      return { ...res, link: byLink ? await linkTo(run, site, me, p.k, res.id) : 0 }; });
    log('member ' + me.id + ' shared a copy of ' + p.fit.kept.length + ' intents with ' + p.aud.kind + (body.context ? ', with ' + p.ctx.open.length + ' open context intents' : ''));
    return { ok: true, intent: done.hashtag, intents: p.fit.kept.length, to: { kind: p.aud.kind, said: audienceSaid(p.aud) }, link: done.link ? await outside.tokenOf(done.link) : '' };
  }
  const linkTo = async (run, site, me, k, intent) => await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: k.link, intent_out: intent });
  // A copy's link made, or taken back: its address then opens nothing. Asked once more either way
  async function link(site, me, body) {
    mayUse(me);
    const k = await ready(), d = await copyOf(me, k, body.intent), had = (await outside.standing(me, [d.id])).get(d.id); if (!k.link) throw new Say(Sx('SayShareResultsIsNotSetUpOnThisMenchYet4j83', "{Share Results} is not set up on this {Mench} yet"));
    if (!!body.on === !!had) return { ok: true, link: had ? had.token : '' };
    if (body.confirmed !== true) return { ok: false, ask: body.on ? Sx('SayMakeALinkToWhoeverHasItReadsTheCopyWithNoAcc08jg', "Make a link to {}? Whoever has it reads the copy, with no account, until you take it back.", d.title) : Sx('SayTakeTheLinkToBackWhoeverHasItReadsNothingFro8uxs', "Take the link to {} back? Whoever has it reads nothing from then on. The copy itself stays.", d.title) };
    const id = await write(async run => body.on ? linkTo(run, site, me, k, d.id) : (await mench.takeBack(run, site.id, me.id, had.id), 0));
    log('member ' + me.id + (body.on ? ' made a link to a copy' : ' took a link to a copy back')); return { ok: true, link: id ? await outside.tokenOf(id) : '' };
  }

  /* ---------- a copy outside the site ---------- */
  // A copy as it is laid out for somebody else: its title, who shared it and when, its words, the files it shows, and the open context it leads to. src(file) → the address it is read from
  async function laidOut(row, { by, at, site, where, src }) {
    const files = (await filesAt([N(row.id)])).get(N(row.id)) || new Map(), lines = String(await ai.readAs(row, { id: N(row.creator) }) || '').replace(/\u2060/g, '').split('\n');
    const foot = N(row.version) === N(row.id) && lines.length > 1 ? lines.pop() : '';      // the last line of a copy nobody has changed since is what Share Results wrote about it, and stands at the foot
    const words = shownWith(['', ...lines.slice(1)].join('\n'), files), said = [...new Set(words.split('\n').map(l => l.trim()).filter(l => /^.{1,80}:$/.test(l)))];
    const names = said.length ? new Set((await mench.entities(q, { if: `coalesce(nullif(name, ''), handle) = ANY(:x::text[])`, given: { x: said.map(l => l.slice(0, -1)) } }, `DISTINCT coalesce(nullif(name, ''), handle) AS name`)).map(r => r.name + ':')) : new Set();      // the lines that say who wrote what follows: an entity goes by that name
    const leads = await mench.links(q, { with: { p: 'intent_out' }, intent_in: row.id, entity_type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE, 'p.body': mench.SOME }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator', 'l.num NULLS LAST, l.id'), lim = await limitsOf(leads.map(r => N(r.id)));
    const title = oneLine(lines[0], MOST.title) || '#' + row.hashtag;
    return { title, by, at, site, said: foot, blocks: untitled(outsideOf.blocksOf(words, names, new Map([...files.values()].map(f => [f.id, { ...f, href: src(f) }]))), title), more: leads.filter(r => !(lim.get(N(r.id)) || []).length).map(r => ({ title: oneLine(String(r.body).split('\n')[0].replace(/[@#]\S+/g, ' '), MOST.title) || '#' + r.hashtag, href: where + '/' + r.hashtag })) };
  }
  // the first intent's own title stands as the title already: it is not said twice
  const untitled = (blocks, title) => { const i = blocks.findIndex(b => b.kind !== 'who'), b = blocks[i]; if (!b || b.kind !== 'text' || i > 1 || oneLine(b.lines[0], MOST.title) !== title) return blocks; return b.lines.length > 1 ? blocks.map(x => (x === b ? { ...b, lines: b.lines.slice(1) } : x)) : blocks.filter(x => x !== b || blocks.length < 3); };
  // the photos of a Word file, small enough to be sent: each read once, and made smaller where it is large or of a kind Word does not show
  async function photos(blocks) {
    let left = MOST.photos;
    for (const b of blocks) { if (b.kind !== 'file' || b.file.kind !== 'photo' || left <= 0) continue;
      const got = await files.read(b.file.url, MOST.photo).catch(() => null); if (!got || !got.bytes) continue; left -= got.bytes.length;
      const fits = /^(jpg|png|gif)$/.test(got.ext), small = fits && got.bytes.length <= MOST.embed ? null : await files.shrink(got.bytes, got.ext, 1600).catch(() => null), bytes = small || (fits ? got.bytes : null), size = outsideOf.sizeOf(bytes);
      if (size) b.file.photo = { bytes, ext: small ? 'jpg' : got.ext, ...size }; }
  }
  async function send(res, d, { as, tz, file = '', where, now = false, head = false }) {
    if (as === 'word') await photos(d.blocks);
    const nonce = require('crypto').randomBytes(12).toString('base64'), body = as === 'word' ? outsideOf.word(d, tz) : Buffer.from(outsideOf.page(d, { home: where + '/about', file, now, nonce }));
    res.writeHead(200, { 'content-type': as === 'word' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'text/html; charset=utf-8', 'content-length': body.length, 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
      ...(as === 'word' ? { 'content-disposition': 'attachment; filename="shared.docx"; filename*=UTF-8\'\'' + encodeURIComponent(outsideOf.fileName(d.title)) } : { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' https:; media-src 'self' https:; script-src 'nonce-" + nonce + "'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" }) });
    return res.end(head ? undefined : body);
  }
  // /shared/<address> for whoever has it, with no account: the copy as a page, with .docx after it as a Word file, and with a file's name after it a file it shows that is kept sealed
  async function byLink(req, res, site, token, { as = '', file = '', tz = 0, where }) {
    const c = await outside.open(token), head = req.method === 'HEAD', nameOf = f => f.url.split('/').pop();
    if (c && file && files.send && [...((await filesAt([c.intent.id])).get(c.intent.id) || new Map()).values()].some(f => f.sealed && nameOf(f) === file)) return files.send(req, res, file);
    if (!c || file) { res.writeHead(404, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" }); return res.end(head ? undefined : outsideOf.gone(where + '/about')); }
    const here = where + '/shared/' + token; return send(res, await laidOut(c.intent, { by: c.by, at: c.since, site: site.name, where, src: f => (f.sealed ? here + '/' + nameOf(f) : f.url) }), { as, tz, where, head, file: here + '.docx' });
  }
  // The member's own: a copy they shared, or what they point at with no copy made, as a Word file or as a page that prints
  async function file(res, site, me, arg, where) {
    mayUse(me);
    const k = await ready(), as = arg('as') === 'word' ? 'word' : 'page', tz = arg('tz'), src = f => (f.sealed ? where + f.url : f.url); let d;
    if (arg('intent')) { const c = await copyOf(me, k, arg('intent')), [row] = await mench.intents(q, { with: { c: 'version' }, id: c.id }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version, c.time'); d = await laidOut(row, { by: me.name || me.handle, at: row.time, site: site.name, where, src }); }
    else { const p = await plan(me, { from: arg('from'), scope: arg('scope'), to: { kind: 'me' } }), of = new Map([...p.src.files.values()].map(f => [f.id, { ...f, href: src(f) }])); d = { title: p.src.title, by: '', at: new Date(), site: site.name, blocks: untitled(p.fit.kept.flatMap(x => [{ kind: 'who', text: x.name }, ...outsideOf.blocksOf(x.words, undefined, of)]), p.src.title), more: [] }; }
    return send(res, d, { as, tz, where, now: as === 'page' });
  }
  // one of the copies a member shared, by its hashtag
  async function copyOf(me, k, tag) {
    const [p] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '') }, 'id'), [d] = p ? await mine(me, k, N(p.id)) : [];
    if (!d) throw new Say(Sx('SayThatIsNotACopyYouShared', "That is not a copy you shared")); return d;
  }
  // The copies a member shared, the newest first
  async function mine(me, k, only = 0) {
    const rows = await mench.links(q, { with: { p: 'intent_out' }, entity_type: LISTED, entity_out: k.copies, entity_in: me.id, entity_creator: me.id, 'p.entity_creator': me.id, intent_in: mench.NONE, if: '(:only = 0 OR p.id = :only)', given: { only } }, 'l.id AS link, l.value, l.num, p.id, p.hashtag, p.body, p.entity_creator AS creator, (SELECT o.hashtag FROM mench.active_intents o WHERE o.id = l.num) AS origin', 'l.id DESC', MOST.list);
    const lim = await limitsOf(rows.map(r => N(r.id))), all = [...new Set([...lim.values()].flat())].filter(u => u && u !== me.id);
    const names = new Map(all.length ? (await mench.entities(q, { id: all }, `id, coalesce(nullif(name, ''), handle) AS name`)).map(r => [N(r.id), r.name]) : []), out = [];
    for (const r of rows) { const v = valueRead(r.value); if (!v) continue; const words = await ai.readAs(r, me);
      out.push({ id: N(r.id), intent: r.hashtag, title: oneLine(String(words || '').split('\n')[0].replace(/[@#]/g, ''), MOST.title), to: v.to, context: v.context, names: (lim.get(N(r.id)) || []).filter(u => u !== me.id).map(u => names.get(u) || '').filter(Boolean), origin: r.origin || '' }); }
    return out;
  }
  async function page(site, me) {
    mayUse(me);
    const k = await known(), [app] = k.app ? await mench.entities(q, { id: k.app }, `handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about`) : [];
    const ps = await spaces(me).catch(() => []), list = k.app && k.copies ? await mine(me, k) : [], links = await outside.standing(me, list.map(x => x.id));
    return { ok: true, app: app || { handle: BORN.app, name: BORN.app, about: '' }, spaces: ps.map(p => ({ handle: p.handle, name: p.name })), most: { people: MOST.people, intents: MOST.intents },
      list: list.map(x => ({ intent: x.intent, title: x.title, to: x.to, context: x.context, names: x.names, origin: x.origin, link: (links.get(x.id) || {}).token || '' })) };
  }
  const count = async me => { if (!me || me.viaKey) return 0; const k = await known(); if (!k.copies) return 0;
    return N((await mench.links(q, { entity_type: LISTED, entity_out: k.copies, entity_in: me.id, entity_creator: me.id, intent_out: mench.SOME }, 'count(*)::int AS n'))[0].n); };
  // Take a share back: asked once more, then the copy is removed. What it was made from was never changed
  async function remove(site, me, body) {
    mayUse(me);
    const k = await ready(), d = await copyOf(me, k, body.intent);
    if (body.confirmed !== true) return { ok: false, ask: Sx('SayTakeBackTheCopyIsRemovedForEverybodyWhoCould0u4m', "Take {} back? The copy is removed for everybody who could read it. What it was made from stays as it is.", d.title) };
    const r = await manage.removeIntent(site, { id: me.id, admin: false }, String(d.id), { confirm: '#' + d.intent });
    log('member ' + me.id + ' took a shared copy back');
    return { ok: true, removed: true, interactions: r.interactions };
  }
  async function act(site, me, body) {
    mayUse(me); body = body && typeof body === 'object' ? body : {};
    if (body.do === 'read') return read(site, me, body);
    if (body.do === 'share') return share(site, me, body);
    if (body.do === 'link') return link(site, me, body);
    if (body.do === 'remove') return remove(site, me, body);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { page, count, act, gather, known, byLink, file, MOST };
};
Object.assign(module.exports, { BORN, MOST, SCOPES, AUDIENCES, shownWords, shownWith, fitting, copyText, valueOf, valueRead });
