/* On a local Mench: writes every intent of the law and reads it as the app does */
const { Pool } = require('/home/claude/webapp/node_modules/pg'), fs = require('fs'), path = require('path'), W = '/home/claude/webapp/'
const pool = new Pool({ connectionString: 'postgres://postgres@127.0.0.1:5433/lawtest' }), q = async (s, a) => (await pool.query(s, a)).rows
require(W + 'numbers').use({ now: new Map(Object.entries(require(W + 'numbers.test.json')).map(([h, n]) => [h.toLowerCase(), n])) }); const mench = require(W + 'interactions'), ID = require(W + 'ids'), born = require(W + 'born'), pub = require(W + 'publish'), out = require('../out/law.json')
module.exports = async (fresh = true) => {
  const site = { id: ID.ENTITY, handle: 'Entity' }, me = { id: ID.INTENT, admin: true, handle: 'Intent' }
  if (fresh) {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(W, 'db', f), 'utf8')); born.forget()
    const E = (h, id, mark) => q(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + h + '\n' + mark + '\n' + h, id]), type = async (h, id, kind, mark) => { await E(h, id, mark); await q(`SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2)`, [kind, id]) }
    await type('Mention', ID.MENTION, 13550, '@'); await type('LeadsTo', ID.NEXT, 4486, '#'); await type('Reply', ID.REPLY, 4486, '+#')
    await q(`SELECT setval(coalesce(pg_get_serial_sequence('mench.interactions', 'id'), 'mench.interactions_id_seq'), 100000)`).catch(async e => { const [r] = await q(`SELECT schemaname || '.' || sequencename AS s FROM pg_sequences WHERE schemaname = 'mench' LIMIT 1`); await q('SELECT setval($1, 100000)', [r.s]) })
    const entity = (handle, name) => mench.write(q, site.id, me.id, ID.ENTITY, { value: mench.entityOf({ handle, name: name || handle }) }), have = new Set((await q('SELECT lower(handle) AS h FROM mench.entities')).map(r => r.h)), put = async (h, n) => { if (have.has(h.toLowerCase())) return 0; have.add(h.toLowerCase()); return entity(h, n) }
    const auth = await put('LawAuthorities'); for (const h of ['GenieLaw', 'GenieAI', 'Skill', 'AppPage', 'AppLaw', 'LawCitation', 'LawValue', 'LawPage', 'LawChecked', 'OnlyMe', 'GenieLawAnswers']) await put(h)
    const { PLACES } = require('./places.js'); for (const a of out.apps) { await put(a.h, a.name); await put(a.place, PLACES.get(a.code).name.replace(/^the /, '')) } for (const c of out.cities) await put(c.key + 'City', c.name)
    for (const a of out.auth) { const id = await put(a.h, a.name); if (id) await mench.write(q, site.id, me.id, ID.INCLUDE, { entity_in: auth, entity_out: id }) }
    born.forget(); const t0 = Date.now(), many = require(W + 'apps/9347229.many')({ q, pool, pub, born }); let left = []
    const list = out.intents.map(i => ({ h: i.h, text: i.text.replace(/@CITY:[A-Z-]+\/([A-Za-z]+)/g, '@$1City').replace(/@Skills\b/g, '@Skill') })); for (let i = 0; i < list.length; i += 100) { const r = await many(site, me, { intents: list.slice(i, i + 100) }); left.push(...r.left) }
    console.log('written in', Date.now() - t0, 'ms; left', left.length, JSON.stringify(left.slice(0, 5)))
  }
  const law = require(W + 'apps/9347229')({ q, born, pub, byWhom: async () => [site.id], ai: { featureBy: async () => null, feature: async () => null }, log: console.log })
  return { law, pool, q, site, me, pub, born }
}
if (require.main === module) (async () => {
  const x = await module.exports(process.argv[2] !== 'keep'); try {
    const t = Date.now(), h = await x.law.now(); console.log('read in', Date.now() - t, 'ms', h.rules.length, 'rules', h.places.size, 'places', h.questions.length, 'questions', h.subjects.length, 'subjects')
    const bc = x.law.placeOf(h, 'BritishColumbia'), p = await x.law.page(null, bc.p.id); console.log(p.place, 'rules', p.rules.length, 'laws', p.laws.length, 'cities', p.cities.map(c => c.name + ' ' + c.rules.length), 'above', p.above.map(a => a.name + ' ' + a.rules.length), 'bytes', JSON.stringify(p).length); console.log(p.rules[0])
    const root = await x.law.page(null, 0); console.log(root.lands.map(l => l.name + ' ' + l.n + ' ' + l.below.length), root.total, JSON.stringify(root).length)
    console.log(JSON.stringify(await x.law.get(null, null, k => ({ question: 'MustItBeTheHomeAHostLivesIn' })[k])).slice(0, 700)); const b = await x.law.get(null, null, k => ({ one: 'BritishColumbia', two: 'California' })[k]); console.log(b.lines.length, 'lines', b.lines.filter(l => l.same).length, 'the same', JSON.stringify(b.lines[0]).slice(0, 400))
    for (const [w, pl] of [['Do I have to live in the home?', 'Vancouver'], ['can I charge a fee for a service dog in Texas', ''], ['how many nights a year can I rent my whole home in Toronto', ''], ['may I record phone calls', 'California']]) { const r = await x.law.ask(x.site, x.me, { words: w, place: pl }); console.log(w, '→', r.rules.slice(0, 4).map(y => y.at + ': ' + y.t)) }
    console.log(await x.law.toldFor({ city: 'Vancouver', state: 'British Columbia', country: 'Canada' }))
  } finally { await x.pool.end() }
})().catch(e => { console.error(e); process.exit(1) })
