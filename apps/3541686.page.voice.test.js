// An AI model spoken with (apps/3541686.page.voice.js): what is heard is sent once its speaker stops, the answer is read out, and then it listens again; nothing leaves the computer. What Mench is, in full: https://mench.com/about
// Run: node apps/3541686.page.voice.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), code = fs.readFileSync(path.join(__dirname, '3541686.page.voice.js'), 'utf8');
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n', e); } }, tick = () => new Promise(r => setImmediate(r));
// a browser with the little of it that is asked here
function page({ has = ['en-US'], gets = [], agent = 'Chrome/158', language = 'en-CA', voices = [{ lang: 'en-US', localService: true, name: 'Ann' }, { lang: 'en-CA', localService: false, name: 'Cloud' }] } = {}) {
  const on = {}, kept = [], sent = [], said = [], recs = [], asked = [], msg = { textContent: '' }, button = { outerHTML: '', closest: s => s === '[data-voice]' }, box = { value: '', isConnected: true, dispatchEvent: e => kept.push(e.type + ' ' + box.value), form: { requestSubmit: () => { sent.push(box.value); box.value = ''; } } };
  class Speech { constructor() { recs.push(this); } start() { this.on = true; } abort() { this.on = false; } } Speech.prototype.processLocally = false;
  Speech.available = async o => { asked.push(o); return has.includes(o.langs[0]) ? 'available' : gets.includes(o.langs[0]) ? 'downloadable' : 'unavailable'; }; Speech.install = async o => { has.push(o.langs[0]); return true; };
  const words = text => ({ cloneNode: () => ({ querySelectorAll: () => [], textContent: text }), querySelector: () => null }), list = [], document = { hidden: false, addEventListener: (k, f) => { on[k] = f; }, querySelectorAll: () => list.map(m => ({ dataset: { mid: m.hashtag } })), querySelector: s => (/data-msg\]/.test(s) ? msg : s === '[data-voice]' ? button : ((m => m && words(m.says))(list.find(m => s.includes('"' + m.hashtag + '"'))) || null)) };
  const synth = { getVoices: () => voices, speak: u => said.push(u), cancel: () => { synth.off = true; } }, window = { SpeechRecognition: Speech, speechSynthesis: synth }, chatState = { key: 'Genie' };
  const names = { window, document, navigator: { language, userAgent: agent }, speechSynthesis: synth, SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } }, $: () => box, icon: k => k, esc: String, Tx: (h, t) => t, Hx: (h, t) => t, longest: () => 60, chatState, Event: class { constructor(type) { this.type = type; } } };
  const made = new Function(...Object.keys(names), code + '; return { voiceBtn, voiceDrawn, voiceLangs, voiceWords, voice };')(...Object.values(names));
  return { ...made, kept, sent, said, recs, asked, msg, box, chatState, document, press: () => on.click({ target: button }), hide: () => { document.hidden = true; on.visibilitychange(); }, words, button, draw: (items, key = 'Genie') => { items = items.map(m => ({ type: 'msg', ...m })); list.splice(0, 99, ...items); made.voiceDrawn(key, [...items, { type: 'act' }]); } };
}
const hears = (rec, ...parts) => rec.onresult({ results: parts.map(t => [{ transcript: t }]) });
(async () => {
  await test('what is heard is sent once its speaker stops, the answer is read out by a voice of the computer, and then it listens again', async () => {
    const p = page(); p.box.value = 'Hello.'; await p.press(); await tick(); const [rec] = p.recs; assert.deepStrictEqual([rec.on, rec.lang, rec.processLocally, p.msg.textContent], [true, 'en-US', true, 'Listening']); assert.ok(p.asked.every(o => o.processLocally === true), 'never asked of anything but this computer'); assert.match(p.button.outerHTML, /aria-pressed="true"/);
    hears(rec, 'which channel', ' leaves the most '); assert.deepStrictEqual(p.kept, ['input Hello. which channel leaves the most'], 'kept as what is typed there is'); rec.onend(); assert.deepStrictEqual(p.sent, ['Hello. which channel leaves the most']);
    p.draw([{ hashtag: 'Q', mine: true, says: '' }]); assert.strictEqual(p.said.length, 0, 'not what they said themselves'); p.draw([{ hashtag: 'Q', mine: true, says: '' }, { hashtag: 'A', says: 'Airbnb leaves the most\nBooking.com fills more nights.' }]); assert.deepStrictEqual(p.said.map(u => [u.text, u.voice.name]), [['Airbnb leaves the most.', 'Ann'], ['Booking.com fills more nights.', 'Ann']]);
    p.draw([{ hashtag: 'A', says: 'again' }]); assert.strictEqual(p.said.length, 2, 'an answer is read once, however often it is drawn'); p.said[1].onend(); assert.strictEqual(p.recs.length, 2, 'it listens again'); p.recs[1].onend(); assert.deepStrictEqual([p.voice.on, p.sent.length, p.msg.textContent], ['', 1, ''], 'and ends where nothing is said');
  });
  await test('a press ends it, and so does another conversation or a page that is put away: nothing is heard or read any more', async () => {
    const p = page(); await p.press(); await tick(); hears(p.recs[0], 'half a'); await p.press(); p.recs[0].onend(); assert.deepStrictEqual([p.recs[0].on, p.sent, p.box.value, p.voice.on], [false, [], 'half a', ''], 'what was said so far stays in the box');
    const o = page(); await o.press(); await tick(); o.draw([{ hashtag: 'X', says: 'x' }], 'Somebody'); assert.deepStrictEqual([o.voice.on, o.said.length], ['', 0]); const h = page(); await h.press(); await tick(); h.hide(); assert.deepStrictEqual([h.voice.on, h.recs[0].on], ['', false]);
  });
  await test('the reader\'s own language is asked for first, then the usual one of its kind; what the browser lacks is fetched once, and where it knows neither that is said', async () => {
    assert.deepStrictEqual([page().voiceLangs('en-CA'), page().voiceLangs('de'), page().voiceLangs('en-US')], [['en-CA', 'en-US'], ['de', 'de-DE'], ['en-US']]); const g = page({ has: [], gets: ['en-US'] }); await g.press(); await tick(); assert.deepStrictEqual([g.recs[0].lang, g.recs[0].on], ['en-US', true]);
    const no = page({ language: 'fa-IR' }); await no.press(); await tick(); assert.deepStrictEqual([no.recs.length, no.voice.on], [0, '']); assert.match(no.msg.textContent, /does not understand your language/);
  });
  await test('the button stands only where the browser can do it by itself, and never where asking closes the page', () => {
    assert.match(page().voiceBtn(), /data-voice aria-pressed="false"/); assert.strictEqual(page({ agent: 'Chrome/150 Electron/42.1' }).voiceBtn(), '');
  });
  await test('no voice of this computer reads the answer: it is not sent to one elsewhere, and it listens again', async () => {
    const p = page({ voices: [{ lang: 'en-US', localService: false }] }); await p.press(); await tick(); hears(p.recs[0], 'hi'); p.recs[0].onend(); p.draw([{ hashtag: 'A', says: 'Hello.' }]); assert.deepStrictEqual([p.said.length, p.recs.length], [0, 2]);
  });
  await test('an answer is read to the end of a sentence, and no further than the number on Mench', () => {
    const p = page(); assert.deepStrictEqual(p.voiceWords(p.words('It is 12.5 percent\n\nOne. Two! ' + 'Three is longer than what may still be read out here today. Four.')), ['It is 12.5 percent.', 'One.', 'Two!']); assert.deepStrictEqual(p.voiceWords(p.words('x'.repeat(200))).length, 1, 'the first is always read');
  });
  console.log('an AI model spoken with: ' + passed + ' tests passed');
})();
