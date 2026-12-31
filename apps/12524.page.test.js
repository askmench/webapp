// https://mench.com/@12524
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function field() {
  const source = fs.readFileSync(__dirname + '/12524.page.js', 'utf8');
  const start = source.indexOf('  const phAll =');
  const end = source.indexOf('\n  });', source.indexOf("document.addEventListener('click'", start));
  assert.ok(start >= 0 && end > start);
  const events = {}, sent = [], revoked = [];
  let finish;
  const context = {
    SITE: { uploads: { photo: 100 } },
    document: { addEventListener: (name, fn) => { events[name] = fn; }, querySelector: () => null },
    CSS: { escape: x => x }, URL: { createObjectURL: f => f.name, revokeObjectURL: url => revoked.push(url) },
    Tx: (_, text, value) => text.replace('{}', value),
    smaller: () => new Promise(resolve => { finish = resolve; }),
    sendFile: async blob => { sent.push(blob); return { ok: true, handle: 'uploaded' }; }
  };
  vm.runInNewContext(source.slice(start, end + 6) + '\nthis.api = { phOf, phAdd, photosGone, photosIn };', context);
  const api = context.api;
  api.phOf('form').how = { most: 3 };
  const add = (...names) => api.phAdd('form', names.map(name => ({ name, type: 'image/jpeg' })));
  const remove = answer => {
    context.confirm = text => { assert.ok(text.includes('first.jpg')); return answer; };
    const button = { dataset: { phout: '0' }, closest: () => ({ dataset: { photos: 'form' } }) };
    events.click({ target: { closest: () => button }, preventDefault() {} });
  };
  return { api, add, remove, sent, revoked, finish: () => finish({ size: 1 }) };
}

test('declining removal keeps a sent attachment and its preview', async () => {
  const f = field(), pending = f.add('first.jpg');
  f.finish(); await pending;
  f.remove(false);
  assert.deepEqual([...f.api.photosIn('form')], ['uploaded']);
  assert.deepEqual(f.revoked, []);
  f.remove(true);
  assert.equal(f.api.photosIn('form').length, 0);
  assert.deepEqual(f.revoked, ['first.jpg']);
});

test('a photo removed during preparation is not sent', async () => {
  const f = field(), pending = f.add('first.jpg');
  f.remove(true); f.finish(); await pending;
  assert.deepEqual(f.sent, []);
  assert.deepEqual(f.revoked, ['first.jpg']);
});

test('forgetting a form stops preparation and queued uploads even if its key is reused', async () => {
  const f = field(), pending = f.add('first.jpg', 'second.jpg');
  f.api.photosGone('form'); f.api.phOf('form');
  f.finish(); await pending;
  assert.deepEqual(f.sent, []);
  assert.deepEqual(f.revoked, ['first.jpg', 'second.jpg']);
  assert.equal(f.api.photosIn('form').length, 0);
});
