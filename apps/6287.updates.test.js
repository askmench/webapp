'use strict';
// App 6287 on mench.com: what each update of the site changed (apps/6287.updates.js), on a Mench of its own (MENCH_TEST_PG). What Mench is, in full: https://mench.com/about
const assert = require('assert'), fs = require('fs'), path = require('path'), ID = require('../ids'), pub = require('../publish'), born = require('../born'), named = require('../named'), { read, whose, ...rest } = require('./6287.updates');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; }, N = Number;

// what a commit says of itself, without the lines Git keeps, and each paragraph on one line
is(read('Tasks can ask\n\nA task asks a yes\nor a no.\n\n- A No takes the step\n  out of the way.\n- A Yes\n  leaves it.\n1. First\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/x\n'),
  { title: 'Tasks can ask', words: 'A task asks a yes or a no.\n\n- A No takes the step out of the way.\n- A Yes leaves it.\n1. First', by: 'Claude Opus 5.6' });
is([read('One line'), read('Fixed: a thing\n\nNote: this stays'), read('')], [{ title: 'One line', words: '', by: '' }, { title: 'Fixed: a thing', words: 'Note: this stays', by: '' }, { title: '', words: '', by: '' }]);
// whose files it changed: the one it changed most first, and nothing of a test, a guide or the tray
is(whose([{ filename: 'apps/7.js', changes: 3 }, { filename: 'read.js', changes: 9 }, { filename: 'apps/7.page.js', changes: 8 }, { filename: 'apps/9.test.js', changes: 90 }, { filename: 'apps/9.md', changes: 90 }, { filename: 'tray.js', changes: 90 }, { filename: 'gone.js', changes: 5 }, { filename: 'apps/8.css' }], new Map([['read.js', '11'], ['tray.js', '4341']])), [7, 11, 8]);
is([whose(undefined, new Map()), Object.keys(rest)], [[], ['LINE']]);

(async () => { if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG); console.log('the updates of the site: ' + n + ' tests passed'); })().catch(e => { console.error(e); process.exit(1); });
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const HOME = 12274, H = {}, E = async (h, id = null, mark = '', by = HOME) => (H[h] = N((await q('SELECT mench.append(12274, $3, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id, by]))[0].id)), under = (up, one, value = null, by = HOME) => q('SELECT mench.append(12274, $4, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3)', [H[up] || up, H[one] || one, value, by]);
    await E('Mention', ID.MENTION, '@'); await under(ID.MENTIONS, ID.MENTION); await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`);
    for (const h of ['SiteUpdates', 'ChangedByAnUpdate', 'Tasks', 'Goals', 'Ann', 'ClaudeOpus56', 'PMSRepositories', 'PMSTitle', 'Code']) await E(h); await E('AnnsGitHub', null, '', H.Ann); await E('BobsGitHub'); await under('PMSRepositories', 'Code'); await under('PMSTitle', 'Code', 'askmench/webapp', H.AnnsGitHub);
    pub.limitWith({ limits: [] }); await pub.types(q, true).catch(() => {}); await named.look(q);
    // the code as GitHub has it: the newest first, a page of a hundred at a time
    const all = [], asked = [], commit = (sha, message, files, parents = 1) => all.unshift({ sha: sha.padEnd(40, '0'), commit: { message, committer: { date: '2026-12-31T21:43:52Z' } }, parents: Array(parents).fill({}), files }), answers = path => { asked.push(path); const at = /^\/commits\/(\w+)$/.exec(path); if (at) return all.find(c => c.sha === at[1]);
      const from = all.findIndex(c => c.sha === /sha=(\w+)/.exec(path)[1]), page = N(/&page=(\d+)/.exec(path)[1]); return all.slice(from).slice((page - 1) * 100, page * 100).map(({ files, ...c }) => c); };
    const opened = [], client = async id => { opened.push(id); return { call: async (how, path) => answers(path.replace('/repos/askmench/webapp', '')) }; }, make = (more = {}) => require('./6287.updates')({ q, pool, pub, home: () => HOME, bosses: async () => [H.Ann], client, models: async ids => ids.filter(id => id === H.ClaudeOpus56).map(id => ({ id, handle: 'ClaudeOpus56' })), fetch: () => { throw new Error('nobody else is asked'); }, ...more });
    const by = 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>', file = (id, changes = 1) => ({ filename: 'apps/' + id + '.js', changes }); commit('a1', 'The first', []); commit('b2', 'Tasks can ask\n\nEach step has a @Yes and a #No.\n\n' + by, [file(H.Tasks, 2), file(H.Goals, 9), file(99999999)]); commit('c3', 'Merged', [file(H.Tasks)], 2); commit('d4', 'Goals count\n\nCo-Authored-By: Ann <ann@example.com>', [file(H.Goals)]);
    const look = make(), head = () => all[0].sha, intents = async () => (await q(`SELECT p.body, u.handle AS by FROM mench.active_intents p JOIN mench.active_entities u ON u.id = p.entity_creator WHERE p.id > $1 ORDER BY p.id`, [H.BobsGitHub])).map(r => [r.by, r.body.replace(/^#\w+\n/, '')]);
    is([await look.look(''), await look.look(head()), opened], ['', '3 updates written', [H.AnnsGitHub]], 'through the connection of whoever runs Mench, the oldest first, and one that only joins two is none');
    const made = '@' + H.SiteUpdates + ' 2026-12-31 21:43 ', line = id => '\n@' + id + ' @' + H.ChangedByAnUpdate;
    is(await intents(), [['Entities', 'The first\n\n' + made + 'a1000000'], ['ClaudeOpus56', 'Tasks can ask\n\nEach step has a @\u2060Yes and a #\u2060No.\n\n' + made + 'b2000000' + line(H.Goals) + line(H.Tasks)], ['Entities', 'Goals count\n\n' + made + 'd4000000' + line(H.Goals)]], 'as the AI model that wrote it, and nobody who is none; what it says references nothing');
    is([(await look.of(H.Goals)).map(u => [u.title, u.at]), (await look.of(H.Tasks)).map(u => u.title), await look.of(H.Ann)], [[['Goals count', '2026-12-31T21:43Z'], ['Tasks can ask', '2026-12-31T21:43Z']], ['Tasks can ask'], []]);
    asked.length = 0; is([await look.look(head()), await make().look(head()), asked], ['', '', []], 'nothing is asked while no newer one runs, by a server that has just started either');
    await pub.publish(pool, q, { site: { id: HOME }, me: { id: H.Ann, handle: 'Ann' }, text: 'Tasks are gone\n@SiteUpdates 2027-01-01 00:00 ffffffff\n@Tasks @ChangedByAnUpdate' }); is((await look.of(H.Tasks)).map(u => u.title), ['Tasks can ask'], 'nobody but the site says that something is an update');
    // many at once, over more than one page; and where GitHub stops answering, what is written stays and the rest comes later
    for (let i = 0; i < 230; i++) commit('e' + String(i).padStart(3, '0') + 'aaaa', 'Update ' + i, [file(H.Tasks)]); const lost = make({ client: async () => ({ call: async (how, path) => { if (/\/commits\/e005/.test(path)) throw new Error('GitHub answered 502'); return answers(path.replace('/repos/askmench/webapp', '')); } }) });
    await assert.rejects(lost.look(head()), /502/); is((await intents()).length, 9); is([await look.look(head()), await look.look(head()), await look.look(head())], ['200 updates written', '25 updates written', '']); is([(await intents()).length, (await intents()).slice(-1)[0][1].split('\n')[0], (await look.of(H.Tasks)).length], [234, 'Update 229', 30]);
    // without such a connection anybody may ask: the code is open
    commit('f5', 'The last', []); const heard = []; is(await make({ bosses: async () => [H.Goals], fetch: async url => { heard.push(url); return { ok: true, json: async () => answers(url.replace('https://api.github.com/repos/askmench/webapp', '')) }; } }).look(head()), '1 update written'); is(heard.map(u => u.slice(0, 50)), Array(2).fill('https://api.github.com/repos/askmench/webapp/commi'));
    // once: what was written in the name of the site is taken back and written anew, by whoever made it, and never again
    const stands = async () => (await q(`SELECT p.id, u.handle AS by FROM mench.active_intents p JOIN mench.active_entities u ON u.id = p.entity_creator WHERE p.body LIKE $1 ORDER BY p.id`, ['%@' + H.SiteUpdates + ' 2026-12-31%'])).map(r => [N(r.id), r.by]), before = await stands(), [ofSite] = before.filter(r => r[1] === 'Entities').slice(-1), redo = make();
    is([await redo.anew(ofSite[0]) > 200, (await stands()).map(r => r[1])], [true, ['ClaudeOpus56']]); await redo.look(head()); is([await redo.anew(ofSite[0]), (await stands()).length > 0], [0, true]);
    is((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
