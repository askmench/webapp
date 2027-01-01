// What Google is sent of a client ID and its secret, at a sign-in and at each renewal (apps/12193.js). Run: node apps/12193.credentials.test.js
// What Mench is: https://mench.com/about
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const google = require('./12193');

test('Google exchanges and renewals send the same trimmed client credentials', async () => {
  const forms = [];
  const connector = google({ fetch: async (_, request) => {
    forms.push(Object.fromEntries(new URLSearchParams(request.body)));
    return { ok: true, json: async () => ({ access_token: 'fixture' }) };
  } });
  const c = { clientId: '  example  ', clientSecret: '  fixture  ' };
  await connector.signin.exchange(c, 'example-code', 'https://example.invalid/callback');
  await connector.issue(c, { r: 'example-refresh' });
  const credentials = { client_id: 'example', client_secret: 'fixture' };
  assert.deepEqual(forms, [
    { grant_type: 'authorization_code', code: 'example-code', ...credentials, redirect_uri: 'https://example.invalid/callback' },
    { grant_type: 'refresh_token', refresh_token: 'example-refresh', ...credentials }
  ]);
  const url = new URL(connector.signin.url(c, 'https://example.invalid/callback', 'example-state'));
  assert.equal(url.searchParams.has('client_secret'), false);
});
