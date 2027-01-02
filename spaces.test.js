// spaces.js: who is in a space, and what that opens. Run: node spaces.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG (e.g. "postgres:///mench_spaces") the rule is asked of a real database too.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const spaces = require('./spaces');
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
// the reading rule as server.js has it
const ID = require('./ids'), src = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.'));
const { GRANTED, READABLE } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { GRANTED, READABLE };')(name => name.endsWith('/spaces') ? spaces : require(name), ID, ID.INCLUDES_ANY, ID.INCLUDES_ALL);

test('whom a reader stands with is worked out once for a question, not once for an intent', () => {
  // walked for every intent, a count runs for up to an hour, and the site stops answering
  Object.assign(spaces.held(), { sites: [5], down: [[1, 2]], up: [[2, 1]], makers: [[3, 9]], ids: { workspaces: 7, workspace: 8, pmscompanyof: 6 } });
  const sql = spaces.OPENS('$2'), read = new Set([...sql.matchAll(/\b(?:FROM|JOIN) (?:mench\.\w+ (\w+)|(\w+)\b(?! \())|\) (\w+)\(/g)].map(m => m[1] || m[2] || m[3]));
  for (const m of sql.matchAll(/\b([a-z]+)\.(?:id|entity_in|entity_out|intent_in|intent_out|type|value|creator|num|who|a|b)\b/g)) assert.ok(read.has(m[1]), 'it names ' + m[1] + ', which it does not read itself: the database would ask it again for every intent');
  assert.ok(GRANTED('p', '$2').includes(sql), 'the reading rule does not go by it');
});
test('who is in a space is asked of spaces.js and nowhere else, so what a member may do goes down to every space under theirs', () => {
  // a check that reads the links itself knows the people placed in one space, and nobody of the spaces above it
  const files = ['.', 'apps'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.join(d, f))), own = /value(?: IN \(| = |: \[?)'(?:member|admin)'|\bROLE\b/;
  const asks = files.filter(f => !['spaces.js', 'named.js'].includes(f) && own.test(fs.readFileSync(path.join(__dirname, f), 'utf8')));
  // Messages tells a member of the link that placed them; Spaces counts the administrators it is about to change; Connectors writes the standing spaces. Who makes an agent together is said as who runs a space is, and no agent is a space. What happened tells which place a link gave somebody, also one that is long gone
  assert.deepStrictEqual(asks.sort(), ['apps/3445693.told.js', 'apps/3541686.actions.js', 'apps/3900164.js', 'apps/5734145.js', 'apps/7694826.makers.js'], 'ask spaces.js (of, readers, runners) in these: ' + asks.join(', '));
});
test('no intent names a visitor, so nothing is asked for one', () => { for (const who of [0, null, undefined, '']) assert.strictEqual(GRANTED('p', who), 'false'); });

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('who is in a space: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// A company of five levels with a closed space in it, a space beside it, and a space that is also a site.
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), named = new Map(), q = async (sql, args) => { if (args && !named.has(sql)) named.set(sql, 'q' + named.size); return (await pool.query(args ? { name: named.get(sql), text: sql, values: args } : sql)).rows; },      // (the same few questions are asked thousands of times: by a name the database reads each once)
    N = Number, admins = new Set([99]);
  const L = { workspaces: 901, pmscompanyof: 903, pmsconnections: 904, subteam: 905, closedteams: 906, onlythisteam: 907, onlywhorunstheteam: 908, archivedtasks: 909, active: 910, domains: 911, todo: 912, payroll: 913, onlyitspeople: 914, facts: 915, birthplace: 916, spacesthatshowtheirpeople: 917, listsofpeople: 918, firstname: 919, girls: 920 };
  const T = { ops: 1, canada: 2, cleaning: 3, vancouver: 4, night: 5, usa: 6, other: 7, hr: 8, hrpay: 9, camp: 10, crew: 11, list: 12, shared: 13 };
  const P = { boss: 99, maya: 50, ana: 51, bo: 52, cy: 53, di: 54, eve: 55, fay: 56, gil: 57, hana: 58, ira: 59, jo: 60, kim: 61, lou: 62 }, robot = 70;
  let last = 1000, intent = 200;
  const put = async (type, a, b, value = null, by = P.maya, num = null) => { const l = ++last; await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, entity_out, value, num) VALUES ($1, $2, $3, $4, $5, $6, $7)`, [l, type, by, a, b, value, num]); return l; };
  const drop = l => q(`DELETE FROM mench.active_links WHERE id = $1`, [l]);
  const ANY = 27984, ALL = 43513, MENTION = 31835, kept = async (mark, to, about = []) => { const p = ++intent; await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, 'P' || $1::text, 'x')`, [p, robot]);
    for (const u of to) await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, intent_in) VALUES ($1, $2, $3, $4, $5)`, [++last, mark, robot, u, p]); for (const u of about) await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, intent_in) VALUES ($1, $2, $3, $4, $5)`, [++last, MENTION, robot, u, p]); return p; };
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); await q(fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8'));
    for (const [h, i] of [...Object.entries(T), ...Object.entries(P), ['robot', robot]]) await q(`INSERT INTO mench.active_entities(id, version, entity_creator, handle, name) VALUES ($1, $1, $2, $3::text, $3::text)`, [i, i === T.camp ? P.boss : i === T.crew ? P.jo : P.maya, h]);
    for (const p of Object.values(P)) await put(spaces.IN, L.active, p, null, p);
    for (const t of [T.ops, T.canada, T.cleaning, T.vancouver, T.night, T.usa, T.other, T.hr, T.hrpay, T.camp]) await put(spaces.IN, L.workspaces, t);
    await put(spaces.IN, L.workspaces, T.crew, null, P.jo); await put(spaces.IN, L.pmscompanyof, robot, null, P.maya); for (const l of [L.firstname, L.girls]) await put(spaces.IN, L.listsofpeople, l); await q(`UPDATE mench.active_links SET num = $1 WHERE entity_in = $2`, [T.shared, L.pmscompanyof]);
    await put(spaces.IN, L.domains, T.camp, 'camp.example.org', P.boss);
    const tree = {}; for (const [a, b] of [['ops', 'canada'], ['canada', 'cleaning'], ['cleaning', 'vancouver'], ['vancouver', 'night'], ['ops', 'usa'], ['ops', 'hr'], ['hr', 'hrpay'], ['camp', 'crew']]) tree[b] = await put(spaces.IN, T[a], T[b], '@' + L.subteam);
    await put(spaces.IN, L.closedteams, T.hr);
    await put(spaces.IN, L.onlythisteam, L.todo, null, P.boss); await put(spaces.IN, L.onlywhorunstheteam, L.payroll, null, P.boss);
    for (const [t, m, value, by] of [['ops', 'ana'], ['canada', 'bo', 'admin'], ['night', 'cy'], ['usa', 'di'], ['other', 'eve'], ['cleaning', 'fay'], ['usa', 'fay'], ['hr', 'gil'], ['hrpay', 'hana'], ['camp', 'ira', 'member', P.boss], ['list', 'kim']]) await put(spaces.IN, T[t], P[m], value || null, by || P.maya);
    await put(spaces.IN, T.camp, P.kim, null, P.kim); await put(spaces.IN, T.camp, P.lou, 'subscribed', P.lou);      // signed up on the camp's site, by their own hand
    await put(spaces.IN, T.usa, P.eve, 'join', P.eve); await put(spaces.IN, T.other, P.di, null, P.di);              // asked to join; and wrote themselves in, which counts for nothing
    await put(spaces.IN, T.canada, robot);                                                                               // an entity with no account
    await put(spaces.IN, L.facts, L.birthplace); for (const [t, m] of [['other', 'cy'], ['list', 'lou'], ['camp', 'di'], ['ops', 'eve']]) await put(spaces.IN, T[t], P[m], '@' + L.birthplace);      // facts: who was born there is in none of them, for whoever asks below
    let beat = 0, given = [], lists = null; spaces.use({ q, idsOf: async () => L, admins, members: async () => [L.active], domains: L.domains, pulse: async () => String(beat), bosses: async () => given, here: () => lists });      // lists: what a request knows of its reader, as it begins (spaces.js, ready)
    const S = await spaces.now(), names = new Map(Object.entries(P).map(([h, i]) => [i, h])), said = ids => [...ids].map(i => names.get(i)).sort().join(' ');
    const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };
    is([...S.byId.keys()].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13], 'every space on the list, and the one a connection imports for');
    // who is in one is told to whoever opens it or runs it, and to nobody else until whoever runs it says that everybody may know
    const listed = async (t, m) => said((await q(`SELECT l.entity_out AS id FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_type = ${spaces.IN} AND NOT ${spaces.UNTOLD('l', m ? P[m] : 0)}`, [T[t]])).map(r => N(r.id)).filter(i => names.has(i)));
    is(await Promise.all(['', 'bo', 'eve', 'di', 'ana', 'boss'].map(m => listed('usa', m))), ['', '', 'eve', 'di eve fay', 'di eve fay', 'di eve fay'], 'whoever asked to join knows of themselves');
    is(await Promise.all(['', 'ana', 'gil'].map(m => listed('hr', m))), ['', '', 'gil'], 'a closed space is no more open to those above it'); is(await Promise.all(['', 'kim', 'ira'].map(m => listed('camp', m))), ['', 'kim', 'di ira kim lou'], 'nor is who signed up on a site to those who did, or whoever a fact ties to it');
    is((await q(`SELECT l.entity_out AS id FROM mench.active_links l WHERE l.entity_in = $1 AND NOT ${spaces.UNTOLD('l', 0)} ORDER BY 1`, [T.canada])).map(r => N(r.id)), [T.cleaning, robot], 'what is no person stands there for everybody');
    const shows = await put(spaces.IN, L.spacesthatshowtheirpeople, T.usa); beat++; await spaces.now(); is([await listed('usa', ''), await listed('canada', '')], ['di eve fay', '']); await drop(shows); beat++; await spaces.now();
    // and who is on any other list, such as who is single, to whoever made that list, or runs a space it stands under: nobody else is told of it, whoever they are, but of themselves
    const on = async m => said((await q(`SELECT l.entity_out AS id FROM mench.active_links l WHERE l.entity_in = $1 AND NOT ${spaces.UNTOLD('l', Array.isArray(m) ? m.map(x => P[x]) : m ? P[m] : 0)}`, [T.list])).map(r => N(r.id)).filter(i => names.has(i))), readers$ = ['', 'eve', 'kim', 'maya', 'ana', 'bo'], each = () => Promise.all(readers$.map(on));
    is(await each(), ['', '', 'kim', 'kim lou', '', ''], 'kim of themselves, and maya, who made it, of both');
    const under = await put(spaces.IN, T.canada, T.list); is(await each(), ['', '', 'kim', 'kim lou', '', 'kim lou'], 'bo runs the space it stands under now. ana only opens that'); is([await on(['maya', 'bo']), await on(['maya', 'kim']), await on([])], ['kim lou', 'kim', ''], 'what several read is told where each of them is told it');
    is(await Promise.all([[P.kim, P.bo], [P.kim, P.ana], [P.kim, 0], [robot, 0]].map(async ([who, me]) => [...await spaces.untold(who, [T.list, T.canada], me)].sort((a, b) => a - b))), [[], [T.list], [T.canada, T.list], []], 'the same of somebody and what they stood in once'); await drop(under);
    const follows = await put(require('./ids').FOLLOW, T.list, P.fay, null, P.fay), brought = await put(spaces.IN, T.list, T.other), of$ = () => q(`SELECT l.entity_out AS id FROM mench.active_links l WHERE l.entity_in = $1 AND NOT ${spaces.UNTOLD('l', 0)} ORDER BY 1`, [T.list]).then(rows => rows.map(r => N(r.id))); is(await of$(), [T.other, P.fay], 'what is no person'); for (const l of [L.girls, L.firstname]) { const one = await put(spaces.IN, l, T.other, null, P.boss); is(await of$(), [P.fay], 'who stands on a list that only people stand on is somebody'); await drop(one); } const named$ = await put(spaces.IN, L.firstname, T.other, 'Hal', P.boss); is([await on(''), (await q(`SELECT l.entity_out AS id FROM mench.active_links l WHERE l.entity_in = $1 AND NOT ${spaces.UNTOLD('l', 0)}`, [T.list])).map(r => N(r.id))], ['fay', [P.fay]], 'whom somebody follows is theirs to show. Who was brought along, with a first name and no account, is somebody too');
    const all$ = await put(spaces.IN, L.spacesthatshowtheirpeople, T.list); beat++; await spaces.now(); is(await on(''), 'fay kim lou', 'and a list whose maker says so is open to everybody'); for (const l of [follows, brought, named$, all$]) await drop(l); beat++; await spaces.now();
    is(said(S.byId.get(T.other).people.keys()), 'eve maya', 'who wrote themselves into a space is not in it');
    is([said(S.byId.get(T.usa).asking), S.byId.get(T.canada).others], ['eve', [robot]], 'who asked is not in, and an entity with no account is no member');
    is([S.byId.get(T.canada).people.get(P.bo), S.byId.get(T.canada).people.has(P.maya), S.byId.get(T.usa).people.get(P.maya)], ['admin', false, 'admin'], 'a space is run by its administrators, and by whoever made it while it has none');
    is(said(spaces.everyone(S, T.ops).keys()), 'ana bo cy di fay gil hana maya', 'a space counts everyone under it once, the closed ones too');
    const how = async m => { const w = await spaces.of({ id: P[m] }), t = ids => [...ids].map(i => S.byId.get(i).handle).sort().join(' '); return [t(w.opens), t(w.runs), t(w.shut)]; };
    is(await how('ana'), ['canada cleaning night ops usa vancouver', '', 'hr'], 'who is in the company opens every space under it, but the closed one');
    is(await how('bo'), ['canada cleaning night vancouver', 'canada cleaning night vancouver', ''], 'who runs a space runs the spaces under it');
    is(await how('gil'), ['hr hrpay', '', ''], 'who is in the closed space opens it and what is under it');
    is(await how('cy'), ['night', '', ''], 'who is only in the deepest space opens no more');
    is((await how('boss'))[1].split(' ').length, 12, 'a site administrator runs every space');
    given = [P.kim]; beat++; is([(await spaces.of({ id: P.kim })).runs.size, spaces.runners(await spaces.now(), T.usa).has(P.kim)], [12, true], 'and so does whoever was given that (rights.js), as soon as Mench says so');
    given = []; beat++; is([(await spaces.of({ id: P.kim })).runs.size, spaces.runners(await spaces.now(), T.usa).has(P.kim)], [0, false], 'and no longer than it does');
    given = [P.kim]; beat++; const before = spaces.now(); await new Promise(r => setImmediate(r)); given = []; beat++; is((await spaces.of({ id: P.kim })).runs.size, 0, 'nor while what Mench said before is still being read'); await before;

    // an intent kept to a space, reader by reader, as SQL answers it and as the numbers of New count it: the same whether the question works out whom its reader stands with, or its request already did
    const knows = async (m, work) => { lists = new Map(); try { await spaces.ready(P[m]); return await work(spaces.known(P[m])); } finally { lists = null; } };
    const all = Object.keys(P), opens = async p => { const out = []; for (const m of all) { const [a] = await q(`SELECT ${GRANTED('p', P[m])} AS ok FROM mench.active_intents p WHERE p.id = $1`, [p]), [b] = await q(`SELECT ${GRANTED('p', '$2')} AS ok FROM mench.active_intents p WHERE p.id = $1`, [p, P[m]]); assert.strictEqual(a.ok, b.ok);
      await knows(m, async () => { const asks = GRANTED('p', '$2', P[m]), [c] = await q(`SELECT ${asks} AS ok FROM mench.active_intents p WHERE p.id = $1`, [p, P[m]]); assert.ok(!asks.includes('gm.entity_out'), 'it is worked out again'); assert.strictEqual(c.ok, a.ok, m + ' reads intent ' + p + ' or not, by what their request knows of them'); });
      if (a.ok) out.push(m); } return out.sort().join(' '); };
    const intent = async (to, who, why, about = []) => { const p = await kept(ANY, to.map(t => T[t]), about.map(a => L[a])); is(await opens(p), who, why); if (!about.includes('payroll')) is(said((await spaces.readers(to.map(t => T[t]), { only: about.length > 0 && !about.includes('onlyitspeople'), folk: about.includes('onlyitspeople') })).keys()), who, why + ' (as it is counted)'); };
    await intent(['ops'], 'ana bo cy di fay gil hana maya', 'everyone in the company, the closed space too: an intent speaks to everyone the space lists');
    await intent(['ops'], 'ana maya', 'a task of the company is not the subspaces\'', ['todo']);
    await intent(['ops'], 'ana maya', 'nor an intent that says so itself', ['onlythisteam']);
    await intent(['canada'], 'ana bo cy fay maya', 'Canada, what is under it, and who is in the space above');
    await intent(['night'], 'ana bo cy fay maya', 'the deepest space, and who is in each space above it');
    await intent(['hr'], 'gil hana maya', 'nobody above opens a closed space');
    await intent(['hrpay'], 'gil hana maya', 'nor what is under it');
    await intent(['usa'], 'ana di fay maya', 'not Canada, and not who asked to join');
    await intent(['other'], 'eve maya', 'the space beside it');
    await intent(['night', 'other'], 'ana bo cy eve fay maya', 'either of two spaces');
    await intent(['camp'], 'boss ira jo kim lou', 'a site\'s space: whoever made the site, its members, the space under it and everyone who signed up there');
    await intent(['camp'], 'boss ira', 'a task of a site\'s space is not for who signed up', ['todo']);
    await intent(['camp'], 'boss ira jo', 'what is written in the group of a site\'s space is for its people and those of the space under it, and not for who signed up', ['onlyitspeople']);
    await intent(['ops'], 'ana bo cy di fay gil hana maya', 'the group of a company is everybody in it', ['onlyitspeople']);
    await intent(['night'], 'ana bo cy fay maya', 'and that of a space under others is who opens it', ['onlyitspeople']);
    await intent(['crew'], 'boss ira jo', 'a space Tasks made is a space like the others: the camp above opens it, and who signed up there does not');
    is(await opens(await kept(ANY, [T.canada], [L.payroll])), 'bo maya', 'payroll is read by who runs the space, or a space above it');
    is(await opens(await kept(ANY, [T.ops], [L.payroll])), 'maya', 'and by nobody who is only in it');
    is(await opens(await kept(ANY, [P.cy, P.fay, T.cleaning], [L.onlywhorunstheteam])), 'bo cy fay maya', 'what two people of a space write to each other is read by the two and by who runs that space, a space above it too, and not by ana, who only opens it');
    // the groups a member is in, whom two members have a space in common with, and a member's teammates
    { const p = await spaces.now(), t = ids => ids.map(i => p.byId.get(i).handle).join(' '), both = (a, b) => t(spaces.common(p, P[a], P[b])), mates = (m, among) => [...spaces.mates(p, P[m], among && new Set(among.map(x => T[x])))].map(([w, at]) => names.get(w) + ':' + t(at).replace(/ /g, '+')).sort().join(' ');
      is([t(spaces.groups(p, P.cy)), t(spaces.groups(p, P.di))], ['night vancouver cleaning canada ops', 'usa ops'], 'the group of their space, and of each space above it');
      is([both('cy', 'cy'), both('fay', 'di'), both('bo', 'cy'), both('cy', 'di'), both('cy', 'eve'), both('ana', 'bo')], ['night', 'usa', 'canada', 'ops', '', 'ops'], 'the one both are in; else the nearest that holds both; none where nothing does');
      is([mates('cy'), mates('di'), mates('ana', ['usa'])], ['maya:night', 'fay:usa maya:usa', 'di:usa fay:usa maya:usa'], 'who is in their spaces, and who answers for them'); }
    // whom an intent leaves out, whatever else lets them in
    const but = async (to, how, whom) => { const p = await kept(ANY, to.map(t => T[t])); for (const x of whom) await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, intent_in) VALUES ($1, $2, $3, $4, $5)`, [++last, how, robot, x, p]); return opens(p); };
    is(await but(['canada'], ID.EXCLUDES_ANY, [P.fay]), 'ana bo cy maya', 'one of its readers, by name');
    is(await but(['canada'], ID.EXCLUDES_ANY, [T.night]), 'ana bo fay', 'whoever is in the deepest space, and maya who runs it; not ana, who only opens it from above');
    is(await but(['night'], ID.EXCLUDES_ANY, [T.ops]), '', 'the people of a company are those of the spaces under it too');
    is([await but(['canada'], ID.EXCLUDES_ALL, [T.cleaning, T.usa]), await but(['canada'], ID.EXCLUDES_ALL, [T.usa])], ['ana bo cy', 'ana bo cy'], 'only whoever is in all of them: fay and maya');
    is(await but(['canada'], ID.EXCLUDES_ALL, [T.usa, T.other]), 'ana bo cy fay', 'fay is in one of the two, maya in both');
    is(await but([], ID.EXCLUDES_ANY, [T.night]), 'ana bo boss di eve fay gil hana ira jo kim lou', 'an intent that only says who must not read it opens to every other member');

    // who, and when: every way the two go together. Dee, Eve and Fay are in the crew, and Eve has paid. Fay has opened the guide. Ben is in neither and has opened nothing
    { const CREW = 20, PAID = 21, GUIDE = 950, MAP = 951, [dee, eve, fay, ben] = [P.di, P.eve, P.fay, P.bo], every = all.slice().sort(), not = (...who) => every.filter(m => !who.includes(m)).join(' ');
      for (const [id, h] of [[CREW, 'thecrew'], [PAID, 'paid']]) await q(`INSERT INTO mench.active_entities(id, version, entity_creator, handle, name) VALUES ($1, $1, $2, $3::text, $3::text)`, [id, P.maya, h]);
      for (const id of [GUIDE, MAP]) await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, 'G' || $1::text, 'x')`, [id, robot]);
      for (const [t, m] of [[CREW, dee], [CREW, eve], [CREW, fay], [PAID, eve]]) await put(spaces.IN, t, m);
      const views = async (m, p, type = ID.SEEN_INTENT, to = null) => { const l = ++last; await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, intent_in, intent_out) VALUES ($1, $2, $3, $3, $4, $5)`, [l, type, m, p, to]); return l; }; await views(fay, GUIDE);
      const MARK = { ';@': ID.INCLUDES_ANY, ':@': ID.INCLUDES_ALL, ',@': ID.EXCLUDES_ANY, '.@': ID.EXCLUDES_ALL, ';#': ID.VIEWED_ANY, ':#': ID.VIEWED_ALL, ',#': ID.UNVIEWED_ANY, '.#': ID.UNVIEWED_ALL, '_@': ID.GRANT, '+@': ID.ENTITY_INCLUDE };
      let next = 960; const says = async (...lines) => { const p = ++next; await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES ($1::bigint, $1::bigint, $2, 'P' || $1::text, 'x')`, [p, robot]);
        for (const [mark, id] of lines) await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, intent_in, intent_out) VALUES ($1, $2, $3, $4, $5, $6)`, [++last, MARK[mark], robot, mark[1] === '@' ? id : null, p, mark[1] === '#' ? id : null]); return p; }, to = async (...lines) => opens(await says(...lines));
      is(await to([';@', ben]), 'bo', ';@Ben'); is(await to([';@', ben], [';@', CREW]), 'bo di eve fay', ';@Ben ;@Crew'); is(await to([':@', CREW], [':@', PAID]), 'eve', ':@Crew :@Paid'); is(await to([':@', CREW], [':@', PAID], [';@', ben]), 'bo eve', ':@Crew :@Paid ;@Ben');
      is(await to([';@', CREW], [',@', dee]), 'eve fay', ';@Crew ,@Dee'); is(await to([',@', dee]), not('di'), ',@Dee'); is(await to([',@', dee], [',@', PAID]), not('di', 'eve'), ',@Dee ,@Paid'); is(await to(['.@', CREW], ['.@', PAID]), not('eve'), '.@Crew .@Paid'); is(await to([';@', ben], [',@', ben]), '', ';@Ben ,@Ben');
      is(await to([';#', GUIDE]), 'fay', ';#Guide'); is(await to([',#', GUIDE]), not('fay'), ',#Guide'); is(await to([';@', CREW], [':#', GUIDE]), 'fay', ';@Crew :#Guide'); is(await to([';@', CREW], [',#', GUIDE]), 'di eve', ';@Crew ,#Guide'); is(await to([';@', ben], [';#', GUIDE]), '', ';@Ben ;#Guide: for him, once he has opened it');
      is(await to([';#', GUIDE], [',@', CREW]), '', ';#Guide ,@Crew'); is(await to([':#', GUIDE], [':#', MAP]), '', ':#Guide :#Map'); is(await to(['.#', GUIDE], ['.#', MAP]), every.join(' '), '.#Guide .#Map');
      const [one, both, rest] = [await says([';#', GUIDE], [';#', MAP]), await says([':#', GUIDE], [':#', MAP]), await says(['.#', GUIDE], ['.#', MAP])]; await views(P.gil, MAP); is(await opens(one), 'fay gil', ';#Guide ;#Map: one of them is enough'); await views(fay, MAP); is([await opens(both), await opens(rest)], ['fay', not('fay')], 'both are viewed: what asks for all of them opens, and what ends with all of them closes');
      // and what a member is told who may read it and not yet, or no more
      const { when } = require('./limits'), G = ['G950'], M = ['G951'], told = async (m, ...lines) => when(q, await says(...lines), m, GRANTED('p', m, m, true)), nothing = { first: [], past: [] };
      assert.deepStrictEqual([await told(ben, [';#', GUIDE]), await told(ben, [';#', GUIDE], [';#', MAP]), await told(ben, [':#', GUIDE], [':#', MAP]), await told(P.gil, [':#', GUIDE], [':#', MAP]), await told(ben, [';@', ben], [';#', GUIDE])], [{ first: [G], past: [] }, { first: [[...G, ...M]], past: [] }, { first: [G, M], past: [] }, { first: [G], past: [] }, { first: [G], past: [] }], 'what opens it to them, and no more of it than they have yet to read');
      assert.deepStrictEqual([await told(fay, [',#', GUIDE]), await told(fay, ['.#', GUIDE], ['.#', MAP]), await told(ben, [',#', GUIDE]), await told(P.gil, ['.#', GUIDE], ['.#', MAP])], [{ first: [], past: G }, { first: [], past: [...G, ...M] }, nothing, nothing], 'and what ended it');
      assert.deepStrictEqual([await told(ben, [';@', CREW], [';#', GUIDE]), await told(dee, [',@', dee], [';#', GUIDE]), await told(ben, [';@', CREW])], [nothing, nothing, nothing], 'whoever it is not for is not told that reading would open it');
      for (const type of [ID.WENT, ID.CHOOSE, ID.SKIP, ID.START]) { const l = await views(ben, GUIDE, type, MAP); is(await to([';#', GUIDE]), 'bo fay', 'who went through it in a walk has viewed it'); await drop(l); } { const l = await views(ben, GUIDE, ID.LISTED_INTENT); is(await to([';#', GUIDE]), 'fay', 'and who has it on a list has not'); await drop(l); }
      is(await to(['_@', dee], [',@', dee]), every.join(' '), '_@Dee ,@Dee: who runs it reads it, whatever it says'); is(await to(['+@', dee], [',@', dee]), not('di'), '+@Dee ,@Dee: who does the work is left out where it says so'); is(await to(['+@', ben], [';#', GUIDE]), 'bo fay', '+@Ben ;#Guide: who does the work waits for nothing'); is(await to(['_@', ben]), 'bo', '(an intent with no limit at all is open, which is asked before)');
      is(await to([';@', 99999], [',@', dee]), '', 'one that was for somebody who is gone stays closed'); is(await to([',@', 99999]), every.join(' '), 'and one that left somebody out who is gone leaves nobody out'); is([await to([';#', 99998]), await to([',#', 99998])], ['', every.join(' ')], 'nobody viewed what is gone'); }
    // whoever runs an intent, whom it names with _@, reads it whatever it says of who may. Whom its work is given to, with +@, reads it unless they are left out
    const adds = async (p, how, who) => { await q(`INSERT INTO mench.active_links(id, entity_type, entity_creator, entity_in, intent_in) VALUES ($1, $2, $3, $4, $5)`, [++last, how, robot, who, p]); return p; }, runs = async (p, who) => opens(await adds(p, ID.GRANT, who));
    is(await runs(await kept(ANY, [T.canada]), P.eve), 'ana bo cy eve fay maya', 'kept to a space she is not in');
    is(await runs(await kept(ALL, [T.canada, T.usa]), P.eve), 'ana eve fay maya', 'to all of several');
    is(await runs(await kept(ANY, [P.lou]), P.eve), 'eve lou', 'to somebody else');
    is(await runs(await kept(ANY, [T.canada], [L.payroll]), P.eve), 'bo eve maya', 'to who runs its space');
    is(await runs(await adds(await kept(ANY, [T.canada]), ID.EXCLUDES_ANY, T.night), P.cy), 'ana bo cy fay', 'one that leaves out a space he is in');
    is(await runs(await adds(await kept(ANY, [T.canada]), ID.EXCLUDES_ANY, P.fay), P.fay), 'ana bo cy fay maya', 'or herself by name');
    is(await runs(await adds(await adds(await kept(ANY, [T.canada]), ID.EXCLUDES_ALL, T.cleaning), ID.EXCLUDES_ALL, T.usa), P.fay), 'ana bo cy fay', 'or whoever is in all of several');
    is([await opens(await adds(await kept(ANY, [T.canada]), ID.ENTITY_INCLUDE, P.eve)), await opens(await adds(await adds(await kept(ANY, [T.canada]), ID.EXCLUDES_ANY, T.night), ID.ENTITY_INCLUDE, P.cy))], ['ana bo cy eve fay maya', 'ana bo fay'], 'who does the work reads it, and does not where they are left out');
    { const p = await runs(await kept(ANY, [T.canada]), P.eve), reads = async (id, a) => Number((await q(`SELECT count(*) AS n FROM mench.active_intents ${a} WHERE ${READABLE(id && { id }, a)}`))[0].n), all = Number((await q('SELECT count(*) AS n FROM mench.active_intents'))[0].n), open = Number((await q('SELECT count(*) AS n FROM mench.active_intents p WHERE NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY($1::bigint[]))', [require('./limits').LIMITS]))[0].n); let mine = open; for (const r of await q('SELECT id FROM mench.active_intents ORDER BY id')) mine += (await opens(r.id)).split(' ').includes('eve');
      is([p.includes('eve'), await reads(P.eve, 'p'), await reads(P.eve, 'b'), await reads(robot, 'p'), await reads(0, 'p')], [true, mine, mine, all, open], 'and that is what a list asks of an intent: what opens to its reader, what they wrote, and what is open to everybody'); }
    // before Mench holds the list of those kinds, the list it is born with stands: a payroll is never an ordinary intent
    { const p = await kept(ANY, [T.ops], [L.payroll]), born = { ...L, onlywhorunstheteam: 0 };
      spaces.use({ q, idsOf: async () => born, admins, members: async () => [L.active], domains: L.domains, pulse: async () => 'gap' }); await spaces.now(); is(await opens(p), 'maya', 'nor in the gap before the list is written');
      spaces.use({ q, idsOf: async () => L, admins, members: async () => [L.active], domains: L.domains, pulse: async () => String(beat) }); await spaces.now(); }
    is(await opens(await kept(ALL, [T.canada, T.usa])), 'ana fay maya', 'in every one of the spaces named');
    is(await opens(await kept(ANY, [T.list])), 'kim', 'an entity that is no space opens to who is placed under it, as ever');
    is(await opens(await kept(ANY, [P.lou])), 'lou', 'and a member to themselves'); is(said(await spaces.standsFor(T.list)), 'kim ', 'and stands for those alone, not for who was born there');

    // an AI is told an intent only where everybody who reads its answer may read it (readers.js, tells): asked of every pair of these intents, against what each member opens
    { await q(`INSERT INTO mench.active_intents(id, version, entity_creator, hashtag, body) VALUES (900, 900, $1, 'Open', 'x')`, [robot]);
      const LIM = [43513, 27984, 26600, 43514, 40791, 44161, 44162, 40793], rules = far => require('./readers')({ q, pub: {}, LIMITS: LIM, OPEN: 'NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY($L))', GRANTED, realPeople: async ids => ({ human: new Set(ids.map(N).filter(i => names.has(i))) }), most: far ? 0 : 60 });
      const ids = (await q('SELECT id FROM mench.active_intents ORDER BY id')).map(r => N(r.id)), sees = new Map(), alls = new Set((await q(`SELECT DISTINCT intent_in FROM mench.active_links WHERE entity_type = $1`, [ALL])).map(r => N(r.intent_in))); for (const p of ids) sees.set(p, (await opens(p)).split(' ').filter(Boolean));
      const open = new Set((await q(`SELECT p.id FROM mench.active_intents p WHERE NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY($1::bigint[]))`, [LIM])).map(r => N(r.id))), when = new Set((await q('SELECT DISTINCT intent_in FROM mench.active_links WHERE entity_type = ANY($1::bigint[])', [[ID.VIEWED_ANY, ID.VIEWED_ALL, ID.UNVIEWED_ANY, ID.UNVIEWED_ALL]])).map(r => N(r.intent_in)));      // (when: who views what comes first reads it then, so everybody who may come to read it counts)
      let told = 0, far = 0;
      for (const p of ids) { const them = await rules().everyone({ id: p }), got = await rules().tells(them, ids), those = open.has(p) ? { open: true } : { ...them, far: true }, got2 = await rules().tells(those, ids);
        for (const x of ids) { const right = open.has(x) || (!open.has(p) && sees.get(p).every(m => sees.get(x).includes(m)));
          assert.ok(right || !got.has(x), 'the answer to intent ' + p + ' would tell intent ' + x + ' to somebody who may not read it'); assert.ok(right || !got2.has(x), 'so would an intent with too many readers to ask: ' + p + ', ' + x);
          if (!alls.has(p) && !them.far && !when.has(p) && (open.has(p) || sees.get(p).length)) assert.strictEqual(got.has(x), right, 'the answer to intent ' + p + ' is not told intent ' + x + ', which each of its readers reads'); told += got.has(x); far += got2.has(x); } }
      n++; assert.ok(told > ids.length * 2 && far > ids.length && far <= told, told + ' told, ' + far + ' where there are too many to ask');
      const alone = await rules().tells({ who: [P.kim] }, ids); is([...alone].every(x => open.has(x) || sees.get(x).includes('kim')), true, 'an answer for one member alone is told what that member reads'); is((await rules().everyone({ by: P.maya, limits: ANY + ':' + T.canada + ':' })).who.map(i => names.get(i)).sort().join(' '), 'ana bo cy fay maya', 'an intent still being written has the readers it will have'); }

    // what a request knows of its reader is one reader's, stands ten seconds, and comes out of the memory, which lets go of it as soon as they are placed somewhere or taken out (the pulse tells it that link)
    { const keep = require('./memory')({ q }), was = Date.now, sees = m => knows(m, r => r.opens.filter(id => S.byId.has(id)).map(id => S.byId.get(id).handle).sort().join(' ')); spaces.use({ keep });
      is([await sees('di'), await sees('eve')], ['usa', 'other'], 'each their own'); const l = await put(spaces.IN, T.crew, P.di); is(await sees('di'), 'usa', 'it was kept'); keep.changed([[T.crew, P.di, null]]); is([await sees('di'), await sees('eve')], ['crew usa', 'other'], 'placed in a space');
      await drop(l); keep.changed([[T.crew, P.di, null]]); is(await sees('di'), 'usa', 'and taken out of it');
      await knows('di', async r => { is([spaces.known(P.eve), GRANTED('p', '$2', P.eve) === GRANTED('p', '$2')], [null, true], 'nothing is said of anybody else by it'); const t = was(); Date.now = () => t + 10001; try { is(spaces.known(P.di), null, 'nor for longer than ten seconds'); } finally { Date.now = was; } });
      spaces.use({ keep: null }); await spaces.now(); }

    // moved, let in, taken out, opened again: what a member opens follows from where they stand now, and Mench is asked again when it moved
    await drop(tree.canada); beat++; await spaces.now();
    is([await opens(await kept(ANY, [T.canada])), said(spaces.everyone(spaces.held(), T.ops).keys())], ['bo cy fay maya', 'ana di fay gil hana maya'], 'taken out from under the company, Canada is read by its own people and those under it (maya runs a space there), and no more by ana');
    await put(spaces.IN, T.usa, P.eve, 'member', P.maya); beat++; await spaces.now();
    is(await opens(await kept(ANY, [T.usa])), 'ana di eve fay maya', 'let in, eve reads it');
    // whoever made a space steps down and leaves like anybody else, once somebody else runs it; nobody is lost by it
    const down = await put(ID.BLOCK, T.usa, P.maya, null, P.maya); beat++; await spaces.now();
    is([await how('maya').then(x => x[1].includes('usa')), spaces.held().byId.get(T.usa).people.has(P.maya)], [true, false], 'maya left usa, which the company she runs stands above');
    await drop(tree.usa); beat++; await spaces.now();
    is(spaces.held().byId.get(T.usa).people.get(P.maya), 'admin', 'at the top with nobody to run it, it is its maker\'s again');
    await put(spaces.IN, T.usa, P.di, 'admin', P.maya); beat++; await spaces.now();
    is([spaces.held().byId.get(T.usa).people.has(P.maya), said(spaces.held().byId.get(T.usa).people.keys()), await opens(await kept(ANY, [T.usa]))], [false, 'di eve fay', 'di eve fay'], 'with an administrator of its own, she is out, and who she let in stays');
    await drop(down);
    await put(spaces.IN, T.night, T.ops, '@' + L.subteam); beat++; is([spaces.level(await spaces.now(), T.night)].every(x => x >= 1 && x <= 6), true, 'a ring on Mench ends nowhere');
  } finally { spaces.use({}); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
