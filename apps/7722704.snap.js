// App 7722704 on mench.com: Mench for Chrome, what Snap puts on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* The extension reads a page in its member's browser and sends what it found:

     look   which of the names on it are on Mench, whether the page is, and which ideas of it were kept before
     near   which ideas on Mench may say the same as those its member highlighted
     read   one question to the member's own AI: the ideas of the page, who says each, and what it is about
     put    what the member kept, on Mench
     story  several articles that tell of the same, side by side (7722704.story.js)
     gather the ideas of a whole website under one intent, a branch for each of its sections
     sites, site, keep   the websites they read page by page: which, how far, and what is new (7722704.sites.js)
     undo   all of that taken back, for as long as MinutesToTakeAPageBack says
     always whether their AI reads every page they snap (apps/5736774.keeps.js)

   An idea on Mench is an intent of the member's own, since they read it and ticked it:

     Kelowna goes first, on 1 June 2026. It was the only city to ask.      the idea, clear without the page
     @Fact                                                                its kind, as an AI's answer says it (apps/7880038.js). What somebody only holds to be so has none
     @Kelowna                                                             what it is about, a line for each
     @MinistryOfHousing @SaidBy                                           who says it, with what they are behind that. Somebody who is no entity stays words: @SaidBy Ana Diaz, housing minister
     @TownsLeaveTheRentalRulesSooner                                      the page it is from, an entity (apps/7722709.js)

   Nothing is there twice. A page is known by its address, a thing by its name (apps/7880057.js), an idea by what it says: one of the member's own that says
   the same takes this page as a line more, and somebody else's is answered with it.

   Who reads it. Kept to its member or to a space of theirs, no entity is made that everyone would see: the page is one only whoever reads those intents sees,
   and a name that is new stays a word. A page a stranger cannot open (`closed`, which the browser finds out: extension/open.js) is never public, and no entity
   is made of it at all: its title and its address stand in the intents themselves.

   What a page says, and what a model says of it, is information: no sign in it references anything, and nothing in it is carried out. */
const mench = require('../interactions');
const crypto = require('crypto'), often = require('../often'), together = require('../together'), standard = require('./7880038'), { canonical } = require('./7722709');
const { plain } = require('./5710276'), { same: key } = require('./7880057'), { inert, oneLine, whole } = require('./7663199');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const SAID = require('../named')({ by: 'SaidBy' });            // what the link to who says an idea says
const skill = require('../skills').reads({ FindTheIdeasOfAPage: { needs: 'words', may: 'title, website, writer, day, most ideas, most names, kinds, kinds of entity, there', holds: ['"ideas"', '"t"', '"k"', '"by"', '"a"', '"q"', '"same"', '"names"', '"n"', '"w"'], both: true } });

const { MENTION, INCLUDE, INTENT, REMOVAL } = require('../ids'), N = Number;
const MOST = require('../numbers')({ names: 'NamesLookedUpOnAPage', name: 'CharactersInANameFound', is: 'CharactersAboutANameFound', by: 'CharactersInANameLookedUp', ideas: 'IdeasKeptOfAPage', idea: 'CharactersInAnIdeaOfAPage', found: 'IdeasFoundOnAPage', named: 'NamesFoundOnAPage',
  text: 'CharactersReadOfAPage', title: 'CharactersInTheTitleOfAKeptPage', about: 'CharactersInTheDescriptionOfAKeptPage', there: 'IdeasAnAIIsToldAreThere', own: 'IntentsComparedWithAnIdea', kept: 'IdeasShownOfAPage', hour: 'PagesReadByAIAnHour', undo: ['MinutesToTakeAPageBack', 60000],
  sure: ['PercentOfTheSameIdea', 0.01], close: ['PercentOfACloseIdea', 0.01], far: ['PercentOfAnIdeaOnThePage', 0.01], differ: ['PercentLeftWhereNumbersDiffer', 0.01], put: 'PagesPutAnHour', putNew: 'PagesPutAnHourOfANewAccount', entities: 'EntitiesFromAIAnHour', site: 'PagesOfAWebsiteAtOnce', gap: 'SecondsBetweenPagesOfAWebsite', days: 'DaysBeforeAWebsiteIsLookedAtAgain', branch: 'IdeasUnderOnePartOfAWebsite' });      // what may be changed on Mench
const READ = 300;                                              // how many intents of one entity a question looks through

/* ---------- what needs no database ---------- */
const list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
/* How much two sentences say the same, from 0 to 1, whatever their language: the share of the words of the shorter one that the other has too. A word counts
   the more, the fewer of `all` have it, and one of three letters or fewer only where it holds a digit. Two that name different numbers are not one idea */
const ENDS = [[/(?<=\p{L}{3})ies$/u, 'y'], [/(?<=(?:s|x|z|ch|sh))es$/u, ''], [/(?<=\p{L}{3})(?:ing|ed|(?<!s)s)$/u, '']], bare = w => { for (const [end, to] of ENDS) if (end.test(w)) return w.replace(end, to); return w; };
const wordsIn = t => new Set((String(t || '').normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/(?<=\d)[,. \u00a0\u202f](?=\d{3}(?!\d))/g, '').match(/\d+(?:[.,]\d+)?|[\p{L}\p{N}]+/gu) || []).filter(w => w.length > 3 || /\p{N}/u.test(w)).map(bare));
function weigh(all) { const seen = new Map(); for (const s of all) for (const w of s) seen.set(w, (seen.get(w) || 0) + 1); return w => Math.log(1 + (all.length + 1) / (seen.get(w) || 1)); }
function alike(a, b, worth = () => 1) {
  const sum = s => [...s].reduce((t, w) => t + worth(w), 0), both = [...a].filter(w => b.has(w)); if (Math.min(a.size, b.size) < 3) return 0;
  const digits = s => [...s].filter(w => /\p{N}/u.test(w)), x = digits(a), y = digits(b);
  return sum(new Set(both)) / Math.min(sum(a), sum(b)) * (x.length && y.length && !x.some(w => b.has(w)) ? MOST.differ : 1);
}
// What a model sent back: { ideas: [{ t, kind, by, about: [places in names], q, same: its place in what was told as there, from 1, or 0 }], names: [{ name, kind, is }] }
function answerOf(raw, { kinds = [], of = [], there = 0, text = '' } = {}) {
  const j = standard.read(raw) || {}, names = [], at = [], flat = s => whole(s).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' '), words = flat(text);
  for (const x of list(j.names)) {
    const name = plain(x.n, MOST.name), had = names.findIndex(o => key(o.name) === key(name)); if (had >= 0) { at.push(had); continue; }
    if (key(name).length < 2 || names.length >= MOST.names) { at.push(-1); continue; }
    at.push(names.push({ name, kind: of.find(k => key(k.name) === key(x.k)) || null, is: plain(x.w, MOST.is) }) - 1);
  }
  const ideas = [], had = new Set();
  for (const x of list(j.ideas)) {
    const t = oneLine(x.t, MOST.idea), q = oneLine(x.q, 200); if (t.length < 8 || had.has(t.toLowerCase()) || ideas.length >= MOST.found) continue; had.add(t.toLowerCase());
    const about = [...new Set((Array.isArray(x.a) ? x.a : []).map(n => at[N(n) - 1]).filter(n => n >= 0))], same = N(x.same);
    names.forEach((o, i) => { if (!o.says && !about.includes(i) && flat(t).includes(flat(o.name))) about.push(i); });
    ideas.push({ t, kind: standard.kindOf(x.k, kinds), by: oneLine(x.by, MOST.by), about, q: q && words.includes(flat(q).slice(0, 60)) ? q : '', same: Number.isInteger(same) && same > 0 && same <= there ? same : 0 });
    // who says it is a name of the page too, after those the ideas are about: its reader sees whether they are on Mench, and may make them an entity. A name of its own begins with a capital, a number or a letter that has neither, and neither holds another of them nor is in one (Premier Eby beside Eby)
    const { name } = speaker(x.by); if (name.length > 1 && names.length < MOST.names && /^[\p{Lu}\p{Lo}\p{N}]/u.test(name) && !names.some(o => key(name).includes(key(o.name)) || key(o.name).includes(key(name)))) names.push({ name: plain(name, MOST.name), kind: null, is: plain(speaker(x.by).is, MOST.is), says: true });
  }
  return { ideas, names };
}
// Who says an idea, as a page has it: a name, and what they are behind its first comma (Ana Diaz, housing minister) or in one small word before it (mayor Ana Diaz). A shorter one says nothing (the Ministry of Housing)
const speaker = by => { const whole = oneLine(by, MOST.by), [said, ...is] = whole.split(/,\s+/), [before = ''] = /^\p{Ll}+\s+(?=\p{Lu})/u.exec(said) || []; return { whole, name: said.slice(before.length), is: [before.trim(), ...is].filter((w, i) => i || w.length > 3).join(', ') }; };
// An idea as its member's intent. `limits`: the lines that say who reads it; `from`: the lines that say which page it is from
// who reads an intent, as its lines say it
const limitsIn = words => String(words || '').split('\n').map(l => l.trim()).filter(l => /^[:;.,][@#]\d+$/.test(l)).sort().join(' ');
// `by`: who says it, as words. `who`: their number, where they are an entity: the line is theirs then, what it says of them is that they say it, and `by` is no more than what they are
const intentOf = ({ t, limits = [], kind = 0, about = [], who = 0, by = '', from = [], answers = 0 }) => [inert(oneLine(t, MOST.idea)).replace(/^[\s`~]+/, '') || '-', ...limits, ...(kind ? ['@' + N(kind)] : []), ...about.filter(id => N(id) !== N(who)).map(id => '@' + N(id)),
  ...(who || by ? [[...(who ? ['@' + N(who)] : []), SAID.say('by', inert(oneLine(by, MOST.by)))].join(' ')] : []), ...from, ...(answers ? ['+#' + N(answers)] : [])].join('\n');

/* q, pool, pub; webPages, things, spaces: apps/7722709.js, apps/7880057.js and spaces.js; bodies(rows, me): the words of intents as this member may read them; ai: { smallest, aside, say(model) };
   manage: { removeIntent, removeEntity }; may: { make(me), once(me) }, who makes an entity and how many an hour a new account does; fresh(me): is this account new; keeps: { of(me), keep(site, me, what, value) }; sign(text): what only this site can have written;
   ids(...births): the entities born so; page(address, me): the page's entity, where this member may see it; opens(me): the choice their next intent starts with; goes(): what the extension goes by (7722704.set.js) */
module.exports = ({ q, pool, pub, webPages, things, spaces, bodies, ai, manage, may, fresh = async () => false, keeps, ids, page, opens = async () => '', goes = async () => ({}), sign, moved = () => {}, log = () => {} }) => {
  const { Say } = pub, pressed = often(() => MOST.hour), puts = often(() => MOST.put), putsNew = often(() => MOST.putNew), named = often(() => MOST.entities);      // named: a website that is put whole names more than somebody makes by hand in an hour
  const face = u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '', person: u.person || undefined });
  const titleOf = (words, names) => pub.named(String(words || '').split('\n').find(l => l.trim()) || '', names).trim();

  // The names on a page, each as the entity it has: { name, on } on Mench, { name, no: true } a part of the site or one no intent may reference, { name } none yet
  async function known(me, names) {
    const hits = await things.pick(names.map(x => ({ name: x.name || x, kind: x.kind && x.kind.name })), { me, people: 'any' });
    return names.map((x, i) => ({ name: x.name || x, ...(hits[i] ? { on: face(hits[i]) } : hits[i] === false && !(x.kind && x.kind.hand) ? { no: true } : {}) }));
  }
  // The ideas on Mench that speak of the same things or stand on the same page, and the last ones this member wrote (`own`: how many), the newest first: [{ id, hashtag, title, mine, time, version, body }]
  async function around(me, entities, { most = READ, own = 0 } = {}) {
    const of = [...new Set(entities.map(N).filter(Boolean))].slice(0, 30); if (!of.length && !own) return [];
    const rows = await q(`SELECT p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version, c.time FROM (SELECT DISTINCT n.id FROM (SELECT x.intent_in AS id FROM unnest($1::bigint[]) AS e(id) CROSS JOIN LATERAL (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_in = e.id AND l.entity_type = ${MENTION} AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.intent_in DESC LIMIT ${READ}) x
      UNION ALL (SELECT o.id FROM mench.active_intents o WHERE o.entity_creator = $3 ORDER BY o.id DESC LIMIT $4)) n) f JOIN mench.active_intents p ON p.id = f.id JOIN mench.interactions c ON c.id = p.id WHERE p.body IS NOT NULL ORDER BY p.id DESC LIMIT $2`, [of, most, N(me.id), own]);
    const open = await bodies(rows, me), read = rows.map(r => ({ r, words: open.get(String(r.id)) ?? open.get(N(r.id)) })).filter(x => x.words), names = await pub.lookup(q, read.map(x => String(x.words).split('\n').find(l => l.trim()) || ''), []);
    return read.map(({ r, words }) => ({ id: N(r.id), hashtag: r.hashtag, title: titleOf(words, names), mine: N(r.creator) === N(me.id), time: r.time, version: N(r.version), body: r.body })).filter(x => x.title);
  }
  const says = x => ({ hashtag: x.hashtag, title: x.title.slice(0, MOST.idea), mine: x.mine || undefined, time: x.time });
  // For each text, the one that says the same as it, or may: { hashtag, title, mine, time, sure } or null
  function closest(texts, there) {
    const all = there.map(x => wordsIn(x.title)), worth = weigh(all);
    return texts.map(t => { const own = wordsIn(t); let best = null, at = MOST.close; all.forEach((w, i) => { const s = alike(own, w, worth); if (s >= at) { at = s + 1e-9; best = there[i]; } }); return best ? { ...says(best), sure: at >= MOST.sure || undefined } : null; });
  }
  const pageHere = async (b, me) => (b.closed ? null : page(canonical(b.url), me));
  const entitiesOf = async handles => (handles.length ? (await mench.entities(q, { named: handles.map(h => String(h).toLowerCase()) }, 'id, handle')).map(u => [String(u.handle).toLowerCase(), N(u.id)]) : []);

  /* ---------- look, near ---------- */
  async function look(site, me, b) {
    const names = [...new Map((Array.isArray(b.names) ? b.names : []).map(n => plain(n, MOST.name)).filter(n => key(n).length > 1).map(n => [key(n), n])).values()].slice(0, MOST.names);
    const here = await pageHere(b, me), root = b.closed ? '' : rootOf(b.url), [got, kept, home, make, mine, how, first, all, who] = await Promise.all([known(me, names), here ? around(me, [here.id], { most: MOST.kept }) : [], root ? page(root, me) : null, may.make(me), spaces.told(me), keeps.of(me), opens(me).catch(() => ''), things.kinds(),
      ai.smallest(me, Math.min(MOST.text, N(b.size) || 6000) + 4000, false).catch(() => null)]);
    return { ok: true, page: here ? face(here) : null, website: home ? face(home) : null, names: got, kinds: all.filter(k => !k.own).map(k => ({ name: k.name, hand: k.hand || undefined })), kept: kept.map(says), make, most: MOST.idea, site: { most: MOST.site, gap: MOST.gap, days: MOST.days }, of: String(me.id), model: who ? { name: who.name, cost: who.cost } : null, always: !!how.snap, first: first === 'me' ? 'me' : /^@/.test(first) ? first.split(' ')[0].slice(1) : '',
      spaces: mine.filter(s => s.opens).map(s => ({ handle: s.handle, name: s.name, cover: s.cover })) };
  }
  // The website a page is on, by the address of its front page
  const rootOf = address => { try { return canonical(new URL('/', String(address)).toString()); } catch (e) { return ''; } };
  async function near(site, me, b) {
    const texts = (Array.isArray(b.texts) ? b.texts : []).slice(0, MOST.ideas).map(t => oneLine(t, MOST.idea)), here = await pageHere(b, me), of = await entitiesOf(list(b.names).map(x => x.use).filter(Boolean));
    return { ok: true, near: closest(texts, await around(me, [...(here ? [here.id] : []), ...of.map(x => x[1])], { own: MOST.own })) };
  }

  /* ---------- read: one question to the member's own AI ---------- */
  async function read(site, me, b) {
    const text = whole(b.text).trim().slice(0, MOST.text); if (text.length < 200) throw new Say(Sx('SayThereAreTooFewWordsOnThisPageToFindIdeasIn', "There are too few words on this page to find ideas in"));
    const who = await ai.smallest(me, text.length + 4000, true); if (!who) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it"));
    const [kinds, all, here, app] = await Promise.all([standard.kindsOf(q), things.kinds(), pageHere(b, me), ids('ChromeExtension')]), of = all.filter(k => !k.own), title = oneLine(b.title, MOST.title);
    // what is there already is told, so that the same idea is said to be the same: what was kept of this page, then what comes closest to its words
    const known$ = await entitiesOf(list(b.names).map(x => x.use).filter(Boolean)), about = await around(me, [...(here ? [here.id] : []), ...known$.map(x => x[1])], { own: MOST.own }), words = wordsIn(text), worth = weigh(about.map(x => wordsIn(x.title)));
    const there = about.map(x => [x, alike(wordsIn(x.title), words, worth)]).filter(x => x[1] >= MOST.far).sort((x, y) => y[1] - x[1]).slice(0, MOST.there).map(x => x[0]);
    let got = { ideas: [], names: [] };
    const told = skill.both('FindTheIdeasOfAPage', { title: title.replace(/"/g, "'"), website: oneLine(b.website, MOST.name) || '-', writer: oneLine(b.writer, MOST.name) || '-', day: oneLine(b.day, 20) || '-', 'most ideas': MOST.found, 'most names': MOST.named, kinds: standard.kindsSay(kinds), 'kinds of entity': of.map(k => '- ' + k.name.toLowerCase() + ': ' + String(k.about || '').split('\n')[0]).join('\n'),
      there: there.map((x, i) => (i + 1) + '. ' + x.title.slice(0, 200)).join('\n') || '-', words: text });
    const [au] = app[0] ? await mench.entities(q, { id: app[0] }, 'handle') : [];
    const made = await ai.aside(site, me, { app: who.app.handle, model: who.h.model, may: () => pressed(me.id), system: told.system, text: told.text, limits: [';@' + me.id], title: Sx('SayTheIdeasOfAPage5zfn', "The ideas of a page: {}", title || '-'), refs: au ? [au.handle] : [],
      reshape: raw => { got = answerOf(raw, { kinds, of, there: there.length, text }); return got.ideas.map((x, i) => (i + 1) + '. ' + x.t + (x.by ? ' (' + x.by + ')' : '')).join('\n') || (standard.read(raw) ? Sx('SayItSaysNothingWorthKeeping8qpc', "It says nothing worth keeping.") : ''); } });
    const names = await known(me, got.names), near$ = closest(got.ideas.map(x => x.t), about);
    log('member ' + me.id + ' had a page read by ' + who.name + ': ' + got.ideas.length + ' ideas about ' + names.length + ' names');
    return { ok: true, by: { handle: made.by.handle, name: who.name }, cost: made.cost, intent: made.hashtag, names: got.names.map((x, i) => ({ ...names[i], kind: x.kind ? x.kind.name : '', hand: (x.kind && x.kind.hand) || x.says || undefined, is: x.is })),
      ideas: got.ideas.map((x, i) => ({ t: x.t, kind: x.kind ? { handle: x.kind.handle, name: x.kind.name } : null, by: x.by, about: x.about, q: x.q, same: x.same ? { ...says(there[x.same - 1]), sure: true } : near$[i] })) };
  }

  /* ---------- put: what the member kept, on Mench ---------- */
  // who is to read it, as they chose: everyone, a space of theirs, or nobody else
  async function readersOf(me, who) {
    const space = who && who !== 'me' && who !== 'all' ? (await spaces.told(me)).find(s => s.opens && s.handle.toLowerCase() === String(who).replace(/^@/, '').toLowerCase()) : null;
    if (who && who !== 'me' && who !== 'all' && !space) throw new Say(Sx('SayIsNotOneOfYourSpaces17nj', "@{} is not one of your {spaces}", oneLine(String(who).replace(/^@/, ''), 60)));
    return { space, open: who === 'all', limits: who === 'all' ? [] : [';@' + (space ? space.id : me.id)] };
  }
  const appender = (run, site, me) => async (type, c) => await mench.write(run, N(site.id), N(me.id), type, { entity_in: c.from, entity_out: c.to, value: c.value, replaces: c.replaces }), versionOf = async (run, id) => N((await mench.intents(run, { id }, 'version'))[0].version);
  async function put(site, me, b) {
    const at = canonical(b.url), title = oneLine(b.title, MOST.title), closed = !!b.closed || !at, day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.day || '')) ? b.day : '';
    const { space, open, limits } = await readersOf(me, b.who); if (open && closed) throw new Say(Sx('SayOnlyYouCanOpenThisPageSoItCannotBeMadePublic4kuv', "Only you can open this page, so it cannot be made public"));
    const kinds = await standard.kindsOf(q), names = list(b.names).slice(0, MOST.names).map(x => ({ name: plain(x.name, MOST.name), kind: plain(x.kind, 40), is: plain(x.is, MOST.is), use: String(x.use || '').replace(/^@/, '').toLowerCase(), make: x.make === true && open }));
    const ideas = list(b.ideas).slice(0, MOST.ideas).map(x => ({ t: oneLine(x.t, MOST.idea), kind: kinds.find(k => k.handle.toLowerCase() === String(x.kind || '').toLowerCase()) || null, by: oneLine(x.by, MOST.by), about: (Array.isArray(x.about) ? x.about : []).map(N).filter(n => n >= 0 && n < names.length), same: String(x.same || '').replace(/^#/, '').toLowerCase(), other: x.other === true })).filter(x => x.t.length > 2);
    const gone = (Array.isArray(b.gone) ? b.gone : []).slice(0, MOST.ideas).map(h => String(h || '').replace(/^#/, '').toLowerCase()), seen = /^\d{4}-\d{2}-\d{2}$/.test(String(b.seen || '')) ? b.seen : '';      // ideas of theirs that the page says no more, and the day it last did
    if (!ideas.length && !(gone.length && seen) && (closed || !open)) throw new Say(Sx('SayKeepAnIdeaFirst', "Keep an idea first"));
    if (names.some(x => x.make) && !(await may.make(me))) throw new Say(Sx('SayNewEntitiesAreMadeByAdministratorsHereChoose0fcr', "New {entities} are made by {administrators} here. Choose one that is on {Mench} already"));
    if (!((await fresh(me)) ? putsNew : puts)(me.id)) throw new Say(Sx('SayThatIsALotOfPagesInOneHourTryAgainALittleLat6zpd', "That is a lot of pages in one hour. Try again a little later"));
    const used = await things.pick(names.map(x => ({ name: x.name, kind: x.kind })), { me, people: 'any' }), once = async () => { if (!((await fresh(me)) ? await may.once(me) : named(me.id))) throw new Say(Sx('SayThatIsALotOfNewEntitiesInOneHourTryAgainALit5q09', "That is a lot of new {entities} in one hour. Try again a little later")); };
    // one that says what one of their own says is that one, also where that was written after their browser asked: two pages of a website say the same more often than not
    const lone = ideas.filter(x => !x.same && !x.other), own$ = lone.length ? closest(lone.map(x => x.t), (await around(me, used.filter(Boolean).map(u => u.id), { own: MOST.own })).filter(x => x.mine)) : []; lone.forEach((x, i) => { if (own$[i] && own$[i].sure) x.same = own$[i].hashtag.toLowerCase(); });
    const same = ideas.map(x => x.same).filter(Boolean), twins = new Map((same.length ? await mench.intents(q, { named: same }, 'id, hashtag, body, entity_creator AS creator, version') : []).map(r => [String(r.hashtag).toLowerCase(), r])), mayRead = await bodies([...twins.values()], me);
    const rec = { me: me.id, at: Date.now(), intents: [], entities: [], links: [], edits: [] }; let told = null;
    const out = await together(pool, async run => {
      const add = appender(run, site, me);
      rec.intents = []; rec.entities = []; rec.links = []; rec.edits = [];      // (a change that is tried once more begins anew)
      // the page, and the website it is on
      let own = null, home = null;
      if (!closed) {
        [own] = await webPages.write(run, site, me.id, [{ url: at, title: title || at, image: b.image, icon: b.icon, description: oneLine(b.description, MOST.about) }], { looked: !open }); if (own && own.created) rec.entities.push(own.id);
        const root = open && own ? rootOf(at) : '';
        if (root && root !== at) { [home] = await webPages.write(run, site, me.id, [{ url: root, title: oneLine(b.website, MOST.name) || new URL(root).hostname.replace(/^www\./, ''), icon: b.icon }]); if (home.created) rec.entities.push(home.id);
          if (!(await mench.links(run, { entity_in: home.id, entity_out: own.id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length) rec.links.push(await add(INCLUDE, { from: home.id, to: own.id, value: day || null })); }
      }
      // what it names: the entity a name has, or a new one where its member ticked it
      const placed = []; let made = 0;
      for (const [i, x] of names.entries()) {
        const u = used[i]; if (u) { placed.push(!x.use || u.handle.toLowerCase() === x.use ? u.id : 0); continue; }
        if (!x.make) { placed.push(0); continue; }
        await once(); const [n] = await things.settle(run, site, { by: me.id, me, names: [x], hand: true, people: 'any' }); placed.push(n ? n.id : 0); if (n && n.made) { rec.entities.push(n.id); made++; }
      }
      // who says an idea, by their number: one of those names, or the website itself. Whom its member left out stays words
      const by$ = x => { const s = speaker(x.by), at = w => { const i = names.findIndex(n => key(n.name) === key(w)); return i >= 0 ? placed[i] : home && key(home.name) === key(w) ? home.id : 0; }, whole = x.by && at(s.whole), who = whole || (x.by && at(s.name)) || 0; return { who, by: whole ? '' : who ? s.is : x.by }; };
      told = own && { page: own.id, names: placed.filter(id => id && (!home || id !== home.id)), day };
      const writer = oneLine(b.writer, MOST.name), byLine = writer ? names.findIndex(x => key(x.name) === key(writer)) : -1;      // an article stands under who wrote it too, once they are an entity
      if (own && open && byLine >= 0 && placed[byLine] && !(await mench.links(run, { entity_in: placed[byLine], entity_out: own.id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length) rec.links.push(await add(INCLUDE, { from: placed[byLine], to: own.id }));
      // the ideas: one that is there already takes this page too, every other is an intent of its own
      const from = own ? ['@' + own.id] : [inert(title || at), addressOf(b.url)].filter(Boolean), fresh = [], joined = [], at$ = [];      // at$: for each idea, the intent of theirs that says it with this page behind it
      for (const x of ideas) {
        const about = [...new Set(x.about.map(n => placed[n]).filter(id => id && !(own && id === own.id)))], twin = x.same ? twins.get(x.same) : null, words = twin ? mayRead.get(String(twin.id)) : null, theirs = words ? limitsIn(words) : '';
        if (words && theirs === limitsIn(limits.join('\n')) && N(twin.creator) === N(me.id)) {      // one of their own that the same people read takes this page as a line more
          joined.push(twin.hashtag); at$.push(twin.hashtag); if (own && new RegExp('@' + own.id + '(?![0-9])').test(words)) continue;      // (this page is behind it already)
          const now = [words.replace(/\s+$/, ''), ...from].join('\n'); await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: now, edit: N(twin.id) }); rec.edits.push([N(twin.id), N(twin.version), await versionOf(run, twin.id)]); continue;
        }
        if (words && !theirs) {                               // any other that is open is answered: this page says it too, for whoever may read this one
          const r = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: intentOf({ t: x.t, limits, kind: x.kind && x.kind.id, about, ...by$(x), from, answers: N(twin.id) }) });
          if (limits.length && !r.limited) throw new Error('An idea of a page was not limited to its readers'); rec.intents.push(N(r.id)); joined.push(twin.hashtag); at$.push(r.hashtag); continue;
        }
        const r = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: intentOf({ t: x.t, limits, kind: x.kind && x.kind.id, about, ...by$(x), from }) });
        if (limits.length && !r.limited) throw new Error('An idea of a page was not limited to its readers');      // never written in the open by mistake: the whole change is taken back
        rec.intents.push(N(r.id)); fresh.push(r.hashtag); at$.push(r.hashtag);
      }
      // what the page says no more stays, with the day it was last there: on the line that names the page
      let left = 0; if (own && gone.length && seen) { const rows = await mench.intents(run, { named: gone, entity_creator: me.id, body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator, version'), open$ = await bodies(rows, me);
        for (const p of rows) { const words = open$.get(String(p.id)), line = '@' + own.id; if (!words || !words.split('\n').some(l => l.trim() === line)) continue;
          await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: words.split('\n').map(l => (l.trim() === line ? line + ' ' + Sx('SayLastThereOn6s1p', "last there on {}", seen) : l)).join('\n'), edit: N(p.id) }); left++; rec.edits.push([N(p.id), N(p.version), await versionOf(run, p.id)]); } }
      return { page: own ? { handle: own.handle, name: own.name, created: own.created } : null, website: home ? { handle: home.handle, name: home.name, created: home.created } : null, fresh, joined, made, at: at$, left };
    });
    moved();
    log('member ' + me.id + ' put a page on Mench, ' + (open ? 'open' : space ? 'for a space' : 'for themselves') + ': ' + out.fresh.length + ' ideas, ' + out.joined.length + ' that were there, ' + out.made + ' new names');
    return { ok: true, ...out, who: open ? 'all' : space ? space.name : 'me', story: told && b.one ? await stories.tells(me, told).catch(e => { log('what tells of the same was not found: ' + String(e && e.message).slice(0, 160)); return null; }) : null, undo: await sealed(rec) };
  }
  /* ---------- gather: what a whole website says, under one intent ----------
     { url, website, who, parts: [{ key: a section, name, ideas: [hashtags] }] }. Whoever follows its reader meets that one, and not hundreds: a feed leaves what an intent's own writer leads on to
     with it. Read again, what is new is led to from where the rest is, which the reading of that website knows (7722704.sites.js), and a branch that is full is followed by one more. Only intents of their own are taken */
  async function gather(site, me, b) {
    const who = await readersOf(me, b.who), { limits } = who, home = await page(rootOf(b.url), me), parts = list(b.parts).slice(0, 60).map(p => ({ key: String(p.key ?? '').slice(0, 200), name: oneLine(p.name, MOST.title), ideas: (Array.isArray(p.ideas) ? p.ideas : []).map(h => String(h || '').toLowerCase()).slice(0, 400) }));
    const all = [...new Set(parts.flatMap(p => p.ideas).filter(Boolean))], mine = new Map((all.length ? await mench.intents(q, { named: all, entity_creator: me.id, body: mench.SOME }, 'id, hashtag') : []).map(p => [String(p.hashtag).toLowerCase(), N(p.id)]));
    const name = oneLine(b.website, MOST.name) || (home && home.name) || '', some = parts.map(p => ({ ...p, leads: p.ideas.map(h => mine.get(h)).filter(Boolean) })).filter(p => p.leads.length); if (!some.length) throw new Say(Sx('SayKeepAnIdeaFirst', "Keep an idea first"));
    const rec = { me: me.id, at: Date.now(), intents: [], entities: [], links: [], edits: [] }, write = (run, text, edit) => pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text, ...(edit ? { edit } : {}) });
    const out = await together(pool, async run => {
      rec.intents = []; rec.edits = []; const there = await sites.said(run, me, b.url, who);
      // one that leads to these: the one there is (`had`), with what it does not lead to yet, or a new one
      const lead = async (title, had, leads, key) => {
        const [p] = had ? await mench.intents(run, { id: had, entity_creator: me.id, body: mench.SOME }, 'id, hashtag, body, version') : [], text = p && (await bodies([p], me)).get(String(p.id));
        if (!text) { const r = await write(run, [inert(title), ...limits, ...(home ? ['@' + home.id] : []), ...leads.map(id => '#' + id)].join('\n')); if (limits.length && !r.limited) throw new Error('What a website says was not limited to its readers'); rec.intents.push(N(r.id)); if (there.reading) await sites.says(run, site, me, there.reading, who, N(r.id), key); return { id: N(r.id), hashtag: r.hashtag }; }
        const more = leads.filter(id => !new RegExp('#' + id + '(?![0-9])').test(text)); if (more.length) { await write(run, [text.replace(/\s+$/, ''), ...more.map(id => '#' + id)].join('\n'), N(p.id)); rec.edits.push([N(p.id), N(p.version), await versionOf(run, p.id)]); } return { id: N(p.id), hashtag: p.hashtag };
      };
      const branches = []; if (some.length > 1 || there.parts.some(p => p.key === some[0].key)) for (const p of some) {      // (one section alone needs no branch)
        const own = there.parts.filter(x => x.key === p.key), last = own[own.length - 1], more = p.leads.filter(id => !own.some(x => x.leads.has(id))), full = !!last && last.leads.size + more.length > MOST.branch && more.length > 0, n = own.length + (full ? 1 : 0);
        branches.push((await lead((name ? name + ': ' + p.name : p.name) + (n > 1 ? ' ' + n : ''), last && !full ? last.id : 0, more, p.key)).id); }
      return lead(Sx('SayWhatSays356c', "What {} says", name || '-'), there.top, branches.length ? branches : some[0].leads, null);
    });
    moved(); return { ok: true, at: out.hashtag, undo: await sealed(rec) };
  }
  const addressOf = raw => { try { const u = new URL(String(raw || '').trim()); if (!/^https?:$/.test(u.protocol)) return ''; u.hash = ''; u.username = ''; u.password = ''; return u.toString().replace(/@/g, '%40').replace(/#/g, '%23').slice(0, 1000); } catch (e) { return ''; } };

  /* ---------- undo: what was put is said in a word that the browser keeps, sealed by the site: a restart in between loses nothing ---------- */
  const sealed = async rec => { const said = Buffer.from(JSON.stringify(rec)).toString('base64url'); return said + '.' + await sign(said); };
  async function opened(word) { const [said, seal] = String(word || '').split('.'), want = Buffer.from(said ? await sign(said) : ''), got = Buffer.from(seal || ''); return said && want.length === got.length && crypto.timingSafeEqual(want, got) ? JSON.parse(Buffer.from(said, 'base64url').toString()) : null; }
  async function undo(site, me, b) {
    const r = await opened(b.undo), out = () => new Say(Sx('SayThatHasRunOut58t6', "That has run out.")); if (!r || r.me !== me.id || Date.now() - r.at > MOST.undo) throw out();
    const own = { ...me, admin: false }, there = async (table, all, name = "''") => (all.length ? (await q(`SELECT id, ${name} AS name FROM mench.${table} WHERE id = ANY($1::bigint[]) ORDER BY id`, [all])).map(x => ({ id: N(x.id), name: x.name })) : []); let took = 0, kept = 0;
    const take = async does => { try { await does(); took++; } catch (e) { kept++; } };
    for (const x of await there('active_intents', r.intents, "'#' || hashtag")) await take(() => manage.removeIntent(site, own, x.id, { confirm: x.name }));      // (one with many links asks for its name)
    for (const [id, was, now] of r.edits) await take(() => together(pool, async run => {      // (changed since: what it says now stands)
      const [p] = await run(`SELECT p.version, c.value FROM mench.active_intents p JOIN mench.interactions c ON c.id = $2 AND c.intent_in = p.id AND c.entity_type = ${INTENT} WHERE p.id = $1 AND p.entity_creator = $3`, [id, was, me.id]); if (!p || N(p.version) !== now) throw new Error('changed since');
      await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: String(p.value).split('\n').slice(1).join('\n'), edit: id }); }));
    for (const x of await there('active_links', r.links)) await take(() => mench.takeBack(q, site.id, me.id, x.id));
    for (const x of (await there('active_entities', r.entities, "'@' || handle")).reverse()) await take(() => manage.removeEntity(site, own, x.id, { confirm: x.name }));      // (one somebody else used since stays)
    if (!took && !kept) throw out(); moved(); log('member ' + me.id + ' took back what they put of a page' + (kept ? ', but for ' + kept + ' that others use or that changed since' : ''));
    return { ok: true, kept };
  }

  const stories = require('./7722704.story')({ q, pool, pub, ids, bodies, readersOf, versionOf, sealed, moved });
  const sites = require('./7722704.sites')({ q, pool, pub, ids, readersOf, told: me => spaces.told(me), set: goes, log });

  // Their own AI finds the ideas of every page they snap, or of none unless they press
  async function always(site, me, b) { await keeps.keep(site, me, 'snap', b.on === true); return { ok: true }; }

  async function act(site, me, body) {
    const b = body && typeof body === 'object' ? body : {}, does = { look, near, read, put, gather, sites: sites.sites, site: sites.site, keep: sites.keep, story: stories.make, undo, always }[b.do]; if (!does) throw new Say(Sx('SayUnknownAction', "Unknown action"));
    return does(site, me, b);
  }
  return { act, look, near, read, put, gather, undo, sites, story: { mark: stories.mark, of: stories.of } };
};
Object.assign(module.exports, { MOST, wordsIn, weigh, alike, answerOf, intentOf });
