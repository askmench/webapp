// A new intent's hashtag: made from its title with fixed rules, never by an AI, so naming an intent spends no tokens. The same
// rules name every intent Mench names: the first press of Publish, an intent published with no hashtag, and an AI app's answer.
// Which words count for nothing is said on Mench (the skill #NameAnIntentFromItsTitle).
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const pub = require('../publish'), naming = require('./7697939'), skills = require('../skills');
// the skill as a test has it: a few of its phrases, in the grammar Mench's own is written in
const LISTS = `Which words count for nothing.

leave out: a, an, the, i, me, my, you, your, it, its, that, this, these, there, here, is, are, was, been, do, have, would, should, can, of, to, in, on, at, by, for, with, from, as, near, and, or, some, any, just
pass over: hi/hey [all/there], please, can/could you [please] [give/tell] [me/us], i/we want/need to [figure] [out], trying to, let me know [if] [you] [know], let's/lets, what/which is/are the, what's the, attached [you] [can] [see] the, go through [the] attached, i am a/an ... and i want/need to, as a/an ... what/which is/are the
find: do/does anyone/somebody know [of], anyone/somebody know, looking for, is/are there
help: can someone/you [please] help [me/us] [with/to]
how: how do/can/to [i/we/you]
stop before: that/which i/we/you, and/or/but i/we/you, and/or which/what/how, i/we/you should/can/want, because, since
say little: a, the, is, it, of, to, in, need, first`;
skills.put(naming.KEY, LISTS);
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
test('what a title only opens with is passed over: how it asks, that something is attached, who is asking', () => {
  assert.strictEqual(pub.titleTag('Can you give me a timeline of the last ten models in the world'), 'TimelineLastTenModelsWorld');
  assert.strictEqual(pub.titleTag('Attached, you can see the graph for the two companies'), 'GraphTwoCompanies');
  assert.strictEqual(pub.titleTag('@TopModels let me know if you know how I can open the garage at 12 Main Street'), 'HowOpenGarage12MainStreet');
  assert.strictEqual(pub.titleTag('I am a teacher at a small school, and I want to build a reading app'), 'BuildReadingApp');
  assert.strictEqual(pub.titleTag('As a property manager with 120 listings what are the top 20 daily tasks I should do on a busy day'), 'Top20DailyTasks');
});
test('a title ends where a second thought begins, once it has three words', () => {
  assert.strictEqual(pub.titleTag('What are the top five phones in the world, and which ones do you think I should be getting?'), 'TopFivePhonesWorld');
  assert.strictEqual(pub.titleTag('go through the attached options for a countertop dishwasher that I want to get for my kitchen'), 'OptionsCountertopDishwasher');
  assert.strictEqual(pub.titleTag('Choose the no-hookup dishwasher: best quality for its price'), 'ChooseNoHookupDishwasher');
  assert.strictEqual(pub.titleTag('Ask what you want before you answer'), 'AskWhatWantBeforeAnswer', 'two words are not yet a thought');
});
test('the words that count for nothing are Mench\'s: a phrase added there names the next intent, and with no such intent every word counts', () => {
  skills.put(naming.KEY, LISTS.replace('pass over: ', 'pass over: quick question, '));
  assert.strictEqual(pub.titleTag('Quick question: can you give me the wifi password'), 'WifiPassword');
  skills.put(naming.KEY, LISTS);
  assert.strictEqual(pub.titleTag('Quick question: can you give me the wifi password'), 'QuickQuestionGiveWifiPassword');
  const src = fs.readFileSync(path.join(__dirname, '7697939.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/\b(anyone|please|because|yourself)\b/.test(src), 'apps/7697939.js holds a word of a language: it belongs to the skill');
});
test('references and addresses are not part of a name, and a name is at most 40 characters of whole words', () => {
  assert.strictEqual(pub.titleTag('Is there a good sushi place near @Shervin? #Food'), 'FindGoodSushiPlace');
  const long = pub.titleTag('Planning the 8-day meal program for Burning Man 2026 with Costco sourcing and Reno prep');
  assert.ok(long.length <= 40 && /^Planning8DayMealProgram/.test(long), long);
});
test('a title with nothing to name it by is named from the words of the whole intent', () => {
  assert.strictEqual(pub.titleTag('سلام دوستان'), '');
  assert.strictEqual(pub.intentTag('سلام دوستان\nCleaning the studio, cleaning the kitchen', 'سلام دوستان').base, 'CleaningStudioKitchen');
  assert.strictEqual(pub.intentTag('Need a plumber ASAP\nThe kitchen sink leaks', 'Need a plumber ASAP').base, 'NeedPlumberASAP');
});
test('an intent that is a picture and nothing else is named by its kind; one with words under the picture, by them', () => {
  const gif = 'https://media1.giphy.com/media/v1.Y2lk/giphy.gif?cid=ab&ct=g'; assert.strictEqual(pub.intentTag(gif, gif).base, 'GIF'); assert.strictEqual(pub.intentTag('https://a.example/b.jpg', 'https://a.example/b.jpg').base, 'JPG');
  assert.ok(pub.PICTURE.test(gif) && !pub.PICTURE.test(gif + ' and words') && !pub.PICTURE.test('https://a.example/page'));
});
test('where there is one line for an intent it is called by its hashtag, or by its title where the hashtag was made at random and says nothing', () => {
  const by = naming.calledBy; assert.deepStrictEqual([by('about', 'See what Mench is'), by('CleaningTemplates', 'Cleaning templates'), by('cleaning', 'Clean it'), by('Summer2026', 'Summer')], ['#about', '#CleaningTemplates', '#cleaning', '#Summer2026']);
  assert.deepStrictEqual([by('S761f30ab2976b6', 'Pay the plumber'), by('76fs2tfj', 'A question'), by('S761f30ab2976b6', ''), by('S761f30ab2976b6')], ['Pay the plumber', 'A question', '#S761f30ab2976b6', '#S761f30ab2976b6']);
});
test('naming spends no tokens: the first press, an intent published with no hashtag and its preview call no AI', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), from = server.indexOf('  async naming(site, body, me) {'), body = server.slice(from, server.indexOf('\n  },', from));
  assert.ok(!/\bai\.|\.ask\(|service/.test(body), 'the first press asks an AI');
  const src = fs.readFileSync(path.join(__dirname, '..', 'publish.js'), 'utf8');
  assert.ok(!/require\('\.\/ai'\)/.test(src), 'publish.js reaches an AI');
});
console.log(passed + ' naming tests passed');
