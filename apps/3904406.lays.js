// App 3904406 on mench.com: Loops (@Loops). A number the nightly check of the code (apps/3904406.codecheck.js) moves onto Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* The model that reads a part says which number the code decides by: what it is called, what it is a number of, in which list it belongs and how much it is. It changes the file so that the number is read from Mench (numbers.js). What is laid
   for it is written here and never by the model: its entity in the tray, in the form every other one has, and its line for the tests, which have no Mench (numbers.test.json).

     laysIn    what an answer would lay, as it says it
     lists     the lists of numbers there are, under @NumbersThatDecide: [{ handle, name, about, last: the place of the last one that stands there }]
     changes   the two changes that lay them, with the files as they stand; or `why` it cannot be: a name that is none or that somebody has, a list that is not there, an amount that is no number, or a file that does not ask for it */
const mench = require('../interactions'), defaultBorn = require('../born'), { numberOf } = require('../numbers'), { INCLUDE } = require('../ids'), { UNDER } = require('../listorder');
const { sum } = require('./3904406.coding');
const Sx = require('../say');
const N = Number, TOP = 'NumbersThatDecide', OPENS = '*/ entities: [\n', TESTS = 'numbers.test.json', TRAY = 'tray.js';
const line = (s, most) => String(s || '').replace(/@@|##/g, '').replace(/\s+/g, ' ').trim().slice(0, most), bare = h => String(h || '').trim().replace(/^@/, '');
const amount = v => (numberOf(v) !== null || (/, /.test(v) && v.split(/,\s+/).every(x => numberOf(x) !== null)) ? v : '');
/** @param {any} j */
const laysIn = j => (Array.isArray(j.lays) ? j.lays : []).filter(x => x && typeof x === 'object').map(x => ({ handle: bare(x.handle), name: line(x.name, 80), about: line(x.about, 400), list: bare(x.list), much: amount(String(x.value ?? '').trim()) })).slice(0, 12);
// The line of a file that what is laid is written before, one of those that `re` finds, by what the name of the first adds up to: of several parts of the code that lay a number in one run each does it at a place of its own,
// so one that is left out takes nothing of another along (tools/trial.js). '' where there is none
const spot = (words, among, re, by) => { const all = [...among.matchAll(re)].map(m => m[0]).filter(l => words.split(l).length === 2); return all.length ? all[sum(by) % all.length] : ''; };
// a text as the tray holds it, with what Mench calls something in braces
const quoted = s => "'" + require('../tools/words.js').mark(s, true).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

module.exports = ({ q, born = defaultBorn }) => {
  async function lists() {
    const top = N((await born.idsOf(q, [TOP]))[TOP.toLowerCase()]) || 0, rows = top ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: top, entity_type: INCLUDE, alone: true }, `u.id, u.handle, u.name, u.bio, ${born.BORN('u')} AS born`, UNDER('l')) : [];
    const last = new Map((rows.length ? await mench.links(q, { entity_in: rows.map(r => N(r.id)), entity_type: INCLUDE, alone: true, by: 'l.entity_in' }, 'l.entity_in AS list, max(l.num) AS last') : []).map(r => [N(r.list), N(r.last) || 0]));
    return rows.map(r => ({ handle: r.handle.toLowerCase() === r.born ? r.handle : r.born, name: r.name || r.handle, about: line(r.bio, 200), last: last.get(N(r.id)) || 0 }));      // (the tray names a list by what it was born with)
  }
  /** @param {{ handle: string, name: string, about: string, list: string, much: string }[]} lays @param {Map<string, string>} files as they stand with what the model changes @param {string} path the file that asks for them @param {any[]} all the lists */
  async function changes(lays, files, path, all) {
    const tray = files.get(TRAY) || '', tests = files.get(TESTS) || '', words = files.get(path) || '', from = tray.indexOf(OPENS) + OPENS.length, first = lays.length ? lays[0].handle : '', places = new Map(), out = [], says = (x, why) => ({ why: '@' + (x.handle || '?') + ': ' + why }), seen = new Set();
    const at = spot(tray, tray.slice(from, tray.indexOf('\n  ],', from)), /^    \/\/ [^\n]*\n/gm, first) || OPENS, on = spot(tests, tests, /^ +"[A-Za-z0-9]+": [^\n]*,\n/gm, first);
    if (tray.split(OPENS).length !== 2 || !on) return { why: Sx('SayTheListOfNumbersCouldNotBeAddedTo1w01', "the list of numbers could not be added to") };
    for (const x of lays) {
      const list = all.find(l => l.handle.toLowerCase() === x.list.toLowerCase()), low = x.handle.toLowerCase();
      if (!/^[A-Z][A-Za-z0-9]{3,54}$/.test(x.handle) || x.name.length < 3 || x.about.length < 12) return says(x, Sx('SayANumberNeedsANameAndASentenceThatSaysWhatItI2z2a', "a number needs a name, and a sentence that says what it is a number of"));
      if (!list) return says(x, Sx('SayThereIsNoSuchListOfNumbers0wwh', "there is no such list of numbers"));
      if (!x.much) return says(x, Sx('SayItSaysNoNumber2wz3', "it says no number"));
      if (!words.includes("'" + x.handle + "'")) return says(x, Sx('SayTheFileDoesNotAskForIt1yhm', "the file does not ask for it"));
      if (seen.has(low) || tray.toLowerCase().includes("handle: '" + low + "'") || tests.toLowerCase().includes('"' + low + '"') || await born.idOf(q, x.handle) || (await mench.entities(q, { named: x.handle }, 'id', '', 1)).length) return says(x, Sx('SayThatNameIsTaken46xd', "that name is taken"));
      if (!places.has(list.handle)) places.set(list.handle, Math.max(list.last, ...[...tray.matchAll(new RegExp("\\['" + list.handle + "', (\\d+)", 'g'))].map(m => N(m[1]))));
      const place = places.get(list.handle) + 1; places.set(list.handle, place); seen.add(low); out.push({ ...x, list: list.handle, place });
    }
    return { changes: [{ path: TRAY, find: at, replace: (at === OPENS ? at : '') + '    // moved onto Mench by the nightly check of the code, out of ' + path + '\n' + out.map(x => '    { handle: ' + "'" + x.handle + "', name: " + quoted(x.name) + ", cover: 'far fa-hashtag', under: [['" + x.list + "', " + x.place + ", '" + x.much + "']], bio: " + quoted(x.about) + ' },\n').join('') + (at === OPENS ? '' : at) },
      { path: TESTS, find: on, replace: out.map(x => '  "' + x.handle + '": ' + (/, /.test(x.much) ? '[' + x.much.split(/,\s+/).map(numberOf).join(', ') + ']' : numberOf(x.much)) + ',\n').join('') + on }] };
  }
  return { lists, changes };
};
Object.assign(module.exports, { laysIn, TESTS, TRAY });
