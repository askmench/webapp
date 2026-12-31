// apps/31912.related.js: what takes its name from an entity, and what says it, offered in the new words to whoever renames it. The words are
// tested alone; the plan and the writing on a scratch PostgreSQL database named in MENCH_TEST_PG. Run: node apps/31912.related.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const make = require('./31912.related'), { wordsOf, said, tagged, glimpse } = make;
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const to = (was, now, as) => { const w = wordsOf(was, now, as); return { text: s => said(s, w).now, tag: s => tagged(s, w), w }; };

t('what people wrote is said in the new words: one and several, small and capital, with its article', () => {
  const { text } = to('Spaces', 'Projects');
  assert.strictEqual(text('A space has its own tasks. Spaces under a space, and every subspace: Subspaces too.'), 'A project has its own tasks. Projects under a project, and every subproject: Subprojects too.');
  assert.strictEqual(to('Note', 'Idea').text('A note, or a note about notes'), 'An idea, or an idea about ideas');
  assert.strictEqual(to('Subspace', 'Folder').text('A subspace of a space'), 'A folder of a space');
});
t('what stands for something else is left as it is: another word, a value, code, an address, a reference', () => {
  const { text } = to('Spaces', 'Projects');
  for (const s of ['A space-separated list, and a multi-space one', 'A spaceship, aerospace and whitespace', '{space} and {{space}}', '`space` in code', 'mench.com https://mench.com/spaces/one', '@Spaces and #spaces', '{ "space": 1 }']) assert.strictEqual(text(s), s);
  assert.strictEqual(to('Sources', 'Entities').text('An open source app, its source code and a source'), 'An open source app, its source code and an entity', 'nor a phrase in which the word is no term of ours');
});
t('what somebody said on a day stays as they said it', () => {
  assert.strictEqual(to('Note', 'Intent').text('Title every note so. Somebody, 22 December 2026: "the title of the note", and of any other note'), 'Title every intent so. Somebody, 22 December 2026: "the title of the note", and of any other intent');
  assert.strictEqual(to('Source', 'Entity').text('The source of truth is the source itself, and a community note'), 'The source of truth is the entity itself, and a community note');
});
t('a tag that names nothing on Mench is said for any of its kind, and is a word like another', () => {
  const { text } = to('Notes', 'Big Ideas', { shown: ['#note', '#notes'] });
  assert.strictEqual(text('#note finds one, Next #Note, #notes all, and @note is a source, #noted another'), '#bigidea finds one, Next #BigIdea, #bigideas all, and @note is a source, #noted another');
});
t('a name of several words, and the last word of it where the site says it short', () => {
  const { text } = to('AI Models', 'AI Assistants', { term: true, short: true });
  assert.strictEqual(text('AI Models answer. An AI model costs what a model costs'), 'AI Assistants answer. An AI assistant costs what an assistant costs');
  assert.strictEqual(to('Genie AI', 'Genie', { term: false }).text('Genie AI answers a guest'), 'Genie answers a guest', 'what is no kind of thing is looked for as it is written');
  assert.strictEqual(wordsOf('Notes', 'Notes'), null);
  // what the texts of the site call it is looked for beside the name as it is written: Mench for MENCH, Genie for Genie AI
  const genie = to('Genie AI', 'Concierge AI', { term: false, keys: ['Genie', 'a Genie', 'Genie AI'] }), mench = to('MENCH', 'Atlas', { term: false, keys: ['Mench', 'a Mench'] });
  assert.strictEqual(genie.text('Genie AI answers for Genie, on a Genie listing'), 'Concierge AI answers for Concierge, on a Concierge listing'); assert.strictEqual(genie.tag('GenieBilling'), 'ConciergeBilling');
  assert.strictEqual(mench.text('What Mench is: a Mench of your own, and @MENCH'), 'What Atlas is: an Atlas of your own, and @MENCH'); assert.strictEqual(mench.tag('MenchForChrome'), 'AtlasForChrome');
});
t('a handle follows by its capitals, whole words alone', () => {
  const { tag } = to('Spaces', 'Projects');
  assert.deepStrictEqual(['OnlyThisSpace', 'SubSpace', 'SpacesMenus', 'NewNoteForSpace', 'spaces', 'MySpacecraft', 'HuggingFace'].map(tag), ['OnlyThisProject', 'SubProject', 'ProjectsMenus', 'NewNoteForProject', 'projects', 'MySpacecraft', 'HuggingFace']);
});
t('a handle says its article as the new word needs it', () => {
  const { tag } = to('Note', 'Intent'), { tag: back } = to('Intent', 'Note');
  assert.deepStrictEqual(['ContextOfANote', 'ANoteOpens', 'NoteMenu', 'SchemaNote', 'AINote'].map(tag), ['ContextOfAnIntent', 'AnIntentOpens', 'IntentMenu', 'SchemaIntent', 'AIIntent']);
  assert.deepStrictEqual(['ContextOfAnIntent', 'AnIntentOpens'].map(back), ['ContextOfANote', 'ANoteOpens']);
  assert.deepStrictEqual(['KeepMenchTheSourceOfTruth', 'MakeEverySourceAContext', 'SourceCodes'].map(to('Source', 'Entity').tag), ['KeepMenchTheSourceOfTruth', 'MakeEveryEntityAContext', 'SourceCodes'], 'nor in a phrase that is no term of ours');
  assert.strictEqual(tag('CommunityNotes'), 'CommunityNotes');
});
t('a line shows a little of what stands around the first place that changes', () => {
  const s = 'One, two, three, four, five, six, seven, eight, nine, ten: a space of its own, and more words that go on well past the end of what is shown here', { w } = to('Spaces', 'Projects'), [before, was, now, after] = glimpse(s, said(s, w).spots);
  assert.deepStrictEqual([was, now], ['a space', 'a project']); assert.ok(before.startsWith('…') && before.endsWith('ten: ') && after.startsWith(' of its own') && after.endsWith('…'), before + '|' + after);
});

(async () => { if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG); console.log('related: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database for the plan and the writing)')); })().catch(e => { console.error(e); process.exitCode = 1; });

// A rename on a scratch database: Spaces becomes Projects, with what follows it by Named After and what says it in passing
async function whole(url) {
  const { Pool } = require('pg'), fs = require('fs'), path = require('path'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const N = Number, ENTITY = 12274, INTENT = 12273, INCLUDE = 4230, FOLLOWS = 32292;
    const on = async (domain, creator, type, o = {}) => N((await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8, p_replaces => $9, p_num => $10) AS id`, [domain, creator, type, o.ui ?? null, o.uo ?? null, o.pi ?? null, o.po ?? null, o.v ?? null, o.replaces ?? null, o.num ?? null]))[0].id);
    const home = await on(ENTITY, ENTITY, ENTITY, { v: '@Site\nx\nSite' }), other = await on(ENTITY, ENTITY, ENTITY, { v: '@Elsewhere\nx\nElsewhere' }), me = await on(home, home, ENTITY, { v: '@Boss\nx\nBoss' }), power = await on(home, home, ENTITY, { v: '@SuperpowerOfIdeation\nx\nIdeation' });
    const src = (h, name, bio = '', cover = 'x', domain = home) => on(domain, domain === home ? home : other, ENTITY, { v: '@' + h + '\n' + cover + '\n' + name + (bio ? '\n' + bio : '') });
    await on(home, home, INCLUDE, { ui: power, uo: me });
    const named = await src('NamedAfter', 'Named After'), FOLLOW = 3453406; await q(`SELECT mench.append($1, $1, 12274, p_id => $2, p_value => E'@Follow\n\nFollow')`, [home, FOLLOW]); await on(home, 12274, INCLUDE, { ui: FOLLOWS, uo: FOLLOW });
    const spaces = await src('Workspaces', 'Spaces', 'The spaces you belong to, each an @space and none an @OnlyThisSpace.'), one = await src('workspace', 'Space'), only = await src('OnlyThisSpace', 'Only this space', 'For the members of one space'), loose = await src('ClosedSpaces', 'Closed spaces'), tasks = await src('Jobs', 'Jobs', 'What there is to do, space by space');
    const text = await src('SayNoSpace', 'No {space}'), lobby = await src('Lobby', 'Lobby'), photo = await src('Photo1', 'A space at night', 'A space of mine', 'https://x.test/a.jpg'), theirs = await src('Rocket', 'Space travel', '', 'x', other), early = await src('RoomSpace', 'A space of old', 'Each space it had', 'x', other), ada = await src('Ada', 'Ada', 'Lives in a small space');
    for (const c of [one, only, lobby, early]) await on(home, me, FOLLOW, { ui: spaces, uo: c, v: '@' + named }); await on(home, ada, FOLLOW, { ui: spaces, uo: ada });      // (she follows it too, and is named after nothing)
    const image = await src('Image', 'Photos'); await on(home, home, INCLUDE, { ui: image, uo: photo }); const ai = await src('AIApps', 'AI Models'), maker = await src('Maker', 'Maker', 'Answers in your space', 'https://x.test/m.png'), model = await src('Maker1', 'Maker 1', 'Answers in a space', 'https://x.test/m.png'), desk = await src('Desks', 'Desks', 'Office space by the hour', 'https://x.test/d.png');
    await on(home, home, INCLUDE, { ui: ai, uo: maker }); await on(home, home, INCLUDE, { ui: maker, uo: model });
    const hint = await on(home, home, INCLUDE, { ui: tasks, uo: only, v: 'the space it is in' }), form = await src('PMSCredentials', 'Credentials'), field = await src('Company', 'Company'), asked = (await on(home, home, INCLUDE, { ui: form, uo: field }), await on(home, home, INCLUDE, { ui: tasks, uo: field, v: 'Which of your spaces' })), secret = await on(home, home, INCLUDE, { ui: tasks, uo: one, v: 'a private space' });
    await q(`SELECT mench.append($1, $1, 12274, p_id => 6287, p_value => E'@apps\n\nApps')`, [home]); const app = await src('Rooms1', 'Rooms'); await on(home, home, INCLUDE, { ui: 6287, uo: app });
    const rule = await on(home, home, INTENT, { v: '#ShareASpace\nShare a space' }), loop = await on(home, me, INTENT, { v: '#EveryDay\nLook at each space' }), stray = await on(home, me, INTENT, { v: '#MyTrip\nA trip to space' }), foreign = await on(other, other, INTENT, { v: '#Stars\nThe space between' });
    const mention = await src('Mention', 'Mention'); await on(home, 12274, INCLUDE, { ui: 13550, uo: mention }); await on(home, home, mention, { pi: rule, ui: home }); await on(home, me, mention, { pi: loop, ui: app });
    const published = [], pub = { publish: async (p, run, d) => { if (d.hashtag === 'Refused') throw new Error('no'); published.push([d.edit, d.hashtag, d.text]); return { interactions: 1 }; } };
    const born = require('../born'), rel = make({ q, pool, pub, home, realPeople: async ids => ({ human: new Set(ids.map(N).filter(i => i === ada)) }), hidden: async l => N(l.id) === secret, file: () => `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = ${image} AND k.entity_out = u.id AND k.entity_type = 4230)`, saying: b => (b === 'workspaces' ? 214 : 0) });
    assert.strictEqual(await born.idOf(q, 'NamedAfter'), named);
    const row = async id => (await q(`SELECT id, handle, name, coalesce(bio, '') AS bio FROM mench.active_entities WHERE id = $1`, [id]))[0], names = g => (g ? g.rows.map(r => [r.key, r.to.name, r.to.handle]) : []);

    // before a change: the names that come from it, from either number of it
    const seen = await rel.of(await row(spaces)); assert.deepStrictEqual([seen.ask, seen.texts, seen.root, seen.names.map(x => x.handle).sort()], [true, 214, undefined, ['Lobby', 'OnlyThisSpace', 'RoomSpace', 'workspace']]);
    const from = await rel.of(await row(one)); assert.deepStrictEqual([from.root.handle, from.names.map(x => x.handle).sort()], ['Workspaces', ['Lobby', 'OnlyThisSpace', 'RoomSpace', 'Workspaces']], 'Space is another number of Spaces: what is named after the one is named after both');
    assert.strictEqual((await rel.of(await row(theirs))).ask, false, 'an entity of somebody else\'s is nothing the platform is named by');

    // what would change
    const u = await row(spaces), now = { name: 'Projects', handle: 'Projects' }, plan = await rel.plan(u, now), g = Object.fromEntries(plan.groups.map(x => [x.is, x]));
    assert.deepStrictEqual(names(g.names), [['n' + early, 'A project of old', 'RoomProject'], ['n' + only, 'Only this project', 'OnlyThisProject'], ['n' + one, 'Project', 'workspace']].sort((a, b) => a[1].localeCompare(b[1])), 'a handle that does not say the word stays');
    assert.deepStrictEqual(g.about.rows.map(r => r.key).sort(), ['a' + spaces, 'a' + only, 'a' + tasks, 'a' + early, 'a' + maker, 'a' + model, 'a' + desk].sort(), 'what is named after it is the platform\'s on whatever site it was written; not what a person says of herself');
    assert.deepStrictEqual(g.about.rows.filter(r => !r.sure).map(r => r.key), ['a' + desk], 'what another company does is offered unticked, what an AI model is said to be is the platform\'s own');
    assert.deepStrictEqual(plan.others.map(x => x.handle), ['Lobby'], 'what follows it and does not hold its words is said, for a person to rename');
    assert.deepStrictEqual(g.links.rows.map(r => [r.key, r.say[1], r.say[2], r.sure]), [['l' + hint, 'space', 'project', false], ['l' + asked, 'spaces', 'projects', true]], 'a private value is not shown; the hint of a question in a form is the platform\'s own');
    assert.deepStrictEqual(g.intents.rows.map(r => [r.key, r.to && r.to.hashtag]), [['p' + rule, 'ShareAProject'], ['p' + loop, undefined]], 'an intent that references the site or one of its apps speaks of it');
    assert.deepStrictEqual(g.maybe.rows.map(r => [r.key, r.sure]), [['n' + loose, false], ['p' + stray, false]], 'a name that does not follow it, and an intent that may mean something else, are offered unticked');
    assert.ok(!JSON.stringify(plan).match(new RegExp('"[nap](' + [text, photo, theirs, foreign].join('|') + ')"')), 'no text of the site, no photo, nothing of another site');

    // what is ticked is written with the rename, and the rest is left
    const together = require('../together'), keys = new Set(['n' + one, 'n' + only, 'a' + spaces, 'l' + hint, 'p' + rule, 'n' + loose, 'n' + theirs, 'a' + ada, 'l' + secret, 'p' + foreign, 'nonsense']), site = { id: home }, who = { id: me };
    const wrote = await together(pool, async run => { const [v] = await run(`SELECT version FROM mench.active_entities WHERE id = $1`, [spaces]); await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_replaces => $5, p_value => $6)`, [home, me, ENTITY, spaces, v.version, '@Projects\nx\nProjects\n' + u.bio]); return rel.write(run, site, who, u, now, keys, plan); });
    assert.deepStrictEqual([wrote.names, wrote.texts], [3, 2]);
    assert.deepStrictEqual(await Promise.all([spaces, one, only, loose, tasks, theirs, ada].map(async id => { const r = await row(id); return [r.handle, r.name, r.bio]; })), [['Projects', 'Projects', 'The projects you belong to, each an @project and none an @OnlyThisSpace.'], ['workspace', 'Project', ''], ['OnlyThisProject', 'Only this project', 'For the members of one space'],
      ['ClosedProjects', 'Closed projects', ''], ['Jobs', 'Jobs', 'What there is to do, space by space'], ['Rocket', 'Space travel', ''], ['Ada', 'Ada', 'Lives in a small space']], 'a key nobody offered changes nothing');
    assert.strictEqual((await q(`SELECT value FROM mench.active_links WHERE entity_in = $1 AND entity_out = $2 AND entity_type = $3`, [tasks, only, INCLUDE]))[0].value, 'the project it is in');
    assert.strictEqual((await q(`SELECT value FROM mench.active_links WHERE id = $1`, [secret]))[0].value, 'a private space');
    assert.ok((await rel.followers(spaces)).some(r => N(r.id) === loose), 'a name ticked among the doubtful follows it from now on');
    const noted = await rel.intents(pool, site, who, 'Spaces', now, keys, plan);
    assert.deepStrictEqual([noted.intents, noted.left, published], [1, [], [[rule, 'ShareAProject', 'Share a project']]]);
    // a handle somebody holds is not taken: the name follows, and the handle stays
    await src('OnlyThisRoom', 'Something else'); const again = await rel.plan(await row(spaces), { name: 'Rooms', handle: 'Rooms' });
    assert.deepStrictEqual(names(again.groups.find(x => x.is === 'names')), [['n' + loose, 'Closed rooms', 'ClosedRooms'], ['n' + only, 'Only this room', 'OnlyThisProject'], ['n' + one, 'Room', 'workspace']]);
    const kept = await rel.plan(await row(spaces), { name: 'Rooms', handle: 'Projects' }); assert.deepStrictEqual(names(kept.groups.find(x => x.is === 'names')).map(x => x[2]), ['ClosedProjects', 'OnlyThisProject', 'workspace'], 'the handles that follow change where its own does');
    n++;
  } finally { await pool.end(); }
}
