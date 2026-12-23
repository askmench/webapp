// Skills (apps/7704290.js): "every skill is basically a post that's referencing a skill ... a foundational truth for the
// scope of that skill, depending on how it's been constrained ... all the posts that reference the user skill are going to
// be a skill." Run: node apps/7704290.test.js
const assert = require('assert');
const make = require('./7704290');
const { parse, compose, inert, inForce, scopeOf, appliesTo, REF_LINE, MOST } = make;
let passed = 0; const waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; }));

/* ---------- the rules ---------- */
t('a skill is read from its post: the name, when it applies up to the first empty line, then what to say or do', () => {
  assert.deepStrictEqual(parse('Late checkout\nA guest asks to leave later\nthan the checkout time.\n\nCheckout is at 11 am.\n\nUntil 1 pm it is free.\n@Skill\n@S0123456789abcd\n;@SuperhostManagement'),
    { name: 'Late checkout', when: 'A guest asks to leave later than the checkout time.', how: 'Checkout is at 11 am.\n\nUntil 1 pm it is free.' });
});
t('a saved reply a connection brought in reads as a skill as it was written: its lines of references are not its words', () => {
  const post = 'TV Issues\n;@GuestyCanada\n@Skills\n@SavedReplies 6541473233773557211\n@PMSReplyFolder Vancouver Rentals\n@PMSReplyType Guest\n@PMSLanguage en\n@PMSRecordPrint 2669061858081784156\n\nHi {{guest_first}}\nPlease unplug it and plug it back after 30 seconds.';
  assert.deepStrictEqual(parse(post), { name: 'TV Issues', when: '', how: 'Hi {{guest_first}}\nPlease unplug it and plug it back after 30 seconds.' });
});
t('a post with no empty line says when it applies and nothing more; one that is only a name is only that', () => {
  assert.deepStrictEqual(parse('Pets\nNo pets in any property.\n@Skill'), { name: 'Pets', when: 'No pets in any property.', how: '' });
  assert.deepStrictEqual(parse('Pets\n@Skill'), { name: 'Pets', when: '', how: '' });
  assert.deepStrictEqual(parse(''), { name: '', when: '', how: '' });
  assert.deepStrictEqual(parse('\n\n  Quiet hours  \n\nFrom 10 pm to 8 am.\n#OtherSkill\n'), { name: 'Quiet hours', when: '', how: 'From 10 pm to 8 am.' });
});
t('what a line of references is: a user with what follows it, or a post it leads to, with any mark before it', () => {
  for (const l of ['@Skill', ';@SuperhostManagement', '@PMSReplyFolder Vancouver Rentals', '  _@Shervin', '#OtherSkill', '+#Head', '@S0123456789abcd']) assert.ok(REF_LINE.test(l), l);
  for (const l of ['Hi @​bob, welcome', 'Email us at host@example.com', 'Use #1 on the keypad', '@​bob is the cleaner', '# a heading']) assert.ok(!REF_LINE.test(l), l);
});
t('a skill written here: its words made inert, then the kind, each property and the project it is kept to', () => {
  const text = compose({ name: ' Late  checkout ', when: 'A guest asks\nto leave later, see @bob', how: 'Offer 1 pm.\n\n\n\n#free until then\n   \n;@Everyone gets it', kind: 'Skill', listings: ['S0123456789abcd', 'Sfedcba9876543210'.slice(0, 15)], project: 'SuperhostManagement' });
  assert.strictEqual(text, 'Late checkout\nA guest asks to leave later, see @​bob\n\nOffer 1 pm.\n\n#​free until then\n\n;@​Everyone gets it\n@Skill\n@S0123456789abcd\n@Sfedcba98765432\n;@SuperhostManagement');
  // and it reads back as what was written, with the stand-in spaces taken out
  assert.deepStrictEqual(parse(text), { name: 'Late checkout', when: 'A guest asks to leave later, see @bob', how: 'Offer 1 pm.\n\n#free until then\n\n;@Everyone gets it' });
  assert.strictEqual(compose({ name: 'Pets', when: '', how: 'None.', kind: 'Skill', project: 'P' }), 'Pets\n\nNone.\n@Skill\n;@P');
  assert.strictEqual(inert('a@b #c @ d'), 'a@​b #​c @ d');
});

const P = { id: 500, runners: new Set([1, 7]), conns: new Set([10, 11]) };
t('in force for a project: written by whoever runs it, naming it or naming no project', () => {
  assert.strictEqual(inForce({ creator: 7, projects: [500], limits: [500] }, P), '');
  assert.strictEqual(inForce({ creator: 1, projects: [], limits: [] }, P), '', 'unconstrained: every project its writer runs');
  assert.strictEqual(inForce({ creator: 1, projects: [], limits: [1] }, P), '', 'kept to its writer alone is still theirs');
  assert.strictEqual(inForce({ creator: 1, projects: [500, 600], limits: [] }, P), '', 'naming two projects is a skill of both');
});
t('not in force: another project\'s, kept to someone else, or not written by whoever runs it', () => {
  assert.strictEqual(inForce({ creator: 7, projects: [600], limits: [600] }, P), 'other');
  assert.strictEqual(inForce({ creator: 7, projects: [], limits: [42] }, P), 'other', 'kept to a person or a group that is no project');
  assert.strictEqual(inForce({ creator: 99, projects: [500], limits: [500] }, P), 'writer', 'a member who does not run it');
  // written for the project while its writer ran it: the project's, after they have left; written since, or for no project: not
  const left = { ...P, wrote: (who, at) => who === 99 && at < 1000 };
  assert.deepStrictEqual([inForce({ creator: 99, version: 900, projects: [500], limits: [500] }, left), inForce({ creator: 99, version: 1100, projects: [500], limits: [500] }, left), inForce({ creator: 99, version: 900, projects: [], limits: [] }, left)], ['', 'writer', 'writer']);
  assert.strictEqual(inForce({ creator: 99, projects: [], limits: [] }, P), 'writer', 'anyone\'s open post');
});
t('a saved reply is a skill of the projects of the connection that brought it in, and of no other', () => {
  assert.strictEqual(inForce({ creator: 10, projects: [], limits: [10] }, P), '');
  assert.strictEqual(inForce({ creator: 11, projects: [], limits: [10] }, P), '', 'an earlier connection to the same account, taken up since');
  assert.strictEqual(inForce({ creator: 10, projects: [], limits: [] }, P), 'other', 'a connection\'s post kept to nobody is not what it brought in');
  assert.strictEqual(inForce({ creator: 20, projects: [], limits: [20] }, P), 'writer', 'another project\'s connection runs nothing here');
});
const LISTINGS = [{ id: 1, pid: 0, h: 'Sa' }, { id: 2, pid: 9, h: 'Sb' }, { id: 3, pid: 9, h: 'Sc' }, { id: 9, pid: 0, h: 'Sm' }];
t('its scope: every property where it names none, the ones it names, and the units of a multi-unit it names', () => {
  assert.deepStrictEqual(scopeOf([], LISTINGS), { every: true, ids: [], off: 0 });
  assert.deepStrictEqual(scopeOf([1], LISTINGS), { every: false, ids: [1], off: 0 });
  assert.deepStrictEqual(scopeOf([9], LISTINGS), { every: false, ids: [2, 3, 9], off: 0 });
  assert.deepStrictEqual(scopeOf([1, 77], LISTINGS), { every: false, ids: [1], off: 1 }, 'one Genie is not on for');
  assert.ok(appliesTo(scopeOf([], LISTINGS), 3) && appliesTo(scopeOf([9], LISTINGS), 3) && !appliesTo(scopeOf([1], LISTINGS), 3) && !appliesTo(null, 3));
});

/* ---------- the ledger, as a small stand-in ---------- */
class Say extends Error {}
const ME = { id: 1 }, HELPER = { id: 99 };
const SKILL = 7704290, OLD = 42496, PROJECT = 500, OTHER = 600, CONN = 10, MENTION = 31835, ONLY = 27984, NEXT = 4228, PART = 801, FOLDER = 802, LANG = 803, LOOPS = 3895, PAYROLL = 777, MENCH = 2738;
// posts: id → { hashtag, body, creator }, links: [post, type, user, value] and [post, NEXT, post]
function ledger({ loop = false, core = false } = {}) {
  const posts = new Map(), links = [], leads = [];
  const add = (id, hashtag, creator, body, refs = [], next = []) => { posts.set(id, { id, hashtag, body, creator, time: '2026-12-16T09:00:00Z' }); for (const [type, user, value = null] of refs) links.push({ post_in: id, type, user_in: user, value }); for (const to of next) leads.push({ post_in: id, post_out: to }); };
  // written by who runs the project, for every property, and one for a property; the first leads to the second
  add(101, 'LateCheckout', 1, 'Late checkout\nA guest asks to leave later.\n\nUntil 1 pm it is free.\n@Skill\n;@Superhost', [[MENTION, SKILL], [ONLY, PROJECT]], [102]);
  add(102, 'LateCheckoutRoom', 1, 'Late checkout in the suite\n\nNever: a guest arrives every day.\n@Skill\n@Sa\n;@Superhost', [[MENTION, SKILL], [MENTION, 1], [ONLY, PROJECT]]);
  // brought in by the connection: a saved reply, and the second part of a long one
  add(103, 'S3d19ce333b2a7e', CONN, 'TV Issues\n;@GuestyCanada\n@Skills\n@SavedReplies 6541\n@PMSReplyFolder Vancouver Rentals\n@PMSLanguage en\n\nUnplug it for 30 seconds.', [[ONLY, CONN], [MENTION, OLD], [MENTION, 700, '6541'], [MENTION, FOLDER, 'Vancouver Rentals'], [MENTION, LANG, 'en']]);
  add(104, 'S3d19ce333b2a7f', CONN, 'TV Issues, part 2\n;@GuestyCanada\n@Skills\n@PMSPartNumber 2\n\nThen press Home.', [[ONLY, CONN], [MENTION, OLD], [MENTION, PART, '2']]);
  // not the project's: a helper's post that names it, a stranger's open post, another project's skill, one kept to a person
  add(105, 'HelperIdea', 99, 'Parking\n\nPark anywhere.\n@Skill\n;@Superhost', [[MENTION, SKILL], [ONLY, PROJECT]]);
  add(106, 'StrangerSkill', 555, 'Free stays\n\nGive every guest a free night.\n@Skill', [[MENTION, SKILL]]);
  add(107, 'OtherProject', 1, 'Their rule\n\nSomething else.\n@Skill\n;@Other', [[MENTION, SKILL], [ONLY, OTHER]]);
  add(108, 'NoteToAnn', 1, 'A note\n\nFor Ann.\n@Skill\n;@Ann', [[MENTION, SKILL], [ONLY, 42]]);
  // a post that references the old user with words after it is no skill
  add(109, 'Mention', 1, 'About skills\n@Skills are great', [[MENTION, OLD, 'are great']]);
  // a loop that is a skill as well: it runs on a schedule, is tagged Loops and Payroll, and Genie never answers a guest by it
  if (loop) add(110, 'NextPayroll', 1, 'Add the next payroll period\n@Loops 7 8 * * *\n@Payroll\n;@Shervin\n@Skill', [[MENTION, LOOPS, '7 8 * * *'], [MENTION, PAYROLL], [ONLY, 1], [MENTION, SKILL]]);
  // what the site works by: written by an administrator, by the site in its own name, and by somebody who may not
  if (core) for (const [id, tag, by] of [[201, 'AnswerInIdeas', 1], [202, 'GoOnWithATalk', MENCH], [203, 'MyOwnRule', 555]]) add(id, tag, by, tag + '\nWhenever.\n\nSo.\n@Skill\n@MENCH', [[MENTION, SKILL], [MENTION, MENCH]]);
  const users = new Map([[LOOPS, { handle: 'Loops', name: 'Loops', cover: 'far fa-arrows-rotate' }], [PAYROLL, { handle: 'Payroll', name: 'Payroll', cover: '' }], [1, { handle: 'Shervin', name: 'Shervin' }], [99, { handle: 'helper', name: 'Helper' }], [CONN, { handle: 'GuestyCanada', name: 'Guesty Canada' }], [SKILL, { handle: 'Skill', name: 'Skills', cover: 'far fa-book-sparkles', bio: 'A skill.' }]]);
  if (core) users.set(MENCH, { handle: 'MENCH', name: 'MENCH' });
  const q = async (sql, args) => {
    if (/FROM mench\.users WHERE id = \$1/.test(sql)) { const u = users.get(Number(args[0])); return u ? [{ id: args[0], ...u, about: u.bio || '' }] : []; }
    if (/FROM mench\.posts p\s+WHERE p\.body IS NOT NULL AND p\.id IN/.test(sql)) return [...posts.values()].filter(p => links.some(l => l.post_in === p.id && args[0].includes(l.user_in) && l.type === args[1] && (l.value === null || l.value === ''))).sort((a, b) => b.id - a.id);
    if (/SELECT l\.post_in, l\.type, l\.user_in, l\.value FROM mench\.links l/.test(sql)) return links.filter(l => args[0].includes(l.post_in));
    if (/SELECT user_out AS id FROM mench\.links WHERE user_in = \$2/.test(sql)) return args[1] !== 77 ? [] : args[0].filter(id => [1, 2, 3, 9].includes(id)).map(id => ({ id }));
    if (/FROM mench\.users WHERE id = ANY/.test(sql)) return args[0].filter(id => users.has(id)).map(id => ({ id, ...users.get(id) }));
    if (/l\.type = \$2 AND l\.post_in = ANY\(\$1::bigint\[\]\) AND l\.post_out = ANY/.test(sql)) return leads.filter(l => args[0].includes(l.post_in) && args[0].includes(l.post_out));
    if (/SELECT post_in, user_in, value FROM mench\.links WHERE post_in = ANY/.test(sql)) return links.filter(l => args[0].includes(l.post_in) && args[1].includes(l.user_in) && l.value !== null);
    throw new Error('a query the stand-in does not know: ' + sql.slice(0, 90));
  };
  return { q, posts };
}
function app({ loop = false, core = false, runs = true, me = ME, choices = { rows: LISTINGS.map(l => ({ ...l, t: 'Listing ' + l.id, parent: l.pid ? 'Listing 9' : '', multi: l.id === 9 || undefined })) } } = {}) {
  const { q } = ledger({ loop, core }), wrote = [];
  const pub = { Say, lookup: async () => new Map(), named: body => body, publish: async (pool, q2, o) => { wrote.push(o); return { hashtag: 'NewSkill', id: 900 }; } };
  require('../teams').stub([{ id: PROJECT, handle: 'Superhost', people: { 1: 'admin', 99: 'member' } }]);
  const teamsApp = { among: async ids => new Set(ids.filter(id => [PROJECT, OTHER, MENCH].includes(id))), mine: async m => [{ id: PROJECT, handle: 'Superhost', name: 'Superhost Management', cover: '', runs: runs && m.id === 1, runners: [1], members: [{ id: 1, role: 'admin' }, { id: 99, role: 'member' }], connections: [{ id: CONN, kin: [11], handle: 'GuestyCanada', name: 'Guesty Canada', app: 'Guesty' }] }
      , { id: 501, handle: 'Empty', name: 'Empty', cover: '', runs: true, runners: [1], members: [], connections: [] }] };
  const pms = { engine: { ids: async () => ({ kind: new Map([['Listings', 77]]), field: new Map([['PartNumber', PART], ['ReplyFolder', FOLDER], ['Language', LANG]]) }) } };
  const born = { idsOf: async () => ({ skill: SKILL, skills: OLD, loops: LOOPS, ...(core ? { mench: MENCH } : {}) }) };
  // what a limited post opens to: the people placed under the project (the stand-in's members), as the site's own rule would say
  const mayOpen = async (rows, m) => new Set(rows.filter(r => [1, 99].includes(m.id) && r.hashtag !== 'NoteToAnn').map(r => String(r.id)));
  const a = make({ q, pool: {}, pub, pms, teamsApp, portfolio: { genieChoices: async (m, conns) => conns.includes(CONN) ? choices : { rows: [] } }, born, mayOpen, LIMITS: [ONLY], admins: new Set(core ? [1] : []) });
  return { a, wrote };
}
const refused = async (p, re) => { try { await p; } catch (e) { assert.ok(e instanceof Say, 'a Say, not ' + e.message); assert.match(e.message, re); return; } assert.fail('it went through'); };

t('every post that references @Skill or @Skills on a line of its own is a skill; a later part of a saved reply is not one of its own', async () => {
  const { a } = app(), all = await a.all();
  assert.deepStrictEqual(all.map(s => s.hashtag), ['NoteToAnn', 'OtherProject', 'StrangerSkill', 'HelperIdea', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  const by = Object.fromEntries(all.map(s => [s.hashtag, s]));
  assert.deepStrictEqual(by.LateCheckoutRoom.listings, [1]);
  assert.deepStrictEqual(by.LateCheckout.projects, [PROJECT]);
  assert.deepStrictEqual(by.S3d19ce333b2a7e.limits, [CONN]);
  assert.ok(by.LateCheckout.limited && !by.StrangerSkill.limited);
});
t('what the site works by is listed whole: what an administrator wrote, and what the site wrote in its own name', async () => {
  const { a } = app({ core: true }), r = await a.page(ME, { project: 'MENCH' });
  assert.ok(r.core && r.project === 'MENCH');
  assert.deepStrictEqual(r.skills.map(s => [s.tag, s.by.handle]), [['GoOnWithATalk', 'MENCH'], ['AnswerInIdeas', 'Shervin']], 'and nobody else\'s');
});
t('the page of a project: its skills in force and what its own people wrote, never a stranger\'s or another project\'s', async () => {
  const { a } = app(), r = await a.page(ME, {});
  assert.strictEqual(r.project, 'Superhost'); assert.deepStrictEqual(r.projects, [{ handle: 'Superhost', name: 'Superhost Management', cover: '', runs: true }]);
  assert.deepStrictEqual(r.skills.map(s => s.tag), ['HelperIdea', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  const by = Object.fromEntries(r.skills.map(s => [s.tag, s]));
  assert.deepStrictEqual({ name: by.LateCheckout.name, when: by.LateCheckout.when, how: by.LateCheckout.how, every: by.LateCheckout.every }, { name: 'Late checkout', when: 'A guest asks to leave later.', how: 'Until 1 pm it is free.', every: true });
  assert.deepStrictEqual(by.LateCheckoutRoom.listings, ['Sa']); assert.strictEqual(by.LateCheckoutRoom.under, 'LateCheckout');
  assert.deepStrictEqual(by.S3d19ce333b2a7e.by, { connection: 'Guesty Canada', folder: 'Vancouver Rentals', language: 'en' });
  assert.strictEqual(by.S3d19ce333b2a7e.how, 'Unplug it for 30 seconds.');
  assert.strictEqual(by.HelperIdea.waits, true, 'a member who does not run the project: listed, not in force');
  assert.ok(!by.LateCheckout.waits && by.LateCheckout.mine);
  assert.deepStrictEqual(r.can, { add: true }); assert.strictEqual(r.kind.handle, 'Skill');
  assert.strictEqual(await a.count(ME), 3, 'the number in the menu: the ones in force');
});
t('what Genie answers by for a project: the skills in force, each read, with the properties it applies to', async () => {
  const { a } = app(), [p] = await a.projectsOf(ME), list = await a.forProject(p, LISTINGS);
  assert.deepStrictEqual(list.map(s => s.hashtag), ['S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  assert.deepStrictEqual(list.map(s => appliesTo(s.scope, 2)), [true, false, true]);
  assert.strictEqual(list[1].how, 'Never: a guest arrives every day.');
});
t('only a project whose connections bring in a property Genie is on for is offered; while the listings are read, it still is', async () => {
  const { a } = app();
  assert.deepStrictEqual((await a.projectsOf(ME)).map(p => p.handle), ['Superhost'], 'Empty has no connection');
  const none = app({ choices: { rows: [] } });
  assert.deepStrictEqual(await none.a.projectsOf(ME), []);
  assert.deepStrictEqual((await none.a.page(ME, {})).skills, []);
  const reading = app({ choices: null });
  assert.deepStrictEqual((await reading.a.projectsOf(ME)).map(p => p.handle), ['Superhost']);
  assert.strictEqual((await reading.a.page(ME, {})).loading, true);
});
t('a member who does not run the project reads its skills and adds none', async () => {
  const { a, wrote } = app({ me: HELPER }), r = await a.page(HELPER, {});
  assert.deepStrictEqual(r.can, { add: false });
  assert.deepStrictEqual(r.skills.map(s => s.tag), ['HelperIdea', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  await refused(a.add('site', HELPER, { project: 'Superhost', name: 'Parking', how: 'Park anywhere.' }), /only whoever runs Superhost Management adds one/);
  assert.strictEqual(wrote.length, 0);
});
t('a skill added here is one post as the member: its words, @Skill, the properties chosen, kept to the project', async () => {
  const { a, wrote } = app(), r = await a.add('site', ME, { project: '@superhost', name: '  Early   check-in ', when: 'A guest asks to arrive early', how: 'Check-in is at 4 pm.\r\nEarlier only when the cleaner is done.', listings: ['S0123456789abcd'.replace('0123456789abcd', 'a'), 'Sa'] });
  assert.deepStrictEqual(r, { ok: true, hashtag: 'NewSkill' });
  assert.strictEqual(wrote[0].text, 'Early check-in\nA guest asks to arrive early\n\nCheck-in is at 4 pm.\nEarlier only when the cleaner is done.\n@Skill\n;@Superhost');
  assert.deepStrictEqual(wrote[0].me, { id: 1, admin: false });
});
t('the properties of a skill are chosen among those Genie is on for in its project', async () => {
  const rows = [{ id: 1, pid: 0, h: 'S0123456789abcd', t: 'Suite' }], { a, wrote } = app({ choices: { rows } });
  await a.add('site', ME, { project: 'Superhost', name: 'Hot tub', how: 'It is heated from 8 am.', listings: ['S0123456789abcd'] });
  assert.match(wrote[0].text, /\n@Skill\n@S0123456789abcd\n;@Superhost$/);
  await refused(a.add('site', ME, { project: 'Superhost', name: 'Hot tub', how: 'It is heated.', listings: ['Sfedcba9876543210'.slice(0, 15)] }), /Choose the properties from the list/);
  const loading = app({ choices: null });
  await refused(loading.a.add('site', ME, { project: 'Superhost', name: 'Hot tub', how: 'It is heated.', listings: ['S0123456789abcd'] }), /still being read/);
});
t('what is refused: nobody signed in, a key, a project that is not theirs, no name, nothing to say, too long', async () => {
  const { a, wrote } = app(), ok = { project: 'Superhost', name: 'Pets', how: 'No pets.' };
  await refused(a.add('site', null, ok), /Sign in first/);
  await refused(a.add('site', { id: 1, viaKey: true }, ok), /Only a person signed in/);
  await refused(a.add('site', ME, { ...ok, project: 'Nowhere' }), /Choose a team of yours/);
  await refused(a.add('site', ME, { ...ok, name: ' a ' }), /Give the skill a name/);
  await refused(a.add('site', ME, { ...ok, how: '' }), /Write what Genie says or does/);
  await refused(a.add('site', ME, { ...ok, name: 'x'.repeat(MOST.name + 1) }), /The name is too long/);
  await refused(a.add('site', ME, { ...ok, how: 'x'.repeat(MOST.how + 1) }), /too long/);
  assert.strictEqual(wrote.length, 0);
  assert.deepStrictEqual(await a.page(null), { signin: true });
});

t('tags (Shervin, 18 December 2026): what a skill is about, never its kind, project, properties, limits or a connection\'s fields; a saved reply\'s folder too', async () => {
  assert.deepStrictEqual(make.tagsOf({ names: [LOOPS, PAYROLL, 1, PROJECT, 3], limits: [1], projects: [PROJECT], listings: [3] }), [LOOPS, PAYROLL]);
  assert.deepStrictEqual(make.tagsOf({ names: [FOLDER, LANG, 700], limits: [CONN] }, new Set([FOLDER, LANG])), [700]);
  assert.deepStrictEqual(make.tagsOf({ names: [LOOPS, 1], mentions: [LOOPS] }), [LOOPS], 'a member who saved or liked it is no tag');
  const { a } = app({ loop: true }), r = await a.page(ME, {}), by = Object.fromEntries(r.skills.map(s => [s.tag, s]));
  assert.deepStrictEqual(by.NextPayroll.tags, ['@Loops', '@Payroll']); assert.strictEqual(by.NextPayroll.loop, true);
  assert.ok(by.S3d19ce333b2a7e.tags.includes('f:Vancouver Rentals'), 'the folder the saved reply came in');
  assert.ok(!by.LateCheckout.tags.length && !by.LateCheckout.loop, 'a skill that names only its project and its kind has no tag');
  assert.deepStrictEqual(r.tags.map(x => [x.key, x.count]).filter(([k]) => ['@Loops', '@Payroll', 'f:Vancouver Rentals'].includes(k)), [['@Loops', 1], ['@Payroll', 1], ['f:Vancouver Rentals', 1]]);
  assert.strictEqual(r.tags.find(x => x.key === '@Loops').name, 'Loops'); assert.strictEqual(r.tags.find(x => x.key === 'f:Vancouver Rentals').folder, true);
  assert.strictEqual(r.loopTag, '@Loops');
});
t('a loop that is a skill is listed, and Genie never answers a guest by it', async () => {
  const { a } = app({ loop: true }), [p] = await a.projectsOf(ME), list = await a.forProject(p, LISTINGS);
  assert.ok(!list.some(s => s.hashtag === 'NextPayroll'), 'Genie leaves out a skill that references @Loops');
  assert.deepStrictEqual(list.map(s => s.hashtag), ['S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  assert.ok((await a.page(ME, {})).skills.some(s => s.tag === 'NextPayroll'), 'the Skills page lists it');
});
Promise.all(waiting).then(() => console.log('skills: ' + passed + ' passed'));
