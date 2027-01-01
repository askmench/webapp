// App 5736771 on mench.com: Intent (@Intent, born @Post).
// Everything the page of an intent shows: its words, the intents inside it, where it leads next, and each kind of link it has.
'use strict';
const mench = require('../interactions'); const { may } = require('../rights');
const born = require('../born'), conversation = require('./7723776.conversation'), { intentHolds, entityHolds, valueHolds } = require('./3898679.listbar'), leftmenu = require('./3904759'), limits = require('../limits'), { narrowed } = require('./31916'), listOrder = require('../listorder'), pub = require('../publish');

module.exports = ({ context, listBar, fields, agree, tied = null, story, sides = { mark: async () => 0, of: async () => undefined }, guides = { skillsAmong: async () => new Set() }, pageMenu, hadAddress, CARD, COUNTS_ONLY, EVERY_LIST, GRANTED, INSIDE_ALL, INSIDE_LINES, INVOICE, LEGEND, LIMITS, NOISE, OPEN, REACH, T,
  TITLE, agreements, ai, countOf, counted, drive, formerly, hiddenTypes, legend, lookup, named, present, q, quiet,
  opens, READABLE, readers, social, typesNow, under, viaOf }) => {
  // One intent, with the lists of its menu (see below). `tab` is an entry's handle, as in ?links=NextIntents. `find`: what is looked for in that list, `alone`: the list and nothing beside it,
  // `first`: the link that stands first in it, which was added just now: the line over the list (apps/3898679.listbar.js).
  async function intent(site, tag, me, tab, before, only, { find = '', alone = false, first: added = '' } = {}) {
    const mine = me ? me.id : 0, all = may(me, 'MayOpenLimitedIntents');      // `all`: any intent is open to this reader, whoever it is limited to
    // An intent's id in place of its hashtag (/7687579): it leads to the intent's own address. A hashtag always holds a
    // letter, so a number is never one. An intent the reader may not open is not named: its hashtag could say what it is
    // about, and ids are easy to count through.
    if (/^\d{1,18}$/.test(String(tag))) {
      const [byId] = await mench.intents(q, { id: tag, given: { limits: LIMITS } }, `p.hashtag, p.entity_creator AS creator, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`);
      if (!byId) return null;
      return byId.open || byId.granted || Number(byId.creator) === mine || all ? { moved: byId.hashtag } : { locked: true, hashtag: String(tag) };
    }
    const [p] = await mench.intents(q, { named: tag, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`);
    if (!p) {                                                                       // the address an app had before (apps/6287.js), with whatever it was opened on; or a hashtag an intent had before
      const app = await hadAddress(tag); if (app) return { movedApp: app };
      const now = await formerly('#', tag); return now ? { moved: now } : null;
    }
    if (!p.open && !p.granted && Number(p.creator) !== mine && !all) { const w = mine ? await limits.when(q, p.id, mine, GRANTED('p', mine, mine, true)) : { first: [], past: [] }; return { locked: true, hashtag: p.hashtag, ...(w.first.length || w.past.length ? w : {}) }; }      // (and what opens it to them, where it is for them and not yet)
    const every$ = tab === EVERY_LIST, lone = alone && !!tab, quick = tab === COUNTS_ONLY || every$ || lone;           // a glance: only the entries of its menu and their counts. Or every list it could show, for whoever chooses among them. Or one list by itself, as its line searches it
    const [card] = quick ? [null] : await present([p], { embeds: tab === INSIDE_LINES ? 'lines' : tab === INSIDE_ALL ? 'all' : 'page' });
    if (tab === INSIDE_LINES || tab === INSIDE_ALL) return { card };      // the intent alone, to be opened where it stands: what it leads on to as lines (?inside=lines), or open (?inside=all)
    const nexts = quick ? [] : await mench.links(q, { with: { p: 'intent_out' }, intent_in: p.id, entity_type: T.next, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`, listOrder.LEADS('l'));
    const prev = quick ? [] : await q(`SELECT p.hashtag FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.intent_out = $1 AND l.entity_type = $2 AND (${OPEN.replace('$L', '$3')} OR p.entity_creator = $4 OR $5 OR ${GRANTED('p', '$4', mine)}) ORDER BY l.id LIMIT 1`, [p.id, T.next, LIMITS, mine, all]);
    const storyMark = await story.mark().catch(() => 0), sidesMark = await sides.mark().catch(() => 0), marks = (await mench.links(q, { intent_in: p.id, entity_type: T.mention, entity_in: [T.single, T.multi, T.text, T.required, T.startEntity, INVOICE, storyMark || 0, sidesMark || 0] }, 'entity_in')).map(x => Number(x.entity_in));
    const [size] = quick ? [{ n: 0 }] : await q(REACH, [p.id, T.next]);
    const open = nexts.filter(n => n.open || n.granted || Number(n.creator) === mine || all), shown = await present(open);
    // The menu of its page (apps/31916.js): what @IntentMenu lists, in its order, or what whoever runs this intent chose for it. What each entry lists:
    //   @NextIntents "Next"          what comes after it: the intents that answer it, the newest first, and then those it leads to, in the order its author gave them
    //   @PreviousIntents "Previous"  what comes before it: the one it answers, and then those that lead to it
    //   @Mentions                    the entities it references, with what each reference says
    //   @Views                       what people did on it
    //   @Follows                     who follows its hashtag (its author, and whoever may read private values)
    //   @Context                     what an AI model is told when an intent leads to it, and what a question in it brings
    // and any list that is said on Mench alone, a part of one of these (`parts`, apps/31916.js).
    // An entry with nothing in it is not offered; the first that holds something opens first.
    const typeTree = await typesNow();
    const every = Number(p.creator) === mine || may(me, 'MayReadPrivateValues'), set = await legend(), PER = set.perPage, K = pub.KIND, HIDE = await hiddenTypes();
    const shut = !p.open && !p.granted && Number(p.creator) !== mine && !opens();      // a limited intent whose words this request does not open (an administrator's key): what its links say is kept back
    const kindTypes = key => typeTree.kinds.find(k => k.key === key).types.map(t => t.id);
    const MAY = all ? '$3::bigint[] IS NOT NULL' : `(${OPEN.replace('$L', '$3')} OR p.entity_creator = ${Number(mine)} OR ${GRANTED('p', mine)})`;
    // a reader does not meet the people they muted or blocked, nor the ones who blocked them
    const QUIET = await social.unheard(me);
    // a link can name a third end, the intent it was made in (a step checked off in a task, a step of a walk): it is read only
    // by whoever can open that intent too, so a private task's checks are not seen on the public intents it uses as steps
    const CTX = every ? '' : ` AND (l.intent_out IS NULL OR l.intent_out = l.intent_in OR EXISTS (SELECT 1 FROM mench.active_intents x WHERE x.id = l.intent_out AND (${OPEN.replace('p.id', 'x.id').replace('$L', '$3')} OR x.entity_creator = ${Number(mine)} OR ${GRANTED('x', mine)})))`;
    // The links between two intents, from both of their ends. One that leads to another (@LeadsTo) comes before it. With every other type (a reply, a note, a copy, a condition) it is the
    // other way: the one that says it comes after the one it says it of. What comes after this intent and answers it is read as any answer is, by whoever may open it; what this intent itself
    // names is there for whoever reads it, as it is in its text
    const at = await born.idsOf(q, ['NextIntents', 'PreviousIntents', 'PageMenu']), IDEA = 'l.entity_in IS NULL AND l.entity_out IS NULL AND l.entity_type = ANY($2)';
    const heard = (part, type) => `SELECT ${part} AS part, l.id, l.entity_type, p.id AS other, l.id AS place FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.intent_out = $1 AND ${IDEA} AND l.entity_type ${type} ${T.next} AND ${MAY}${QUIET}`;
    const names$ = (part, type) => `SELECT ${part} AS part, l.id, l.entity_type, l.intent_out AS other, -row_number() OVER (ORDER BY ${listOrder.LEADS('l')}) AS place FROM mench.active_links l WHERE l.intent_in = $1 AND l.intent_out IS NOT NULL AND ${IDEA} AND l.entity_type ${type} ${T.next}`;
    const both = (first, then) => `(${first} UNION ALL ${then}) l WHERE $3::bigint[] IS NOT NULL`;
    // What the words of a search are looked for in, as SQL (apps/3898679.listbar.js): of an intent its words, where this request opens them, else its hashtag alone, and of a link the value this list shows of it
    const other = w => `EXISTS (SELECT 1 FROM mench.active_intents p WHERE p.id = l.other AND CASE WHEN ${opens() ? 'true' : READABLE(me)} THEN ${intentHolds('p', w)} ELSE p.hashtag ILIKE ${w.like} END)`, value = (w, may = true) => (shut || !may ? 'false' : `(l.value !~ '${NOISE.source}' AND ${valueHolds('l.value', w)})`);
    const ends = w => `EXISTS (SELECT 1 FROM mench.active_entities o WHERE o.id = l.entity_out AND ${entityHolds('o', w)}) OR EXISTS (SELECT 1 FROM mench.active_intents y WHERE y.id = l.intent_out AND y.id <> $1 AND y.hashtag ILIKE ${w.like})`;
    const KNOWN = {
      [at.nextintents]: { open: true, shape: 'next', what: ['#', 'l.other'], holds: other, types: () => kindTypes('ideas'), from: both(heard(0, '<>'), names$(1, '=')), byNum: true },
      [at.previousintents]: { open: true, shape: 'previous', what: ['#', 'l.other'], holds: other, types: () => kindTypes('ideas'), from: both(names$(0, '<>'), heard(1, '=')), byNum: true },
      [K.mentions]: { open: true, shape: 'mentions', what: ['@', 'o.id'], holds: w => `(${entityHolds('o', w)} OR ${value(w)})`, types: () => kindTypes('mentions'), from: `mench.active_links l JOIN mench.active_entities o ON o.id = l.entity_in WHERE l.intent_in = $1 AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.entity_type = ANY($2) AND $3::bigint[] IS NOT NULL`, byNum: true },
      [K.views]: { shape: 'views', what: ['@', 'u.id'], holds: w => `(${entityHolds('u', w)} OR ${ends(w)} OR ${value(w, every)})`, types: () => kindTypes('views'), from: `mench.active_links l JOIN mench.active_entities u ON u.id = coalesce(l.entity_in, l.entity_creator) WHERE l.intent_in = $1 AND l.entity_type = ANY($2) AND l.entity_out IS DISTINCT FROM ${Number(at.pagemenu) || 0} AND $3::bigint[] IS NOT NULL${CTX}`, at: 'l.id' },      // (what its own menu holds is no view of it)
      [K.follows]: { shape: 'views', what: ['@', 'u.id'], holds: w => entityHolds('u', w), closed: true, types: async () => [social.TYPE.follow], from: `(SELECT f.id, f.entity_creator, f.entity_out AS entity_type, f.entity_in, NULL::bigint AS entity_out, NULL::bigint AS intent_in, f.intent_out, f.num, f.value FROM mench.active_links f WHERE f.intent_out = $1 AND ${social.FOLLOWS_IT('f')}) l JOIN mench.active_entities u ON u.id = l.entity_in WHERE l.entity_type = ANY($2) AND $3::bigint[] IS NOT NULL AND ${every}`, at: 'l.id' } };
    narrowed(KNOWN, await pageMenu.parts('intent'));
    // its Context, which the page asks for when it is opened (apps/7723776.js)
    const ctx = tab === COUNTS_ONLY || shut ? 0 : await context.tabOf(); if (ctx) KNOWN[ctx] = { open: true, shape: 'context', types: () => [] };
    // Every entry is open to whoever can open the intent, with the types Mench hides (@HiddenLinks) left out; its
    // author and whoever may read private values read all of it.
    // an entry is asked for by the handle it has on Mench today, or by its name; the names older addresses used still lead to the entry they became
    const OLD = { refs: at.nextintents, by: at.nextintents, replies: at.nextintents, references: at.nextintents, quoted: at.nextintents, quotes: at.nextintents, activity: K.views }, asked = quick && !lone ? '' : String(tab || '').toLowerCase(), isAsked = t => !!asked && ((t.key || t.handle).toLowerCase() === asked || String(t.name).toLowerCase() === asked || t.id === OLD[asked]);
    // a copy of each entry for this request: the list itself is shared by every request, and two pages read at once must
    // not write their own intent, types or arguments onto the same entry (a page could then be given another's list)
    const chose = every$ ? { entries: await pageMenu.offers('intent') } : await pageMenu.of('intent', p.id), menu = chose.entries.filter(e => KNOWN[e.id]).map(e => ({ ...e }));
    if (asked && !menu.some(isAsked)) menu.push(...(await pageMenu.offers('intent')).filter(e => KNOWN[e.id] && isAsked(e)).slice(0, 1).map(e => ({ ...e })));      // (a list its menu leaves out still opens at its address)
    const counts = {};
    for (const e of menu) {
      const k = KNOWN[e.id];
      e.types = await k.types();
      e.hidden = e.types.filter(t => HIDE.has(t));
      if (!every) e.types = e.types.filter(t => !HIDE.has(t) && !(t === T.next && (k.of || e.id) === at.nextintents && marks.includes(T.startEntity)));      // (the steps of a walk are met one at a time: apps/7766231.js)
      e.args = [p.id, e.types, LIMITS]; counts[e.id] = e.id === ctx || lone ? null : await countOf(`SELECT count(*) AS n FROM ${k.from}`, e.args);
    }
    const tells = new Map(await Promise.all([at.nextintents, at.previousintents, K.follows].map(async id => [Number(id), await pageMenu.holds('intent', id)])));      // (the others say of themselves what they list)
    // a list with nothing in it, for whoever may add to it: its page offers it, and it opens at its address with the line to add the first (apps/3898679.listbar.js)
    const paging = /^(o?\d{1,18})$/.test(before || ''), empty = quick || !me || paging ? [] : await listBar.empties('intent', me, p, menu.filter(e => counts[e.id] === 0));
    const tabs = menu.filter(e => every$ || counts[e.id] === null || counts[e.id] > 0 || (isAsked(e) && empty.includes(e))).map(e => ({ key: e.handle, id: e.id, name: e.name, cover: e.cover, about: tells.get(e.id) || e.about, count: counts[e.id],
      closed: !!KNOWN[e.id].closed || (every && e.types.length > 0 && e.hidden.length === e.types.length), partly: every && e.hidden.length > 0 && e.hidden.length < e.types.length }));
    if (every$) return { id: Number(p.id), name: '#' + p.hashtag, tabs, customizes: await pageMenu.mayOf('intent', me, p) };
    const order = chose.own ? [] : (await under(LEGEND.intentOrder)).map(x => x.id), first = order.map(id => tabs.find(t => t.id === id)).find(Boolean) || tabs[0] || null;
    if (quick && !lone) return { tabs, first: first ? first.key : '' };
    const now = tabs.find(isAsked) || first;
    const list = { tab: now ? now.key : '', first: first ? first.key : '', asked: !!now && isAsked(now) || undefined, shape: '', rows: [], intents: [], more: null, only: null, types: [], empty: empty.length ? empty.filter(e => !tabs.some(t => t.id === e.id)).map(e => ({ key: e.handle, name: e.name, cover: e.cover })) : undefined };
    if (now && now.id === ctx) list.shape = 'context'; else if (now) {
      const k = KNOWN[now.id], e = menu.find(x => x.id === now.id);
      list.shape = k.shape;
      // the line over it (apps/3898679.listbar.js): what this reader may add to this list. And what is looked for in it, which narrows all that is read of it from here on
      if (!paging && !lone) list.takes = (await listBar.takes('intent', now.id, me, p)) || undefined;
      const cut$ = find ? await listBar.finds(find, k.holds, me, e.args.length, async most => Number((await q(`SELECT count(*) AS n FROM (SELECT 1 FROM ${k.from} LIMIT ${most}) s`, e.args))[0].n)) : null, looked = cut$ ? cut$.sql : '', args = cut$ ? [...e.args, ...cut$.args] : e.args; if (cut$) list.find = find; if (added) list.just = added;
      // Views open on Start when there are any: where a reader began says the most. "All" is still there to press.
      const startFirst = k.shape === 'views' && now.id === K.views && !paging && !cut$ && only !== 'all' && e.types.includes(T.start) && (await q(`SELECT 1 FROM ${k.from} AND l.entity_type = ${T.start} LIMIT 1`, e.args)).length > 0;
      const pick = /^\d{1,18}$/.test(only || '') && e.types.includes(Number(only)) ? Number(only) : startFirst ? T.start : null;
      list.only = pick;
      const skip = k.byNum && /^o\d+$/.test(before || '') ? Number(String(before).slice(1)) : 0;
      const cut = looked + (pick ? ` AND l.entity_type = ${pick}` : '') + (!k.byNum && /^\d+$/.test(before || '') ? ` AND l.id < ${before}` : '');
      const lead = added && k.byNum ? `(l.id = ${added}) DESC, ` : '', ORDER = k.shape === 'next' || k.shape === 'previous' ? `ORDER BY ${lead}l.part, l.place DESC LIMIT ${PER + 1} OFFSET ${skip}` : k.byNum ? `ORDER BY ${lead}${listOrder.LEADS('l')} LIMIT ${PER + 1} OFFSET ${skip}` : `ORDER BY l.id DESC LIMIT ${PER + 1}`;
      const page = rows => { list.more = rows.length > PER ? (k.byNum ? 'o' + (skip + PER) : String(rows[PER - 1].link ?? rows[PER - 1].id)) : null; return rows.slice(0, PER); };
      // a value on a link is the member's own (what they answered, a name they gave): read by its author and whoever may read private values
      const TIME = `(SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time`, typeOf = r => viaOf(r.type) || { name: '' }, plain = v => shut || NOISE.test(v || '') || (!every && k.shape === 'views') ? '' : String(v || '').slice(0, 400);
      const totals = paging ? null : await counted(`SELECT l.entity_type AS type, count(*) AS n FROM ${k.from}${looked} GROUP BY 1 ORDER BY (l.entity_type = ${k.shape === 'views' ? T.start : 0}) DESC, 2 DESC`, args);
      if (!paging) list.types = (totals || []).map(r => ({ id: Number(r.type), ...(viaOf(r.type) || { name: '' }), count: Number(r.n) }));
      if (cut$ && !paging) list.found = totals ? list.types.filter(t => !pick || t.id === pick).reduce((n, t) => n + t.count, 0) : null;      // (null where counting took too long)
      if (k.shape === 'next' || k.shape === 'previous') {
        const on = page(await q(`SELECT l.id, l.entity_type AS type, l.part, l.other FROM ${k.from}${cut} ${ORDER}`, args)), says = k.shape === 'next' ? on.filter(r => !Number(r.part)) : [], rest = on.filter(r => !says.includes(r));
        // the intents that answer this one, as the intents they are
        const only = says.length === 1 && !paging && !pick && !cut$ && list.types.reduce((n, t) => n + (t.id === T.next ? 0 : t.count), 0) === 1, by = new Map(says.map(r => [Number(r.other), r]));
        if (says.length) list.intents = (await present((await mench.intents(q, { id: [...by.keys()], given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open`)).sort((a, b) => says.indexOf(by.get(Number(a.id))) - says.indexOf(by.get(Number(b.id)))).map(r => ({ ...r, link: by.get(Number(r.id)).id, via: by.get(Number(r.id)).type })), { embeds: only ? 'only' : 'else' })).map(c => ({ ...c, pinned: false, only: only || undefined }));
        // and a line for each of the others. One this reader may not open is named by its hashtag alone, as it is in the text: its words are kept back
        const got = new Map((rest.length ? await mench.intents(q, { id: rest.map(r => r.other), given: { limits: LIMITS } }, `p.id, p.hashtag, ${TITLE('p.body', me)} AS title, ${all ? 'true' : `(${OPEN.replace('$L', ':limits')} OR p.entity_creator = ${Number(mine)} OR ${GRANTED('p', mine)})`} AS may`) : []).map(r => [Number(r.id), r]));
        const since = new Map((rest.length ? await mench.interactions(q, { id: rest.map(r => r.id) }, 'id, time') : []).map(r => [Number(r.id), r.time])), names = await lookup([...got.values()].filter(r => r.may).map(r => r.title)), bare = await leftmenu.viewless(q, 'intent', [...got.keys()]);
        list.rows = rest.filter(r => got.has(Number(r.other))).map(r => { const b = got.get(Number(r.other)); return { id: String(r.id), type: typeOf(r), time: since.get(Number(r.id)), hashtag: b.hashtag, view: bare.has(Number(b.id)) ? false : undefined, title: b.may ? named(b.title, names) : '', locked: !b.may || undefined, stored: k.shape === 'next' || !Number(r.part) ? '#' + b.id : undefined }; });      // stored: how Mench keeps the reference
      } else if (k.shape === 'mentions') {
        list.rows = page(await q(`SELECT l.id, l.entity_type AS type, l.value, ${TIME}, o.id AS uid, o.handle, o.name, o.cover FROM ${k.from}${cut} ${ORDER}`, args))
          .map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', hidden: shut && !!r.value || undefined, value: plain(r.value), stored: '@' + r.uid }));
      } else {
        list.rows = page(await q(`SELECT l.id, l.entity_type AS type, l.value, ${TIME}, l.handle, l.name, l.cover, o.handle AS other, y.hashtag AS intent
          FROM (SELECT l.*, u.handle, u.name, u.cover FROM ${k.from}${cut} ${ORDER}) l LEFT JOIN mench.active_entities o ON o.id = l.entity_out LEFT JOIN mench.active_intents y ON y.id = l.intent_out${k.closed ? ' AND y.id <> $1' : ''} ORDER BY l.id DESC`, args))
          .map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', other: r.other || '', hashtag: r.intent || '', hidden: shut && !!r.value || undefined, value: plain(r.value) }));
      }
    }
    if (lone) return { hashtag: p.hashtag, list };
    // The conversation above it, as X shows it: the intent it answers, the one that answers, and so on up to where the
    // conversation began, oldest first (apps/7723776.conversation.js, as an AI that is replied to is told it: an idea of an answer stands
    // under that answer). An intent above this reader may not open is shown as closed, by its hashtag alone.
    const over = await conversation.up(q, p.id, 40), near = over.slice(0, 12).map(r => r.id).reverse(), more = over.length > near.length;
    const thread = near.length ? await mench.intents(q, { id: near, given: { limits: LIMITS, near } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`, 'array_position(:near::bigint[], p.id)') : [];
    const shownUp = await present(thread.filter(r => r.open || r.granted || Number(r.creator) === mine || all), { embeds: 'else' }), byId = new Map(shownUp.map(c => [c.id, c]));
    const above = thread.map(r => byId.get(Number(r.id)) || { id: Number(r.id), hashtag: r.hashtag, locked: true });
    // its translations, and whether this reader can ask for one: only with an AI app of their own connected
    const translations = await ai.translationsOf(p.id).catch(() => []), translators = p.open && me ? (await ai.mine(me).catch(() => [])).map(a => ({ handle: a.handle, name: a.name })) : [];
    const tongues = translators.length ? [...(await pub.languages(q)).byId.values()].map(x => ({ handle: x.handle, name: x.name, code: x.code })).sort((a, b) => a.name.localeCompare(b.name)) : undefined;
    const flow = await ai.flow.card(site, me, p.id).catch(() => null) || undefined;      // a workflow (apps/5706747.js): its steps, and for its writer its latest runs
    const agreementAt = await agreements.at(me, p).catch(() => null) || undefined;      // an intent that asks for a signature: whether this reader signed, and for who manages it how many did (apps/7660434.js)
    const driveAt = await drive.at(me, p).catch(() => null) || undefined;      // the shortcuts under an intent: the sheet, the document and the presentation it has been opened as (apps/5990204.js)
    const ranking = await ai.rankingFor(me, p.id).catch(() => null) || undefined;      // a ranking (apps/5710276.js): the things, each order given, and the average place of each, read from Mench
    const agreed = await agree.of(me, p.id, { ranking, mine: !!mine && Number(p.creator) === mine }).catch(e => { console.error('[agree] the answers to an intent were not laid side by side: ' + quiet(e)); return null; }) || undefined;      // what several models answered, side by side (apps/7880240.js)
    const told = storyMark && marks.includes(storyMark) ? await story.of(me, p.id).catch(e => { console.error('[story] what articles say was not laid side by side: ' + quiet(e)); return undefined; }) : undefined;      // a story: what several articles say, side by side (apps/7722704.story.js)
    const goes = tied ? await tied.of(me, Number(p.id), { mine: !!mine && Number(p.creator) === mine }).catch(e => { console.error('[ties] what an intent belongs with was not read: ' + quiet(e)); return []; }) : [];      // what it has to do with other things, as links say it (apps/3904406.tied.js)
    const seen$ = sidesMark && marks.includes(sidesMark) ? await sides.of(me, p.id).catch(e => { console.error('[sides] the views on a question were not read: ' + quiet(e)); return undefined; }) : undefined;      // a question with every view on it, who holds which and why (apps/11716751.js)
    // who follows this hashtag, and whether this reader does (follow a #topic as a person)
    const [tf] = await mench.links(q, { intent_out: p.id, if: social.FOLLOWS_IT('l'), given: { mine } }, 'count(*) AS n, coalesce(bool_or(l.entity_in = :mine), false) AS mine');
    const keeps = me && !p.open ? await readers.of(p, me).catch(() => []) : null;      // who a reply written here is read by, and how many people that is
    return { ...card, follow: { count: Number(tf.n), on: !!tf.mine }, above, aboveMore: more || undefined, checks: me && card.answered ? await ai.checksOf(me, p.id).catch(e => { console.error('[ai] the checks of an answer were not read: ' + quiet(e)); return undefined; }) : undefined,
      ais: Number(p.creator) === mine || card.answered ? await ai.standingAt(me, p.id).catch(e => { console.error('[ai] what stands at an intent was not read: ' + quiet(e)); return undefined; }) : undefined, translations, translators, tongues, flow, ranking, agree: agreed, ties: goes.length ? goes : undefined, story: told, sides: seen$, skill: (await guides.skillsAmong([p.id]).catch(() => new Set())).size > 0 || undefined,      // (a skill or a rule can be taken out as a file: apps/7704290.files.js)
      drive: driveAt, agreement: agreementAt, menu: tabs, list, every, mine: Number(p.creator) === mine, customizes: me && !paging ? await pageMenu.mayOf('intent', me, p) || undefined : undefined, lacks: me && !paging && await fields.writes(me, p) && await fields.lacking(p.body) || undefined, limited: !p.open, readers: keeps ? keeps.filter(x => !x.stop).map(x => ({ mark: x.line.split(' ')[0], name: x.name })) : undefined, reads: keeps && await readers.count(keeps, me).catch(() => 0) || undefined, nexts: shown.map(n => ({ hashtag: n.hashtag, title: n.title })), closedNexts: nexts.length - open.length, previous: prev[0] ? prev[0].hashtag : null,
      input: marks.includes(T.single) ? 'single' : marks.includes(T.multi) ? 'multi' : marks.includes(T.text) ? 'text' : null,
      start: marks.includes(T.startEntity), invoice: marks.includes(INVOICE) || undefined, tree: Number(size.n) };
  }
  return { intent };
};
