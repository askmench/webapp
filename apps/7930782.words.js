// App 7930782 on mench.com: Payout Monitor (born @Reconciliation). What the words of a bank mean: who paid a deposit, and which column of a spreadsheet is which. What Mench is, in full: https://mench.com/about
'use strict';
/* A bank says who paid in words of its own ("AIRBNB PAYMENTS 4977"), and a spreadsheet names its columns. What they mean is said by one skill on Mench, #KnowWhatABankStatementSays: whoever adds a
   word there teaches every account connected to Mench (theirwords.js). What brings in transactions reads them here: Google Drive (apps/20144.js), Plaid (apps/7930792.js), a file somebody drops in (apps/7930782.file.js) and the app itself. */
const words = require('../theirwords').of('KnowWhatABankStatementSays', { means: { tab: 'the tab of the transactions' }, which: { payer: 'paid by', column: 'the column of' } });
const { keyBorn } = require('./3900164.pmsmodel'), crypto = require('crypto');
const kept = { of: null, at: new Map() };
/** who these words say paid: the entity of a channel or of a service ({ id, name, born }), null where they name none. What was read once is kept until the skill changes */
function payer(...texts) {
  const now = words.all('payer'); if (kept.of !== now) { kept.of = now; kept.at = new Map(); } else if (kept.at.size > 50000) kept.at.clear();
  const key = texts.join('\n'); if (!kept.at.has(key)) kept.at.set(key, texts.map(t => t && words.which('payer', t)).find(Boolean) || null); return kept.at.get(key);
}
/** whom a statement may say paid, as Mench calls each @returns {string[]} */
const payers = () => [...new Set(words.all('payer').map(l => l.name))];
/** the field a column of this name holds, by the key the model calls it ('TransactionDate'), '' where it is none of ours */
const column = head => { const e = String(head ?? '').trim() && words.which('column', head); return (e && keyBorn(e.born)) || ''; };
/** which column of a table holds what, by the names in a row of it: Map(field → the place of its column). Of several names of one field the one counts that its line says first: what came to somebody net goes before the whole amount @param {any[]} heads @returns {Map<string, number>} */
function columns(heads) {
  const out = new Map(); for (const [i, h] of (heads || []).entries()) { const k = column(h); if (!k) continue; const p = words.place('column', words.which('column', h).id, h), had = out.get(k); if (!had || (p >= 0 && p < had.p)) out.set(k, { i, p: p < 0 ? Infinity : p }); }
  return new Map([...out].map(([k, x]) => [k, x.i]));
}
const isTab = name => words.means('tab', name);

/* Of what came into several accounts, only what came into those a channel or Stripe pays into is brought in: somebody's own savings are none of a home's money. Each of `rows` { acct, text, details } */
function ofTheHomes(rows) { const paid = new Set(rows.filter(r => payer(r.text, r.details, r.category)).map(r => r.acct)); return rows.filter(r => paid.has(r.acct)); }
/** What a transaction is known by where its bank gives it no ID: a print of what it says, and which of its likes it is. Rows that say the same are one as good as the other, so their order means nothing */
function named(rows) {
  const seen = new Map(), print = r => crypto.createHash('sha256').update([r.day, r.cents, r.text, r.details, r.acct].join('\n')).digest('hex').slice(0, 24);
  return rows.map(r => { const own = r.tid && !seen.has(r.tid) ? r.tid : print(r), k = seen.get(own) || 0; seen.set(own, k + 1); return { ...r, id: k ? own + '-' + k : own }; });
}
/** a transaction as the import writes it (apps/3900164.pmsmodel.js) */
const shape = r => ({ id: r.id, fields: { TransactionDate: r.day, TransactionAmount: (r.cents / 100).toFixed(2), Currency: r.cur || undefined, TransactionText: r.text || undefined, TransactionDetails: r.details && r.details !== r.text ? r.details : undefined, TransactionAccount: r.acct || undefined,
  TransactionCategory: r.category || undefined, TransactionTags: r.tags || undefined, TransactionReservation: r.code || undefined, TransactionProperty: r.place || undefined, TransactionPayer: r.by || undefined, TransactionID: r.tid || undefined } });
module.exports = { payer, payers, column, columns, isTab, ofTheHomes, named, shape, said: () => require('../skills').at('KnowWhatABankStatementSays') };
