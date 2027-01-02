// App 3897349 on mench.com: Feed (@feed).
// What a member sees first: the intents of the entities they follow and what is followed most, each with why it is there.
'use strict';
const mench = require('../interactions');
const born = require('../born'), entities = require('../entities'), listOrder = require('../listorder'), pub = require('../publish'), { ANSWERS } = require('../readers');
const { PIN_ENTITY } = require('../ids'), limits = require('../limits');
const TREND = require('../numbers')({ hours: 'HoursThatMakeATrend', moving: 'WorthOfAnIntentOnTheMove', writers: 'WritersUntilAStrangerReadsOn', days: 'DaysAStrangerReadsBack' }), TWO_MINUTES = 120000;
// What For You goes by (@WhatForYouGoesBy). A percent says how much of it something then counts for: with 100 it changes nothing
const YOU = require('../numbers')({ like: 'WorthOfALike', save: 'WorthOfASave', reply: 'WorthOfAReply', picture: ['PercentWithAPicture', 0.01], tree: ['PercentWhereATreeBegins', 0.01], short: ['PercentWhenVeryShort', 0.01], few: 'CharactersOfAVeryShortIntent',
  hours: 'HoursAnIntentIsNew', old: ['PercentLongAgo', 0.01], follow: ['PercentFromSomebodyYouFollow', 0.01], tag: ['PercentWithAHashtagYouFollow', 0.01], fewer: ['PercentFromWhomYouWantFewer', 0.01], near: ['PercentMoreFromPeopleNearYou', 0.01],
  liked: ['PercentMoreForEachWhoLikedIt', 0.01], seen: ['PercentSeenAlready', 0.01], chance: ['PercentOfChance', 0.01], again: ['PercentOfTheSameWriterAgain', 0.01], row: ['PercentOfTheSameWriterInARow', 0.01], every: 'IntentsUntilOneFewHaveSeen', views: 'ViewsThatAreFew', popular: 'WorthThatIsPopular' });
const Sx = require('../say');
const { made } = require('../memory');

/* covers: the trees a site opens on (apps/14565.covers.js); people: which of these entities are members */
module.exports = ({ CARD, HOME, LIMITS, OPEN, T, TITLE, legend, present, q, social, under, covers = { of: async () => [] }, people = async () => new Set() }) => {
  // The words a member muted (@MutedWords, a field of their profile): words, #hashtags and @handles, separated by commas.
  const mutedOf = async uid => (!uid ? [] : made('the words ' + uid + ' muted', async () => {
    const f = await born.idOf(q, 'MutedWords').catch(() => 0);
    const [r] = f ? await mench.links(q, { entity_in: f, entity_out: uid, entity_type: [pub.INCLUDE, PIN_ENTITY], alone: true }, 'value', 'id + 0 DESC', 1) : [];
    const v = r ? String(r.value || '') : '';
    return [...new Set(v.split(/[,\n]+/).map(w => w.trim().toLowerCase()).filter(w => w.replace(/^[@#]/, '').length >= 2))].slice(0, 200);
  }));
  // Whether a card holds one of them: a plain word anywhere in its title or text (whole words), a #hashtag it is or
  // references, an @handle that wrote it or that it names.
  function isMuted(card, list) {
    if (!list.length) return false;
    const text = (String(card.title || '') + '\n' + String(card.text || '')).toLowerCase(), by = String((card.author || {}).handle || '').toLowerCase(), tag = String(card.hashtag || '').toLowerCase();
    return list.some(w => w[0] === '@' ? by === w.slice(1) || new RegExp('(^|[^a-z0-9])' + w + '(?![a-z0-9])').test(text)
      : w[0] === '#' ? tag === w.slice(1) || new RegExp('(^|[^a-z0-9])' + w + '(?![a-z0-9])').test(text)
      : new RegExp('(^|[^\\p{L}\\p{N}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'u').test(text));
  }
  // What is left out of For You and of Trending: an intent that references one of the entities blocked from @feed. What the site works by (a skill, a loop, a rule) and what
  // somebody is to do (a task) are there for whoever looks for them, and tell a reader nothing. Following shows all that somebody writes
  const leftOut = async () => { const feed = Number(await born.idOf(q, 'feed')); return [...(await entities.blocked(q, [feed])).get(feed)]; };
  const TELLS = (p, out) => `NOT EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = ${p}.id AND o.entity_in = ANY(${out}) AND o.entity_out IS NULL AND o.intent_out IS NULL)`;
  const IS_OPEN = (p, limits) => OPEN.replace(/\bp\.id\b/g, p + '.id').replace('$L', limits);
  const MEANT = `(l.entity_type <> ${social.TYPE.repost} OR l.entity_creator = l.entity_in)`;      // of the pins only a member's own: a repost (apps/3453406.js)
  const feedOrders = new Map();                                // one reading of For You: its order, kept so the batches that follow agree with the first
  // What is trending is worked out from the interactions of the last hours (@HoursThatMakeATrend: a day), which takes several seconds on a Mench of production's size
  // (imports write many interactions a day). So a reader never waits for it twice: what was found last is shown at once, and it is worked out again behind the
  // answer, once for a site however many ask at that moment. Only the very first asking of a site after a start waits, and the home site's is asked for at the
  // start itself. The hours pass and views come though nothing else is written: so it is worked out again after two minutes as well
  const trending = async (site, hiddenFrom) => filterTrend(await made('what trends on site ' + site.id, () => trendFresh(site), { behind: true, lasts: TWO_MINUTES }), hiddenFrom);
  // What counts, and how much one of each is worth, is a list on Mench (@WhatMakesAnIntentTrend): the types of link under it, each with a number
  async function trendFresh(site) {
    const list = await born.idOf(q, 'WhatMakesAnIntentTrend'), W8 = new Map((await entities.under(q, list)).map(x => [x.id, Number(x.value)]).filter(([, n]) => n > 0));
    // interactions are numbered as they are written, so those of these hours begin at the first of them: only what stands from there on is read, and of an import of a hundred thousand nothing else
    const [first] = await mench.interactions(q, { if: `c.time > now() - interval '${Number(TREND.hours)} hours'` }, 'c.id', 'c.time, c.id', 1); if (!first) return { intents: [], tags: [] };
    const read = async own => q(`SELECT coalesce(l.intent_out, l.intent_in) AS intent, l.entity_type AS type, count(*) AS n FROM mench.active_links l${own ? ' JOIN mench.interactions c ON c.id = l.id AND c.entity_domain = $3' : ''}
        WHERE l.id >= $2 AND l.entity_type = ANY($1) AND ${MEANT} AND (l.intent_out IS NOT NULL OR l.intent_in IS NOT NULL) GROUP BY 1, 2`, [[...W8.keys()], first.id, ...(own ? [site.id] : [])]);
    let rows = await read(true);
    if (new Set(rows.map(r => r.intent)).size < 8) rows = await read(false);
    const score = new Map();
    for (const r of rows) score.set(Number(r.intent), (score.get(Number(r.intent)) || 0) + W8.get(Number(r.type)) * Number(r.n));
    const REPLIES = ANSWERS, out = await leftOut();
    // only open intents that stand on their own, as For You shows them
    const ok = score.size ? await q(`SELECT p.id, p.entity_creator AS creator FROM mench.active_intents p WHERE p.id = ANY($3) AND p.body IS NOT NULL AND ${IS_OPEN('p', '$1')} AND ${TELLS('p', '$4')}
        AND NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = p.id AND r.intent_out IS NOT NULL AND r.entity_type = ANY($2))`, [LIMITS, REPLIES, [...score.keys()], out]) : [];
    const intents = ok.map(r => ({ id: Number(r.id), by: Number(r.creator), n: score.get(Number(r.id)) })).sort((a, b) => b.n - a.n || b.id - a.id).slice(0, 400);
    // the hashtags referenced most, by intents anybody can read: what somebody wrote for a few does not show in a number either. (Which were referenced twice at all is asked first: most of what is written in a day
    // is referenced once, or is a message to a guest, and who may read each took the database nine seconds)
    const tags = await q(`WITH t AS MATERIALIZED (SELECT DISTINCT l.intent_out AS p, l.intent_in AS b FROM mench.active_links l WHERE l.id >= $3 AND l.entity_out IS NULL AND l.intent_in IS NOT NULL AND l.intent_out IS NOT NULL AND l.intent_in <> l.intent_out),
          twice AS MATERIALIZED (SELECT t.p FROM t GROUP BY 1 HAVING count(*) > 1)
        SELECT p.hashtag, ${TITLE('p.body')} AS title, count(*) AS n FROM twice JOIN mench.active_intents p ON p.id = twice.p JOIN t ON t.p = twice.p JOIN mench.active_intents b ON b.id = t.b
        WHERE ${['p', 'b'].map(x => IS_OPEN(x, '$1') + ' AND ' + TELLS(x, '$2')).join(' AND ')}
        GROUP BY 1, 2 HAVING count(*) > 1 ORDER BY 3 DESC, 1 LIMIT 8`, [LIMITS, out, first.id]).catch(e => { console.error('[trending] the hashtags were not read: ' + (e && e.message)); return []; });
    return { intents, tags: tags.map(t => ({ hashtag: t.hashtag, title: t.title || '', count: Number(t.n) })) };
  }
  function filterTrend(m, hiddenFrom) {
    const intents = m.intents.filter(x => !hiddenFrom.has(x.by)), score = new Map();
    for (const x of intents) score.set(x.id, { n: x.n, say: x.n >= TREND.moving ? Sx('SayMovingOnThisSiteToday', "Moving on this {site} today") : Sx('SayGainingRepliesAndLikesToday', "Gaining {replies} and likes today") });
    return { ids: intents.map(x => x.id), score, tags: m.tags };
  }
  // Which hashtag a member follows each of these intents references: the first, by the order the member followed them
  async function tagsReferenced(ids, tags) {
    if (!ids.length || !tags.length) return new Map();
    const rows = await mench.links(q, { with: { p: 'intent_out' }, intent_in: ids, intent_out: tags, entity_out: mench.NONE }, 'DISTINCT ON (l.intent_in) l.intent_in, p.hashtag', 'l.intent_in, l.id');
    return new Map(rows.map(r => [Number(r.intent_in), r.hashtag]));
  }
  // Why each intent of For You is there, in a line. The reason was chosen as the order was made; the names in it (who
  // liked it, which hashtag) are read for the intents of this batch only.
  async function whyOf(cards, whys, { me, site, follows, tags }) {
    const ids = cards.map(c => c.id), need = w => cards.filter(c => whys.get(c.id) === w).map(c => c.id);
    const proofIds = need('proof'), tagIds = need('tag');
    const [likers, via] = await Promise.all([
      proofIds.length && follows.length ? mench.links(q, { with: { u: 'entity_in' }, entity_type: [T.agree, T.save, social.TYPE.repost], entity_in: follows.slice(0, 2000), entity_out: mench.NONE, if: `${MEANT} AND (l.intent_out = ANY(:proofIds) OR l.intent_in = ANY(:proofIds))`, given: { proofIds } }, 'coalesce(l.intent_out, l.intent_in) AS intent, u.handle, l.entity_type AS type', 'l.id DESC', 400) : [],
      tagsReferenced(tagIds, tags)]);
    const by = new Map(), reposted = new Map();
    for (const r of likers) { const k = Number(r.intent), l = by.get(k) || []; if (!l.includes(r.handle)) l.push(r.handle); by.set(k, l); if (Number(r.type) === social.TYPE.repost && !reposted.has(k)) reposted.set(k, r.handle); }
    for (const c of cards) {
      const w = whys.get(c.id), h = '@' + c.author.handle, l = by.get(c.id) || [];
      c.why = w === 'follow' ? Sx('SayYouFollow9oev', "You follow {}", h)
        : w === 'tag' && via.has(c.id) ? Sx('SayReferencesWhichYouFollow9tyk', "References #{}, which you follow", via.get(c.id))
        : w === 'proof' && reposted.has(c.id) ? (l.length > 1 ? Sx('SayRepostedWithMoreYouFollowLikingIt1bsj', "@{} reposted, with {} more you follow liking it", reposted.get(c.id), (l.length - 1)) : Sx('SayReposted3o4y', "@{} reposted", reposted.get(c.id)))
        : w === 'proof' && l.length ? (l.length > 1 ? Sx('SayLikedByAndMoreYouFollow3dbb', "Liked by @{} and {} more you follow", (l[0]), (l.length - 1)) : Sx('SayLikedBy1q1v', "Liked by @{}", (l[0])))
        : w === 'liked' ? Sx('SayYouLikedIntentsBy1760', "You liked {intents} by {}", h)
        : w === 'near' ? Sx('SayFollowedByPeopleYouFollow', "Followed by people you follow")
        : w === 'fresh' ? Sx('SayNewFewHaveSeenItYet33lf', "New: few have seen it yet")
        : w === 'new' ? Sx('SayNewOn4i2v', "New on {}", site.name)
        : Sx('SayPopularOn9uqs', "Popular on {}", site.name);
    }
    return ids;
  }
  // A site's home: the intents its domain entity pinned, then what those intents lead to.
  // The network's own home (mench.com) also shows every open intent that starts a sequence.
  // A home feed: the intents the site pins, the intents those lead to, and on the home site the intents that mention @start,
  // newest first. That last list goes on in batches: `more` is where the next batch starts, and `before` asks for it.
  // A site that opens on covers opens on what it pins alone, in the order it was given
  async function feed(site, before) {
    const paging = /^\d{1,18}$/.test(before || ''), BATCH = (await legend()).perPage;      // a batch is as long as Mench says a page is (@ItemsPerPage)
    const pinned = await q(`SELECT ${CARD}, true AS pinned FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_out WHERE l.entity_type = $1 AND l.entity_in = $2 AND ${OPEN.replace('$L', '$3')} ORDER BY ${site.covers ? listOrder.UNDER('l') : 'l.id DESC'} LIMIT ${site.covers ? BATCH : 10}`, [T.pin, site.id, LIMITS]);
    if (site.covers) return { intents: await present(pinned), more: null };
    const led = pinned.length ? await q(`SELECT ${CARD} FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_out WHERE l.entity_type = $1 AND l.intent_in = ANY($2) AND ${OPEN.replace('$L', '$3')} ORDER BY l.intent_in, ${listOrder.LEADS('l')} LIMIT 40`, [T.next, pinned.map(x => x.id), LIMITS]) : [];
    const top = [...pinned, ...led].map(x => x.id);
    const started = site.id !== HOME.id ? [] : await q(`SELECT ${CARD} FROM mench.active_intents p
      WHERE p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_type = $1 AND l.entity_in = $2 AND l.intent_in IS NOT NULL) AND NOT p.id = ANY($4) AND ${OPEN.replace('$L', '$3')}${paging ? ' AND p.id < $5' : ''}
      ORDER BY p.id DESC LIMIT ${BATCH + 1}`, paging ? [T.mention, T.startEntity, LIMITS, top, before] : [T.mention, T.startEntity, LIMITS, top]);
    const more = started.length > BATCH ? String(started[BATCH - 1].id) : null, batch = started.slice(0, BATCH);
    const seen = new Set(), all = (paging ? batch : [...pinned, ...led, ...batch]).filter(x => !seen.has(String(x.id)) && seen.add(String(x.id)));
    return { intents: await present(all), more };
  }
  // The feed (@feed): intents from across Mench, one after another, in the two lists Mench places under it.
  //
  // For You is ranked for the reader from what Mench itself holds; no outside service and no AI is asked.
  //   What may be shown: an open intent that stands on its own, so not an answer to another intent, and not a step inside
  //   its author's own sequence (the intent that starts the sequence stands for it).
  //   Its score: how people responded (likes, saves and replies, and how many of those who saw it did so), how new it is
  //   (it fades over days, never to nothing, so an old intent people valued still shows), a little more for a photo, a
  //   video or a sequence to walk. For a member: more for an author they follow, for an author the people they follow
  //   follow or whose intents they acted on, and for an intent the people they follow liked or saved; far less for an intent
  //   they have already seen, so the feed moves on as it is read; nothing from anyone they muted or blocked, or who
  //   blocked them, and nothing of their own.
  //   The order: best first, but an author who was just shown counts for less, so creators mix, and every sixth place
  //   goes to an intent few have seen yet, so anyone's intent gets its chance. A little chance is in every score: opening
  //   the feed again gives another order, while one reading (its seed) keeps its order from batch to batch.
  // Following is the intents of the entities the member follows, newest first, by the same rule of what may be shown.
  //
  // An intent shown here is a card like any other on the site: when it comes on screen the page writes the member's View
  // Intent (see social.seen), the same interaction an intent's own page and a walk write, so an intent's views add up wherever it was seen.
  async function timeline(site, me, arg) {
    const { words, perPage: PER } = await legend(), N = Number;
    const feedEntity = words.feed, listed = feedEntity ? (await under(feedEntity.id)).map(x => x.id) : [];
    const tabs = [['foryou', words.foryou], ['following', words.following], ['trending', words.trending]].filter(t => t[1])
      .sort((a, b) => (listed.indexOf(a[1].id) + 1 || 99) - (listed.indexOf(b[1].id) + 1 || 99))
      .map(([key, w]) => ({ key, handle: w.handle, name: w.name, cover: w.cover, about: w.about }));
    const asked = String(arg('tab') || '').toLowerCase(), tab = (tabs.find(t => t.key === asked || t.handle.toLowerCase() === asked) || tabs[0] || { key: 'foryou' }).key;
    const REPLIES = ANSWERS;
    // an open intent that is not an answer, and not a step of its author's own sequence ($1 the limits, $2 the answer types)
    const STANDS = `NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = p.id AND r.intent_out IS NOT NULL AND r.entity_type = ANY($2))
      AND NOT EXISTS (SELECT 1 FROM mench.active_links n JOIN mench.active_intents o ON o.id = n.intent_in WHERE n.intent_out = p.id AND n.entity_type = ${T.next} AND o.entity_creator = p.entity_creator AND o.id <> p.id)`, ALONE = `p.body IS NOT NULL AND ${OPEN.replace('$L', '$1')} AND ${STANDS}`;
    const out = extra => ({ shape: 'intents', rows: [], tab, tabs, signed: !!me, ...extra });
    const hiddenFrom = await social.hidden(me);
    const follows = me ? (await mench.links(q, { entity_type: social.TYPE.follow, entity_out: me.id, alone: true }, 'entity_in')).map(r => N(r.entity_in)).filter(id => !hiddenFrom.has(id)) : [];

    // the hashtags this member follows
    const tags = me ? (await mench.links(q, { entity_in: me.id, if: social.FOLLOWS_IT('l') }, 'intent_out')).map(r => N(r.intent_out)) : [];
    const mine0 = me ? me.id : 0;

    if (tab === 'trending') {
      const t = await trending(site, hiddenFrom);
      const at = Math.max(0, Math.min(400, N(/^\d{1,3}$/.test(arg('before') || '') ? arg('before') : 0))), ids = t.ids.slice(at, at + PER);
      const rows = ids.length ? await q(`SELECT ${CARD} FROM mench.active_intents p WHERE p.id = ANY($2) AND ${OPEN.replace('$L', '$1')}`, [LIMITS, ids]) : [];
      const byId = new Map(rows.map(r => [N(r.id), r])), cards = await present(ids.map(id => byId.get(id)).filter(Boolean), { embeds: 'else' });
      for (const c of cards) { const n = t.score.get(c.id); if (n) c.why = n.say; }
      const mutedT = await mutedOf(mine0);
      return out({ intents: cards.filter(c => !isMuted(c, mutedT)), tags: at ? undefined : t.tags.filter(x => !mutedT.includes('#' + x.hashtag.toLowerCase())), more: at + PER < t.ids.length ? String(at + PER) : null });
    }
    if (tab === 'following') {
      if (!me) return out({ intents: [], more: null, signin: true });
      if (!follows.length && !tags.length) return out({ intents: [], more: null, nobody: true });
      const before = /^\d{1,18}$/.test(arg('before') || '') ? arg('before') : null;
      // the intents of the people followed, and the intents that reference a hashtag followed (a reference on a line of its own
      // is a Next link, "leads on to": every link from an intent to the one followed counts) and the intents the people followed
      // reposted, placed at the time they reposted them
      const rows = await q(`WITH c AS (SELECT p.id, p.id AS at, NULL::bigint AS by FROM mench.active_intents p WHERE p.entity_creator = ANY($3)
          UNION ALL SELECT r.intent_in, r.intent_in, NULL FROM mench.active_links r WHERE r.intent_out = ANY($4) AND r.intent_in IS NOT NULL AND r.intent_in <> r.intent_out
          UNION ALL SELECT r.intent_out, r.id, r.entity_in FROM mench.active_links r WHERE ${social.REPOSTED('r')} AND r.entity_in = ANY($3)),
        d AS (SELECT DISTINCT ON (id) id, at, by FROM c WHERE ($6::bigint IS NULL OR at < $6) ORDER BY id, at DESC)
        SELECT ${CARD}, d.at AS feed_at, d.by AS reposted_by FROM mench.active_intents p JOIN d ON d.id = p.id WHERE ${ALONE} AND NOT (p.entity_creator = ANY($5)) ORDER BY d.at DESC LIMIT ${PER + 1}`,
        [LIMITS, REPLIES, follows, tags, [...hiddenFrom], before]);
      const cards = await present(rows.slice(0, PER), { embeds: 'else' }), followed = new Set(follows);
      const via = await tagsReferenced(cards.filter(c => !followed.has(c.author.id)).map(c => c.id), tags);
      const byIds = [...new Set(rows.map(r => r.reposted_by).filter(Boolean).map(Number))], who = new Map(byIds.length ? (await mench.entities(q, { id: byIds }, 'id, handle')).map(u => [Number(u.id), u.handle]) : []);
      rows.slice(0, PER).forEach((r, i) => { const c = cards[i]; if (!c) return; if (r.reposted_by) c.why = Sx('SayReposted3o4y', "@{} reposted", (who.get(Number(r.reposted_by)) || '')); else if (via.has(c.id)) c.why = Sx('SayReferencesWhichYouFollow9tyk', "References #{}, which you follow", via.get(c.id)); });
      const mutedF = await mutedOf(mine0);
      return out({ intents: cards.filter(c => !isMuted(c, mutedF)), more: rows.length > PER ? String(rows[PER - 1].feed_at) : null });
    }

    // Whoever is not signed in begins with the trees the site chose for them, as covers. What people wrote comes after those once enough people do, and of that only what is new: until then a stranger finds what was meant for them, and not
    // what a few left standing here, a guest list of two years ago or what an AI model said of its own work. And there is nothing else to choose from: who somebody follows is theirs, and what moves is the work of the same few
    const chosen = !me && site.covers ? await covers.of(site) : null;

    // every intent that may be shown, with what its score is made of. Reading them all takes a moment, so it is done
    // apart from any reader: the first one waits for it, after that readers are given the list there is while it is read again.
    // It is asked of all of them at once. Whom an intent is for is counted with it (`stats`: a link from an entity at it), and what it answers, follows or waits for is laid beside all of them. Asked of one after
    // the other, from the newest back, it takes seconds, since most of the newest are guests' messages and what apps brought in, which are none of them for here
    const pool = await made('what the feed chooses from', async () => (await q(`SELECT p.id, p.entity_creator AS creator, p.stats, length(p.body) AS len,
        extract(epoch FROM (SELECT c.time FROM mench.interactions c WHERE c.id = p.id)) AS at,
        EXISTS (SELECT 1 FROM mench.active_links m JOIN mench.active_entities f ON f.id = m.entity_in WHERE m.intent_in = p.id AND m.entity_type = ${T.mention} AND m.entity_out IS NULL AND m.intent_out IS NULL AND f.cover ~ '^https://') AS media,
        EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_type = ${T.mention} AND m.entity_in = ${T.startEntity} AND m.entity_out IS NULL AND m.intent_out IS NULL) AS starts
      FROM (SELECT p.id FROM mench.active_intents p WHERE p.body IS NOT NULL AND NOT (p.stats ?| $4::text[]) AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY($1)) AND ${STANDS} AND ${TELLS('p', '$3')} OFFSET 0) s
      JOIN mench.active_intents p ON p.id = s.id ORDER BY p.id DESC LIMIT 30000`, [limits.of({ by: 'intent' }), REPLIES, await leftOut(), limits.of({ by: 'entity' }).map(String)])).map(r => {
        const s = r.stats || {}, n = k => N(s[k] || 0), acts = YOU.like * n(T.agree) + YOU.save * n(T.save) + YOU.reply * n(T.reply), views = n(T.seen) + n(T.start) + n(T.cont);
        // how much, and how often among those who saw it (steadied, so one like on one view does not win)
        let worth = Math.log1p(acts) + Math.log1p(views) / 5 + 2 * (acts + 1) / (views + 20);
        if (r.media) worth *= YOU.picture; if (r.starts) worth *= YOU.tree; if (N(r.len) < YOU.few && !r.media) worth *= YOU.short;
        return { id: N(r.id), by: N(r.creator), at: N(r.at), views, worth };
      }), { behind: true, lasts: TWO_MINUTES });
    const since = Date.now() / 1000 - TREND.days * 86400, fresh$ = chosen ? pool.filter(x => x.at > since) : [], who = fresh$.length ? await people([...new Set(fresh$.map(x => x.by))]) : new Set(), from = !chosen ? pool : who.size < TREND.writers ? [] : fresh$.filter(x => who.has(x.by));
    if (chosen && !from.length) return out({ covers: chosen, intents: [], more: null, tabs: tabs.filter(t => t.key === 'foryou') });
    const seed = /^\d{1,9}$/.test(arg('seed') || '') ? N(arg('seed')) : 1 + Math.floor(Math.random() * 999999998);
    const key = (me ? me.id : chosen ? 'on ' + site.id : 0) + ':' + seed, at = Math.max(0, Math.min(2000, N(/^\d{1,5}$/.test(arg('before') || '') ? arg('before') : 0)));
    let order = (feedOrders.get(key) || {}).ids;
    if (!order || (!at && !arg('keep'))) {      // a reading asked for again (keep=) is given as it was
      // chance, the same for one intent through one reading: a number from 0 to 1 out of the seed and the intent
      const lot = id => { let h = (seed ^ Math.imul(id | 0, 2654435761)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      const followed = new Set(follows), near = new Map(), liked = new Map(), proof = new Map(), seen = new Set(), fewer = new Set(), fewerBy = new Map(), tagged = new Set();
      if (me) {
        const [a, b, c, d, e, g] = await Promise.all([
          // the authors the people I follow follow
          follows.length ? mench.links(q, { entity_type: social.TYPE.follow, entity_out: follows.slice(0, 2000), alone: true, by: '1' }, 'l.entity_in AS id, count(*) AS n', '2 DESC', 500) : [],
          // the authors whose intents I liked, saved or walked
          q(`SELECT p.entity_creator AS id, count(*) AS n FROM (SELECT coalesce(intent_in, intent_out) AS intent FROM mench.active_links WHERE entity_in = $1 AND entity_out IS NULL AND entity_type = ANY($2) ORDER BY id DESC LIMIT 2000) l JOIN mench.active_intents p ON p.id = l.intent GROUP BY 1 ORDER BY 2 DESC LIMIT 500`, [me.id, [T.agree, T.save, T.start, T.cont]]),
          // the intents the people I follow liked or saved
          follows.length ? mench.links(q, { entity_type: [T.agree, T.save, social.TYPE.repost], entity_in: follows.slice(0, 2000), entity_out: mench.NONE, if: MEANT, by: '1' }, 'coalesce(l.intent_out, l.intent_in) AS intent, count(DISTINCT l.entity_in) AS n', '2 DESC', 3000) : [],
          // what I have seen, liked or saved already
          q(`SELECT DISTINCT coalesce(intent_in, intent_out) AS intent FROM (SELECT intent_in, intent_out FROM mench.active_links WHERE entity_in = $1 AND entity_out IS NULL AND entity_type = ANY($2) ORDER BY id DESC LIMIT 6000) l`, [me.id, [T.seen, T.start, T.cont, T.agree, T.save]]),
          // what I asked to see fewer of: those intents go, and their authors count for less
          mench.links(q, { with: { p: 'intent_out' }, entity_type: social.TYPE.fewer, entity_in: me.id, entity_out: mench.NONE, intent_in: mench.NONE }, 'l.intent_out AS intent, p.entity_creator AS creator', 'l.id DESC', 2000),
          // the intents that reference a hashtag I follow
          tags.length ? mench.links(q, { intent_out: tags, intent_in: mench.SOME, entity_out: mench.NONE, if: 'intent_in <> intent_out' }, 'DISTINCT intent_in AS intent', '', 5000) : []]);
        for (const r of a) near.set(N(r.id), Math.min(N(r.n), 10) * 0.6);
        for (const r of b) { near.set(N(r.id), (near.get(N(r.id)) || 0) + Math.min(N(r.n), 10) * 0.4); liked.set(N(r.id), N(r.n)); }
        for (const r of e) { fewer.add(N(r.intent)); fewerBy.set(N(r.creator), (fewerBy.get(N(r.creator)) || 0) + 1); }
        for (const r of g) tagged.add(N(r.intent));
        for (const r of c) proof.set(N(r.intent), N(r.n));
        for (const r of d) seen.add(N(r.intent));
      }
      const now = Date.now() / 1000, scored = [], fresh = [];
      for (const x of from) {
        if (hiddenFrom.has(x.by) || (me && x.by === me.id) || fewer.has(x.id)) continue;
        const age = Math.max(0, now - x.at) / 3600, newness = Math.pow(1 + age / YOU.hours, -1.1);
        let s = (0.4 + x.worth) * (YOU.old + (1 - YOU.old) * newness);
        if (followed.has(x.by)) s *= YOU.follow;
        if (tagged.has(x.id)) s *= YOU.tag;
        if (fewerBy.has(x.by)) s *= Math.max(0.15, Math.pow(YOU.fewer, fewerBy.get(x.by)));
        s *= 1 + Math.min(near.get(x.by) || 0, 10) / 10 * YOU.near;
        s *= 1 + Math.min(proof.get(x.id) || 0, 5) * YOU.liked;
        const old = seen.has(x.id);
        if (old) s *= YOU.seen;
        s *= 1 - YOU.chance / 2 + YOU.chance * lot(x.id);
        // why it is here, the strongest reason first (each intent in For You says why)
        const why = followed.has(x.by) ? 'follow' : tagged.has(x.id) ? 'tag' : proof.get(x.id) ? 'proof' : (liked.get(x.by) || 0) >= 2 ? 'liked' : near.has(x.by) ? 'near' : x.worth > YOU.popular ? 'popular' : age < YOU.hours ? 'new' : 'popular';
        scored.push({ id: x.id, by: x.by, s, why });
        if (!old && x.views < YOU.views) fresh.push({ id: x.id, by: x.by, s: (0.2 + newness) * (0.5 + lot(x.id + 7)), why: 'fresh' });
      }
      scored.sort((p1, p2) => p2.s - p1.s || p2.id - p1.id); fresh.sort((p1, p2) => p2.s - p1.s || p2.id - p1.id);
      // best first among the best 800, an author just shown counting for less; every so many a place to one few have seen
      const best = scored.slice(0, 800), used = new Set(), lately = [];
      order = [];
      const whys = new Map(), give = x => { order.push(x.id); whys.set(x.id, x.why); used.add(x.id); lately.push(x.by); if (lately.length > 8) lately.shift(); };
      let f = 0;
      while (order.length < 400 && best.length) {
        if (order.length % YOU.every === YOU.every - 1) { while (f < fresh.length && (used.has(fresh[f].id) || lately.includes(fresh[f].by))) f++; if (f < fresh.length) { give(fresh[f++]); continue; } }
        let pick = -1, top = -1;
        for (let i = 0; i < best.length && i < 120; i++) { const x = best[i]; if (used.has(x.id)) continue; const v = x.s * Math.pow(YOU.again, lately.filter(b => b === x.by).length) * (lately[lately.length - 1] === x.by ? YOU.row : 1); if (v > top) { top = v; pick = i; } }
        if (pick < 0) break;
        give(best.splice(pick, 1)[0]);
        while (best.length && used.has(best[0].id)) best.shift();
      }
      if (feedOrders.size > 400) feedOrders.delete(feedOrders.keys().next().value);
      feedOrders.set(key, { at: Date.now(), ids: order, whys });
    }
    const whys = (feedOrders.get(key) || {}).whys || new Map();
    const ids = order.slice(at, at + PER);
    const rows = ids.length ? await q(`SELECT ${CARD} FROM mench.active_intents p WHERE p.id = ANY($2) AND ${OPEN.replace('$L', '$1')}`, [LIMITS, ids]) : [];
    const byId = new Map(rows.map(r => [N(r.id), r])), cards = await present(ids.map(id => byId.get(id)).filter(Boolean), { embeds: 'else' });
    await whyOf(cards, whys, { me, site, follows, tags });
    if (me) for (const c of cards) c.fewer = true;      // each carries Show fewer like this
    const mutedY = await mutedOf(mine0);
    return out({ covers: chosen && !at ? chosen : undefined, intents: cards.filter(c => !isMuted(c, mutedY) && !(chosen || []).some(x => x.hashtag === c.hashtag)), more: at + PER < order.length ? String(at + PER) : null, seed, fewer: !!me });
  }
  return { trending, timeline, feed };
};
