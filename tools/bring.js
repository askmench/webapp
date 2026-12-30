/* Brings Genie Law to a Mench, through the doors of its own site, signed in as whoever runs it. The same in a browser on that site and in Node.
     BRING({ post, law, cities, say })    post(path, body) → what the site answers; law: out/law.json; cities: 'CITY:US/Key' → the handle of the city there
   Everything in it can be sent again: what is there already is left as it is */
(root => {
  const about = a => (a.code === 'US' ? 'Federal law on short-term rentals in the USA, and the law of each state beside it' : a.code === 'CA' ? 'Federal law on short-term rentals in Canada, and the law of each province and territory beside it' : 'The law of short-term rentals in ' + a.of + ': its own rules, the rules of its largest cities and the federal ones, each with the section it stands on and who enforces it') + '. Ask it a question, or look a rule up. Information, not legal advice.'
  async function BRING({ post, law, cities = {}, covers = {}, say = console.log, only = '', from = 0 }) {
    const parts = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n)), out = { left: [] }
    if (!only || only === 'apps') { const r = await post('entities/many', { entities: law.apps.map((a, i) => ({ key: a.h, handles: [a.h], own: true, name: a.name, cover: covers[a.code] || 'far fa-scale-balanced', about: about(a), links: [['@apps'], ['@InputsNothing'], ['@AppsOfLaw', '', '', i + 2]] })) }); say('apps', JSON.stringify({ ...r, entities: (r.entities || []).length })); if (!r.ok) return r; out.left.push(...r.left) }
    if (!only || only === 'who') for (const p of parts(law.auth, 300)) { const r = await post('entities/many', { entities: p.map(a => ({ key: a.h, handles: [a.h], own: true, name: a.name, cover: a.cover || 'far fa-building-columns', about: a.about || '', links: [['@LawAuthorities']] })) }); say('who', JSON.stringify({ ...r, entities: (r.entities || []).length })); if (!r.ok) return r; out.left.push(...r.left) }
    if (!only || only === 'law') { const list = law.intents.map(i => ({ h: i.h, text: i.text.replace(/@(CITY:[A-Z-]+\/[A-Za-z]+)/g, (m, c) => (cities[c] ? '@' + cities[c] : m)) })).slice(from); let n = from; const sum = { made: 0, changed: 0, there: 0 }
      for (const p of parts(list, 100)) { const r = await post('law/many', { intents: p }); if (!r.ok) { say('stopped at', n, JSON.stringify(r)); return { ...out, at: n, ...r } } for (const k in sum) sum[k] += r[k]; out.left.push(...r.left); n += p.length; say(n, 'of', law.intents.length, JSON.stringify(sum), 'left', r.left.length) } Object.assign(out, sum) }
    return { ok: true, ...out }
  }
  root.BRING = BRING; if (typeof module === 'object' && module) module.exports = BRING
})(typeof window === 'object' ? window : globalThis)
