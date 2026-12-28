// Tests for apps/7930792.js, Plaid. Run: node apps/7930792.test.js
// Plaid is stood in for by a function that answers as its API does, and time by a clock that only moves when the code under test sleeps. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), plaid = require('./7930792'), { PmsError } = require('./43017');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const CREDS = { clientId: 'a'.repeat(24), secret: 'b'.repeat(30) }, T = (id, date, amount, name, more = {}) => ({ transaction_id: id, account_id: 'a1', date, amount, iso_currency_code: 'USD', name, pending: false, ...more });
function at(answers) { let now = 1700000000000; const asked = [], fetch = async (url, o) => { const u = new URL(url), body = JSON.parse(o.body), n = asked.push({ host: u.host, path: u.pathname, body }), got = answers(u.pathname, body, n, u.host); return { ok: !got.error_code, status: got.error_code ? got.status || 400 : 200, json: async () => got }; }; return { a: plaid({ fetch, now: () => now, sleep: async ms => { now += ms; } }), asked, slept: () => now - 1700000000000 }; }
const all = async (a, client, since) => { const out = []; for await (const l of a.kinds[0].pull(client, { since })) out.push(...l); return out; };
(async () => {
  const BACK = 'https://mench.com/api/pms/oauth';
  await test('a page of Plaid is made for each sign-in, and what came of it is asked for by its token', async () => {
    const p = at((path, body) => path === '/link/token/create' ? { link_token: 'link-production-1', hosted_link_url: 'https://plaid.test/p' } : path === '/link/token/get' ? { link_sessions: [{ finished_at: 'x', results: { item_add_results: [{ public_token: 'public-production-1' }] } }] } : { access_token: 'access-production-1', item_id: 'i' });
    const begun = await p.a.signin.begin(CREDS, { days: 365, member: 7, redirect: BACK }), to = await begun.url('st.8'); assert.deepStrictEqual([to, begun.waits], [{ url: 'https://plaid.test/p', waits: { link: 'link-production-1', had: '' } }, undefined]); const b = p.asked[1].body;
    assert.deepStrictEqual([b.products, b.transactions, b.country_codes, b.hosted_link.completion_redirect_uri, b.access_token], [['transactions'], { days_requested: 365 }, ['US', 'CA'], BACK + '?code=plaid&state=st.8', undefined]);
    const x = await p.a.signin.exchange(CREDS, 'plaid', '', { waits: to.waits }); assert.deepStrictEqual([x.token, p.asked[2].body.link_token], ['access-production-1', 'link-production-1']); assert.strictEqual(p.a.looksRight(CREDS), ''); assert.ok(p.a.looksRight({ clientId: 'x', secret: 'y' }));
  });
  await test('an account that may open the banks of one country alone is asked for that one, and a pair Plaid does not take is said before anything is kept', async () => {
    const p = at((path, body) => (body.country_codes.length > 1 ? { error_code: 'INVALID_FIELD' } : { link_token: 'link-production-1', hosted_link_url: 'u' })); await p.a.signin.begin(CREDS, { redirect: BACK }); assert.deepStrictEqual(p.asked.map(x => x.body.country_codes), [['US', 'CA'], ['CA']]);
    const bad = at(() => ({ error_code: 'INVALID_API_KEYS' })); await assert.rejects(bad.a.signin.begin(CREDS, { redirect: BACK }), e => e instanceof PmsError && /did not accept/.test(e.message)); assert.deepStrictEqual(bad.asked.map(x => x.host), ['production.plaid.com', 'sandbox.plaid.com']);
  });
  await test('a sign-in made again keeps the accounts it had, and one nobody finished gives nothing', async () => {
    const p = at(path => (path === '/link/token/create' ? { link_token: 'link-sandbox-1', hosted_link_url: 'u' } : { link_sessions: [{ finished_at: 'x' }] })), { waits } = await (await p.a.signin.begin(CREDS, { had: { t: 'access-sandbox-9' }, redirect: BACK })).url('s'); assert.deepStrictEqual([p.asked[0].host, p.asked[0].body.access_token, p.asked[0].body.products], ['sandbox.plaid.com', 'access-sandbox-9', undefined]);
    assert.strictEqual((await p.a.signin.exchange(CREDS, 'plaid', '', { waits })).token, 'access-sandbox-9'); await assert.rejects(p.a.signin.exchange(CREDS, 'plaid', '', { waits: { link: 'link-sandbox-1' } }), PmsError); await assert.rejects(at(() => ({ link_sessions: [] })).a.signin.exchange(CREDS, 'plaid', '', { waits }), PmsError);
  });
  const PAGES = { '': { transactions_update_status: 'HISTORICAL_UPDATE_COMPLETE', accounts: [{ account_id: 'a1', name: 'Main', mask: '1234' }, { account_id: 'a2', name: 'Savings', mask: '9' }], added: [T('t1', '2026-12-20', -1204.5, 'AIRBNB PAYMENTS', { merchant_name: 'Airbnb', original_description: 'AIRBNB PAYMENTS 4977' }), T('t2', '2026-12-21', 35, 'COFFEE'), T('t3', '2026-12-22', -5, 'INTEREST', { account_id: 'a2' }), T('t4', '2026-12-23', -9, 'AIRBNB', { pending: true })], modified: [], removed: [], next_cursor: 'c1', has_more: true },
    c1: { accounts: [], added: [T('t5', '2026-01-05', -20, 'GST REFUND')], modified: [T('t1', '2026-12-20', -1204.5, 'AIRBNB PAYMENTS', { merchant_name: 'Airbnb' })], removed: [{ transaction_id: 't4' }], next_cursor: 'c2', has_more: false } };
  await test('what came into the accounts of the homes is read page by page, once it is posted', async () => {
    const p = at((path, body) => PAGES[body.cursor]), c = p.a.open({ token: 'access-production-1', creds: CREDS }), rows = await all(p.a, c, 0); assert.deepStrictEqual(rows.map(r => [r.id, r.day, r.cents, r.cur, r.text, r.acct]), [['t1', '2026-12-20', 120450, 'USD', 'Airbnb', 'Main 1234'], ['t5', '2026-01-05', 2000, 'USD', 'GST REFUND', 'Main 1234']], 'not what went out, what is not posted, or what came into savings');
    assert.strictEqual((await all(p.a, c, Date.parse('2026-06-01'))).length, 1); assert.deepStrictEqual(p.asked.slice(0, 2).map(x => x.body.cursor), ['', 'c1']); assert.strictEqual(p.a.kinds[0].shape(rows[0]).fields.TransactionAmount, '1204.50');
  });
  await test('just connected, it waits until Plaid has asked the bank, and a bank that asks for a new sign-in says so', async () => {
    const p = at((path, body, n) => (n < 4 ? { transactions_update_status: 'NOT_READY', added: [], next_cursor: '', has_more: false } : PAGES[body.cursor])); assert.strictEqual((await all(p.a, p.a.open({ token: 'access-production-1', creds: CREDS }), 0)).length, 2); assert.strictEqual(p.slept(), 30000);
    const locked = at(() => ({ error_code: 'ITEM_LOGIN_REQUIRED' })); await assert.rejects(all(locked.a, locked.a.open({ token: 'access-production-1', creds: CREDS }), 0), e => e.kind === 'pair' && /sign in again/.test(e.message));
  });
  await test('it is called by its bank and its accounts, with the last digits alone', async () => { const p = at(() => ({ accounts: [{ account_id: 'a1', name: 'Main', mask: '1234' }], item: { item_id: 'i1', institution_name: 'First Bank' } })); assert.deepStrictEqual(await p.a.account(p.a.open({ token: 'access-production-1', creds: CREDS })), { id: 'i1', name: 'First Bank: Main 1234', raw: { accounts: 1 } }); });
  if (!process.exitCode) console.log('plaid: ' + passed + ' tests passed');
})();
