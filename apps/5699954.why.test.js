// Why a member declined what an AI model proposed, and the rule that is made of it (apps/5699954.why.js). Run: node apps/5699954.why.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG the rule is written on a real Mench, and held for what is asked. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), W = require('./5699954.why'), ID = require('../ids');
let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

is(W.ruleText({ words: ' Never on a Sunday\nNobody is there. ', said: 'Said when this was declined: Order towels', rules: 'Rules', of: 'Robo', who: 'Ann' }), 'Never on a Sunday\nNobody is there.\n\nSaid when this was declined: Order towels\n\n@Rules\n@Robo\n;@Ann');
is(W.ruleText({ words: 'Never on a Sunday', said: 'Said when this was declined: Order towels', rules: 'Rules', who: 'Ann' }), 'Never on a Sunday\n\nSaid when this was declined: Order towels\n\n@Rules\n;@Ann', 'for every AI model it names none');

(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('why something was declined: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write it on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });

// Ann runs the projects Homes and Boats, and Bo is in Homes. The AI model Robo, in its version Robo9, proposes something to Ann, and the agent Scout does
async function whole(url) {
  const { Pool } = require('pg'), app = require('./6287.layer'), pool = app.track(new Pool({ connectionString: url, max: 4 })), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, spaces = require('../spaces'), born = require('../born'), named = require('../named'), pub = require('../publish'), mench = require('../interactions'), keeping = require('./5699954.kept');
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), cut = src.slice(src.indexOf('const limits = require('), src.indexOf('// Who may see a file.'));      // the reading rule as server.js has it
  const { READABLE, LIMITS } = new Function('require', 'ID', 'NAMED', 'ALL_OF', cut + '\nreturn { READABLE, LIMITS };')(name => name.endsWith('/spaces') ? spaces : require('.' + name), ID, ID.INCLUDES_ANY, ID.INCLUDES_ALL);
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '', by = 12274) => (H[h] = N((await q('SELECT mench.append(12274, $3, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + h, id, by]))[0].id)), under = (up, one, value = null, by = 12274) => q('SELECT mench.append(12274, $4, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3)', [H[up] || up, H[one] || one, value, by]);
    for (const [h, id, kind, mark] of [['Mention', ID.MENTION, ID.MENTIONS, '@'], ['IncludesAny', ID.INCLUDES_ANY, ID.MENTIONS, ';@'], ['IncludesAll', ID.INCLUDES_ALL, ID.MENTIONS, ':@'], ['LeadsTo', ID.NEXT, ID.IDEAS, '#']]) { await E(h, id, mark); await under(kind, id); }
    await q(`SELECT setval(pg_get_serial_sequence('mench.interactions', 'id'), (SELECT max(id) FROM mench.interactions))`); const S = ['Workspaces', 'Workspace', 'PMSCompanyOf', 'PMSConnections', 'SubTeam', 'ClosedTeams', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'OnlyItsPeople', 'WhoRunsReadsMessages'];
    for (const h of [...S, 'Domains', 'ActiveUsers', ...Object.values(keeping.LISTS), 'ActionApproved', 'ActionDeclined', 'ActionCarriedOut', 'ActionNotTaken', 'PartIsNew', 'PartIsDeleted', 'PartIsChanged', 'PartIsGiven', 'RulesThatAreSkills', 'Robo', 'Robo9', 'Scout', 'Ann', 'Bo']) await E(h);
    for (const p of ['Homes', 'Boats']) { await E(p, null, '', H.Ann); await under('Workspaces', p); await under(p, 'Ann', 'admin', H.Ann); } await under('Homes', 'Bo', 'member', H.Ann); for (const h of ['Ann', 'Bo']) await under('ActiveUsers', h); born.forget(); await named.look(q);
    pub.limitWith({ limits: LIMITS, reads: READABLE }); let beat = 0; spaces.use({ q, idsOf: async () => Object.fromEntries(S.map(h => [h.toLowerCase(), H[h]])), admins: new Set(), members: async () => [H.ActiveUsers], domains: H.Domains, pulse: async () => String(++beat) });
    const site = { id: 12274 }, me = h => ({ id: H[h], handle: h, name: h }), says = (by, text) => pub.publish(pool, q, { site, me: me(by), text, language: 'en', closed: true }), bodyOf = async id => (await mench.intents(q, { id }, 'p.body'))[0].body, no = p => p.then(() => 'done', e => (e instanceof pub.Say || e instanceof pub.Refuse ? 'refused' : e.message));
    // the answers, and what each proposed. Who declined it asks for it as they would (apps/5699954.js, no)
    const K = keeping({ q, pool }), asks = await says('Ann', 'Towels for @Boats, @Robo\n;@Ann'), answer = async by => N((await says(by, 'I proposed it\n+#' + asks.hashtag + '\n;@Ann')).id), a = await answer('Robo9'), b = await answer('Scout');
    for (const [id, by] of [[a, 'Robo9'], [b, 'Scout']]) { await K.keep(12274, H[by], { answer: id, conn: H.Ann, n: 1, says: 'Order 12 towels from @Bo', with: { space: 'Homes' } }); await K.stand(12274, H.Ann, (await K.of([id]))[0], 'declined'); }
    const acts = { no: async (who, { intent }) => { const [p] = await K.of([intent]); if (!p || who.handle !== 'Ann') throw new pub.Say('not there'); return { ...p, with: require('../facts').given(p.with), because: (words, rule, run) => K.stand(12274, who.id, p, 'declined', words, { rule, run }) }; } }, powers = { Ann: true };
    const w = W({ q, pool, pub, Say: pub.Say, acts, sets: async () => [{ app: { id: H.Robo, handle: 'Robo', name: 'Robo' }, ids: [H.Robo, H.Robo9] }, { app: { id: H.Scout, handle: 'Scout', name: 'The Scout' }, ids: [H.Scout], agent: true }], spokenBy: async ids => new Map(ids.includes(b) ? [[b, { id: H.Scout, handle: 'Scout', name: 'The Scout' }]] : []), may: who => !!powers[who.handle], opens: READABLE });

    // whom it may hold for: every AI model she asks, who proposed it, by its name and not by its version's, then the projects Ann runs, those it is about first
    const f = await w.form(me('Ann'), { intent: a, n: 1 }); is([f.says, f.words, f.for.map(x => x.handle).sort(), f.for[0].every, f.for[1], f.most], ['Order 12 towels from @Bo', '', ['*', 'Boats', 'Homes', 'Robo'], true, { handle: 'Robo', name: 'Robo' }, 600]); is((await w.form(me('Ann'), { intent: b, n: 1 })).for[1], { handle: 'Scout', name: 'The Scout' });
    is([await no(w.form(me('Bo'), { intent: a, n: 1 })), await no(w.keep(site, me('Ann'), { intent: a, n: 1, words: ' ' })), await no(w.keep(site, me('Ann'), { intent: a, n: 1, words: 'x'.repeat(601) })), await no(w.keep(site, me('Ann'), { intent: a, n: 1, words: 'x', for: 'Scout' })), await no(w.keep(site, me('Ann'), { intent: a, n: 1, words: 'x', for: 'Bo' }))], Array(5).fill('refused'));
    // for the AI model: a rule Ann alone reads, tied to what she declined. A second reason changes it, and makes no other
    const one = await w.keep(site, me('Ann'), { intent: a, n: 1, words: 'Ask @Bo first, never #4B', for: 'robo' }), rule = async id => (await K.of([id]))[0]; is([one.for, (await rule(a)).said, one.said], ['Robo', 'Ask @Bo first, never #4B', 'Ask @Bo first, never #4B']);
    const first = (await rule(a)).rule; is(await bodyOf(first), 'Ask @' + H.Bo + ' first, never #\u200b4B\n\nSaid when this was declined: Order 12 towels from @\u200bBo\n\n@' + H.RulesThatAreSkills + '\n@' + H.Robo + '\n;@' + H.Ann); is((await mench.intents(q, { named: '4B' }, '1')).length, 0);
    const two = await w.keep(site, me('Ann'), { intent: a, n: 1, words: 'Ask Bo first', for: 'Robo' }); is([two.rule, (await rule(a)).rule, (await rule(a)).said, (await bodyOf(first)).split('\n')[0]], [one.rule, first, 'Ask Bo first', 'Ask Bo first']);
    // for a project: everybody there reads it. With nobody chosen it is a word on what was declined, and no rule
    const all = await w.keep(site, me('Ann'), { intent: b, n: 1, words: 'Never on a Sunday', for: 'Homes' }), its = (await rule(b)).rule; is([all.for, (await bodyOf(its)).split('\n').slice(-3)], ['Homes', ['@' + H.RulesThatAreSkills, '@' + H.Homes, ';@' + H.Homes]]); is((await mench.intents(q, { id: its, if: READABLE(me('Bo')) }, '1')).length, 1);
    const c = await answer('Robo9'); await K.keep(12274, H.Robo9, { answer: c, conn: H.Ann, n: 1, says: 'Order soap' }); await K.stand(12274, H.Ann, await rule(c), 'declined'); is(await w.keep(site, me('Ann'), { intent: c, n: 1, words: 'Not now' }), { ok: true, said: 'Not now', rule: undefined, for: undefined }); is([(await rule(c)).said, (await rule(c)).rule], ['Not now', 0]);
    powers.Ann = false; is((await w.form(me('Ann'), { intent: c, n: 1 })).for.map(x => x.handle).sort(), ['Boats', 'Homes'], 'who may write no rule for an AI model still says what holds in a project they run'); powers.Ann = true;

    // and it holds: Ann's own for what she asks Robo, whatever it is about, and for nobody else and no other model. Homes' for whoever asks there
    const rules = require('./10430366')({ q, pub, born, tells: async (them, ids) => new Set(ids) }), told = async (who, of) => (await rules.of({ me: me(who), of })).map(r => r.says); is([await rules.any(H.Robo), await rules.any(H.Scout)], [true, false]);
    is([await told('Ann', [H.Ann, H.Robo]), await told('Ann', [H.Ann, H.Scout]), await told('Bo', [H.Bo, H.Robo]), await told('Bo', [H.Bo, H.Homes])], [['Ask Bo first: Said when this was declined: Order 12 towels from @Bo'], [], [], ['Never on a Sunday: Said when this was declined: Order 12 towels from @Bo']]);
    // for every AI model she asks: the same rule, which names none any more, goes with whatever Ann asks of any, and with nobody else's question
    const every = await w.keep(site, me('Ann'), { intent: a, n: 1, words: 'Ask Bo first', for: '*' }); is([every.for, (await rule(a)).rule, (await bodyOf(first)).split('\n').slice(-2)], ['Every AI model you ask', first, ['@' + H.RulesThatAreSkills, ';@' + H.Ann]]);
    is([(await told('Ann', [H.Ann, H.Robo])).length, (await told('Ann', [H.Ann, H.Scout])).length, (await told('Bo', [H.Bo, H.Robo])).length], [1, 1, 0]);
    is((await q('SELECT * FROM mench.compare()')).filter(x => N(x.held) !== N(x.same)), []);
  } finally { pub.limitWith(null); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
