/* An icon in the sharp style is worn in its usual one (apps/3898679.sharp.js). */
'use strict';
const assert = require('assert');
const { wear, usual } = require('./3898679.sharp');
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } };
(async () => {
  await test('only the word sharp goes, and what else an icon says stays', () => {
    assert.deepStrictEqual(['far fa-user fa-sharp', 'fas fa-square fa-sharp appender_4486', 'far fa-split rotate90', 'fas  fa-sharp fa-hashtag', 'fa-lock fa-sharp', 'far fa-spin-slow fa-gear fa-sharp', 'far fa-sharpener'].map(usual), ['far fa-user', 'fas fa-square appender_4486', 'far fa-split rotate90', 'fas fa-hashtag', 'fa-lock', 'far fa-spin-slow fa-gear', 'far fa-sharpener']);
  });
  await test('each is written in one change, in place of what it was, with its name and its words', async () => {
    const wrote = [], q = async sql => { assert.ok(/fa-sharp/.test(sql)); return [{ id: '7', version: '70', handle: 'Start', cover: 'fas fa-play fa-sharp', name: 'Start', bio: 'Where it begins.\nAnd goes on.' }]; };
    const pool = { connect: async () => ({ query: async (sql, args) => { if (/jsonb_to_recordset/.test(sql)) { wrote.push(...JSON.parse(args[2])); return { rows: [{ ids: [71] }] }; } return { rows: [] }; }, release() {} }) };
    assert.strictEqual(await wear({ q, pool, site: 2738, by: 1 }), 1); assert.strictEqual(wrote.length, 1); assert.strictEqual(wrote[0].value, '@Start\nfas fa-play\nStart\nWhere it begins.\nAnd goes on.'); assert.strictEqual(wrote[0].replaces, 70); assert.strictEqual(wrote[0].entity_in, 7);
    assert.strictEqual(await wear({ q: async () => { throw new Error('asked'); }, pool, site: 2738, by: 0 }), 0);
  });
  console.log('usual icons: ' + n + ' tests passed');
})();
