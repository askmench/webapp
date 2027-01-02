// Who connects an AI model of their own (apps/3900164.aimodels.js). Run: node apps/3900164.aimodels.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('assert'), sitekey = require('../sitekey'), born = require('../born'), models = require('./3900164.aimodels');
const AT = { PMSConnections: 90, AIAPIKey: 91 }, KEY = { id: 'k1', key: Buffer.alloc(32, 7) };

/* A Mench where @ChatGPT can be connected, and where `has` says which members have a connection to it already. What is written and what the service was asked is kept */
async function world(has = []) {
  born.forget(); const wrote = [], asked = [], ring = { now: 'k1', keys: new Map([['k1', KEY.key]]) };
  const q = async (sql, args) => {
    if (/ AS born, c\.id/.test(sql)) return Object.entries(AT).filter(([h]) => args[0].includes('@' + h.toLowerCase())).map(([h, id]) => ({ born: h.toLowerCase(), id, live: true }));
    if (/l2\.entity_in AS app/.test(sql)) return has.filter(x => x.who === args[0]).map(x => ({ id: 700, handle: 'MyChatGPT', name: 'My ChatGPT', cover: '', app: 50, model: 'gpt-x', key: 'locked', keyed: 800 })); return [];
  };
  const app = { id: 50, handle: 'ChatGPT', name: 'ChatGPT', service: { who: 'OpenAI', models: async key => { asked.push(key); return { models: ['gpt-x'], first: 'gpt-x' }; } } };
  const m = models({ q, log: () => {}, home: 1, pool: { connect: async () => ({ query: async (sql, args) => { if (args) wrote.push(args); return { rows: [] }; }, release() {} }) }, keys: async () => ring, freeHandle: async () => 'Made', pub: { Say: require('../publish').Say, Refuse: require('../publish').Refuse }, versions: async () => [], apps: async () => [app], tries: () => true, last: new Map(), features: { offered: async () => [] }, defaultSays: async () => undefined });
  return { m, wrote, asked };
}
const typed = { app: 'ChatGPT', key: 'sk-0123456789abcdef', name: 'Work' };

test('one more AI model is connected by whoever was given that, and its key is tried for nobody else', async () => {
  const w = await world(); for (const me of [{ id: 1 }, { id: 1, powers: ['mayconnectapps'] }, { id: 1, powers: ['mayconnectaimodels'], viaKey: true }]) await assert.rejects(w.m.connect({ id: 1 }, me, typed), /Only members who were given that may do it/);
  assert.deepStrictEqual([w.asked, w.wrote], [[], []]); await assert.rejects(w.m.connect({ id: 1 }, null, typed), /Sign in first/);
  await w.m.connect({ id: 1 }, { id: 1, powers: ['mayconnectaimodels'] }, typed).catch(e => assert.ok(!/Only members/.test(e.message), e.message)); assert.deepStrictEqual(w.asked, [typed.key], 'the service is asked whether it takes the key');
});
test('the one somebody has already gets a new key from them, given that or not', async () => {
  const unlock = sitekey.unlock; sitekey.unlock = () => 'sk-before'; try {
    const w = await world([{ who: 1 }]); await w.m.connect({ id: 1 }, { id: 1 }, { ...typed, conn: 'MyChatGPT' }).catch(e => assert.ok(!/Only members/.test(e.message), e.message)); assert.deepStrictEqual(w.asked, [typed.key]);
  } finally { sitekey.unlock = unlock; }
});
