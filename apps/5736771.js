// App 5736771 on mench.com: Intent (@Intent, born @Post).
// Everything the page of an intent shows: its words, the intents inside it, where it leads next, and each kind of link it has.
'use strict';
const mench = require('../ledger'); const { may } = require('../rights');
const conversation = require('../conversation'), leftmenu = require('../leftmenu'), ledgerOrder = require('../ledgerorder'), pub = require('../publish');

module.exports = ({ context, agree, story, APPS_HOME, CARD, COUNTS_ONLY, GRANTED, INSIDE_ALL, INSIDE_LINES, INVOICE, LEDGER, LIMITS, NOISE, OPEN, REACH, T,
  TITLE, agreements, ai, countOf, counted, drive, formerly, hiddenTypes, legend, lookup, named, present, q, quiet,
  opens, readers, social, typesNow, under, viaOf }) => {
  // One intent, with the lists of its own menu (see below). `tab` is an entry's handle, as in ?links=Quotes.
  async function intent(site, tag, me, tab, before, only) {
    const mine = me ? me.id : 0, all = may(me, 'MayOpenLimitedIntents');      // `all`: any intent is open to this reader, whoever it is limited to
    // An intent's id in place of its hashtag (/7687579): it leads to the intent's own address. A hashtag always holds a
    // letter, so a number is never one. An intent the reader may not open is not named: its hashtag could say what it is
    // about, and ids are easy to count through.
    if (/^\d{1,18}$/.test(String(tag))) {
      const [byId] = await mench.intents(q, { id: tag, given: { limits: LIMITS } }, `p.hashtag, p.creator, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`);
      if (!byId) return null;
      return byId.open || byId.granted || Number(byId.creator) === mine || all ? { moved: byId.hashtag } : { locked: true, hashtag: String(tag) };
    }
    const [p] = await mench.intents(q, { named: tag, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`);
    if (!p) {                                                                       // a hashtag it had before; or the old address of an app, whose entity was renamed
      const now = await formerly('#', tag); if (now) return { moved: now };
      const was = await formerly('@', tag), [app] = was ? await q(`SELECT u.handle FROM mench.entities u JOIN mench.links l ON l.entity_out = u.id AND l.entity_in = $2 AND l.type = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL WHERE lower(u.handle) = lower($1) LIMIT 1`, [was, APPS_HOME, pub.INCLUDE]) : [];
      return app ? { movedApp: app.handle } : null;
    }
    if (!p.open && !p.granted && Number(p.creator) !== mine && !all) return { locked: true, hashtag: p.hashtag };
    const quick = tab === COUNTS_ONLY;                                              // a glance: only the entries of its menu and their counts
    const [card] = quick ? [null] : await present([p], { embeds: tab === INSIDE_LINES ? 'lines' : tab === INSIDE_ALL ? 'all' : 'page' });
    if (tab === INSIDE_LINES || tab === INSIDE_ALL) return { card };      // the intent alone, to be opened where it stands: what it leads on to as lines (?inside=lines), or open (?inside=all)
    const nexts = quick ? [] : await mench.links(q, { with: { p: 'intent_out' }, intent_in: p.id, type: T.next, given: { limits: LIMITS } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`, ledgerOrder.LEADS('l'));
    const prev = quick ? [] : await q(`SELECT p.hashtag FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.intent_out = $1 AND l.type = $2 AND (${OPEN.replace('$L', '$3')} OR p.creator = $4 OR $5 OR ${GRANTED('p', '$4')}) ORDER BY l.id LIMIT 1`, [p.id, T.next, LIMITS, mine, all]);
    const storyMark = await story.mark().catch(() => 0), marks = (await mench.links(q, { intent_in: p.id, type: T.mention, entity_in: [T.single, T.multi, T.text, T.required, T.startEntity, INVOICE, storyMark || 0] }, 'entity_in')).map(x => Number(x.entity_in));
    const [size] = quick ? [{ n: 0 }] : await q(REACH, [p.id, T.next]);
    const open = nexts.filter(n => n.open || n.granted || Number(n.creator) === mine || all), shown = await present(open);
    // The intent's own menu, as the ledger lays it out (@IntentMenu): its entries, in its order, under their own names.
    //   @Replies "Replies"      the intents that link to this one (its author, and whoever may read private values)
    //   @References "References"   the intents this one links to, in the order its author gave them
    //   @Mentions              the entities it references, with what each reference says
    //   @Views                 what people did on it (its author, and whoever may read private values)
    //   @Context               what an AI model is told when an intent leads to it, and what a question in it brings
    // An entry with nothing in it is not offered; the one that opens first is the ledger's to say (@IntentLoadingOrder).
    const typeTree = await typesNow();
    const every = Number(p.creator) === mine || may(me, 'MayReadPrivateValues'), set = await legend(), PER = set.perPage, K = pub.KIND, HIDE = await hiddenTypes();
    const shut = !p.open && !p.granted && Number(p.creator) !== mine && !opens();      // a limited intent whose words this request does not open (an administrator's key): what its links say is kept back
    const kindTypes = key => typeTree.kinds.find(k => k.key === key).types.map(t => t.id), listed = async id => (await under(id)).map(x => x.id);
    const B_OPEN = OPEN.replace('p.id', 'b.id').replace('$L', '$3'), MAY = all ? '$3::bigint[] IS NOT NULL' : `(${OPEN.replace('$L', '$3')} OR p.creator = ${Number(mine)} OR ${GRANTED('p', mine)})`;
    // a reader does not meet the people they muted or blocked, nor the ones who blocked them (ids from the ledger, so safe to write into the query)
    const away = [...await social.hidden(me)], QUIET = away.length ? ` AND p.creator <> ALL(ARRAY[${away.join(',')}]::bigint[])` : '';
    // a link can name a third end, the intent it was made in (a step checked off in a task, a step of a walk): it is read only
    // by whoever can open that intent too, so a private task's checks are not seen on the public intents it uses as steps
    const CTX = every ? '' : ` AND (l.intent_out IS NULL OR l.intent_out = l.intent_in OR EXISTS (SELECT 1 FROM mench.intents x WHERE x.id = l.intent_out AND (${OPEN.replace('p.id', 'x.id').replace('$L', '$3')} OR x.creator = ${Number(mine)} OR ${GRANTED('x', mine)})))`;
    const KNOWN = {
      // `some`: the types of this entry that everyone who can open the intent may read. The rest is its author's, and for whoever may read private values.
      [LEDGER.replies]: { shape: 'replies', some: social.PUBLIC_REPLIES, types: () => listed(LEDGER.replies), from: `mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.intent_out = $1 AND l.entity_in IS NULL AND l.entity_out IS NULL AND l.type = ANY($2) AND ${MAY}${QUIET}`, at: 'l.id' },
      [LEDGER.references]: { open: true, shape: 'references', types: () => listed(LEDGER.references), from: `mench.links l JOIN mench.intents b ON b.id = l.intent_out WHERE l.intent_in = $1 AND l.entity_in IS NULL AND l.entity_out IS NULL AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL`, byNum: true },
      [K.mentions]: { open: true, shape: 'mentions', types: () => kindTypes('mentions'), from: `mench.links l JOIN mench.entities o ON o.id = l.entity_in WHERE l.intent_in = $1 AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL`, byNum: true },
      [K.views]: { shape: 'views', types: () => kindTypes('views'), from: `mench.links l JOIN mench.entities u ON u.id = coalesce(l.entity_in, l.creator) WHERE l.intent_in = $1 AND l.type = ANY($2) AND $3::bigint[] IS NOT NULL${CTX}`, at: 'l.id' } };
    // its Context, which the page asks for when it is opened (apps/7723776.js)
    const ctx = quick || shut ? 0 : await context.tabOf(0); if (ctx) KNOWN[ctx] = { open: true, shape: 'context', types: () => [] };
    // Every entry is open to whoever can open the intent, with the types the ledger hides (@HiddenTransaction) left out; its
    // author and whoever may read private values read all of it.
    // a copy of each entry for this request: the list itself is shared by every request, and two pages read at once must
    // not write their own intent, types or arguments onto the same entry (a page could then be given another's list)
    const menu = (await under(LEDGER.intentMenu)).filter(e => KNOWN[e.id]).map(e => ({ ...e }));
    const counts = {};
    for (const e of menu) {
      const k = KNOWN[e.id];
      e.types = await k.types();
      e.hidden = e.types.filter(t => HIDE.has(t));
      if (!every) e.types = e.types.filter(t => !HIDE.has(t) && !(t === T.next && e.id === LEDGER.references && marks.includes(T.startEntity)));      // (the steps of a walk are met one at a time: inside.js)
      e.args = [p.id, e.types, LIMITS]; counts[e.id] = e.id === ctx ? null : await countOf(`SELECT count(*) AS n FROM ${k.from}`, e.args);
    }
    const tabs = menu.filter(e => counts[e.id] === null || counts[e.id] > 0).map(e => ({ key: e.handle, id: e.id, name: e.name, cover: e.cover, about: e.about, count: counts[e.id],
      closed: every && e.types.length > 0 && e.hidden.length === e.types.length, partly: every && e.hidden.length > 0 && e.hidden.length < e.types.length }));
    if (quick) return { tabs };
    // an entry is asked for by the handle it has on the ledger today; the names older addresses used still lead to the entry they became
    const OLD = { refs: LEDGER.references, by: LEDGER.replies, activity: K.views }, asked = String(tab || '').toLowerCase(), isAsked = t => t.key.toLowerCase() === asked || t.id === OLD[asked];
    const paging = /^(o?\d{1,18})$/.test(before || '');
    const order = (await under(LEDGER.intentOrder)).map(x => x.id), first = order.map(id => tabs.find(t => t.id === id)).find(Boolean) || tabs[0] || null;
    const now = tabs.find(isAsked) || first;
    const list = { tab: now ? now.key : '', first: first ? first.key : '', shape: '', rows: [], intents: [], more: null, only: null, types: [] };
    if (now && now.id === ctx) list.shape = 'context'; else if (now) {
      const k = KNOWN[now.id], e = menu.find(x => x.id === now.id);
      list.shape = k.shape;
      // Views open on Start when there are any: where a reader began says the most. "All" is still there to press.
      const startFirst = k.shape === 'views' && !paging && only !== 'all' && e.types.includes(T.start) && (await q(`SELECT 1 FROM ${k.from} AND l.type = ${T.start} LIMIT 1`, e.args)).length > 0;
      const pick = /^\d{1,18}$/.test(only || '') && e.types.includes(Number(only)) ? Number(only) : startFirst ? T.start : null;
      list.only = pick;
      const skip = k.byNum && /^o\d+$/.test(before || '') ? Number(String(before).slice(1)) : 0;
      const cut = (pick ? ` AND l.type = ${pick}` : '') + (!k.byNum && /^\d+$/.test(before || '') ? ` AND l.id < ${before}` : '');
      const ORDER = k.byNum ? `ORDER BY ${ledgerOrder.LEADS('l')} LIMIT ${PER + 1} OFFSET ${skip}` : `ORDER BY l.id DESC LIMIT ${PER + 1}`;
      const page = rows => { list.more = rows.length > PER ? (k.byNum ? 'o' + (skip + PER) : String(rows[PER - 1].link ?? rows[PER - 1].id)) : null; return rows.slice(0, PER); };
      // a value on a link is the member's own (what they answered, a name they gave): read by its author and whoever may read private values
      const TIME = `(SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time`, typeOf = r => viaOf(r.type) || { name: '' }, plain = v => shut || NOISE.test(v || '') || (!every && k.shape === 'views') ? '' : String(v || '').slice(0, 400);
      if (k.shape === 'replies') {                           // the intents that answer this one, as the intents they are, newest first
        list.intents = (await present(page(await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$3')}) AS open, l.id AS link, l.type AS via FROM ${k.from}${cut} ${ORDER}`, e.args)), { embeds: counts[now.id] === 1 ? 'only' : 'else' })).map(c => ({ ...c, pinned: false, only: counts[now.id] === 1 || undefined }));
      } else if (k.shape === 'references') {
        // an intent this reader may not open is named by its hashtag alone, as it is in the text: its words are kept back
        const rows = await q(`SELECT l.id, l.type, ${TIME}, b.id AS intent, b.hashtag, ${TITLE('b.body')} AS title, ${all ? 'true' : `(${B_OPEN} OR b.creator = ${Number(mine)})`} AS may FROM ${k.from}${cut} ${ORDER}`, e.args);
        const names = await lookup(rows.filter(r => r.may).map(r => r.title)), bare = await leftmenu.viewless(q, 'intent', rows.map(r => r.intent));
        list.rows = page(rows).map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, hashtag: r.hashtag, view: bare.has(Number(r.intent)) ? false : undefined, title: r.may ? named(r.title, names) : '', locked: !r.may || undefined, stored: '#' + r.intent }));      // stored: how the ledger keeps the reference
      } else if (k.shape === 'mentions') {
        list.rows = page(await q(`SELECT l.id, l.type, l.value, ${TIME}, o.id AS uid, o.handle, o.name, o.cover FROM ${k.from}${cut} ${ORDER}`, e.args))
          .map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', hidden: shut && !!r.value || undefined, value: plain(r.value), stored: '@' + r.uid }));
      } else {
        list.rows = page(await q(`SELECT l.id, l.type, l.value, ${TIME}, l.handle, l.name, l.cover, o.handle AS other, y.hashtag AS intent
          FROM (SELECT l.*, u.handle, u.name, u.cover FROM ${k.from}${cut} ${ORDER}) l LEFT JOIN mench.entities o ON o.id = l.entity_out LEFT JOIN mench.intents y ON y.id = l.intent_out ORDER BY l.id DESC`, e.args))
          .map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', other: r.other || '', hashtag: r.intent || '', hidden: shut && !!r.value || undefined, value: plain(r.value) }));
      }
      if (!paging) list.types = (await counted(`SELECT l.type, count(*) AS n FROM ${k.from} GROUP BY 1 ORDER BY (l.type = ${k.shape === 'views' ? T.start : 0}) DESC, 2 DESC`, e.args) || []).map(r => ({ id: Number(r.type), ...(viaOf(r.type) || { name: '' }), count: Number(r.n) }));
    }
    // The conversation above it, as X shows it: the intent it answers, the one that answers, and so on up to where the
    // conversation began, oldest first (conversation.js, as an AI that is replied to is told it: an idea of an answer stands
    // under that answer). An intent above this reader may not open is shown as closed, by its hashtag alone.
    const over = await conversation.up(q, p.id, 40), near = over.slice(0, 12).map(r => r.id).reverse(), more = over.length > near.length;
    const thread = near.length ? await mench.intents(q, { id: near, given: { limits: LIMITS, near } }, `${CARD}, (${OPEN.replace('$L', ':limits')}) AS open, ${GRANTED('p', mine)} AS granted`, 'array_position(:near::bigint[], p.id)') : [];
    const shownUp = await present(thread.filter(r => r.open || r.granted || Number(r.creator) === mine || all), { embeds: 'else' }), byId = new Map(shownUp.map(c => [c.id, c]));
    const above = thread.map(r => byId.get(Number(r.id)) || { id: Number(r.id), hashtag: r.hashtag, locked: true });
    // its translations, and whether this reader can ask for one: only with an AI app of their own connected
    const translations = await ai.translationsOf(p.id).catch(() => []), translators = p.open && me ? (await ai.mine(me).catch(() => [])).map(a => ({ handle: a.handle, name: a.name })) : [];
    const tongues = translators.length ? [...(await pub.languages(q)).byId.values()].map(x => ({ handle: x.handle, name: x.name, code: x.code })).sort((a, b) => a.name.localeCompare(b.name)) : undefined;
    const flow = await ai.flow.card(site, me, p.id).catch(() => null) || undefined;      // a workflow (workflow.js): its steps, and for its writer its latest runs
    const agreementAt = await agreements.at(me, p).catch(() => null) || undefined;      // an intent that asks for a signature: whether this reader signed, and for who manages it how many did (apps/7660434.js)
    const driveAt = await drive.at(me, p).catch(() => null) || undefined;      // the shortcuts under an intent: the sheet, the document and the presentation it has been opened as (apps/5990204.js)
    const ranking = await ai.rankingFor(me, p.id).catch(() => null) || undefined;      // a ranking (rank.js): the things, each order given, and the average place of each, read from the ledger
    const agreed = await agree.of(me, p.id, { ranking, mine: !!mine && Number(p.creator) === mine }).catch(e => { console.error('[agree] the answers to an intent were not laid side by side: ' + quiet(e)); return null; }) || undefined;      // what several models answered, side by side (agree.js)
    const told = storyMark && marks.includes(storyMark) ? await story.of(me, p.id).catch(e => { console.error('[story] what articles say was not laid side by side: ' + quiet(e)); return undefined; }) : undefined;      // a story: what several articles say, side by side (apps/7722704.story.js)
    // who follows this hashtag, and whether this reader does (follow a #topic as a person)
    const [tf] = await mench.links(q, { type: social.TYPE.follow, intent_out: p.id, entity_in: mench.SOME, entity_out: mench.NONE, intent_in: mench.NONE, given: { mine } }, 'count(*) AS n, coalesce(bool_or(entity_in = :mine), false) AS mine');
    const keeps = me && !p.open ? await readers.of(p, me).catch(() => []) : null;      // who a reply written here is read by, and how many people that is
    return { ...card, follow: { count: Number(tf.n), on: !!tf.mine }, above, aboveMore: more || undefined, checks: me && card.answered ? await ai.checksOf(me, p.id).catch(e => { console.error('[ai] the checks of an answer were not read: ' + quiet(e)); return undefined; }) : undefined,
      ais: Number(p.creator) === mine || card.answered ? await ai.standingAt(me, p.id).catch(e => { console.error('[ai] what stands at an intent was not read: ' + quiet(e)); return undefined; }) : undefined, translations, translators, tongues, flow, ranking, agree: agreed, story: told, drive: driveAt, agreement: agreementAt, menu: tabs, list, every, mine: Number(p.creator) === mine, limited: !p.open, readers: keeps ? keeps.filter(x => !x.stop).map(x => x.name) : undefined, reads: keeps && await readers.count(keeps, me).catch(() => 0) || undefined, nexts: shown.map(n => ({ hashtag: n.hashtag, title: n.title })), closedNexts: nexts.length - open.length, previous: prev[0] ? prev[0].hashtag : null,
      input: marks.includes(T.single) ? 'single' : marks.includes(T.multi) ? 'multi' : marks.includes(T.text) ? 'text' : null,
      start: marks.includes(T.startEntity), invoice: marks.includes(INVOICE) || undefined, tree: Number(size.n) };
  }
  return { intent };
};
