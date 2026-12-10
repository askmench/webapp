// A new post's hashtag (Shervin, 10 December): made from its title with fixed rules, never by an AI, so naming a post
// spends no tokens. The same rules name every post Mench names: the first press of Publish, a post published with no
// hashtag, and an AI app's answer.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const pub = require('./publish');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
test('a title is named by its own words, in its order, without the small words', () => {
  assert.strictEqual(pub.titleTag('Share your Burning Man photos here'), 'ShareBurningManPhotos');
  assert.strictEqual(pub.titleTag('Studio Apartment Cleaning'), 'StudioApartmentCleaning');
  assert.strictEqual(pub.titleTag('Early check-in for the Yaletown studio'), 'EarlyCheckInYaletownStudio');
  assert.strictEqual(pub.titleTag('Don\'t book Airbnb units without a GST number'), 'DontBookAirbnbUnitsWithoutGSTNumber');
  assert.strictEqual(pub.titleTag('What\'s the best café in Gastown?'), 'BestCafeGastown');
});
test('a title that asks says what it asks for in one word', () => {
  assert.strictEqual(pub.titleTag('Anyone know a reliable cleaner for my studio in Yaletown tomorrow?'), 'FindReliableCleanerStudioYaletown');
  assert.strictEqual(pub.titleTag('Hi all, can someone help me move a couch on Saturday?'), 'HelpMoveCouchSaturday');
  assert.strictEqual(pub.titleTag('How do I register for GST as a BC corporation?'), 'HowRegisterGSTBCCorporation');
  assert.strictEqual(pub.titleTag('I want to learn piano this winter'), 'LearnPianoWinter');
  assert.strictEqual(pub.titleTag('Looking for a roommate for the Ash Street homestay'), 'FindRoommateAshStreetHomestay');
  assert.strictEqual(pub.titleTag('Let\'s plan the Tahoe decompression trip'), 'PlanTahoeDecompressionTrip');
});
test('references and addresses are not part of a name, and a name is at most 40 characters of whole words', () => {
  assert.strictEqual(pub.titleTag('Is there a good sushi place near @Shervin? #Food'), 'FindGoodSushiPlace');
  const long = pub.titleTag('Planning the 8-day meal program for Burning Man 2026 with Costco sourcing and Reno prep');
  assert.ok(long.length <= 40 && /^Planning8DayMealProgram/.test(long), long);
});
test('a title with nothing to name it by is named from the words of the whole post', () => {
  assert.strictEqual(pub.titleTag('سلام دوستان'), '');
  assert.strictEqual(pub.intentTag('سلام دوستان\nCleaning the studio, cleaning the kitchen', 'سلام دوستان').base, 'CleaningStudioKitchen');
  assert.strictEqual(pub.intentTag('Need a plumber ASAP\nThe kitchen sink leaks', 'Need a plumber ASAP').base, 'NeedPlumberASAP');
});
test('naming spends no tokens: the first press, a post published with no hashtag and its preview call no AI', () => {
  const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8'), from = server.indexOf('  async naming(site, body, me) {'), body = server.slice(from, server.indexOf('\n  },', from));
  assert.ok(from > 0 && /pub\.intentTag\(text, parsed\.title\)/.test(body), 'the first press is not named by intentTag');
  assert.ok(!/\bai\.|\.ask\(|service/.test(body), 'the first press asks an AI');
  const src = fs.readFileSync(path.join(__dirname, 'publish.js'), 'utf8');
  assert.strictEqual((src.match(/freeTag\((?:q|run), intentTag\(text, parsed\.title\)\.base\)/g) || []).length, 2, 'a post published with no hashtag, or its preview, is named another way');
  assert.ok(!/require\('\.\/ai'\)/.test(src), 'publish.js reaches an AI');
});
console.log(passed + ' naming tests passed');
