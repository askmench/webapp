// apps/31912.js: which of its profiles somebody opens and changes in the Entity Editor. Whoever an entity belongs to, all of them. Whoever may say what it is called, and has no more of it, the one that goes with that: somebody who was given the settings
// of a space changes neither what its AI models go by nor its website.
// Run: node apps/31912.part.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
class Say extends Error {} class Refuse extends Say {}
const asked = [], profiles = { Ask: class extends Error {}, shown: x => x, of: async (q, me, u, site, only) => { asked.push(['reads', only]); return { profiles: [] }; }, save: async (run, site, me, u, body, only) => { asked.push(['writes', only]); return 1; } };
const CREW = { id: 500, version: 500, handle: 'Crew', name: 'Crew', cover: '', bio: '', creator: 9 }, q = async sql => (/FROM mench\.active_entities/.test(sql) ? [CREW] : []);
const manage = require('./31912')({ q, pool: { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release() {} }) }, pub: { Say, Refuse, types: async () => ({ kinds: [] }) }, under: async () => [], legend: async () => ({}), freeHandle: async (_, n) => n,
  owns: async me => me.id === 1, names: async me => (me.id === 2 ? 899 : me.id === 3 ? -1 : 0), profiles });
(async () => {
  const opens = async id => { const r = await manage.entityEditor({ id, powers: [] }, 'Crew', '', { id: 1 }).catch(e => e); return r instanceof Refuse ? 'refused' : asked.splice(0).pop()[1]; }, saves = async id => { asked.splice(0); await manage.saveEntity({ id: 1 }, { id, powers: [] }, 500, { handle: 'Crew', name: 'Crew', cover: '', bio: '', profile: { fields: {} } }).catch(e => { if (!(e instanceof Refuse)) throw e; }); return (asked.splice(0).find(x => x[0] === 'writes') || ['', 'refused'])[1]; };
  assert.deepStrictEqual([await opens(1), await opens(2), await opens(3), await opens(4), await opens(500)], [0, 899, -1, 'refused', 0], 'whoever it belongs to and the entity itself: all (0); whoever was given its settings: that one; where nothing says which, none (-1)');
  assert.deepStrictEqual([await saves(1), await saves(2), await saves(3), await saves(4)], [0, 899, -1, 'refused'], 'and no more is written than is shown');
  console.log('31912.part.test.js: 9 checks of which profile is whose');
})().catch(e => { console.error(e); process.exitCode = 1; });
