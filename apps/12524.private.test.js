// What a private upload is refused for before it is read (apps/12524.js). Run: node apps/12524.private.test.js
// What Mench is: https://mench.com/about
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const media = require('./12524');

test('Private uploads refuse missing sealing before reading the request', async () => {
  const app = media({ env: { MEDIA_DIR: __dirname } });
  const req = { get headers() { assert.fail('The request must not be read'); } };
  const refused = e => e instanceof app.Refuse && e.status === 500;
  await assert.rejects(app.takeSealed(req, '', null), refused);
  await assert.rejects(app.takeSealed(req, '', undefined, false, true), refused);
  await assert.rejects(app.takeData(req, '', null), refused);
});

test('Private uploads still report unavailable storage first', async () => {
  const app = media({ env: {} });
  const unavailable = e => e instanceof app.Refuse && e.status === 503;
  await assert.rejects(app.takeSealed(null, '', null), unavailable);
  await assert.rejects(app.takeData(null, '', null), unavailable);
});
