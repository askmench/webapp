// App 7256 on mench.com: Search (@Search).
// What a search finds: entities and intents by their words, the values on their links, and what a member's connections brought in.
'use strict';
const mench = require('../interactions'); const { may } = require('../rights');
const { LISTED_INTENT: LISTED, MENCH, ENTITY } = require('../ids');
const crypto = require('crypto');
const { meant } = require('./7697939');                       // words that mean the same, as Mench says it (apps/7256.meant.js)
const born = require('../born'), pub = require('../publish'), facts = require('./5736774.facts'), { blocked } = require('../entities'), { SAYS } = require('../db/keep'), { MARK } = require('./3541686.marks');      // (MARK: a member's own mark on a conversation)

// The skills of apps are written by the site itself, by the thousand (3900164.catalogue.js), each a reference to @Skills (born @Skill) and to its app, on two lines of their own.
// They come after what people wrote (a skill of the engine, which references @MENCH, does not), unless the hashtag or the number of one is what was typed (tier 100 and up).
const BROUGHT = skill => (Number(skill) ? `(p.entity_creator = ${MENCH} AND p.body LIKE E'%\\n@${Number(skill)}\\n@%' AND p.body NOT LIKE E'%\\n@${MENCH}%')` : 'false');
/** Each in the tier it is ranked in: what the site brought in, under all the rest. Pure @param {any[]} rows */
const after = rows => rows.map(r => (r.brought && Number(r.tier) < 100 ? { ...r, tier: Number(r.tier) / 100 } : r));
// The first `most` of what was found. A photo found by what it shows comes after what is named so, and there is often more of that than a page holds: so a fifth of the places is for photos
const placed = (ranked, most) => { const seen = ranked.filter(r => r.pic).slice(0, Math.ceil(most / 5)), rest = ranked.filter(r => !seen.includes(r)).slice(0, most - seen.length); return ranked.filter(r => seen.includes(r) || rest.includes(r)); };
const DEEP = require('../numbers')({ u: 'EntitiesASearchGoesDownTo', p: 'IntentsASearchGoesDownTo', apps: 'AppsShownInASearch' });
module.exports = ({ APPS_HOME, CARD, EMAIL, GRANTED, LIMITS, OPEN, PHONE, SECRET_FIELDS, T, TITLE, countsOf, followTypes,
  homeFeed, pms, pool, portfolio, present, privateFields, privateValues, q, quietEntities, slowPool, social, viewless = async () => new Set(), photoLines = { holds: async () => '', told: async () => new Map() }, picture = c => c }) => {      // photoLines: what photos and videos show, in words (apps/3904406.shows.js). picture: the address at which a locked one opens for who reads this
  // How deep the search page reads, people and intents: a reader who scrolls this far is asked to narrow the search instead
  const SEARCH_DEEP = { u: 400, p: 900 };
  // What each search on the search page has shown so far, by a token its first page hands back: a later page is the best of
  // what it has not shown yet. A page reads more than the one before, so a result can rank higher on it than it did; with this
  // nothing is shown twice and nothing is skipped. Kept 15 minutes, 2,000 searches at most.
  const searchServed = new Map();
  function servedFor(sid) {
    const now = Date.now();
    if (sid && searchServed.has(sid) && now - searchServed.get(sid).at < 15 * 60e3) { const x = searchServed.get(sid); x.at = now; return { sid, ...x }; }
    for (const [k, v] of searchServed) if (now - v.at > 15 * 60e3 || searchServed.size >= 2000) searchServed.delete(k); else break;
    const made = { at: now, u: new Set(), p: new Set() }, id = crypto.randomBytes(9).toString('hex');
    searchServed.set(id, made);
    return { sid: id, ...made };
  }
  // What the guide to searching says besides its own words: the names of the marks that narrow a search, as Mench
  // names them, and an intent of this site to try them on. Nothing is counted for it, so it is light.
  async function searchGuide(site) {
    const t = await pub.types(q), marks = {};
    for (const k of t.kinds) for (const x of k.types) { const m = x.prefix === null ? '' : x.prefix + x.sign; if (m) marks[m] = x.name; }
    let intent = '';
    try { const lead = (await homeFeed(site)).intents.find(p => p.counts.next > 0 && !p.limited); if (lead) intent = lead.hashtag; } catch (e) { console.error('[search] ' + e.message); }
    return { ok: true, marks, intent };
  }
  // Search people and intents with PostgreSQL's own text indexes; nothing outside the database is asked.
  // Three passes for each, cheapest first: the name itself (exact, then starting with what was typed), the words in names and
  // titles, the words in the text. Every word typed may be the start of a longer one. "@" in front looks at people only, "#" at
  // intents only, and a number finds the entity or the intent with that id. When almost nothing is found, names spelled nearly the
  // same are offered (pg_trgm, where the database has it). Intents: candidates are chosen first and checked for access after.
  // Search. Words find what holds them all. Beyond words, a search is narrowed the way an intent is limited:
  //   "two words"   the words exactly as written, side by side
  //   -word         nothing that holds this word (or -"these words")
  //   @… or #…      at the very start: people only, or intents only
  //   :@name ;@name ,@name .@name    only what belongs to all of these entities, to any of them, to none of them, not to all of them
  //   :#name ;#name ,#name .#name    the same, by intents
  // The four marks are Mench's own restrictors (Includes All, Includes Any, Excludes Any, Excludes All, and the Viewed ones
  // for intents), under the names Mench gives them. What belongs to an entity: the people under it, and the intents that reference
  // it or were written by it or by the people under it. What belongs to an intent: the intents joined to it (it leads to them, or they
  // reply to it or reference it), and, for its author and whoever may read private values, the people who viewed it. from (the search page only):
  // how many people and intents it shows already, to read the next ones. 'done' leaves that kind out.
  async function search(site, text, me, full, from = {}) {
    const raw = String(text || '').trim().slice(0, 240);
    const any = may(me, 'MayOpenLimitedIntents'), personal = may(me, 'MayReadPrivateValues'), mine = me ? me.id : 0, nU = full ? 20 : 6, nP = full ? 30 : 6;
    const uDone = !!full && from.u === 'done', pDone = !!full && from.p === 'done';
    // how long each part took: a search slower than 1.2 seconds says in the log where its time went, so the slowest part is the
    // one made faster
    const clock = { t0: Date.now(), at: Date.now(), parts: [] }, lap = what => { const t = Date.now(); clock.parts.push(what + ' ' + (t - clock.at)); clock.at = t; };
    const uFrom = full && !uDone ? Math.max(0, Math.min(DEEP.u, Math.floor(Number(from.u) || 0))) : 0, pFrom = full && !pDone ? Math.max(0, Math.min(DEEP.p, Math.floor(Number(from.p) || 0))) : 0;
    const deep = uFrom + pFrom > 0 || uDone || pDone, capped = { u: false, p: false };
    let only = raw[0] === '@' ? 'entities' : raw[0] === '#' ? 'intents' : '';
    if (uDone) only = only === 'entities' ? 'none' : 'intents';
    if (pDone) only = only === 'intents' || only === 'none' ? 'none' : 'entities';
    const noU = only === 'intents' || only === 'none', noP = only === 'entities' || only === 'none';
    // what was typed, taken apart
    const rest = [], marks = [], phrases = [], minus = [];
    let left = raw.replace(/^[@#]\s*/, '');
    left = left.replace(/(^|\s)-"([^"]{1,80})"/g, (m, sp, x) => { minus.push(x.trim().toLowerCase()); return sp; });
    left = left.replace(/"([^"]{1,80})"/g, (m, x) => { if (x.trim()) phrases.push(x.trim().toLowerCase()); return ' '; });
    for (const tok of left.split(/\s+/).filter(Boolean)) {
      const m = /^([:;.,])([@#])([A-Za-z0-9]{1,55})$/.exec(tok), no = /^-([\p{L}\p{N}][\p{L}\p{N}'-]{0,60})$/u.exec(tok);
      if (m) marks.push({ mark: m[1], sign: m[2], name: m[3] }); else if (no) minus.push(no[1].toLowerCase()); else rest.push(tok);
    }
    const s = rest.join(' ').toLowerCase().trim(), words = ((s + ' ' + phrases.join(' ')).match(/[\p{L}\p{N}]+/gu) || []).slice(0, 10);
    const out = { q: raw, entities: [], intents: [], fuzzy: false };
    // the entities and intents the restrictors name, and what each restrictor is called on Mench
    const tt = await pub.types(q), named = [];
    if (marks.length) {
      const us = await mench.entities(q, { named: marks.filter(x => x.sign === '@').map(x => x.name.toLowerCase()) }, 'id, handle, name');
      const ps = await mench.intents(q, { named: marks.filter(x => x.sign === '#').map(x => x.name.toLowerCase()) }, 'id, hashtag, entity_creator AS creator');
      for (const x of marks) {
        const hit = x.sign === '@' ? us.find(u => u.handle.toLowerCase() === x.name.toLowerCase()) : ps.find(p0 => p0.hashtag.toLowerCase() === x.name.toLowerCase());
        const type = (x.sign === '@' ? tt.ref['@'] : tt.ref['#']).get(x.mark);
        named.push({ ...x, id: hit ? Number(hit.id) : 0, as: hit ? hit.handle || hit.hashtag : x.name, type: type && LIMITS.includes(type.id) ? type.name : '', owner: hit && hit.creator ? Number(hit.creator) : 0 });
      }
    }
    out.terms = { words: rest, phrases, minus, marks: named.map(x => ({ mark: x.mark + x.sign, name: x.as, type: x.type, found: !!x.id })) };
    if (named.some(x => !x.id || !x.type)) return out;        // a restrictor that names nothing narrows to nothing
    if (!words.length && !named.length) return out;
    if (!named.length && !phrases.length && (s.length < 2 && !/^\d+$/.test(s))) return out;
    // The narrowing, written once for an entity row (u) and once for an intent row (p), and added to every query below.
    // Ids are numbers read from Mench just above; words the reader typed go in as parameters.
    const follow = (await followTypes(personal)).join(',') || '0', seen = [T.seen, T.start, T.cont].join(',');
    // each is a list read once (the people under an entity, the intents that reference it, the intents joined to an intent), not a look-up for every row
    const under = x => `(SELECT m.entity_out FROM mench.active_links m WHERE m.entity_in = ${x} AND m.entity_type = ANY(ARRAY[${follow}]::bigint[]) AND m.intent_in IS NULL AND m.intent_out IS NULL)`;
    const belongs = { u: x => x.sign === '@' ? `(u.id = ${x.id} OR u.id IN ${under(x.id)})`
        : (personal || (mine && x.owner === mine) ? `u.id IN (SELECT v.entity_in FROM mench.active_links v WHERE v.intent_in = ${x.id} AND v.entity_in IS NOT NULL AND v.entity_type = ANY(ARRAY[${seen}]::bigint[]))` : 'false'),      // who viewed an intent is its author's to know
      p: x => x.sign === '@' ? `(p.entity_creator = ${x.id} OR p.entity_creator IN ${under(x.id)} OR p.id IN (SELECT r.intent_in FROM mench.active_links r WHERE r.entity_in = ${x.id} AND r.intent_in IS NOT NULL AND r.entity_out IS NULL AND r.intent_out IS NULL))`
        : `(p.id = ${x.id} OR p.id IN (SELECT j.intent_out FROM mench.active_links j WHERE j.intent_in = ${x.id} AND j.intent_out IS NOT NULL AND j.entity_in IS NULL AND j.entity_out IS NULL)
            OR p.id IN (SELECT j.intent_in FROM mench.active_links j WHERE j.intent_out = ${x.id} AND j.intent_in IS NOT NULL AND j.entity_in IS NULL AND j.entity_out IS NULL))` };
    const hay = { u: `lower(u.handle || ' ' || coalesce(u.name, '') || ' ' || coalesce(u.bio, ''))`, p: `lower(p.hashtag || ' ' || coalesce(p.body, ''))` };
    const likeAny = x => '%' + x.replace(/[\\%_]/g, '\\$&') + '%';
    const narrow = (k, at, loose = false) => {                // k: 'u' or 'p'; at: the number of the next free parameter; loose: found by a value, which holds the quoted words itself
      const parts = [], args = [], set = m => named.filter(x => x.mark === m).map(belongs[k]);
      if (set(':').length) parts.push(set(':').join(' AND '));                            // all of these
      if (set(';').length) parts.push('(' + set(';').join(' OR ') + ')');                 // any of these
      if (set(',').length) parts.push('NOT (' + set(',').join(' OR ') + ')');             // none of these
      if (set('.').length) parts.push('NOT (' + set('.').join(' AND ') + ')');            // not all of these
      if (!loose) for (const ph of phrases) { parts.push(`${hay[k]} LIKE $${at + args.length}`); args.push(likeAny(ph)); }
      for (const no of minus) { parts.push(`${hay[k]} NOT LIKE $${at + args.length}`); args.push(likeAny(no)); }
      return { sql: parts.length ? ' AND ' + parts.map(x => '(' + x + ')').join(' AND ') : '', args };
    };
    const like = x => x.replace(/[\\%_]/g, '\\$&') + '%', compact = words.join(''), pre = like(s), cpre = like(compact);
    const same = phrases.length ? null : meant.query(words), wq = same ? same.query : '', wn = same ? same.names : '';      // what was typed in other words that mean the same: below what holds it as it was typed. What stands between quotation marks is meant to the letter
    const tq = words.map(w => w + ':*').join(' & '), id = /^\d{1,15}$/.test(s) ? s : null, long = compact.length >= 3;
    const U = `u.id, u.handle, u.name, u.cover, left(coalesce(u.bio, ''), 160) AS bio, (SELECT count(*) FROM mench.active_intents c WHERE c.entity_creator = u.id) AS intents, ${await facts.rank(q, 'u')} AS known`;      // (known: how well known it is, the smaller the better)
    const VIEWS = `coalesce((p.stats->>'${T.start}')::bigint, 0) + coalesce((p.stats->>'${T.cont}')::bigint, 0) + coalesce((p.stats->>'${T.seen}')::bigint, 0)`;
    // Each query is let give its own number on the first page; on a later one, enough to fill that page whole and one more.
    // One that gave all it was let give may have more (capped): the page says more is there.
    // (nobody the reader blocked or who blocked them, but by their whole handle; and nothing written by whom they muted or blocked)
    const unmet = await social.unmet(me, 'u', raw), unheard = await social.unheard(me), brought = BROUGHT(await born.idOf(q, 'Skill'));
    const entities = async (where, tier, order, limit, args, loose) => { const n = narrow('u', args.length + 1, loose), L = deep ? uFrom + nU + 1 : limit;
      const rows = await q(`SELECT ${U}, ${tier} AS tier FROM mench.active_entities u WHERE (${where})${n.sql}${quietEntities('u', raw, me)}${unmet} ORDER BY ${order} LIMIT ${L}`, [...args, ...n.args]);
      if (rows.length >= L) capped.u = true;
      return rows; };
    const intents = async (where, tier, args, order = `tier DESC, ${VIEWS} DESC, p.id DESC`, limit = 60, loose = false) => { const n = narrow('p', 4 + args.length, loose), L = deep ? pFrom + nP + 1 : limit;
      const rows = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$1')}) AS open, x.tier, x.brought, lower(${TITLE('p.body', me)}) AS low, (${OPEN.replace('$L', '$1')} OR p.entity_creator = $2 OR $3 OR ${GRANTED('p', '$2', mine)}) AS may
      FROM (SELECT p.id, ${tier} AS tier, ${brought} AS brought FROM mench.active_intents p WHERE (${where})${n.sql}${unheard} ORDER BY brought, ${order} LIMIT ${L}) x JOIN mench.active_intents p ON p.id = x.id`, [LIMITS, mine, any, ...args, ...n.args]);
      if (rows.length >= L) capped.p = true;                  // counted before the intents this reader may not open are left out
      return rows.filter(r => r.may); };
    if (!words.length) {                                      // restrictors alone: everything that belongs, the busiest first
      if (!noU) out.entities = await entities('true', '50', 'intents DESC, known, u.id', nU + 6, []);
      if (!noP) out.intents = await intents('true', '50', [], `${VIEWS} DESC, p.id DESC`);
    } else if (!searching.ready) {                            // the indexes are not there (yet): plain matching on names
      const any = '%' + pre;
      if (!noU) out.entities = await entities(`lower(u.handle) LIKE $1 OR lower(u.name) LIKE $1`, '60', 'intents DESC, known, u.id', nU, [any]);
      if (!noP) out.intents = await intents(`lower(p.hashtag) LIKE $4 OR lower(${TITLE('p.body')}) LIKE $4`, '60', [any]);
    } else {
      lap('setup');
      // the values on links are read while the names are (they need nothing the names find): the two longest parts side by side
      const vw = [...new Set([...rest.join(' ').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], ...phrases])].filter(w => w.length >= 3).slice(0, 10);      // a quoted phrase is looked for whole
      const byValues = searching.values && (vw.length || /^[+\d\s().-]+$/.test(raw));      // words of three letters or more, or a phone number however it is typed
      const hitsSoon = byValues ? valueHits(vw, me, raw) : null;
      if (hitsSoon) hitsSoon.catch(() => {});                  // read below; a failure there is its own
      // what goes by it beside its own name: New York City, of NYC. It is found as by its name, and says by which
      const elseCalled = async () => { const by = noU || !s ? [] : await facts.called(q, [s], { begins: long }); if (!by.length) return [];
        const says = new Map([...by].reverse().map(x => [String(x.id), x])), field = (await facts.fields(q)).find(f => f.id === by[0].of), rows = await entities(`u.id = ANY($1::bigint[])`, '79', 'known, u.id', 12, [by.map(x => x.id)]);
        return rows.map(r => { const x = says.get(String(r.id)); return { ...r, tier: x.just ? 95 : 79, matched: { field: field ? field.name : '', value: x.says } }; }); };
      // what it was called before: an entity is found by each handle it ever went by, as its own interactions have it, and says which. No list of those is kept: teams and spaces find the projects, in one or in several
      const onceCalled = async () => { if (noU || !long || !/^[a-z0-9_]+$/.test(compact)) return []; const was = [...new Set([compact, compact + 's', compact.replace(/s$/, '')])];
        const had = await wentBy(q, was);
        if (!had.length) return []; const says = new Map(had.map(x => [String(x.id), x.says])), rows = await entities(`u.id = ANY($1::bigint[]) AND lower(u.handle) <> ALL($2::text[])`, '78', 'known, u.id', 12, [had.map(x => x.id), was]); if (!rows.length) return [];
        const at = await born.idOf(q, 'CalledBefore'), [field] = at ? await mench.entities(q, { id: at }, `coalesce(nullif(name, ''), handle) AS name`) : [];
        return rows.map(r => ({ ...r, matched: field ? { field: field.name, value: says.get(String(r.id)) } : undefined })); };
      // a photo or a video is found by what it shows, for whoever may see it, and says so
      const pictured = async () => { const sees = noU || !long ? '' : await photoLines.holds('u', 1); if (!sees) return []; const rows = await entities(sees, '58', 'u.id DESC', 12, [tq]), says = await photoLines.told(rows.map(r => Number(r.id))); return rows.map(r => ({ ...r, pic: true, matched: says.get(Number(r.id)) })); };
      const [ua, ub, uc, pa, pb, pc, ud, ue, uf, ug, pd, pe] = await Promise.all([
        noU || !s ? [] : entities(`lower(u.handle) LIKE $4 OR lower(u.handle) LIKE $3 OR lower(u.name) LIKE $3 OR u.id = $5`,
          `CASE WHEN u.id = $5 THEN 110 WHEN lower(u.handle) IN ($1, $2) THEN 100 WHEN lower(u.name) = $1 THEN 95 WHEN lower(u.handle) LIKE $4 THEN 80 ELSE 75 END`, 'tier DESC, intents DESC, known, length(u.handle), u.id', 12, [s, compact, pre, cpre, id]),
        noU ? [] : entities(`${DOC(U_NAME('u.'))} @@ to_tsquery('simple', $1)`, '60', 'intents DESC, known, length(u.handle), u.id', nU + 6, [tq]),
        noU || !long ? [] : entities(`${DOC(U_BIO('u.'))} @@ to_tsquery('simple', $1)`, '30', 'intents DESC, known, u.id', 12, [tq]),
        noP || !s ? [] : intents(`lower(p.hashtag) LIKE $5 OR p.id = $6`, `CASE WHEN p.id = $6 THEN 110 WHEN lower(p.hashtag) = $4 THEN 100 ELSE 80 END`, [compact, cpre, id], undefined, 40),
        noP ? [] : intents(`${DOC(P_NAME('p.'))} @@ to_tsquery('simple', $4)`, '60', [tq]),
        noP || !long ? [] : intents(`${DOC(P_TEXT('p.'))} @@ to_tsquery('simple', $4)`, '30', [tq]), Promise.all([elseCalled(), onceCalled()]).then(x => x.flat()), pictured(),
        noU || !wn ? [] : entities(`${DOC(U_NAME('u.'))} @@ to_tsquery('simple', $1)`, '45', 'intents DESC, known, length(u.handle), u.id', nU + 6, [wn]), noU || !wq ? [] : entities(`${DOC(U_BIO('u.'))} @@ to_tsquery('simple', $1)`, '24', 'intents DESC, known, u.id', 12, [wq]),
        noP || !wn ? [] : intents(`${DOC(P_NAME('p.'))} @@ to_tsquery('simple', $4)`, '45', [wn]), noP || !wq ? [] : intents(`${DOC(P_TEXT('p.'))} @@ to_tsquery('simple', $4)`, '24', [wq])]); if (same) Object.assign(out, { also: same.also, alsoBy: meant.at() });      // (said on the page, with the intent that says so)
      lap('names');
      for (const r of pb) if (r.low === s) r.tier = 95; else if (s && String(r.low || '').startsWith(s)) r.tier = 75;      // a title that is, or opens with, what was typed
      out.entities = [...ua, ...ub, ...uc, ...ud, ...ue, ...uf, ...ug]; out.intents = [...pa, ...pb, ...pc, ...pd, ...pe];
      // the values on links (valueHits): what was found by a value is shown with it, a little below what was found by its name
      if (byValues) {
        // every word in one value first; finding nothing so, each word on its own, and what holds every word in its values or its
        // name is kept (a listing called "Listing" whose nickname is SL2, for "listing sl2")
        let hits = await hitsSoon, spread = null; lap('values');
        if (hits.length >= 600) { capped.u = true; capped.p = true; }      // valueHits reads 600 at most
        if (!hits.length && vw.length > 1 && vw.length <= 4 && !/^[+\d\s().-]+$/.test(raw)) { const each = await Promise.all(vw.map(w => valueHits([w], me))); hits = [...each].sort((a, b) => a.length - b.length).flat(); spread = each.map(hs => new Set(hs.map(h => String(h.intent_in ?? h.intent_out ?? 'u' + h.entity_out)))); }
        const holds = (r, key, hay) => !spread || vw.every((w, i) => spread[i].has(key) || hay.includes(w));
        // a value in what the thing is called (a nickname, a title, a name) first, and among those the one that is what was typed,
        // then one that opens with it; then any other value, in the same order
        const other = Number(await born.idOf(q, facts.CALLED)) || 0, E = await pms.engine.ids().catch(() => null), named$ = new Set(E ? ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'TaskTitle', 'GuestName'].map(k => Number(E.field.get(k))).filter(Boolean) : []);
        const whole = (s + ' ' + phrases.join(' ')).trim(), rank = h => { const low = String(h.value || '').replace(/\s+/g, ' ').trim().toLowerCase(); const at = low === whole ? 2 : whole && low.startsWith(whole) ? 1 : 0; return named$.has(Number(h.entity_in)) ? [86, 89, 90][at] : Number(h.entity_in) === other ? [55, 79, 95][at] : [65, 75, 80][at]; };      // (a word inside what else it is called comes after one in its name)
        const byEntity = new Map(), byIntent = new Map(), keep = (m, id, h) => { const had = m.get(id); if (!had || rank(h) > rank(had)) m.set(id, h); };
        for (const h of hits) { if (minus.some(no => String(h.value || '').toLowerCase().includes(no))) continue; const pid = h.intent_in ?? h.intent_out; if (pid != null) keep(byIntent, String(pid), h); else if (h.entity_out != null) keep(byEntity, String(h.entity_out), h); }
        const [vu, vp] = await Promise.all([
          noU || !byEntity.size ? [] : entities(`u.id = ANY($1::bigint[])`, '65', 'intents DESC, known, u.id', 60, [[...byEntity.keys()]], true),
          noP || !byIntent.size ? [] : intents(`p.id = ANY($4::bigint[])`, '65', [[...byIntent.keys()]], undefined, 60, true)]);
        lap('valued');
        const fields = [...new Set(hits.map(h => Number(h.entity_in)).filter(Boolean))];
        const fname = new Map(fields.length ? (await mench.entities(q, { id: fields }, `id, coalesce(nullif(name, ''), handle) AS name`)).map(r => [Number(r.id), r.name]) : []);
        const tied = [...vu.map(r => byEntity.get(String(r.id))), ...vp.map(r => byIntent.get(String(r.id)))].map(h => String(h.value || '')).filter(v => /@\d/.test(v)), names = tied.length ? await pub.lookup(q, tied, []) : null;      // (what a value names by its number is shown by its handle)
        const said = h => ({ field: fname.get(Number(h.entity_in)) || '', value: (names ? pub.named(String(h.value || ''), names) : String(h.value || '')).replace(/\s+/g, ' ').trim().slice(0, 160) });
        for (const r of vu) { const h = byEntity.get(String(r.id)); r.tier = rank(h); r.matched = said(h); }
        for (const r of vp) { const h = byIntent.get(String(r.id)); r.tier = rank(h); r.matched = said(h); }
        await importedNames(vu, me); lap('imported');
        out.entities.push(...vu.filter(r => holds(r, 'u' + r.id, (r.handle + ' ' + (r.name || '') + ' ' + (r.title || '') + ' ' + (r.bio || '')).toLowerCase())));
        out.intents.push(...vp.filter(r => holds(r, String(r.id), (r.hashtag + ' ' + (r.body || '')).toLowerCase())));
      }
      if (searching.fuzzy && !deep && !named.length && !phrases.length && !minus.length && out.entities.length + out.intents.length < 3 && compact.length >= 4) {      // almost nothing: names spelled nearly the same
        const G = searching.trgm, NEAR = `OPERATOR(${G}.%)`;
        const [fu, fp] = await Promise.all([
          noU ? [] : q(`SELECT ${U}, 20 AS tier FROM mench.active_entities u WHERE (lower(u.handle) ${NEAR} $1 OR lower(coalesce(u.name, '')) ${NEAR} $2)${quietEntities('u', raw, me)}${unmet}
            ORDER BY greatest(${G}.similarity(lower(u.handle), $1), ${G}.similarity(lower(coalesce(u.name, '')), $2)) DESC, u.id LIMIT 5`, [compact, s]),
          noP ? [] : intents(`lower(p.hashtag) ${NEAR} $4`, '20', [compact], `${G}.similarity(lower(p.hashtag), $4) DESC, p.id DESC`, 8)]);
        out.fuzzy = fu.length + fp.length > 0 && out.entities.length + out.intents.length === 0;
        out.entities.push(...fu); out.intents.push(...fp);
      }
    }
    // one row for each, in its best tier; within a tier the busiest and most viewed first
    const best = (rows, weight) => { const m = new Map(); for (const r of rows) { const k = String(r.id), had = m.get(k); if (!had || Number(r.tier) > Number(had.tier)) m.set(k, r); }
      return [...m.values()].sort((a, b) => Number(b.tier) - Number(a.tier) || weight(b) - weight(a) || Number(b.id) - Number(a.id)); };
    // one of that very name that is far better known comes before the one that has it as its handle, if nobody writes as that: Toyota is the car maker before it is a city
    const own = out.entities.find(r => Number(r.tier) === 100); if (own && !Number(own.intents)) for (const r of out.entities) if (Number(r.tier) === 95 && String(r.id) !== String(own.id) && pub.ahead(r.known, own.known)) r.tier = 101;
    const views = r => Number((r.stats || {})[T.start] || 0) + Number((r.stats || {})[T.cont] || 0) + Number((r.stats || {})[T.seen] || 0);
    const served = full ? servedFor(deep ? String(from.sid || '') : '') : null;
    const rankedU = best(out.entities, r => Number(r.intents) * 1e7 - Math.min(Number(r.known) || 1e7, 1e7)).filter(r => !served || !served.u.has(String(r.id))), topU = placed(rankedU, nU);
    if (served) for (const r of topU) served.u.add(String(r.id));
    lap('ranked');
    await importedNames(topU.filter(r => r.opens === undefined), me);      // an imported object found by its name too: its title, and its window
    lap('named');
    out.entities = topU.map(u => ({ id: Number(u.id), handle: u.handle, name: u.title || u.name || '', cover: picture(u.cover || ''), bio: String(u.bio || '').split('\n')[0], intents: Number(u.intents), matched: u.matched, opens: u.opens || undefined }));
    lap('people');
    // the people's counts and the intents' cards, side by side
    const countsSoon = full ? countsOf(out.entities.map(u => u.id), personal) : null;
    if (countsSoon) countsSoon.catch(() => {});
    const rankedP = best(after(out.intents), views).filter(r => !served || !served.p.has(String(r.id))), chosen = rankedP.slice(0, nP);
    if (served) for (const r of chosen) served.p.add(String(r.id));
    const byValue = new Map(chosen.filter(r => r.matched).map(r => [String(r.id), r.matched]));
    lap('counts');
    const cards = (await present(chosen, { embeds: full === 'page' ? 'else' : '' })).map(c => byValue.has(String(c.id)) ? { ...c, matched: byValue.get(String(c.id)) } : c);
    if (full) { const cs = await countsSoon, none = await viewless('entity', out.entities.map(u => u.id)); out.entities = out.entities.map(u => ({ ...u, counts: cs.get(u.id), view: none.has(Number(u.id)) ? false : undefined })); }      // on the search page an entity shows its counts, as an intent does
    lap('cards');
    const lit = [...new Set([...(s.match(/[\p{L}\p{N}]+/gu) || []), ...phrases.flatMap(x => x.match(/[\p{L}\p{N}]+/gu) || [])])];
    const snip = body => { const low = body.toLowerCase(); let at = -1; for (const w of [...lit, ...(out.also || []).flatMap(x => x.words)]) { const i = low.search(new RegExp('(^|[^\\p{L}\\p{N}])' + w, 'u')); if (i >= 0 && (at < 0 || i < at)) at = i; }
      return at < 0 ? '' : (at > 40 ? '…' : '') + body.slice(Math.max(0, at - 40), at + 90).replace(/\s+/g, ' ').trim() + (at + 90 < body.length ? '…' : ''); };
    out.intents = full ? cards : cards.map(c => ({ id: c.id, hashtag: c.hashtag, title: c.title, limited: c.limited, author: { handle: c.author.handle, name: c.author.name },
      snippet: lit.every(w => (c.title + ' ' + c.hashtag).toLowerCase().includes(w)) ? '' : snip(c.text) || (c.matched ? (c.matched.field ? c.matched.field + ': ' : '') + c.matched.value : '') }));
    // the apps whose name or handle holds every word: a third kind of result, which opens the app at its address
    // (/handle). The same entity is listed among the entities too (@handle), for its profile.
    const appWords = [...rest, ...phrases].map(w => w.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean);
    out.apps = [];
    // on the search page: where the next page starts, and whether there is one. A kind ends when it has no more ranked past
    // this page and no query of it was cut short (on a later page a query is let give past the page, so that is the same); the reading stops deep down (SEARCH_DEEP), and says so (out.deepest)
    if (full) {
      // rankedU and rankedP are what was not shown before this page; past this page, what is left of them, or a query cut short
      const more = (ranked, n, cut, done, size, deepest) => !done && (ranked.length > n || cut) && size < deepest;
      out.more = { u: more(rankedU, nU, capped.u, noU, served.u.size, DEEP.u), p: more(rankedP, nP, capped.p, noP, served.p.size, DEEP.p) };
      out.next = { u: out.more.u ? served.u.size : 'done', p: out.more.p ? served.p.size : 'done', sid: served.sid };
      out.deepest = (!noU && served.u.size >= DEEP.u && (rankedU.length > nU || capped.u)) || (!noP && served.p.size >= DEEP.p && (rankedP.length > nP || capped.p));
    }
    if (!deep && !noU && appWords.length && !named.length) {
      const hidden = (await blocked(q, [APPS_HOME])).get(Number(APPS_HOME));      // (blocked from @apps, apps/6287.js)
      const apps = await mench.links(q, { with: { u: 'entity_out' }, entity_in: APPS_HOME, entity_type: pub.INCLUDE, alone: true }, 'u.id, u.handle, u.name, u.cover, u.bio');
      out.apps = apps.filter(u => !hidden.has(Number(u.id)) && appWords.every(w => (u.handle + ' ' + (u.name || '')).toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, '').includes(w)))
        .sort((x, y) => (x.handle.toLowerCase() === appWords.join('') ? 0 : 1) - (y.handle.toLowerCase() === appWords.join('') ? 0 : 1) || x.handle.length - y.handle.length).slice(0, DEEP.apps)
        .map(u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.bio || '').split('\n')[0].slice(0, 200), href: '/' + u.handle.toLowerCase() }));
    }
    lap('apps');
    if (Date.now() - clock.t0 > 1200 || process.env.MENCH_SEARCH_TIMES) console.log('[search] ' + (Date.now() - clock.t0) + ' ms' + (full ? ' (page' + (deep ? ', later' : '') + ')' : '') + ': ' + clock.parts.filter(x => !/ [0-9]$| [0-9]{2}$/.test(x)).join(', '));      // only the parts that took 100 ms or more
    return out;
  }
  /* ---------- search: what is indexed, and making sure the indexes are there ---------- */
  // The words inside a name ("AtlasCamp2025" is "atlas camp 2025"), the name itself, and the title or the text beside them.
  const U_NAME = a => `mench.words(${a}handle) || ' ' || lower(${a}handle) || ' ' || coalesce(${a}name, '')`, U_BIO = a => `coalesce(${a}bio, '')`;
  const P_NAME = a => `mench.words(${a}hashtag) || ' ' || lower(${a}hashtag) || ' ' || coalesce(${pub.TITLE_INDEXED(a + 'body')}, '')`, P_TEXT = a => `coalesce(${a}body, '')`;
  const DOC = text => `to_tsvector('simple', ${text})`;
  const searching = { ready: false, fuzzy: false, trgm: '', values: false };   // trgm: the schema the pg_trgm extension lives in
  // The values on links. Every word of three letters or more must be in one value, read through the index on the words inside
  // values (active_links_value_like, db/schema.sql: every link that stands, but for long numbers and moments). Which values a
  // reader may find is said just below. A value finds the intent it is on, or else the entity it was written to (a listing by its
  // nickname, say); an intent is shown only to whoever may open it (search's own check). Who finds what by a value:
  //   - a value any list shows: everyone, as before;
  //   - a member's email or phone (the two contact fields): whoever may read private values, for every entity; anyone else, for themselves
  //     and for the entities they made, which is the authority over an entity the rest of the code goes by;
  //   - what a connection brought in (a guest's name, email, phone, a booking's code): whoever may read private values, for every
  //     connection; anyone else, for the connections they read in the space they are in, and what they changed of it themselves;
  //   - a credential, a key, a draft, a vault entry, what a member keeps on their Follow of an app, their mark on a conversation: nobody.
  // The wider reading is for a person signed in on the site: an API key, a loop and an AI app search as a visitor would.
  const valuesBusy = { said: 0, n: 0 };                         // when the log last said a search went without values, and how many did since
  async function valueHits(words, me, raw = '') {
    await privateFields();
    const onSite = !!me && !me.viaKey && !me.viaLoop, all = onSite && may(me, 'MayReadPrivateValues'), mine = onSite ? Number(me.id) : 0;
    const other = Number(await born.idOf(q, facts.CALLED)) || 0, hidden = [...SECRET_FIELDS, ...privateValues.fields], imported = [...privateValues.imported], contacts = [EMAIL, PHONE];
    const never = [...new Set([...SECRET_FIELDS, ...privateValues.listed, ...(await facts.fields(q)).map(f => f.id).filter(f => f !== other)])].filter(f => f !== EMAIL && f !== PHONE);      // (nor the facts: a number that a hundred thousand of them hold somewhere finds nothing. What something is called beside its name is no number)
    const reads = me && imported.length && !all ? await portfolio.valuesOf(me).catch(() => null) : null, keepers = reads ? reads.keepers : [];      // (what of it they are not told is not found either)
    // a phone number is found by its digits, however it was typed or kept (604-555-0123 finds +1 604 555 0123): looked for
    // among the phone fields alone, since a run of digits is in a great many other values
    const digits = /^[+\d\s().-]+$/.test(String(raw).trim()) ? String(raw).replace(/\D/g, '') : '';
    let phones = [];
    if (digits.length >= 5) { const E = await pms.engine.ids().catch(() => null); phones = [PHONE, ...(E ? ['Phone', 'OtherPhones'].map(k => Number(E.field.get(k))).filter(Boolean) : [])]; }
    // $1 the Follow type, $2 every hidden field, $3 what connections brought in, $4 the connections this reader reads,
    // $5 what nobody searches, $6 the contact fields, $7 who may read private values, $8 the reader
    const MAY = `l.entity_type <> $1 AND NOT ${MARK('l.value')} AND NOT (coalesce(l.entity_in, 0) = ANY($5::bigint[])) AND NOT (l.entity_type = ${LISTED} AND coalesce(l.entity_out, 0) = ANY($5::bigint[])) AND (l.entity_out IS NOT NULL OR l.intent_in IS NOT NULL OR l.intent_out IS NOT NULL)
          AND (NOT (coalesce(l.entity_in, 0) = ANY($2::bigint[]))
            OR (l.entity_in = ANY($3::bigint[]) AND ($7::boolean OR (l.entity_creator = ANY($4::bigint[])${reads ? reads.sql('l') : ''}) OR ($8::bigint > 0 AND l.entity_creator = $8)))
            OR (l.entity_in = ANY($6::bigint[]) AND ($7::boolean OR ($8::bigint > 0 AND (l.entity_out = $8 OR EXISTS (SELECT 1 FROM mench.active_entities o WHERE o.id = l.entity_out AND o.entity_creator = $8))))))`;
    const args = [Number(social.TYPE.follow), hidden, imported, keepers, never, contacts, all, mine];
    const SHOWN = `l.entity_in, l.entity_out, l.intent_in, l.intent_out, coalesce(l.entity_in = ANY($3::bigint[]), false) AS imported, coalesce(l.entity_in = ANY($6::bigint[]), false) AS contact`;
    // Mench's own two connections (see slowPool): reading values never holds up the rest of the site. When both are
    // taken for longer than a reader waits (eight seconds), the search answers without what values would have found, as it
    // does when a statement runs out of time. Else it would fail whole, and with it whatever asked: an intent asked of 44
    // models at once searches 44 times for what is around the intent.
    let client = null;
    try { client = await (slowPool || pool).connect(); }
    catch (e) {
      if (Date.now() - valuesBusy.said > 60000) { console.error('[search] values: ' + e.message + ': left out of this search' + (valuesBusy.n ? ', and of ' + valuesBusy.n + ' more since this was last said' : '')); valuesBusy.said = Date.now(); valuesBusy.n = 0; }
      else valuesBusy.n++;
      return [];
    }
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL statement_timeout = 2500');      // a word in a great many values: the other passes answer without it
      const { rows } = !words.length ? { rows: [] } : await client.query(`SELECT ${SHOWN}, left(l.value, 300) AS value FROM mench.active_links l
        WHERE ${SAYS('l')} AND ${words.map((w, i) => `lower(l.value) LIKE $${i + 9}`).join(' AND ')}
          AND ${MAY}
        LIMIT 600`, [...args, ...words.map(w => '%' + w.replace(/[\\%_]/g, '\\$&') + '%')]);
      const byDigits = !phones.length ? [] : (await client.query(`SELECT ${SHOWN}, left(l.value, 300) AS value FROM mench.active_links l
        WHERE l.entity_in = ANY($9::bigint[]) AND l.value IS NOT NULL AND regexp_replace(l.value, '\\D', '', 'g') LIKE $10 AND ${MAY} LIMIT 200`, [...args, phones, '%' + digits + '%'])).rows;
      await client.query('COMMIT');
      // a word is found where a word starts (or where letters turn to digits, VAN2903), not in the middle of a number or a key;
      // and an email or a phone number written as some other value is not something to look people up by: it is found where
      // it is a contact this reader may search (above), or what a connection of theirs brought in, or by whoever may read private values
      const seen = new Set(), one = r => { const k = [r.entity_in, r.entity_out, r.intent_in, r.intent_out, r.value].join(':'); if (seen.has(k)) return false; seen.add(k); return true; };
      return [...byDigits, ...rows.filter(r => words.every(w => startsIn(String(r.value || ''), w)) && (all || r.imported || r.contact || !(contactish(String(r.value || '').trim()) || holdsEmail(String(r.value || '')))))].filter(one);
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      if (!/statement timeout|canceling statement/i.test(e.message)) console.error('[search] values: ' + e.message);
      return [];
    } finally { client.release(); }
  }
  const holdsEmail = v => /[^\s@<>"']+@[^\s@<>"']+\.[A-Za-z]{2,}/.test(v);      // an email anywhere in a longer value (an old list that kept one beside an intent): not what a visitor looks people up by either
  const contactish = v => /^\S+@\S+\.\S+$/.test(v) || (/^\+?[\d\s().-]+$/.test(v) && (v.match(/\d/g) || []).length >= 9 && !/^\d{4}-\d{2}-\d{2}/.test(v));      // an email, or a phone number (not a date)
  function startsIn(value, w) {
    const low = value.toLowerCase(), L = /\p{L}/u, D = /\p{N}/u;
    for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + 1)) {
      const c = low[i - 1];
      if (i === 0 || !(L.test(c) || D.test(c)) || (L.test(c) && D.test(w[0])) || (D.test(c) && L.test(w[0]))) return true;
    }
    return false;
  }
  // What an imported object found by search is called (its title field, as the member's connections hold it), and which window
  // opens it: a listing, a booking, a person
  const PEOPLE_KINDS = ['Guests', 'TeamUsers', 'HomeOwners'], IMPORTED = /^S[0-9a-f]{14}$/;
  // Whether a connection brought the entity `a` in, in SQL, whatever it is called today: its handle says nothing of it, or somebody gave it a name of its own since, and it is still one of the things its connection keeps (a home, an owner,
  // a guest). What that connection says of it stays for whoever reads the connection, under any name. Once privateFields() was read
  const of$ = list => `'{${[...list || []].join(',')}}'::bigint[]`, BROUGHT_IN = a => `(${a}.handle ~ '${IMPORTED.source}' OR (${a}.entity_creator = ANY(${of$(privateValues.connections)}) AND EXISTS (SELECT 1 FROM mench.active_links kept WHERE kept.entity_out = ${a}.id AND kept.entity_creator = ${a}.entity_creator AND kept.entity_in = ANY(${of$(privateValues.things)}))))`;
  const titleFields = async () => { const E = await pms.engine.ids(); return ['Nickname', 'Title', 'FullName', 'ConfirmationCode', 'TaskTitle', 'GuestName'].map(k => Number(E.field.get(k))).filter(Boolean); };
  // The other way round: the ones that are called so, for whoever may read what they are called. `like`: a pattern in small letters; `most`: how many at the most
  async function importedBy(like, me, most) {
    if (!me || me.viaKey || me.viaLoop) return [];
    await privateFields(); const all = may(me, 'MayReadPrivateValues'), keepers = all ? [] : await portfolio.keepersOf(me).catch(() => []); if (!all && !keepers.length) return [];
    const titles = await titleFields().catch(() => []); if (!titles.length) return [];
    return (await mench.links(q, { entity_in: titles, entity_out: mench.SOME, alone: true, ...(all ? {} : { entity_creator: keepers }), if: `${SAYS('l')} AND lower(l.value) LIKE :like`, given: { like } }, 'DISTINCT l.entity_out AS id', '', most)).map(r => Number(r.id));
  }
  async function importedNames(rows, me, all = false) {
    const objs = rows.filter(r => IMPORTED.test(r.handle));
    if (!objs.length || !me) return;
    await privateFields();
    // who may read private values, signed in on the site, reads every connection's; anyone else, the connections they read
    const keepers = all && !me.viaKey && !me.viaLoop ? (await mench.links(q, { entity_out: objs.map(r => Number(r.id)), alone: true }, 'DISTINCT entity_creator AS creator')).map(r => Number(r.creator)) : await portfolio.keepersOf(me).catch(() => []);
    if (!keepers.length) return;
    const titles = await titleFields(), links = await mench.links(q, { entity_out: objs.map(r => Number(r.id)), entity_in: [...titles, ...privateValues.kinds.keys()], entity_creator: keepers, alone: true }, 'entity_in, entity_out, value');
    for (const r of objs) {
      const its = links.filter(l => Number(l.entity_out) === Number(r.id));
      const t = titles.map(f => its.find(l => Number(l.entity_in) === f && l.value)).find(Boolean), k = its.map(l => privateValues.kinds.get(Number(l.entity_in))).find(Boolean) || '';
      if (t) r.title = String(t.value).replace(/\s+/g, ' ').trim().slice(0, 120);
      r.opens = k === 'Listings' ? 'listing' : k === 'Reservations' ? 'booking' : PEOPLE_KINDS.includes(k) ? 'person' : '';
    }
  }
  // what the database offers a search, asked once at a start: the text indexes, and an extension that finds names spelled nearly the same (db/schema.sql)
  async function searchReady() {
    const [x] = await q(`SELECT to_regprocedure('mench.words(text)') IS NOT NULL AND to_regclass('mench.active_intents_text_search') IS NOT NULL AS words, to_regclass('mench.active_entities_name_like') IS NOT NULL AS near, to_regclass('mench.active_links_value_like') IS NOT NULL AS vals,
      (SELECT n.nspname FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pg_trgm') AS at`);
    Object.assign(searching, { ready: x.words, trgm: x.at || '', fuzzy: !!x.at && x.near, values: !!x.at && x.vals });
  }
  return { IMPORTED, BROUGHT_IN, importedNames, importedBy, searchReady, search, searchGuide };
};
/** Which entities ever went by one of these handles, and the one each went by last among them: [{ id, says }]. Read from what was written of each, by the index of the names interactions were written under
    @param {(sql: string, args?: any[]) => Promise<any[]>} q @param {string[]} handles in small letters */
const wentBy = (q, handles) => q(`SELECT DISTINCT ON (c.entity_in) c.entity_in AS id, substr(split_part(c.value, E'\\n', 1), 2) AS says FROM mench.interactions c WHERE c.entity_type = $2 AND c.entity_in IS NOT NULL AND lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY($1::text[]) ORDER BY c.entity_in, c.id DESC LIMIT 40`, [handles.map(h => '@' + h), ENTITY]);
Object.assign(module.exports, { BROUGHT, after, placed, wentBy });
