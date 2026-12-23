// App 13790 on mench.com: Sheet (@sheet).
// The sheet of a note: a row for each member who answered it or each note that answers, a column for each thing they say.
'use strict';
const answersOf = require('../answers'), ledgerOrder = require('../ledgerorder'), pub = require('../publish');

module.exports = ({ LIMITS, T, TITLE, agreements, hiddenValue, isAdmin, limitedOf, lookup, named, privateFields, q, tasks,
  typesNow }) => {
  // The sheet of a post (the old platform's "sheet" and "list" apps). Down the side: the members the post's limits name, or
  // with no limits whoever went through it. Across the top: the users listed under the groups that pin the post, and the posts
  // that mention those groups; with nothing pinned, the posts it leads to and the users it mentions. A cell holds what that
  // member has under that column: a mark, a value, a written answer, the options they chose.
  // The whole sheet is for the members in ADMINS. The post's author gets the members and the columns that are posts of their
  // own; what a member has under a user (a name, a status) is for that member and the administrators. A private value, and
  // anything under the email and phone fields, is only ever reported as hidden.
  async function sheet(site, tag, me) {
    if (!me) return { locked: true };
    const N = Number, admin = isAdmin(me), NONE = new Set();
    const [p] = await q(`SELECT p.id, p.hashtag, p.creator, ${TITLE('p.body')} AS title FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag]);
    if (!p) return null;
    if (N(p.creator) !== me.id && !admin && !(await tasks.adminOf(me, p))) return { locked: true, hashtag: p.hashtag };      // (a task's admins, the members it names with _@, read who went through it as its author does)
    const post = N(p.id);
    // what the ledger itself lists under each of those groups
    const listed = await q(`SELECT user_in AS grp, user_out AS id FROM mench.links WHERE user_in = ANY($1) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL AND type = $2`,
      [[T.interactions, T.adds, T.domains, T.apps, T.sheetPosts, T.sheetUsers], pub.INCLUDE]);
    const under = g => listed.filter(r => N(r.grp) === g).map(r => N(r.id));
    const went = under(T.interactions), sites = new Set(under(T.domains)), apps = new Set(under(T.apps));

    // 1. the members: the same eight limits that open or close a post decide who is on its sheet
    const lim = await q(`SELECT type, user_in, post_out FROM mench.links WHERE post_in = $1 AND type = ANY($2) AND user_out IS NULL`, [post, LIMITS]);
    const L = type => [...new Set(lim.filter(l => N(l.type) === type).map(l => N(l.user_in ?? l.post_out)).filter(Boolean))];
    const allU = L(43513), anyU = L(27984), notAllU = L(26600), notAnyU = L(43514), anyP = L(40791), allP = L(44161), notAllP = L(44162), notAnyP = L(40793);
    const posts = [...new Set([post, ...anyP, ...allP, ...notAllP, ...notAnyP])], groups = [...new Set([...allU, ...anyU, ...notAllU, ...notAnyU])];
    const saw = new Map(), within = new Map(), put = (map, key, member, last) => { if (!map.has(key)) map.set(key, new Map()); map.get(key).set(member, last); };
    for (const r of await q(`SELECT post_in, user_in, max(id) AS last FROM mench.links WHERE post_in = ANY($1) AND type = ANY($2) AND user_in IS NOT NULL GROUP BY 1, 2`, [posts, went])) put(saw, N(r.post_in), N(r.user_in), N(r.last));
    if (groups.length) for (const r of await q(`SELECT user_in AS grp, user_out, max(id) AS last FROM mench.links WHERE user_in = ANY($1) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL AND type = $2 GROUP BY 1, 2`, [groups, pub.INCLUDE])) put(within, N(r.grp), N(r.user_out), N(r.last));
    const has = (x, m) => (saw.get(x) || NONE).has(m), isIn = (g, m) => m === g || (within.get(g) || NONE).has(m);
    // who is considered at all: the first of these the post names (as the old platform did), else whoever went through the post itself
    const from = anyP.length ? [saw, anyP] : allP.length ? [saw, allP] : anyU.length ? [within, anyU] : allU.length ? [within, allU] : [saw, [post]];
    const latest = new Map();
    for (const key of from[1]) for (const [m, last] of from[0].get(key) || []) if (!(latest.get(m) > last)) latest.set(m, last);
    const passes = m => (!allP.length || allP.every(x => has(x, m))) && (!anyP.length || anyP.some(x => has(x, m)))
      && (!notAllP.length || !notAllP.every(x => has(x, m))) && !notAnyP.some(x => has(x, m))
      && (!anyU.length || anyU.some(g => isIn(g, m))) && (!allU.length || allU.every(g => isIn(g, m)))
      && !notAnyU.some(g => isIn(g, m)) && (!notAllU.length || !notAllU.every(g => isIn(g, m)));
    const chosen = [...latest.keys()].filter(passes).sort((a, b) => latest.get(b) - latest.get(a));       // the latest to arrive comes first
    const CAP = 1000, capped = chosen.length > CAP, ask = chosen.slice(0, CAP);
    const people = new Map((ask.length ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [ask]) : []).map(u => [N(u.id), u]));
    const members = ask.filter(m => people.has(m));

    // 2. the columns
    const typeTree = await typesNow();
    const mentionTypes = typeTree.kinds.find(k => k.key === 'mentions').types.map(x => x.id);
    const pins = (await q(`SELECT user_in FROM mench.links WHERE type = $1 AND post_out = $2 AND user_in IS NOT NULL ORDER BY ${ledgerOrder.LEADS('')}`, [T.pin, post])).map(r => N(r.user_in)).filter(g => !sites.has(g));
    let cols = [];                                         // ['u', id] or ['p', id], in the order they are shown
    if (pins.length) {
      const us = await q(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = ANY($1) AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL AND l.type = $2
        ORDER BY array_position($1::bigint[], l.user_in), ${ledgerOrder.UNDER('l')}`, [pins, pub.INCLUDE]);
      const ps = await q(`SELECT x.id FROM mench.posts x WHERE x.id <> $2 AND x.id IN (SELECT l.post_in FROM mench.links l WHERE l.user_in = ANY($1) AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.type = ANY($3)) ORDER BY x.hashtag`, [pins, post, mentionTypes]);
      cols = [...us.map(r => ['u', N(r.id)]), ...ps.map(r => ['p', N(r.id)])];
    } else {
      const own = await q(`SELECT l.type, l.user_in, l.post_out FROM mench.links l WHERE l.post_in = $1 AND l.user_out IS NULL
          AND ((l.type = ANY($2) AND l.post_out IS NOT NULL AND l.user_in IS NULL) OR (l.type = ANY($3) AND l.user_in IS NOT NULL AND l.post_out IS NULL AND NOT l.user_in = ANY($4)))
        ORDER BY ${ledgerOrder.LEADS('l')}`, [post, under(T.sheetPosts), under(T.sheetUsers), [T.single, T.multi, T.text, T.required, T.startUser]]);
      cols = own.map(l => l.post_out ? ['p', N(l.post_out)] : ['u', N(l.user_in)]);
    }
    const once = new Set(); cols = cols.filter(([k, id]) => !once.has(k + id) && once.add(k + id));
    const hidden = { apps: cols.filter(([k, id]) => k === 'u' && apps.has(id)).length, users: 0, posts: 0, more: 0 };
    cols = cols.filter(([k, id]) => !(k === 'u' && apps.has(id)));
    const colPosts = new Map((cols.some(c => c[0] === 'p') ? await q(`SELECT x.id, x.hashtag, x.creator, ${TITLE('x.body')} AS title FROM mench.posts x WHERE x.id = ANY($1)`, [cols.filter(c => c[0] === 'p').map(c => c[1])]) : []).map(x => [N(x.id), x]));
    const colUsers = new Map((cols.some(c => c[0] === 'u') ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [cols.filter(c => c[0] === 'u').map(c => c[1])]) : []).map(u => [N(u.id), u]));
    cols = cols.filter(([k, id]) => (k === 'u' ? colUsers : colPosts).has(id));
    // The author's own sheet: nothing a member keeps under a user; and in a column that is a post, an answer to a post of the
    // author's own, or one given inside a sequence of the author's own (as when an application reuses someone else's question).
    const ownPost = id => N(colPosts.get(id).creator) === me.id;
    if (!admin) { hidden.users = cols.filter(c => c[0] === 'u').length; cols = cols.filter(c => c[0] === 'p'); }
    const WIDE = 150; if (cols.length > WIDE) { hidden.more = cols.length - WIDE; cols = cols.slice(0, WIDE); }
    const userCols = cols.filter(c => c[0] === 'u').map(c => c[1]), postCols = cols.filter(c => c[0] === 'p').map(c => c[1]);
    const adders = under(T.adds), sums = new Set(userCols.length && adders.length ? (await q(`SELECT DISTINCT user_out FROM mench.links WHERE user_in = ANY($1) AND user_out = ANY($2) AND post_in IS NULL AND post_out IS NULL AND type = $3`, [adders, userCols, pub.INCLUDE])).map(r => N(r.user_out)) : []);

    // 3. the cells
    const cells = new Map(members.map(m => [m, {}])), texts = [], optionIds = new Set();
    await privateFields();
    if (userCols.length && members.length) for (const r of await q(`SELECT DISTINCT ON (user_in, user_out) user_in, user_out, value FROM mench.links
        WHERE user_out = ANY($1) AND user_in = ANY($2) AND post_in IS NULL AND post_out IS NULL AND type = $3 ORDER BY user_in, user_out, id DESC`, [members, userCols, pub.INCLUDE])) {
      const v = String(r.value || '').trim(), field = N(r.user_in);
      cells.get(N(r.user_out))['u' + field] = hiddenValue({ type: pub.INCLUDE, user_in: field }) ? { s: 1 } : !v ? 1 : /^https?:\/\/\S+$/.test(v) ? { u: v.slice(0, 500) } : { t: v.slice(0, 500) };
    }
    if (postCols.length && members.length) {
      for (const r of await q(`SELECT l.type, l.user_in, l.post_in, l.post_out, l.value, (SELECT x.creator FROM mench.posts x WHERE x.id = l.post_out) AS top_by
          FROM mench.links l WHERE l.post_in = ANY($1) AND l.user_in = ANY($2) AND l.type = ANY($3) ORDER BY l.id`, [postCols, members, went])) {
        if (!admin && !ownPost(N(r.post_in)) && N(r.top_by) !== me.id) continue;
        const row = cells.get(N(r.user_in)), key = 'p' + r.post_in, cell = row[key] && row[key] !== 1 ? row[key] : {};
        const v0 = String(r.value || '').trim(), many = answersOf.unpack(v0), sg = !many && v0.includes('\n') ? agreements.parse(v0) : null, v = many ? answersOf.plain(v0) : sg && sg.drawn ? sg.name : v0;      // (several answers kept together read as their parts; a signature as its name)      // a drawn signature (apps/7660434.js) is its name here: the drawing is shown in Agreements
        if (v) cell.t = v.slice(0, 500);                                                 // a written answer: the latest one stands
        if (N(r.type) === T.choose && r.post_out && N(r.post_out) !== post) { (cell.c = cell.c || []).includes(N(r.post_out)) || cell.c.push(N(r.post_out)); optionIds.add(N(r.post_out)); }
        row[key] = cell.t || cell.c ? cell : 1;
      }
      // an answer written as a post of the member's own, linked to the question
      const answers = await q(`SELECT l.post_out, l.creator, b.id AS bid, left(b.body, 600) AS body FROM mench.links l JOIN mench.posts b ON b.id = l.post_in AND b.creator = l.creator
          WHERE l.type = $1 AND l.post_out = ANY($2) AND l.creator = ANY($3) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id`, [T.next, postCols, members]), shut = await limitedOf(answers.map(r => r.bid));
      for (const r of answers) {
        if (!admin && !ownPost(N(r.post_out))) continue;
        const row = cells.get(N(r.creator)), key = 'p' + r.post_out, cell = row[key] && row[key] !== 1 ? row[key] : {};
        cell.r = shut.has(String(r.bid)) ? '' : String(r.body || '').trim(); texts.push(cell.r); row[key] = cell;
      }
    }
    if (!admin) {                                          // a post by someone else with nothing in it for this author is not a column of theirs
      const bare = new Set(postCols.filter(id => !ownPost(id) && !members.some(m => cells.get(m)['p' + id] !== undefined)));
      hidden.posts = bare.size; cols = cols.filter(c => !bare.has(c[1]));
    }
    const optionRows = optionIds.size ? await q(`SELECT x.id, x.hashtag, ${TITLE('x.body')} AS title FROM mench.posts x WHERE x.id = ANY($1)`, [[...optionIds]]) : [];
    const names = await lookup([p.title, ...texts, ...optionRows.map(o => o.title), ...[...colPosts.values()].map(x => x.title)], [...groups, ...pins]);
    const say = s => named(String(s || ''), names).trim(), options = new Map(optionRows.map(o => [N(o.id), say(o.title) || '#' + o.hashtag]));
    for (const row of cells.values()) for (const key of Object.keys(row)) {
      const cell = row[key]; if (cell === 1) continue;
      if (cell.r !== undefined) { if (!cell.t) cell.t = say(cell.r).slice(0, 500); delete cell.r; }
      if (cell.c) cell.c = cell.c.map(id => options.get(id)).filter(Boolean);
      if (!cell.t && !(cell.c && cell.c.length) && !cell.s && !cell.u) row[key] = 1;
    }

    // 4. the answer: columns with their totals, rows, and the rule in words
    const amount = v => { const x = parseFloat(String(v).replace(/[^0-9.-]+/g, '')); return Number.isFinite(x) ? x : 0; };
    const columns = cols.map(([k, id]) => {
      const key = k + id, filled = members.filter(m => cells.get(m)[key] !== undefined);
      if (k === 'p') { const x = colPosts.get(id); return { key, kind: 'post', hashtag: x.hashtag, title: say(x.title) || '#' + x.hashtag, count: filled.length }; }
      const u = colUsers.get(id), sum = sums.has(id);
      return { key, kind: 'user', handle: u.handle, name: u.name || u.handle, cover: u.cover || '', count: filled.length, hidden: hiddenValue({ type: pub.INCLUDE, user_in: id }) || undefined,
        sum: sum ? Math.round(filled.reduce((s, m) => { const c = cells.get(m)[key]; return s + (c === 1 ? 1 : amount(c.t || '')); }, 0) * 100) / 100 : undefined };
    });
    const tags = new Map((posts.length > 1 ? await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1)`, [posts]) : []).map(x => [N(x.id), x.hashtag]));
    const pn = list => list.map(x => tags.get(x)).filter(Boolean).map(h => '#' + h), un = list => list.map(g => (names.un.get(g) || {}).handle).filter(Boolean).map(h => '@' + h);
    const rule = [[allP, 'all', pn], [anyP, 'any', pn], [notAllP, 'notAll', pn], [notAnyP, 'notAny', pn], [allU, 'allU', un], [anyU, 'anyU', un], [notAllU, 'notAllU', un], [notAnyU, 'notAnyU', un]]
      .filter(([list]) => list.length).map(([list, how, name]) => ({ how, names: name(list) }));
    return { hashtag: p.hashtag, title: say(p.title) || '#' + p.hashtag, admin, mine: N(p.creator) === me.id, rule, pinned: un(pins), columns,
      rows: members.map(m => { const u = people.get(m); return { id: m, handle: u.handle, name: u.name || u.handle, cover: u.cover || '', c: cells.get(m) }; }),
      count: members.length, capped, hidden };
  }
  return { sheet };
};
