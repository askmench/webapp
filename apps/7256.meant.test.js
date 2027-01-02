// Words that mean the same (7256.meant.js): as an intent on Mench says them, for whatever compares words. Run: node --test apps/7256.meant.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), skills = require('../skills');
const { keysOf, meant } = require('./7697939'), find = require('./3541686.find'), is = assert.deepStrictEqual; skills.stub();
const say = lines => skills.put('KnowWhichWordsMeanTheSame', 'Each line is one thing. Whoever asks in one of its words finds any other.\n\n' + lines.join('\n')), keys = t => [...keysOf(t)];

test('where Mench says nothing of it, a word stands for itself alone', () => {
  is([keys('The furnace'), meant.query(['furnace']), meant.also(['furnace', 'off']), meant.fits('furnace', 'No heating')], [['th', 'furnac'], null, [[], []], false]);
});

test('a question and a text are compared by what their words mean', () => {
  say(['heating: heat, heater, furnace', 'air conditioning: air conditioner, AC, A/C', 'hair dryer: hairdryer', 'laundry: washer, dryer', 'booking: reservation', 'broken: not working', 'car: vehicle']);
  is(keys('A furnace in the loft, and heated floors'), ['=heating', 'th', 'loft', 'and', 'floor']); is(keys('The AC, an air conditioner and the A/C'), ['th', '=air conditioning', 'and'], 'several words are one, and two letters are enough where Mench says so');
  is([keys('hair dryers'), keys('dryers')], [['=hair dryer'], ['=laundry']], 'the longest that is there counts');
  is([keys('I booked it'), keys('reservations')], [['=booking'], ['=booking']], 'where two texts are compared, to book is a booking'); is(keys('We take care of it'), ['tak', 'car'], 'and care is no car, which it was before as well, by its stem'); is(keys('Noted, working on it'), ['not', 'work'], 'nor does a short word of a phrase bend: that is not "not working"');
});

test('what somebody looks up is there in the words they typed, or in any that mean the same', () => {
  is([meant.fits('furnace', 'There is no heat in here'), meant.fits('furnace loft', 'There is no heat in here'), meant.fits('furnace loft', 'The heater of the loft'), meant.fits('ac', 'Air-conditioned, with an air conditioner'), meant.fits('reserv', 'A reservation')], [true, false, true, true, true]);
  is([meant.fits('reservation', 'We read books'), meant.fits('reservation', 'Two bookings')], [false, true], 'found by its own forms alone, and not by the stem');
});

test('the same is asked of the database, and said to whoever asks', () => {
  const r = meant.query(['furnace', 'lo']); is(r.also, [{ typed: 'furnace', words: ['heating', 'heat', 'heater'] }]); assert.match(r.query, /^\(furnace:\* \| \(heating \| heatings\) \| \(heat \| heats \| heated \| heating\) \| .+\) & lo:\*$/);
  const a = meant.query(['air', 'conditioning']); is(a.also, [{ typed: 'air conditioning', words: ['air conditioner', 'AC', 'A/C'] }]); assert.ok(a.query.startsWith('((air:* & conditioning:*) | (air <-> ') && a.query.includes(' | (ac) | (a <-> c)'), a.query); assert.ok(a.names.startsWith('((air:* & conditioning:*) | ') && !/\bac\b/.test(a.names), 'two letters are no name: they stand in the middle of a handle');
  is([meant.query(['furn']), meant.query(['loft'])], [null, null], 'the beginning of a word means nothing yet');
});

test('in Messages "furnace" finds who wrote that there is no heat, and "air conditioning" who wrote AC', () => {
  is([find.found('There is no heat in here', ['furnace']), find.found('The heather', ['furnace']), find.found('Is the AC on?', ['air', 'conditioning']), find.found('The air is stale', ['air', 'conditioning'])], [[12], null, [7, 7], null]);
  assert.ok(find.around('We were told that somebody would come, and nobody did. There is still no heat in the bedroom', ['furnace'], 60).includes('no heat'), 'and shows where');
});

test('who changes the intent changes what is found', () => { say(['heating: boiler']); is([meant.fits('furnace', 'The heating'), meant.fits('boiler', 'The heating')], [false, true]); });
