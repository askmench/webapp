// App 6287 on mench.com: Marketplace (@Marketplace, born @apps). What members add to it, written from their own words, and what waits for a yes.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever is signed in adds an agent, a skill, a loop or a goal, by the button beside the search (apps/6287.page.adds.js); an app, whoever may make apps (@MayMakeApps), and a connector, whoever may connect them (@MayConnectApps). Each is made where it always was: an app by apps/7938657.js, an agent by apps/7694826.js, a skill
   and a loop as the intents they are, a goal by apps/9884069.js. Here is what those have in common:

     draft      { kind, words, clock }: somebody says in their own words what they want, and their own AI model writes it out as what it is to be. It is put before them, to change and to add; nothing is added by this. A loop may be one that does
                a work by itself: the model is told the works that stand under @LoopWorksOffered, each done for its writer alone and with their own AI model, and where what they want is one of them the loop is written to do it (`work`). What the
                model is told is a skill of each kind (`skill`), so it is read and improved on Mench. The business model of a space is written out the same way (apps/9884071.page.js). It spends tokens, so: only at its member's own press, on their key and their Default AI, within their limits, and what it took
                is written on the intent that came of it, which they alone read (apps/3467924.js, aside)
     connector  { name, site, about, group }: a service outside Mench that is not there yet. What nobody typed is read from its own page: what it says of itself, and its picture
     offer      { handle, group }: an app or an agent somebody made, offered to everybody
     answer     { handle, yes, group, seen }: a yes or a no to what is offered

   What somebody adds is theirs at once. It is there for everybody from the moment whoever may place any entity (@MayPlaceEntities), and of a connector approve those (@MayApproveConnectors), says yes; what they add themselves is there right away.
   On Mench, and nowhere else:

     @Suggested (born @PendingSkills)   what waits stands under it: a link by whoever offers it, which says the category they had in mind. With a yes or a no that link is taken back
     its category                       a yes: the link that places it there, by whoever said it. An app stands in a kind of apps (@AppKinds), a connector in a group of @ConnectorGroups, an agent in one of @AgentGroups
     @SiteOfItsMaker                    of a connector, whose site it is, said by whoever said yes: where a key may be sent (apps/3900164.said.js)

   A yes is to what stood there then. What its maker changes afterwards is theirs alone until it is offered and approved again (apps/7694826.store.js, apps/7938657.js). */
const mench = require('../interactions'), together = require('../together'), often = require('../often'), cron = require('./3904406.cron'), { made } = require('../memory'), { UNDER } = require('../listorder'), { refused } = require('../rights');
const { idsOf } = require('../born'), { INCLUDE, MENTION } = require('../ids');
const { inert, oneLine, whole } = require('./7663199'), { numberOf } = require('./9884069');
const Sx = require('../say');
const skill = require('../skills').reads({
  WriteASkillFromPlainWords: { needs: 'words', holds: ['"title"', '"when"', '"how"'], both: true },
  WriteALoopFromPlainWords: { needs: 'words, now', lists: { 'groups?': 'n, name, about', 'works?': 'n, name, about' }, holds: ['"title"', '"does"', '"times"'], both: true },
  SetUpAnAgentFromPlainWords: { needs: 'words', lists: { groups: 'n, name, about' }, holds: ['"name"', '"about"', '"group"'], both: true },
  LayOutAnAppFromPlainWords: { needs: 'words, most fields', lists: { groups: 'n, name, about' }, holds: ['"name"', '"about"', '"title"', '"fields"', '"kind"', '"options"', '"need"', '"group"', '"misses"'], both: true },
  FindTheServiceSomebodyMeans: { needs: 'words', lists: { groups: 'n, name, about' }, holds: ['"name"', '"site"', '"about"', '"group"'], both: true },
  WriteAGoalFromPlainWords: { needs: 'words, now, most results', holds: ['"title"', '"why"', '"keys"', '"due"', '"guess"'], both: true },
  WriteABusinessModelFromPlainWords: { needs: 'words', lists: { blocks: 'n, name, about' }, holds: ['"blocks"'], both: true } });
const MOST = require('../numbers')({ hour: 'WrittenFromPlainWordsAnHour', words: 'CharactersOfWhatIsWanted', fields: 'FieldsOfANewApp', results: 'KeyResultsOfAGoal', name: 'CharactersInAName', about: 'CharactersInADescription' });
const LISTS = { view: 'AppKinds', connector: 'ConnectorGroups', agent: 'AgentGroups' }, TABS = { view: 'AppViews', connector: 'PMSImporter', agent: 'CustomAgents' }, WAITS = 'PendingSkills', SITE = 'SiteOfItsMaker', BLOCKS = 'BusinessModelBlocks', STARTS = 'WhatAChangeSetsOff', WORKS = 'LoopWorksOffered', FIELDS = ['text', 'number', 'date', 'url', 'choice', 'several', 'listing', 'photo'];
const N = Number, low = v => String(v ?? '').trim().replace(/^@/, '').toLowerCase();

/* ---------- what needs no database ---------- */
// what a model sent back, as the object it was asked for, or null
function objectOf(raw) {
  const s = String(raw || ''), from = s.indexOf('{'), to = s.lastIndexOf('}');
  try { const o = from >= 0 && to > from ? JSON.parse(s.slice(from, to + 1)) : null; return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; }
}
// its words, in which no sign references anything: a line, and several
const line = (v, most) => inert(oneLine(typeof v === 'string' ? v : '', most)).replace(/[.\s]+$/, m => (m.includes('…') ? '…' : '')), one = (v, most) => inert(oneLine(typeof v === 'string' ? v : '', most));
const lines = (v, most) => inert(whole(Array.isArray(v) ? v.join('\n') : typeof v === 'string' ? v : '')).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, most).trim();
const dayIn = d => { const at = /^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(d + 'T00:00:00Z') : NaN; return Number.isFinite(at) && new Date(at).toISOString().slice(0, 10) === d ? d : ''; };      // a day there is, or ''
const pickOf = (v, groups) => (groups[N(v) - 1] || {}).handle || '';
/** The site of an address somebody typed or a model named, without www: '' where it is none @param {any} v */
function siteOf(v) { let u; const s = String(v ?? '').trim(); if (!s || /\s/.test(s)) return ''; try { u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : 'https://' + s); } catch (e) { return ''; } const h = u.hostname.toLowerCase().replace(/^www\./, ''); return /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(h) ? h : ''; }
/* Each kind: the skill a model is told by, and what is made of what it sends back: what the page puts before its member. `text` is an intent's words, without the lines that make it a skill or a loop */
const KINDS = {
  skill: { by: 'WriteASkillFromPlainWords', read: o => { const title = line(o.title, 160), how = lines(o.how, 7000); return title && how ? { text: [title, ...[one(o.when, 400)].filter(Boolean), '', how].join('\n') } : null; } },
  // (at set times, or when something happens: one of what a change sets off, by its number. Said both ways, or neither, it has times. `work`: a work it does by itself, one of those offered to everybody, which is done at its times)
  loop: { by: 'WriteALoopFromPlainWords', list: 'starts', works: 'works', read: (o, { clock, groups, works = [] }) => { const title = line(o.title, 120), does = lines(o.does, 7000), work = pickOf(o.work, works), times = cron.parse(String(o.times || '')), starts = times || work ? '' : pickOf(o.starts, groups), at = times || cron.parse('0 9 * * *'); return !title || !does ? null : starts ? { text: title + '\n\n' + does, starts } : (utc => ({ text: title + '\n\n' + does, times: utc.text, often: cron.often(utc), ...(work ? { work } : {}) }))(cron.inUTC(at, clock)); } },
  agent: { by: 'SetUpAnAgentFromPlainWords', list: 'agent', read: (o, { groups }) => { const name = line(o.name, 60), about = lines(o.about, 3000); return name && about ? { name, about, group: pickOf(o.group, groups) } : null; } },
  app: { by: 'LayOutAnAppFromPlainWords', list: 'view', read: (o, { groups }) => { const name = line(o.name, 60), had = new Set(), fields = []; if (!name) return null;
    for (const f of Array.isArray(o.fields) ? o.fields : []) { const label = line(f && f.name, 60), kind = String((f && f.kind) || '').trim().toLowerCase(), options = (Array.isArray(f && f.options) ? f.options : String((f && f.options) || '').split(',')).map(x => line(String(x), 60).replace(/,/g, '')).filter(Boolean); const picks = kind === 'choice' || kind === 'several';
      if (!label || had.has(low(label)) || (kind === 'listing' && fields.some(x => x.kind === 'listing'))) continue; had.add(low(label)); fields.push({ name: label, kind: !FIELDS.includes(kind) || (picks && options.length < 2) ? 'text' : kind, options: picks && options.length > 1 ? options.join(', ') : '', optional: (f && f.need) !== true }); if (fields.length >= MOST.fields) break; }
    return { name, about: one(o.about, 300), title: line(o.title, 60), fields, misses: one(o.misses, 300), group: pickOf(o.group, groups) }; } },
  connector: { by: 'FindTheServiceSomebodyMeans', list: 'connector', read: (o, { groups }) => { const name = line(o.name, MOST.name); return name ? { name, site: siteOf(o.site), about: one(o.about, MOST.about), group: pickOf(o.group, groups) } : null; } },
  goal: { by: 'WriteAGoalFromPlainWords', read: (o, { today }) => { const title = line(o.title, 160), had = new Set(), results = [], day = String(o.due || '').trim(); if (!title) return null;
    for (const k of Array.isArray(o.keys) ? o.keys : []) { const name = line(k && k.name, 160), [from, to] = [k && k.from, k && k.to].map(numberOf); if (!name || had.has(low(name))) continue; had.add(low(name)); results.push({ name, ...(to === null ? {} : { from: from || 0, to, unit: one(k.unit, 24) }) }); if (results.length >= MOST.results) break; }
    return { title, about: one(o.why, 600), results, due: dayIn(day) >= today ? day : '', guess: one(o.guess, 300) }; } },
  canvas: { by: 'WriteABusinessModelFromPlainWords', list: 'canvas', read: (o, { groups }) => { const all = o.blocks && typeof o.blocks === 'object' ? o.blocks : {}, blocks = {}; for (const g of groups) { const own = [...new Set([].concat(all[g.n] || []).map(x => line(x, 160)).filter(Boolean))].slice(0, 12); if (own.length) blocks[g.handle] = own; } return Object.keys(blocks).length ? { blocks } : null; } }
};
// the same as its writer reads it again, on the intent that says what it took
const saysOf = d => d.text || [d.name || d.title, d.about, ...(d.fields || []).map(f => '- ' + f.name), ...(d.results || []).map(r => '- ' + r.name + (r.to === undefined ? '' : ': ' + r.from + ' → ' + r.to + ' ' + r.unit)), ...Object.values(d.blocks || {}).flat().map(l => '- ' + l)].filter(Boolean).join('\n');
// What a page says of whose it is: { name, about, icons: the addresses of its pictures, the best first }
const unent = s => String(s || '').replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos|nbsp));/gi, (m, d, h, w) => { const c = d ? N(d) : h ? parseInt(h, 16) : 0; return c ? (c < 0x110000 ? String.fromCodePoint(c) : '') : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[w.toLowerCase()]; });
const ICONS = ['icon', 'apple-touch-icon', 'apple-touch-icon-precomposed'];      // how a page says which of its links is its picture
function pageSays(html, at) {
  const head = String(html || '').slice(0, 400000), attr = (tag, k) => { const m = new RegExp('\\b' + k + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? unent(m[1] ?? m[2] ?? m[3]).trim() : ''; };
  const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map(m => m[0]), said = name => { const m = metas.find(t => [attr(t, 'property'), attr(t, 'name')].some(v => low(v) === name)); return m ? oneLine(attr(m, 'content'), 400) : ''; };
  const wide = s => Math.max(0, ...String(s).split(/\s+/).map(x => parseInt(x, 10) || 0)), icons = [...head.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).map(t => ({ rel: attr(t, 'rel').toLowerCase().split(/\s+/), href: attr(t, 'href'), px: wide(attr(t, 'sizes')) })).filter(x => ICONS.some(k => x.rel.includes(k)) && x.href && !/\.(svg|ico)(\?|$)/i.test(x.href))
    .map(x => ({ ...x, px: x.px || (x.rel.includes(ICONS[0]) ? 32 : 180) })).sort((a, b) => b.px - a.px).map(x => { try { return new URL(x.href, at).href; } catch (e) { return ''; } }).filter(x => /^https:\/\//.test(x));
  const title = oneLine(unent(((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head) || [])[1] || '').replace(/<[^>]+>/g, '')), 200);
  return { name: said('og:site_name') || said('application-name') || (title.split(/\s+[|–—·•:]\s+|\s+-\s+/)[0] || '').slice(0, 60).trim(), about: said('description') || said('og:description'), icons: [...new Set([...icons, new URL('/apple-touch-icon.png', at).href])].slice(0, 4) };
}

/* q, pool        the database.   pub: Say, Refuse
   asks(me, a)    may they (rights.js).   once(me)  may they make one more entity now
   ai             { resolve(me): who answers for a member where nobody was chosen, aside: one question to their model (apps/3467924.js) }
   catalogue      brings a connector (apps/3900164.catalogue.js, apps)
   call           asks an address outside (outbound.js).   media  what a picture is (apps/12524.js)
   LIMITS         the types of link that keep an intent to some
   tell(id, what) says something to a member, on the phone or computer they chose; tellAll(what, connector) to whoever says yes
   at()           the address of Marketplace */
module.exports = ({ q, pool, pub, asks, once = async () => true, ai, catalogue, call, media, LIMITS = [], tell = () => {}, tellAll = async () => {}, at = async () => '', changed = () => {}, log = () => {} }) => {
  const { Say, Refuse } = pub, pressed = often(() => MOST.hour);
  const signed = me => { if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };
  const known = () => made('the lists what members add stands in', async () => { const ids = await idsOf(q, [...Object.values(LISTS), ...Object.values(TABS), WAITS, SITE, BLOCKS, STARTS, WORKS, 'apps']); return Object.fromEntries(Object.entries(ids).map(([k, v]) => [k, N(v)])); });
  const under = async of => (of.length ? mench.links(q, { with: { u: 'entity_out' }, entity_in: of, entity_type: INCLUDE, alone: true }, `l.entity_in AS at, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about`, UNDER('l')) : []);
  // the categories of a kind of thing, the blocks of a business model, what starts a loop or the works one is offered, in Mench's order: [{ id, handle, name, about }]
  const groupsOf = async does => { const list = (await known())[(does === 'canvas' ? BLOCKS : does === 'starts' ? STARTS : does === 'works' ? WORKS : LISTS[does]).toLowerCase()]; return (list ? await under([list]) : []).map(g => ({ id: N(g.id), handle: g.handle, name: g.name, about: g.about })); };
  // where what waits is read: the tab it belongs to, narrowed to what is suggested
  const read = async does => { const ids = await known(), tab = ids[TABS[does].toLowerCase()], wait = ids[WAITS.toLowerCase()], of = new Map((await mench.entities(q, { id: [tab, wait].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), low(u.handle)])); return await at() + '?tab=' + of.get(tab) + '&status=' + of.get(wait); };
  const mayAnswer = async (me, does) => !!me && !me.viaKey && !me.viaLoop && await asks(me, 'MayPlaceEntities') && (does !== 'connector' || await asks(me, 'MayApproveConnectors'));

  /* ---------- in their own words ---------- */
  async function draft(site, me, b = {}) {
    signed(me); const K = Object.hasOwn(KINDS, b.kind) ? KINDS[b.kind] : null, said = whole(b.words).trim().slice(0, MOST.words); if (!K) throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
    if (said.replace(/\s+/g, '').length < 4) throw new Say(Sx('SaySayWhatYouWantFirstInAFewWords2lu9', "Say what you want first, in a few words"));
    const who = await ai.resolve(me); if (!who) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it"));
    const clock = N(b.clock) || 0, numbered = async list => (list ? (await groupsOf(list)).map((g, i) => ({ ...g, n: i + 1 })) : []), groups = await numbered(K.list), works = await numbered(K.works);
    const now = new Date(Date.now() - clock * 60000).toISOString().slice(0, 16).replace('T', ' '), told = skill.both(K.by, { words: said, now, groups, works, blocks: groups, 'most fields': MOST.fields, 'most results': MOST.results }), [app] = await mench.entities(q, { id: (await known()).apps }, 'handle'); let got = null;
    const done = await ai.aside(site, me, { app: who.app.handle, model: who.model || '', may: () => pressed(me.id), system: told.system, text: told.text, limits: [';@' + me.id], refs: app ? [app.handle] : [], title: Sx('SayWrittenFromSOwnWords9pzd', "Written from {}'s own words", '@' + me.handle),
      reshape: raw => { const o = objectOf(raw); got = o && K.read(o, { groups, works, clock, today: now.slice(0, 10) }); return got ? saysOf(got) : ''; } });
    log('member ' + me.id + ' had ' + b.kind + ' written from their own words'); return { ok: true, draft: got, by: { handle: done.by.handle, name: done.by.name }, cost: done.cost, intent: done.hashtag };
  }

  /* ---------- a connector ---------- */
  // What the page of a service says of itself. Each step it is sent on to is asked as the first was: a public address, over https, and nothing else (outbound.js)
  async function pageOf(site) {
    let url = 'https://' + site + '/';
    for (let hop = 0; hop < 4; hop++) {
      const r = await call(url, { raw: true, whole: true, most: 3 * 1048576, ms: 9000, headers: { accept: 'text/html,application/xhtml+xml', 'accept-language': 'en' } }), to = r.status >= 301 && r.status <= 308 ? String((r.headers || {}).location || '') : '';
      if (!to) return r.status === 200 && r.text ? pageSays(r.text, url) : null;
      try { const u = new URL(to, url); url = u.origin + u.pathname; } catch (e) { return null; }
    }
    return null;
  }
  // the first of its pictures that is one, kept here: its bytes, for the catalogue to keep
  async function pictureOf(page) {
    for (const url of page && media && media.on ? page.icons : []) { const u = new URL(url), r = await call(u.origin + u.pathname, { raw: true, bytes: true, most: media.LIMIT.photo, ms: 9000, headers: { accept: 'image/png,image/jpeg,image/webp' } }), kind = r.status === 200 && r.bytes && r.bytes.length > 200 ? media.sniff(r.bytes) : '';
      if (kind && media.KINDS[kind] && /^image\//.test(media.KINDS[kind][1])) return 'data:' + media.KINDS[kind][1] + ';base64,' + r.bytes.toString('base64'); }
    return '';
  }
  async function connector(site, me, b = {}) {
    signed(me); if (!(await asks(me, 'MayConnectApps'))) throw new Refuse(refused());
    const web = siteOf(b.site), typed = one(b.name, MOST.name); if (!typed && !web) throw new Say(Sx('SayWriteWhatTheServiceIsCalledOrItsWebAddress0owt', "Write what the service is called, or its web address"));
    if (String(b.site || '').trim() && !web) throw new Say(Sx('SayThatIsNoWebAddressItLooksLikeExampleCom04um', "That is no web address. It looks like example.com"));
    const boss = await mayAnswer(me, 'connector'), all = await groupsOf('connector'), group = all.find(g => low(g.handle) === low(b.group)); if (!group) throw new Say(Sx('SayChooseACategory', "Choose a category"));
    const there = await held(typed, web); if (there) return { ok: true, there: true, app: there.handle, name: there.name };
    if (!(await once(me))) throw new Say(Sx('SayThatIsALotOfNewEntitiesInOneHourTryAgainALit5q09', "That is a lot of new {entities} in one hour. Try again a little later"));
    const page = web ? await pageOf(web).catch(() => null) : null, name = typed || (page && one(page.name, MOST.name)) || web.split('.')[0].replace(/^./, c => c.toUpperCase());
    const got = await catalogue.apps(site, me, { apps: [{ name, handle: name, about: one(b.about, MOST.about) || (page && one(page.about, 300)) || '', cover: (page && await pictureOf(page).catch(() => '')) || '', group: group.handle, site: web }] }, { waits: boss ? 0 : (await known())[WAITS.toLowerCase()] }), [a] = got.apps;
    if (!a || a.how === 'left') throw new Say(Sx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); if (!boss && a.how === 'made') await say({ name, does: 'connector', by: me });
    changed(); return { ok: true, app: a.handle, name: a.name, there: a.how === 'there' || undefined, waits: !boss || undefined };
  }
  // the connector that is there already by that name, or for that site
  async function held(name, web) {
    const ids = await known(), groups = (await groupsOf('connector')).map(g => g.id), key = low(name).replace(/[^\p{L}\p{N}]/gu, ''); if (!groups.length) return null;
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: [...groups, ids[WAITS.toLowerCase()]].filter(Boolean), entity_type: INCLUDE, alone: true, if: `(regexp_replace(lower(coalesce(u.name, '')), '[^[:alnum:]]', '', 'g') = :key OR lower(u.handle) = :key OR (:web <> '' AND EXISTS (SELECT 1 FROM mench.active_links s WHERE s.entity_in = :site AND s.entity_out = u.id AND s.entity_type = :include AND s.intent_in IS NULL AND s.intent_out IS NULL AND lower(s.value) = :web)))`,
      given: { key: key || '-', web: web || '', site: ids[SITE.toLowerCase()] || 0, include: INCLUDE } }, `u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, 'u.id', 1); return rows[0] || null;
  }

  /* ---------- offered to everybody, and the yes ---------- */
  // Everything that waits: [{ id, handle, name, cover, about, does, group: the category they had in mind, by: { id, handle, name }, site, time, seen: the version a yes would be to }], the newest first
  const waiting = () => made('what waits for a yes in Marketplace', async () => {
    const ids = await known(), list = ids[WAITS.toLowerCase()]; if (!list) return [];
    const rows = await mench.links(q, { with: { u: 'entity_out', u2: 'entity_creator' }, entity_in: list, entity_type: INCLUDE, alone: true, given: { site: ids[SITE.toLowerCase()] || 0, include: INCLUDE } }, `l.id AS link, l.value, l.entity_creator AS creator, u2.handle AS by, coalesce(nullif(u2.name, ''), u2.handle) AS called, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time, u.id, u.version, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover,
      coalesce(u.bio, '') AS about, (SELECT s.value FROM mench.active_links s WHERE s.entity_in = :site AND s.entity_out = u.id AND s.entity_type = :include AND s.intent_in IS NULL AND s.intent_out IS NULL ORDER BY s.id DESC LIMIT 1) AS site`, 'l.id DESC'), kinds = new Map();
    for (const does of Object.keys(LISTS)) for (const g of await groupsOf(does)) kinds.set(g.id, { does, handle: g.handle });
    return rows.map(r => { const g = kinds.get(N(String(r.value || '').slice(1))); return !g ? null : { id: N(r.id), link: N(r.link), handle: r.handle, name: r.name, cover: r.cover, about: r.about, does: g.does, group: g.handle, by: { id: N(r.creator), handle: r.by, name: r.called }, site: r.site || '', time: r.time, seen: N(r.version) }; }).filter(Boolean); });
  // What its maker wrote of one, for everybody to read: the intents that reference it, which a yes takes with it, and the newest version among all of it, which a yes is to
  async function whole$(w) {
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: w.id, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': w.by.id, if: 'NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY(:limits::bigint[]))', given: { limits: LIMITS } }, `DISTINCT p.id, p.version, p.hashtag, split_part(coalesce(p.body, ''), E'\\n', 1) AS title`, 'p.id', 60);
    return { ...w, seen: Math.max(w.seen, ...rows.map(r => N(r.version))), intents: rows.map(r => ({ tag: r.hashtag, title: r.title })) };
  }
  // ...and what of it this reader is shown: what they offered themselves, and all of it where they say yes or no (`yours`)
  const shown = async me => { if (!me || me.viaKey) return []; const all = await waiting(); if (!all.length) return []; const may = { view: await mayAnswer(me, 'view'), connector: await mayAnswer(me, 'connector') }; may.agent = may.view;
    return Promise.all(all.filter(w => w.by.id === N(me.id) || may[w.does]).map(async w => ({ ...await whole$(w), yours: may[w.does] || undefined, mine: w.by.id === N(me.id) || undefined }))); };
  const say = async ({ name, does, by }) => { const title = does === 'connector' ? Sx('SayAddedAConnectorToMarketplace7xut', "@{} added {a connector} to {Marketplace}", by.handle) : does === 'agent' ? Sx('SayAddedAnAgentToMarketplace3cs5', "@{} added {an agent} to {Marketplace}", by.handle) : Sx('SayAddedAnAppToMarketplace3ugw', "@{} added {an app} to {Marketplace}", by.handle); await Promise.resolve(tellAll({ title, body: Sx('SayItWaitsForYourYes7ujl', "{}: it waits for your yes", name), to: await read(does), tag: 'adds' }, does)).catch(e => log('nobody was told of ' + name + ': ' + (e && e.message))); };
  // An app or an agent of the member's own: placed in its category at once by whoever may, and offered by anybody else
  async function offer(site, me, b = {}, run = null) {
    signed(me); const does = b.does === 'view' ? 'view' : 'agent', ids = await known(), all = await groupsOf(does), group = all.find(g => low(g.handle) === low(b.group)); if (!group) throw new Say(Sx('SayChooseACategory', "Choose a category"));
    const boss = await mayAnswer(me, does), work = async w => {
      const [u] = await mench.entities(w, { named: low(b.handle), entity_creator: me.id }, 'id, handle, name'), home = does === 'agent' ? ids.customagents : ids.apps; if (!u || !(await mench.links(w, { entity_in: home, entity_out: u.id, entity_type: INCLUDE, alone: true }, 'id', 'id', 1)).length) throw new Say(Sx('SayThatIsNotYoursToOffer', "That is not yours to offer"));
      const had = await mench.links(w, { entity_in: [ids[WAITS.toLowerCase()], ...all.map(g => g.id)], entity_out: u.id, entity_type: INCLUDE, alone: true }, 'id, entity_in'), old = had.find(l => (boss ? N(l.entity_in) === group.id : N(l.entity_in) === ids[WAITS.toLowerCase()]));
      await mench.write(w, N(site.id), N(me.id), INCLUDE, { entity_in: boss ? group.id : ids[WAITS.toLowerCase()], entity_out: u.id, value: boss ? undefined : '@' + group.id, replaces: old ? N(old.id) : undefined }); return u; };
    const u = run ? await work(run) : await together(pool, work); if (!boss) await say({ name: u.name || u.handle, does, by: me }); changed(); log('member ' + me.id + (boss ? ' placed ' : ' offered ') + does + ' ' + u.id); return { ok: true, handle: u.handle, waits: !boss || undefined };
  }
  // A yes to what waits, as it stood when it was read, or a no: nothing of it is lost, it is its maker's as before
  async function answer(site, me, b = {}) {
    signed(me); const w = (await waiting()).find(x => low(x.handle) === low(b.handle)); if (!w || !(await mayAnswer(me, w.does))) throw (w ? new Refuse(refused()) : new Say(Sx('SayNothingByThatNameWaitsForAYes', "Nothing by that name waits for a yes")));
    const ids = await known(), group = b.yes ? (await groupsOf(w.does)).find(g => low(g.handle) === low(b.group || w.group)) : null; if (b.yes && !group) throw new Say(Sx('SayChooseACategory', "Choose a category"));
    if (b.yes && N(b.seen) !== (await whole$(w)).seen) throw new Say(Sx('SayItWasChangedSinceYouReadItReadItAgain8fz6', "It was changed since you read it. Read it again"));
    await together(pool, async run => {
      const had = await mench.links(run, { entity_in: ids[WAITS.toLowerCase()], entity_out: w.id, entity_type: INCLUDE, alone: true }, 'id'); if (!had.length) throw new Say(Sx('SayNothingByThatNameWaitsForAYes', "Nothing by that name waits for a yes"));
      if (b.yes) { const [old] = await mench.links(run, { entity_in: group.id, entity_out: w.id, entity_type: INCLUDE, alone: true }, 'id'); await mench.write(run, N(site.id), N(me.id), INCLUDE, { entity_in: group.id, entity_out: w.id, replaces: old ? N(old.id) : undefined });
        if (w.does === 'connector' && w.site && ids[SITE.toLowerCase()]) { const [s] = await mench.links(run, { entity_in: ids[SITE.toLowerCase()], entity_out: w.id, entity_type: INCLUDE, alone: true }, 'id', 'id DESC', 1); await mench.write(run, N(site.id), N(me.id), INCLUDE, { entity_in: ids[SITE.toLowerCase()], entity_out: w.id, value: w.site, replaces: s ? N(s.id) : undefined }); } }
      await mench.takeBack(run, N(site.id), N(me.id), had.map(l => N(l.id)));
    });
    if (w.by.id !== N(me.id)) tell(w.by.id, { title: b.yes ? Sx('SayIsInMarketplaceForEverybodyNow5lf0', "{} is in {Marketplace} for everybody now", w.name) : Sx('SayWasNotPutInMarketplaceForEverybody6at1', "{} was not put in {Marketplace} for everybody", w.name), body: b.yes ? '' : Sx('SayItIsYoursAsBefore', "It is yours as before"), to: b.yes ? await at() + '/@' + w.handle : await at(), tag: 'adds' });
    changed(); log('member ' + me.id + ' said ' + (b.yes ? 'yes' : 'no') + ' to ' + w.does + ' ' + w.id); return { ok: true, handle: w.handle, name: w.name, yes: !!b.yes };
  }
  const DOES = { draft, connector, offer, answer };
  /** POST /api/apps { do: 'draft' | 'connector' | 'offer' | 'answer', … } */
  const act = async (site, me, b) => { const f = Object.hasOwn(DOES, String((b || {}).do)) ? DOES[b.do] : null; if (!f) throw new Say(Sx('SayThatWasNotReadable', "That was not readable")); return f(site, me, b); };
  return { act, draft, connector, offer, answer, waiting, shown, groupsOf, mayAnswer };
};
Object.assign(module.exports, { KINDS, LISTS, objectOf, siteOf, pageSays, MOST });
