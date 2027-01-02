// App 12518957 on mench.com: Fact Check (@FactCheck). What is proposed for an entity, and the yes or the no to it. What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever reads the page of an entity can propose what it should say, or where it should stand: a fact, a list, its name, its description, its picture. So can an AI model (12518957.fill.js, 12518957.acts.js) and the loop that holds the facts against their source
   (12518957.check.js). Nothing of it holds before whoever runs that entity said yes.

   What is proposed is the link it would become, said of the entity as any setting is: an Include from @ProposedFacts to it, by whoever proposes, which says whom it would stand under and what that link would say:

     @8453202 41651653        under the field Population, with that value
     @2841 @8453202           under Ottawa, as its capital: a fact that names another entity (5736774.facts.js)
     @13904 https://…         under LinkedIn, with its address there
     @42515                   in the list Countries
     @6198 https://….png      its picture (@EntityCover)
     @6197 Ottawa             its name (@EntityName)
     @3423966 The capital …   what it is, in a few lines (@EntityBio)
     (nothing)                what stands there now is over

   Its number is the link whose place it takes, where there is one. Where it says so, a page on the web, is a link of its own from @WhereItSaysSo to the entity, whose number is that proposal.

     yes     the link is written, in the name of whoever said yes. It takes the place of the one before it, or else of the proposal, so History leads from the fact to whoever had it
     no      the same stands under @DeclinedFacts from then on, and is not proposed again

   Who may: whoever may change that entity (`owns`), and whoever may change every entity. They see what waits for it on its page, and all of it together here and in At Work. Whoever proposed something sees that it waits. */
const mench = require('../interactions'), together = require('../together'), oneByOne = require('../onebyone'), facts = require('./5736774.facts'), entities = require('../entities');
const { made } = require('../memory'), { idsOf } = require('../born'), { may } = require('../rights'), { INCLUDE, ENTITY } = require('../ids');
const Sx = require('../say');
const N = Number, BORN = { waits: 'ProposedFacts', no: 'DeclinedFacts', none: 'LookedUpInVain', source: 'WhereItSaysSo', cover: 'UserCover', name: 'username', bio: 'UserBio' };      // (@EntityCover, @EntityName and @EntityBio were born so)
const ITSELF = ['cover', 'name', 'bio'];      // what an entity says by its own words, and by no link
const MOST = require('../numbers')({ page: 'FactsOnAPage', open: 'ProposalsOfAMemberAtOnce', value: 'CharactersInAValue', name: 'CharactersInAName', bio: 'CharactersInADescription' });
const NOT = new Set(['Wikidata', 'GeoNames', 'AccountsElsewhere']);      // (the numbers something has elsewhere are brought in with it, and an account is proposed under its network)
const SAYS = /^@(\d{1,18})(?: ([^]*))?$/, TIE = /^@(\d{1,18})$/, WEB = /^https:\/\/[^\s<>"']{4,480}$/i;

/** What a proposal says: { under: whom it would stand under, value: what the link would say }, or null where something is over. Pure @param {any} value */
const readOf = value => { const m = SAYS.exec(String(value ?? '').trim()); return m ? { under: N(m[1]), value: (m[2] || '').trim() } : null; };
/** In one line, or in the lines it was written in. Pure @param {any} value @param {boolean} [lines] */
const tidy = (value, lines = false) => (lines ? String(value ?? '').replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n') : String(value ?? '').replace(/\s+/g, ' ')).trim();
/** ...and how it is said. Pure @param {number} under @param {any} [value] @param {boolean} [lines] its lines stay, as those of a description do */
const sayOf = (under, value = '', lines = false) => (under ? '@' + under + (tidy(value) ? ' ' + tidy(value, lines) : '') : '');

/* q, pool        the database; Say, Refuse: what is said to whoever asks
   owns(me, u)    may they change that entity, a row with its id and its creator
   settle(…)      the entity behind a name, and a new one where it has none (7880057.js)
   tell(id, what) somebody's phone */
module.exports = ({ q, pool, Say, Refuse, owns, settle, tell = () => {}, moved = () => {}, log = () => {} }) => {
  const known = () => made('the lists of what is proposed for entities', async () => { const at = await idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); });
  const ready = async () => { const k = await known(); if (!k.waits || !k.no) throw new Say(Sx('SayProposingAChangeIsNotReadyOnThisMenchYet7bm3', "Proposing a change is not ready on this {Mench} yet")); return k; };
  const own$ = (k, under) => ITSELF.find(w => k[w] && k[w] === under);
  const signed = me => { if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };
  const every = me => may(me, 'MayChangeEntities'), mayAt = async (me, u) => !!me && !me.viaKey && (every(me) || await owns(me, u));
  // the facts that name an entity, and say nothing in words: a maker, a capital. What is proposed of one in words is somebody Mench does not know yet
  const naming = () => made('the facts that name an entity', async () => { const all = [...(await facts.ties(q)).by.keys()]; return new Set((all.length ? await q(`SELECT x.v FROM unnest($1::text[]) AS x(v) WHERE EXISTS (SELECT 1 FROM mench.active_links l WHERE l.value = x.v AND ${facts.NAMES} AND l.entity_out IS NOT NULL)`, [all]) : []).map(r => N(r.v.slice(1)))); });

  // in which list most of those stand that a fact names, such as the companies for a maker: a new one goes there too. People stand in none for that alone, and are made as a person is
  const among = field => made('in which list those stand that @' + field + ' names', async () => {
    const { encyclopedia } = await idsOf(q, ['Encyclopedia']), lists = encyclopedia ? await entities.under(q, N(encyclopedia)) : [], rows = lists.length ? await q(`SELECT m.entity_in AS list, count(*) AS n, (SELECT count(*) FROM (SELECT DISTINCT l.entity_in FROM mench.active_links l WHERE l.value = $1 AND ${facts.NAMES} LIMIT 300) y) AS of
      FROM (SELECT DISTINCT l.entity_in AS id FROM mench.active_links l WHERE l.value = $1 AND ${facts.NAMES} LIMIT 300) x JOIN mench.active_links m ON m.entity_out = x.id AND m.entity_type = ${INCLUDE} AND m.entity_in = ANY($2::bigint[]) AND m.intent_in IS NULL AND m.intent_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 1`, ['@' + N(field), lists.map(l => l.id)]) : [], [r] = rows;
    const list = r && N(r.n) * 2 > N(r.of) ? lists.find(l => l.id === N(r.list)) : null; return list ? { id: list.id, person: list.born === 'KnownPeople' } : { id: 0, person: false };
  });
  /* Proposes, in the name of `by`: [{ of, under, value, instead: the link whose place it takes, source }]. What holds already, waits already or got a no is left out. Gives the numbers of those that were written, in their order, 0 for each that was not
     @param {Mench.Query} run @param {number} site @param {number} by @param {any[]} list @returns {Promise<number[]>} */
  async function propose(run, site, by, list) {
    const k = await ready(), said = list.map(x => ({ ...x, of: N(x.of), says: sayOf(N(x.under), x.value, N(x.under) === k.bio), instead: N(x.instead) || 0 })), ofs = [...new Set(said.map(x => x.of))]; if (!ofs.length) return [];
    const own = said.filter(x => own$(k, N(x.under))).map(x => x.of), now = new Map((own.length ? await mench.entities(run, { id: [...new Set(own)] }, 'id, name, cover, bio') : []).map(u => [N(u.id), u])), asIs = x => own$(k, N(x.under)) && x.says === sayOf(N(x.under), (now.get(x.of) || {})[own$(k, N(x.under))], true);      // (a name or a picture it has already)
    const names = await naming(), words = said.filter(x => names.has(N(x.under)) && x.value && !TIE.test(x.value)), itself = new Set(words.length ? (await facts.called(run, words.map(x => x.value))).map(c => c.id + ' ' + tidy(c.says).toLowerCase()) : []);      // (the maker of Expedia is Expedia Group, and so it is called itself: nothing is said of itself by itself)
    const had = await mench.links(run, { entity_type: INCLUDE, alone: true, entity_out: ofs, entity_in: [...new Set([k.waits, k.no, ...said.map(x => N(x.under)).filter(Boolean)])] }, 'l.entity_in, l.entity_out, l.value, l.num'), is = new Set(had.map(l => [l.entity_in, l.entity_out, String(l.value || '') || '#' + N(l.num)].join(' '))), out = [];
    for (const x of said) {
      const key = x.says || '#' + x.instead; if (!x.of || (!x.says && !x.instead) || asIs(x) || itself.has(x.of + ' ' + tidy(x.value).toLowerCase()) || is.has([k.waits, x.of, key].join(' ')) || is.has([k.no, x.of, key].join(' ')) || (x.under && had.some(l => N(l.entity_in) === N(x.under) && N(l.entity_out) === x.of && String(l.value || '') === String(x.value || '')))) { out.push(0); continue; }
      is.add([k.waits, x.of, key].join(' ')); const id = await mench.write(run, site, by, INCLUDE, { entity_in: k.waits, entity_out: x.of, value: x.says || null, num: x.instead || null }); out.push(id);
      if (k.source && WEB.test(String(x.source || ''))) await mench.write(run, site, by, INCLUDE, { entity_in: k.source, entity_out: x.of, value: x.source, num: id });
    }
    return out;
  }

  const CARD = `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`;
  const LINK = 'l.id, l.entity_out, l.value, l.num, l.entity_creator AS by, c.time';
  /* These proposals as a page shows them: [{ id, of, field or list or pic, value or to, was: what stands there now, gone: it is over, source, by, at }]. Only what still stands for something
     @param {any[]} rows each a link */
  async function shown(rows) {
    if (!rows.length) return [];
    const k = await known(), fields = new Map((await facts.fields(q)).map(f => [f.id, f])), says = new Map(rows.map(r => [N(r.id), readOf(r.value)])), instead = [...new Set(rows.map(r => N(r.num)).filter(Boolean))], nets = new Set((await entities.under(q, N((await idsOf(q, ['AccountsElsewhere'])).accountselsewhere) || 0).catch(() => [])).map(n => n.id));
    const [old, src] = await Promise.all([instead.length ? mench.links(q, { id: instead, entity_in: mench.SOME }, 'id, entity_in, entity_out, value') : [], k.source ? mench.links(q, { entity_type: INCLUDE, alone: true, entity_in: k.source, entity_out: [...new Set(rows.map(r => N(r.entity_out)))], num: rows.map(r => N(r.id)) }, 'num, value', 'id') : []]);
    const was = new Map(old.map(l => [N(l.id), l])), numbers = new Set(rows.flatMap(r => [N(r.entity_out), N(r.by), ...[says.get(N(r.id)), was.has(N(r.num)) ? { under: N(was.get(N(r.num)).entity_in), value: was.get(N(r.num)).value } : null].filter(Boolean).flatMap(x => [x.under, N((TIE.exec(x.value || '') || [])[1]) || 0])]).filter(Boolean));
    const own = rows.filter(r => own$(k, (says.get(N(r.id)) || { under: 0 }).under)).map(r => N(r.entity_out)), its = new Map((own.length ? await mench.entities(q, { id: [...new Set(own)] }, 'id, name, bio') : []).map(u => [N(u.id), u]));
    const card = new Map((await mench.entities(q, { id: [...numbers] }, CARD)).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }])), ofField = id => { const f = fields.get(id), u = card.get(id); return f ? { handle: f.handle, name: f.name, holds: f.holds } : u && nets.has(id) ? { handle: u.handle, name: u.name, holds: 'url' } : null; };
    // one link, as it stands or would stand, in the words of a page
    const line = (under, value) => { const t = TIE.exec(value || ''), by = t && ofField(N(t[1])); return by ? { field: by, to: card.get(under) } : under === k.cover ? { pic: value } : own$(k, under) && card.has(under) ? { field: { handle: card.get(under).handle, name: card.get(under).name, holds: 'text' }, value } : ofField(under) ? { field: ofField(under), value } : { list: card.get(under), value: value || undefined }; };
    return rows.flatMap(r => { const x = says.get(N(r.id)), o = was.get(N(r.num)), of = card.get(N(r.entity_out)), now = o ? line(N(o.entity_in), o.value) : undefined, would = x ? line(x.under, x.value) : now ? { field: now.field, list: now.list, gone: true } : null;
      if (!of || !would || (x && !card.has(x.under)) || (N(r.num) && !o)) return []; const s = src.find(l => N(l.num) === N(r.id));      // (what it would have taken the place of is gone: it says nothing any more)
      const w = x && own$(k, x.under), had = w && w !== 'cover' ? (its.get(N(r.entity_out)) || {})[w] : '';      // (its own words have no link: what it says today stands beside what it would)
      return [{ id: N(r.id), of, ...would, was: now && (now.value !== undefined || now.to) ? { value: now.value, to: now.to } : had ? { value: had } : undefined, source: s ? s.value : undefined, by: card.get(N(r.by)), at: r.time }]; });
  }
  /* What waits, as it came in, a page of it: { n, rows, more }. `list`: of what stands in that list alone; `by`: what that one proposed; `field`: of one field. Whoever may change every entity has all of it, anybody else what is of their own entities
     @param {any} me @param {{ list?: any, field?: any, after?: any }} [how] */
  async function waiting(me, { list, field, after } = {}) {
    const k = await known(); if (!me || me.viaKey || !k.waits) return { n: 0, rows: [] };
    const where = { entity_type: INCLUDE, alone: true, entity_in: k.waits, entity_out: mench.SOME, given: { me: N(me.id), list: N(list) || 0, field: N(field) || 0, tag: '@' + (N(field) || 0) }, if: ['true', ...(every(me) ? [] : ['EXISTS (SELECT 1 FROM mench.active_entities o WHERE o.id = l.entity_out AND o.entity_creator = :me)']),
      ...(N(list) ? [`EXISTS (SELECT 1 FROM mench.active_links m WHERE m.entity_out = l.entity_out AND m.entity_in = :list AND m.entity_type = ${INCLUDE} AND m.intent_in IS NULL AND m.intent_out IS NULL)`] : []), ...(N(field) ? [`(split_part(l.value, ' ', 1) = :tag OR split_part(l.value, ' ', 2) = :tag OR EXISTS (SELECT 1 FROM mench.active_links w WHERE w.id = l.num AND (w.entity_in = :field OR w.value = :tag)))`] : [])].join(' AND ') };
    const [[{ n }], rows] = await Promise.all([mench.links(q, where, 'count(*) AS n'), mench.links(q, { ...where, with: { c: 'id' }, ...(N(after) ? { id: { over: N(after) } } : {}) }, LINK, 'l.id', MOST.page + 1)]), some = rows.slice(0, MOST.page);
    return { n: N(n), rows: await shown(some), more: rows.length > MOST.page ? N(some[some.length - 1].id) : undefined };
  }
  /** How many wait for this member's yes or no @param {any} me */
  async function count(me) { const k = await known(); if (!me || me.viaKey || !k.waits) return 0; return N((await mench.links(q, { entity_type: INCLUDE, alone: true, entity_in: k.waits, entity_out: mench.SOME, ...(every(me) ? {} : { if: 'EXISTS (SELECT 1 FROM mench.active_entities o WHERE o.id = l.entity_out AND o.entity_creator = :me)', given: { me: N(me.id) } }) }, 'count(*) AS n'))[0].n); }
  /** What waits at one entity: with a yes and a no for whoever may change it, and to anybody else what they proposed themselves @param {any} me @param {any} u its row */
  async function at(me, u) {
    const k = await known(); if (!me || me.viaKey || !k.waits) return undefined;
    const rows = await mench.links(q, { entity_type: INCLUDE, alone: true, entity_in: k.waits, entity_out: N(u.id), with: { c: 'id' } }, LINK, 'l.id'); if (!rows.length) return undefined;
    const yours = await mayAt(me, u), list = await shown(yours ? rows : rows.filter(r => N(r.by) === N(me.id))); return list.length ? { yours: yours || undefined, rows: list } : undefined;
  }

  // the entity somebody names by its handle or its number
  const named = async v => { const s = String(v ?? '').trim().replace(/^@/, ''); if (!s) return null; const [u] = await mench.entities(q, /^\d{1,18}$/.test(s) ? { id: s } : { named: s.toLowerCase() }, CARD + ', entity_creator AS creator'); return u || null; };
  const plainOf = v => String(v ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '');
  /** The fact, the list or the picture somebody means: by its handle, or by its name however it is written @param {any} v */
  const fieldOf = async v => { const k = plainOf(v), all = await offers(); return (k && (all.find(f => f.handle.toLowerCase() === k) || all.find(f => plainOf(f.name) === k))) || null; };
  /* What somebody types, as the link it would be: { under, value, instead }. `field`: a fact, a network, @EntityName, @EntityBio, @EntityCover or a list, by its handle; `value`: what it is to say. A fact that names an entity takes it by its handle, or by a name where it has none yet
     @param {any} of @param {any} body */
  async function typed(of, body) {
    const f = await named(body.field), k = await known(), value = String(body.value ?? '').replace(/\s+/g, ' ').trim().slice(0, MOST.value); if (!f) throw new Say(Sx('SayChooseWhatItIs', "Choose what it is"));
    const id = N(f.id), fact = (await facts.fields(q)).some(x => x.id === id), names = fact && (await naming()).has(id);
    if (id === k.cover) { if (!WEB.test(value) && !/\p{Extended_Pictographic}/u.test(value)) throw new Say(Sx('SayAPictureIsAnEmojiOrAnAddressOnTheWebThatBegi3xyn', "A picture is an emoji, or an address on the web that begins with https://")); return { under: id, value }; }
    if (id === k.name || id === k.bio) { const said = tidy(body.value, id === k.bio), most = id === k.bio ? MOST.bio : MOST.name; if (!said) throw new Say(Sx('SayWriteWhatItIs', "Write what it is")); if (said.length > most) throw new Say(Sx('SayThatIsTooLongCharactersAtMost2jtm', "That is too long: {} characters at most", most.toLocaleString('en-US'))); return { under: id, value: said }; }
    if (!fact) { if (!value || WEB.test(value)) return { under: id, value }; throw new Say(Sx('SayAListTakesNoValue', "A list takes no value")); }
    if (!value) throw new Say(Sx('SayWriteWhatItIs', "Write what it is")); const u = names && /^@/.test(value) ? await named(value) : null; if (names && /^@/.test(value) && !u) throw new Say(Sx('SayThereIsNo0o05', "There is no {}", value)); if (u && N(u.id) === N(of.id)) throw new Say(Sx('SayNothingIsSaidOfItselfByItself', "Nothing is said of itself by itself"));
    const several = (await oneByOne.lists(q)).has(id), [had] = names || several ? [] : await mench.links(q, { entity_type: INCLUDE, alone: true, entity_in: id, entity_out: N(of.id) }, 'id', 'id DESC', 1);      // (one that says one thing is changed, and no second one stands beside it)
    return u ? { under: N(u.id), value: '@' + id } : { under: id, value, instead: had ? N(had.id) : 0 };
  }
  /* POST { do: 'propose', entity, field, value, source } */
  async function ask(site, me, body) {
    const k = await ready(), u = await named(body.entity); if (!u) throw new Say(Sx('SayThatIsNoLongerThere', "That is no longer there")); const x = await typed(u, body), source = String(body.source || '').trim(); if (source && !WEB.test(source)) throw new Say(Sx('SayAnAddressBeginsWithHttps3mvi', "An address begins with https://"));
    const open = N((await mench.links(q, { entity_type: INCLUDE, alone: true, entity_in: k.waits, entity_out: N(u.id), entity_creator: N(me.id) }, 'count(*) AS n'))[0].n); if (!every(me) && open >= MOST.open) throw new Say(Sx('SayOfYoursWaitForAnAnswerThereAlreadyChangeOneO9pss', "{} of yours wait for an answer there already. Change one of those, or wait", MOST.open));
    const [id] = await together(pool, run => propose(run, N(site.id), N(me.id), [{ of: u.id, ...x, source }])); if (!id) throw new Say(Sx('SayItSaysSoAlreadyWaitsAlreadyOrGotANoBefore2b4q', "It says so already, waits already, or got a no before"));
    log('member ' + me.id + ' proposed something for @' + u.handle); if (N(u.creator) !== N(me.id) && !every(me)) tell(N(u.creator), { title: Sx('SayProposesSomethingFor7kfp', "{} proposes something for {}", me.name || me.handle, u.name), body: '', to: '/@' + u.handle, tag: 'facts' });
    moved(); return { ok: true, waits: id, may: (await mayAt(me, u)) || undefined, interactions: 1 };
  }
  /* POST { do: 'decide', yes: [the numbers of what is taken], no: [… of what is not] }: all of it or none */
  async function decide(site, me, body) {
    const k = await ready(), ids = v => [...new Set((Array.isArray(v) ? v : []).map(N).filter(n => n > 0))], yes = ids(body.yes), no = ids(body.no).filter(n => !yes.includes(n)), all = [...yes, ...no]; if (!all.length) throw new Say(Sx('SayChooseSomethingFirst', "Choose something first")); if (all.length > MOST.page * 4) throw new Say(Sx('SayAtOnceAtMost9sel', "{} at once at most", MOST.page * 4));
    const rank = await facts.rank(q, 'u'), names = await naming(); let taken = 0, left = 0, said = [];
    const n = await together(pool, async run => {
      taken = left = 0; said = []; const rows = await mench.links(run, { id: all, entity_in: k.waits, entity_type: INCLUDE, alone: true }, 'id, entity_out, value, num, entity_creator AS by'), of = new Map((rows.length ? await mench.entities(run, { id: [...new Set(rows.map(r => N(r.entity_out)))] }, `u.id, u.version, u.handle, u.name, u.cover, u.bio, u.entity_creator AS creator, ${rank} AS known`) : []).map(u => [N(u.id), u])); let n = 0;
      for (const u of of.values()) if (!(await mayAt(me, u))) throw new Refuse(Sx('SayOnlyWhoeverMayChangeSaysYesOrNoToThis3dl5', "Only whoever may change #{} says yes or no to this", '@' + u.handle).replace('#@', '@'));
      const put = (type, c) => mench.write(run, N(site.id), N(me.id), type, c).then(() => { n++; }), back = list => mench.takeBack(run, N(site.id), N(me.id), list).then(x => { n += x; });
      for (const r of rows) {
        const u = of.get(N(r.entity_out)), x = readOf(r.value), old = N(r.num) ? (await mench.links(run, { id: N(r.num) }, 'id, entity_in'))[0] : null, id = N(r.id); if (!u) { await back([id]); continue; }
        said.push({ by: N(r.by), yes: !no.includes(id), name: u.name || u.handle, handle: u.handle });
        if (no.includes(id)) { await put(INCLUDE, { entity_in: k.no, entity_out: u.id, value: r.value, num: r.num, replaces: id }); continue; }
        if (!x) { await back([id, ...(old ? [N(old.id)] : [])]); taken++; continue; }                     // what stood there is over
        const its = own$(k, x.under); if (its) { u[its] = x.value; await put(ENTITY, { entity_in: u.id, replaces: u.version, value: mench.entityOf({ handle: u.handle, name: u.name, cover: u.cover, bio: u.bio }) }); u.version = (await mench.entities(run, { id: u.id }, 'version'))[0].version; await back([id]); taken++; continue; }
        let { under, value } = x;
        if (names.has(under) && value && !TIE.test(value)) {                                              // a fact that names somebody or something Mench does not know by an entity yet: the one of that name, or a new one
          const at = await among(under), [one] = await settle(run, site, { by: N(me.id), me, names: [{ name: value, kind: at.person ? 'Person' : '' }], people: 'any', hand: true }); if (!one) { left++; continue; }
          if (N(one.id) === N(u.id)) { await back([id]); taken++; continue; }                             // it goes by that name itself
          if (one.made && at.id && !at.person) await put(INCLUDE, { entity_in: at.id, entity_out: N(one.id) }); value = '@' + under; under = N(one.id);
        }
        const [is] = await mench.links(run, { entity_type: INCLUDE, alone: true, entity_in: under, entity_out: u.id, value: value || mench.NONE }, 'id'); if (is) { await back([id, ...(old && N(old.id) !== N(is.id) ? [N(old.id)] : [])]); taken++; continue; }
        await put(INCLUDE, { entity_in: under, entity_out: u.id, value: value || null, num: TIE.test(value) && N(u.known) ? N(u.known) : undefined, replaces: old ? N(old.id) : id }); if (old) await back([id]); taken++;
      }
      return n;
    });
    // whoever proposed it hears of it: each once, of all of theirs
    for (const by of new Set(said.map(x => x.by).filter(x => x !== N(me.id)))) { const its = said.filter(x => x.by === by), k = its.filter(x => x.yes).length, [one] = its;
      tell(by, { title: its.length > 1 ? Sx('SayYesToOfThingsYouProposed26nn', "Yes to {} of {} things you proposed", k, its.length) : k ? Sx('SayYesToWhatYouProposedFor3es5', "Yes to what you proposed for {}", one.name) : Sx('SayNoToWhatYouProposedFor7wlu', "No to what you proposed for {}", one.name), body: '', to: '/@' + one.handle, tag: 'factsaid' }); }
    log('member ' + me.id + ' said yes to ' + taken + ' and no to ' + no.length + ' proposals'); moved(); return { ok: true, interactions: n, taken, declined: no.length, left: left || undefined };
  }
  /** What may be proposed, as a window offers it: its name, its description and its picture (`own`), each fact by its name and whether it names an entity, and the lists of what everybody knows */
  const offers = async () => {
    const names = await naming(), { encyclopedia } = await idsOf(q, ['Encyclopedia']), k = await known(), own = ['name', 'bio', 'cover'].filter(w => k[w]), at = new Map((own.length ? await mench.entities(q, { id: own.map(w => k[w]) }, CARD) : []).map(u => [N(u.id), u]));
    return [...own.filter(w => at.has(k[w])).map(w => ({ handle: at.get(k[w]).handle, name: at.get(k[w]).name, own: w })), ...(await facts.fields(q)).filter(f => !NOT.has(f.handle)).map(f => ({ handle: f.handle, name: f.name, names: names.has(f.id) || undefined })), ...(encyclopedia ? await entities.under(q, N(encyclopedia)) : []).map(l => ({ handle: l.handle, name: l.name, list: true }))];
  };
  async function act(site, me, body) {
    signed(me); const b = body && typeof body === 'object' ? body : {};
    if (b.do === 'propose') return ask(site, me, b); if (b.do === 'decide') return decide(site, me, b); throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  /** what an entity says of itself today, for the window in which somebody writes what it should say @param {any} v */
  const itself = async v => { const u = await named(v), [x] = u ? await mench.entities(q, { id: N(u.id) }, `coalesce(name, '') AS name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio`) : []; return x || undefined; };
  return { propose, shown, waiting, count, at, act, typed, named, naming, known, offers, itself, fieldOf, sayOf };
};
Object.assign(module.exports, { BORN, readOf, sayOf });
