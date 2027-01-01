'use strict';
// App 3904406 on mench.com: Loops. What belongs together tied by links: by hand, and on a Mench of its own (MENCH_TEST_PG).  What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), make = require('./3904406.ties'), W = require('./3904406.tiewords');
require('../skills').stub();                                   // what a model is told is on Mench: here each skill stands in as the bare list of what it holds
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

// a message without what differs from one guest to the next
is(W.open('You may come, we’d love it\nFrom May 3 or Sunday on, Jul 5', new Set()), ['You may come, we’d love it', 'From … or … on, …'], 'a word that is also the name of a month is one only beside a number');
is([W.common([['conversation', 'with', 'ana'], ['conversation', 'with', 'bo'], ['conversation', 'with', 'cy'], ['conversation', 'ana']].map(x => new Set(x))), W.start('Thank you for choosing us, and welcome', 30), W.start('Thank you', 30)], [['conversation', 'with'], 'Thank you for choosing us…', 'Thank you']);
is(W.open('Hi Ana,\n\nYour stay from Jul 3 to Jul 5, 2026 is confirmed 🎉\nOpen https://a.example/x now\nAsk bo@b.example, or Bo', W.wordsOf(['Ana Lee', 'Bo'])), ['Hi …', 'Your stay from … to … is confirmed 🎉', 'Open … now', 'Ask …, or …']);
const SAYS = [who => 'Hi ' + who + ',\nHere is your check-in instructions including unit access codes:\nUnit ' + who.length + '\nWe look forward to hosting you', who => 'Dear ' + who + ' your registration is required\nPlease send us a copy of your identification\nWe look forward to hosting you'], WHO = ['Ana', 'Ben', 'Cleo', 'Dora', 'Emil', 'Fay'], lines = (words, who) => W.open(words, W.wordsOf([who])).filter(l => W.letters(l) >= 12);
{ const items = WHO.flatMap((who, i) => SAYS.map((s, j) => ({ id: i * 10 + j, talk: i, lines: lines(s(who), who) }))), odd = { id: 99, talk: 9, lines: ['See you at the lake house tomorrow morning'] }, got = W.gathered([...items, odd], { least: 5, alike: 0.6 });
  is(got.map(g => [g.id, g.of]), [[0, [0, 10, 20, 30, 40, 50]], [0, [1, 11, 21, 31, 41, 51]]], 'two templates, though both end alike; what was said once is none');
  is(W.gathered(items.slice(0, 4), { least: 5, alike: 0.6 }).length, 0, 'and none before enough conversations hold it'); is(W.gathered(items.slice(0, 2), { least: 5, alike: 0.6 }, [{ id: 7, lines: lines(SAYS[0]('Ana'), 'Ana') }]).map(g => [g.id, g.of]), [[7, [0]]], 'but one that is known is known at once'); }
is([[...W.pairs('12: 7\n- c3: 0\n4) Tent; Diet\nnothing')], W.pick('7', 9), W.pick('12', 9), W.pick('none', 9), W.asked('📞 Your Cell Number? 2025') === W.asked('Your cell number')], [[['12', '7'], ['c3', '0'], ['4', 'Tent; Diet']], 7, 0, 0, true]); is(W.parts([1, 2, 3, 4, 5], x => x, { chars: 6, most: 3 }), [[1, 2, 3], [4], [5]]);

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('what belongs together: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs the homes, and a loop of hers ties what belongs together; Bo has nothing to do with them
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish');
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '', name = h) => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + name, id]))[0].id)), add = async (by, type, c) => N((await q('SELECT mench.append(12274, $1, $2, p_entity_in => $3, p_entity_out => $4, p_intent_in => $5, p_intent_out => $6, p_num => $7, p_value => $8) AS id', [by, type, c.ei || null, c.eo || null, c.pi || null, c.po || null, c.n || null, c.v || null]))[0].id);
    const under = (up, one, num = null) => add(12274, ID.INCLUDE, { ei: H[up] || up, eo: H[one] || one, n: num });
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['Reply', ID.REPLY, ID.IDEAS, '+#'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#'], ['ListIntent', ID.LISTED_INTENT, ID.VIEWS, '']]) { if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [id])).length) await E(h, id, mark); await under(kind, id); }
    await E('TextAnswer', ID.TEXT); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['MENCH', 'WhatBelongsTogether', 'Loops', 'PMSObjects', 'Listings', 'Reads', 'Changes', 'Deletes', 'Decision', 'StepToTake', 'OpenQuestion', 'todo', ...Object.values(make.LISTS), 'MessagesSentFromIt', 'AskedAgainAs', 'Invoices', 'Contacts', 'Conversations', 'Dirty', 'Conn', 'Model', 'Ann', 'Bo', 'Guest', 'Stay', 'Later', 'Loft', 'Flat', 'Vancouver']) await E(h);
    for (const h of ['Encyclopedia', 'Cities', 'Tax']) await E(h); await under('Encyclopedia', 'Cities'); await under('Cities', 'Vancouver'); if (!(await q('SELECT 1 FROM mench.active_entities WHERE id = $1', [ID.DATA_TEXT])).length) await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1)', ['@DataText\n\nText', ID.DATA_TEXT]); await under(ID.DATA_TEXT, 'Tax');
    await under('PMSObjects', 'Invoices', 1); await under('PMSObjects', 'Contacts', 2); await under('SentFromTemplate', 'MessagesSentFromIt'); await under('SameQuestion', 'AskedAgainAs');
    const site = { id: 12274, handle: 'Site' }, ann = { id: H.Ann, handle: 'Ann' }, bo = { id: H.Bo, handle: 'Bo' }, names = Object.fromEntries(Object.entries(H).map(([h, id]) => [id, h])), P = {}, tags = {};
    const intent = async (by, tag, body, links = []) => { const id = P[tag] = await add(H[by], ID.INTENT, { v: '#' + tag + '\n' + body }); tags[id] = tag; for (const [type, c] of links) await add(H[by], type, { ...c, pi: id }); return id; }, names$ = e => [ID.MENTION, { ei: H[e] }], for$ = e => [ID.INCLUDES_ANY, { ei: H[e] }];
    // what one list holds: "intent for whom at intent by whom"
    const list = async key => (await q(`SELECT l.intent_in, l.entity_in, l.intent_out, l.entity_creator AS by FROM mench.active_links l WHERE l.entity_type = ${ID.LISTED_INTENT} AND l.entity_out = $1 ORDER BY l.intent_in, l.entity_in`, [H[make.LISTS[key]]])).map(l => [tags[l.intent_in] || N(l.intent_in), names[l.entity_in] || '', tags[l.intent_out] || (l.intent_out ? N(l.intent_out) : ''), names[l.by]].join(' ').replace(/ +/g, ' '));

    // a stay with its conversation, and a review of it
    const at = (d, h) => Date.UTC(2026, 6, d, h) / 1000, sent = (by, tag, d, way, words, head, called = by) => intent(by, tag, 'x\n@' + H.Conversations + '\n;@' + H.Conn + '\n\n[' + way + ' 2026-07-0' + d + ' 10:00 UTC · ' + called + ' · Airbnb]\n' + words, [...(head ? [[ID.REPLY, { po: P[head], n: at(d, 10) }]] : []), for$('Conn')]);
    await sent('Guest', 'Hello', 2, '←', 'When can we come in?'); for (const e of ['Conversations', 'Stay']) await add(H.Conn, ID.MENTION, { ei: H[e], pi: P.Hello }); await sent('Conn', 'Answer', 2, '→', 'From 3 pm on', 'Hello'); await sent('Guest', 'Bathroom', 3, '←', 'The bathroom was not cleaned', 'Hello'); await sent('Guest', 'After', 9, '←', 'It was so dirty', 'Hello');
    await intent('Conn', 'Bad', 'Dirty', [for$('Conn')]); await intent('Conn', 'Plain', 'Fine', [for$('Conn')]);
    const review = (tag, stay, complaints, only = 0) => ({ intent: P[tag], by: H.Conn, at: Date.UTC(2026, 6, 8), stay, from: '2026-07-02', only, complaints }), dirty = [{ p: H.Dirty, name: 'Dirty', why: 'the bathroom' }], lined = [], asked = []; let says = () => '', told = [review('Bad', H.Stay, dirty), review('Plain', 0, dirty, H.Later)];
    const engine = { ids: async () => ({ kind: new Map([['Conversations', H.Conversations]]) }), lined: async (run, s, by, id, line) => { lined.push([tags[id], line, names[by]]); return 1; } };
    const portfolio = { reviewsOf: async () => told.map(r => ({ ...r })), keepersOf: async () => [H.Conn], checkouts: async () => ({ listings: [{ id: H.Loft, nickname: 'LOFT 12' }, { id: H.Flat, nickname: 'FLAT 7' }] }), stays: async () => ({ home: id => id, stays: [{ id: H.Stay, home: H.Loft, in: '2026-07-02', out: '2026-07-07' }] }) };
    const todo = []; const tasks = { list: async () => ({ tasks: todo.map(t => ({ ...t, author: { id: H.Ann }, hashtag: tags[t.id] })) }) }, met = [], things = { pick: async (l, { never, fine }) => { met.push([[...never].map(id => names[id]), [...await fine([H.Vancouver, H.Loft])].map(id => names[id])]); return l.map(x => (x.name === 'Vancouver' ? { id: H.Vancouver } : null)); } };
    const ai = { modelsAmong: async ids => ids.filter(id => id === H.Model).map(id => ({ id })), converse: async (s, me, { app, model, work, system, text }) => { assert.deepStrictEqual([me.id, app, model, tags[work]], [H.Ann, 'Claude', 'small', 'TieIt']); asked.push(text); const said = says(text, system); return said === null ? { error: 'It rests', rest: true } : { text: said, by: { id: H.Model, handle: 'Model' }, lines: [], cost: 0.01 }; } };
    const open = id => `(NOT EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = p.id AND g.entity_type = ${ID.INCLUDES_ANY})${id ? ` OR p.entity_creator = ${id}` : ''}${id === H.Ann ? ' OR true' : ''})`, lines$ = [];
    pub.limitWith({ limits: [ID.INCLUDES_ANY], reads: (me, a) => open(me && me.id) });
    const ties = make({ q, pool, born, ai, things, engine, portfolio, tasks, home: () => site, readable: open, limits: [ID.INCLUDES_ANY], now: () => Date.UTC(2026, 6, 20), log: l => lines$.push(l) }), loop = { intent: await intent('Ann', 'TieIt', 'Tie it', [names$('WhatBelongsTogether'), for$('Ann')]), hashtag: 'TieIt' }, run = () => ties.run(site, ann, loop, { app: { handle: 'Claude' }, model: 'small' });

    // a review with one stay it can be of; a complaint and the message that said it first
    says = t => (/c1/.test(t) ? 'c1:2' : ''); let r = await run(); is([lined, r.trouble], [[['Plain', '@' + H.Later, 'Conn']], []], 'the review is given its stay by the connection that brought it in');
    is([asked.length, /2: \[2026-07-03 10:00\] The bathroom was not cleaned/.test(asked[0]), /so dirty|From 3 pm/.test(asked[0])], [1, true, false], 'the model is shown what the guest wrote before the review, and not what the host did'); is(await list('first'), ['Bad Dirty Bathroom Model', 'Plain Dirty Loops'], 'and a complaint whose guest wrote nothing is asked of nobody'); is(r.found, ['1 review names its stay now', '1 complaint leads to the message that said it first'], 'only what leads somewhere is counted');
    asked.length = 0; told[1] = review('Plain', H.Later, dirty); await run(); is([asked.length, (await list('first')).length], [0, 2], 'what was looked at is not asked again');

    // messages that went out by themselves
    const talk = async (i, who, j = 0) => { await sent('Guest', 'Talk' + i, 2, '←', 'Hello', '', 'Guest, ' + who); await add(H.Conn, ID.MENTION, { ei: H.Conversations, pi: P['Talk' + i] }); await sent('Conn', 'Auto' + i, 3, '→', SAYS[j](who), 'Talk' + i, 'Host'); };
    for (const [i, who] of WHO.slice(0, 4).entries()) await talk(i, who); await run(); is((await list('template')).length, 0, 'four conversations make no template');
    await talk(4, WHO[4]); await talk(9, 'Gus', 1); r = await run(); const links = await list('template'), made = N((await q(`SELECT DISTINCT intent_out AS id FROM mench.active_links WHERE entity_type = ${ID.LISTED_INTENT} AND entity_out = $1`, [H.SentFromTemplate]))[0].id), [tpl] = await q('SELECT hashtag, body, entity_creator AS by FROM mench.active_intents WHERE id = $1', [made]); tags[made] = 'Template';
    is([links.length, links[0], names[tpl.by], tpl.body.replace(/\u2060/g, '')], [5, 'Auto0 ' + made + ' Loops', 'Conn', 'Here is your check-in instructions including unit access codes:\n;@' + H.Conn + '\n\nHi …\nHere is your check-in instructions including unit access codes:\nUnit …\nWe look forward to hosting you'], 'five do, written by the connection for whoever reads its messages'); is(r.found.length, 1); is((await q(`SELECT 1 FROM mench.active_links WHERE intent_in = $1 AND entity_type = ${ID.INCLUDES_ANY} AND entity_in = $2`, [made, H.Conn])).length, 1);
    is(await q(`SELECT l.intent_in, l.entity_in, l.num FROM mench.active_links l WHERE l.entity_type = ${ID.LISTED_INTENT} AND l.entity_out = $1`, [H.WhatBelongsTogether]).then(l => l.map(x => [tags[x.intent_in], names[x.entity_in], N(x.num)])), [['TieIt', 'Conn', Date.UTC(2026, 6, 20) / 1000]], 'when all there was had been gone through, said once'); await talk(5, 'Hal'); await run(); is([(await list('template')).filter(l => / Template /.test(l)).length, (await q(`SELECT count(DISTINCT intent_out)::int AS n FROM mench.active_links WHERE entity_type = ${ID.LISTED_INTENT} AND entity_out = $1`, [H.SentFromTemplate]))[0].n], [6, 1], 'the next one is known for what it is');

    // what the skills of apps work on: the same name is asked about once
    for (const [tag, title, does] of [['AddBill', 'Add a bill', 'Changes'], ['ListPeople', 'List contacts', 'Reads'], ['AddBill2', 'Add a bill', 'Changes'], ['Ping', 'Ping', 'Reads']]) await intent('MENCH', tag, title + '\n\nDoes it.\n\n@' + H[does], [names$(does)]);
    asked.length = 0; says = t => t.split('\n').map(l => l.replace(/: .*/, '') + ':' + (/bill/.test(l) ? 1 : /contacts/.test(l) ? 2 : 0)).join('\n'); await run(); is([asked, await list('works')], [['1: add a bill\n2: list contacts\n3: ping'], ['AddBill Invoices Model', 'ListPeople Contacts Model', 'AddBill2 Invoices Model', 'Ping Model']]);

    await intent('MENCH', 'AddBill3', 'Add a bill\n\nOf another app.\n\n@' + H.Changes, [names$('Changes')]); asked.length = 0; await run(); is([asked.length, (await list('works')).pop()], [0, 'AddBill3 Invoices Loops'], 'another of the same name is asked of nobody');

    // tasks: the home their words name, and what is behind them
    for (const [tag, title, links$] of [['FixTap', 'Fix the tap at Loft', []], ['CleanBath', 'Clean the bathroom', [names$('Loft')]], ['BuyTV', 'Buy a TV', []]]) { await intent('Ann', tag, title + '\n\n@' + H.todo, [names$('todo'), ...links$]); todo.push({ id: P[tag], title, time: '2026-07-04T10:00:00Z' }); }
    asked.length = 0; says = t => (/FixTap|Fix the tap at Loft \| /.test(t) && !/stay from/.test(t) ? 't1:1\nt2:0' : [...t.matchAll(/^(t\d+): Clean/gm)].map(m => m[1]).join() + ':' + ([...t.matchAll(/^(\d+): .*not cleaned/gm)].pop() || [])[1] + '\n' + ((/^(t\d+): Fix/m.exec(t) || [])[1] || 't9') + ':0');
    await run(); is([asked.length, await list('about'), await list('cause')], [2, ['FixTap Loft Model', 'BuyTV Model'], ['FixTap Model', 'CleanBath Bathroom Model']], 'a task is tied to the message behind it, and what has no home is asked nothing more');

    // answers of AI models, and what one leaves open
    await intent('Model', 'Said', 'A city by the sea\n\n' + 'Vancouver has homes to let. '.repeat(10), [[ID.REPLY, { po: P.FixTap }]]); await intent('Model', 'Step', 'Buy the TV in January\n\n@' + H.StepToTake, [names$('StepToTake')]);
    asked.length = 0; says = t => (/^s1/.test(t) ? 's1:3' : '1: Vancouver; The sea'); await run(); is([(await list('about')).filter(l => /^Said/.test(l)), await list('does')], [['Said Vancouver Model'], ['Step BuyTV Model']], 'what Mench holds no entity of is left out'); is(met[0], [['Tax'], ['Vancouver']], 'a name is never that of a field, and what everybody knows may be meant though the site uses it');

    // questions of forms: the same one in another year, and what they are about
    for (const [tag, title] of [['Cell24', '📞 Cell number?'], ['Cell25', 'Cell number'], ['Diet25', 'What do you eat?']]) await intent('Ann', tag, title + '\n@' + ID.TEXT, [[ID.MENTION, { ei: ID.TEXT }]]); await intent('Ann', 'Cell23', 'Cell number\n@' + ID.TEXT, [[ID.MENTION, { ei: ID.TEXT }], for$('Ann')]);
    says = () => '1:0'; await run(); is(await list('same'), ['Cell25 Cell24 Loops'], 'and none that only some may read');

    // what the page of an intent says of it, to whoever may read what stands there
    is(await ties.of(ann, P.Bad), [{ h: 'FirstSaidIn', name: 'FirstSaidIn', cover: '', n: 1, of: [{ tag: 'Bathroom', title: 'x', why: 'Dirty' }] }]); is(await ties.of(bo, P.Bad), [], 'nobody is told of what they may not read');
    is([await ties.of(ann, made), (await ties.of(null, P.Cell24)), (await ties.of(null, P.Cell25))].map(l => l.map(x => [x.name, x.n, x.of.length])), [[['MessagesSentFromIt', 6, 5]], [['AskedAgainAs', 1, 1]], [['SameQuestion', 1, 1]]], 'from the other end by the name that stands under the list');
    is(await ties.of(null, P.AddBill), [{ h: 'WorksOn', name: 'WorksOn', cover: '', n: 1, of: [{ h: 'Invoices', name: 'Invoices', cover: '' }] }]);

    // a model that rests ends the run, and what it was not asked is asked in the next one; a run of so many does no more of each
    await intent('MENCH', 'NewOne', 'Send a bill\n\n@' + H.Reads, [names$('Reads')]); says = () => null; r = await run(); is([r.trouble, (await list('works')).length], [['It rests'], 5]); says = () => '1:1'; await run(); is((await list('works')).length, 6); r = await ties.run(site, ann, loop, null); is([r.found, r.trouble], [[], []], 'with nothing left, nobody is asked');
    is((await q('SELECT * FROM mench.compare()')).filter(x => N(x.held) !== N(x.same)), [], 'and the caches say what the interactions say');
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
