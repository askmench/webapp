// Phrases as an intent on the ledger says them, and what the words of other services mean (phrases.js, theirwords.js). Run: node phrases.test.js
// What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), P = require('./phrases'), skills = require('./skills'), { means, of, KEY } = require('./theirwords'), tray = require('./tray');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const hits = (line, text, at) => P.pattern(P.listOf(line), at).test(P.flat(text));

test('a phrase is words: either of two, one that may be missing, the beginning of one, a few of any kind', () => {
  assert.ok(hits('can/could you [please] tell', 'Could you please tell me') && hits('can/could you [please] tell', 'can you tell') && !hits('can/could you [please] tell', 'would you tell'));
  assert.ok(hits('unlist*', 'UNLISTED') && !hits('unlist*', 'listed'));
  assert.ok(hits('i am a ... looking for', 'I am a teacher at a small school looking for a desk'));
  assert.ok(hits('arrêt', 'Arret!') && hits('arret', 'ARRÊT'), 'an accent makes no difference, on either side');
});
test('marks, capitals and the seam of a joined word part words, and a phrase never begins inside one', () => {
  assert.ok(hits('not listed', 'NOT_LISTED', 'any') && hits('not listed', 'notListed', 'any') && hits('rate limit*', 'error: rate_limit_exceeded', 'any'));
  assert.ok(!hits('ok', 'token', 'any') && !hits('end', 'I will send it', 'any'));
  assert.ok(hits('stop', ' Stop. ', 'whole') && !hits('stop', 'stop by at six', 'whole'));
  assert.strictEqual(P.pattern([]), null, 'no phrase matches nothing, and not everything');
});

/* What the site means by them at its first start is in tray.js until the ledger holds it. From then on it is changed there, and these are the words a test has */
const first = tray.skills.find(s => s.key === KEY);
skills.put(KEY, first ? first.words : `A line for each.

a listing is live: active, live, listed, complete/completed, connected
a listing is off: inactive, unlist*, not listed, notlisted, error*, disconnect*, reject*, paus*
write to me no more: stop, unsubscribe, cancel, end, quit, arrêt, alto, baja
a small version: mini, nano, lite, flash, ember, haiku
out of credit: credit*, billing, insufficient quota, spend/spending limit*, per day, perday
asked too often: per minute/second, perminute, rate limit*, too many requests`);
test('a booking site is live, off, or neither, by the words of the line', () => {
  for (const w of ['ACTIVE', 'Listed', 'connected', 'COMPLETED']) assert.ok(means('live', w, true), w);
  for (const w of ['INACTIVE', 'unlisted', 'NOT_LISTED', 'Error: 4', 'disconnected', 'paused']) assert.ok(means('off', w) && !means('live', w, true), w);
  for (const w of ['pending', 'in review', 'syncing']) assert.ok(!means('off', w) && !means('live', w, true), w);
});
test('somebody is written to no more when that is all they say', () => {
  for (const w of ['STOP', 'stop.', ' Unsubscribe!', 'Arrêt', 'ALTO']) assert.ok(means('stop', w, true), w);
  for (const w of ['stop by at six', 'Can I cancel my booking?', 'the end', '']) assert.ok(!means('stop', w, true), w);
});
test('a maker is out of credit or was asked too often, in the words it says it in', () => {
  for (const w of ['insufficient_quota', 'credit_balance_exhausted', 'Your credit balance is too low', 'GenerateRequestsPerDayPerProjectPerModel']) assert.ok(means('credit', w), w);
  for (const w of ['Rate limit reached for gpt-6', 'generate_content_requests_per_minute', 'Too Many Requests']) assert.ok(means('busy', w) && !means('credit', w), w);
  assert.ok(means('small', 'gpt-6.3-mini') && means('small', 'gemini-4-flash-lite') && !means('small', 'claude-opus-5-6') && !means('small', 'gemini-4-minimal'));
});
test('a word added to the intent is understood from then on, one taken out no longer is, and without the intent nothing is', () => {
  skills.put(KEY, 'a listing is live: actif, en ligne\na listing is off: hors ligne\nwrite to me no more: assez\na small version: petit\nout of credit: solde\nasked too often: trop vite');
  assert.ok(means('live', 'En ligne', true) && !means('live', 'ACTIVE', true) && means('stop', 'Assez !', true) && !means('stop', 'STOP', true));
});
test('a service with a skill to itself: a word stands for the entity its line references, and all of it has to be said', () => {
  const W = of('KnowWhatATestMeans', { which: { channel: 'booked through', built: 'a listing is' }, means: { done: 'a task is finished' } });
  const words = 'booked through @Direct: be, website\nbooked through @Airbnb: ... airbnb* ...\nbooked through @Bookingcom: ... booking* ...\na listing is @SubUnit: mtl child\n\na task is finished: completed, done', refs = { Direct: [5, 'Direct'], Airbnb: [1, 'Airbnb'], Bookingcom: [2, 'Booking.com'], SubUnit: [3, 'Sub-Unit'] };
  assert.throws(() => { skills.put('KnowWhatATestMeans', words); W.which('channel', 'airbnb2'); }, /not read yet/, 'before the ledger has said which entities they are, nothing is guessed');
  skills.put('KnowWhatATestMeans', words, refs);
  const at = w => (W.which('channel', w) || { name: '' }).name;
  assert.deepStrictEqual(['airbnb2', 'via-Airbnb now', 'bookingCom', 'Booking.com', 'BE', 'be there', 'hopper', '', null].map(at), ['Airbnb', 'Airbnb', 'Booking.com', 'Booking.com', 'Direct', '', '', '', '']);
  assert.deepStrictEqual([W.which('built', 'MTL_CHILD').born, W.which('built', 'MTL'), W.which('built', 'Sub-Unit').id], ['subunit', null, 3], 'or by what the entity is called itself');
  assert.ok(W.means('done', 'Completed') && !W.means('done', 'not completed') && !W.means('done', undefined));
  skills.put('KnowWhatATestMeans', words + '\nbooked through @Hopper: hopper', { ...refs, Hopper: [4, 'Hopper'] }); assert.strictEqual(at('hopper'), 'Hopper', 'a line that is added is read from then on');
  const spec = skills.declared.get('knowwhatatestmeans'); assert.ok(!skills.wrong(spec, words) && /booked through/.test(skills.wrong(spec, words.replace(/booked through/g, 'sold by'))) && /a task is finished/.test(skills.wrong(spec, words.replace('a task is finished', 'it is over'))), 'a change that loses a kind of line is refused');
});
console.log('phrases: ' + passed + ' tests passed');
