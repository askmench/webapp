// @ts-check
// Older words: what the ledger kept in a value while an entity was called a user and an intent a post, read in the words of today.
// Nothing on the ledger is changed, so what was written then says it as it did. What Mench is, in full: https://mench.com/about
'use strict';
const NOW = /** @type {Record<string, string>} */ ({ user: 'entity', users: 'entities', post: 'intent', posts: 'intents' });
/** what was kept as JSON, its keys in the words of today, at any depth @param {any} x @returns {any} */
const read = x => Array.isArray(x) ? x.map(read) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [Object.hasOwn(NOW, k) ? NOW[k] : k, read(v)])) : x;
/** the marks something is found by on a list: as it is written today, and as it was before @param {string} kind @param {number | string} id */
const marks = (kind, id) => [kind, ...Object.keys(NOW).filter(k => NOW[k] === kind)].map(k => k + ':' + Number(id));
module.exports = { read, marks };
