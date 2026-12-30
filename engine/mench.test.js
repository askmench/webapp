// The grammar: which words of a text are references, what they carry, and how a text is stored. What Mench is, in full: https://mench.com/about
const M = require('./mench.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : (fail++, console.log('FAIL', name, extra)); };

// a Mench of a few names: each entity and intent by its number and by its name
const entities = new Map(), intents = new Map(), low = s => String(s).toLowerCase(), find = (all, key, name) => [...all.values()].find(x => low(x[key]) === low(name));
['ada', 'you', 'CampCrew', 'MinSelection', 'start', 'LongText', 'Instagram.dusty_lantern'].forEach((handle, i) => entities.set(i + 1, { id: i + 1, handle }));
['JoinCamp', 'YourName', 'RoleSound'].forEach((hashtag, i) => intents.set(i + 51, { id: i + 51, hashtag })); intents.set(60, { id: 60, hashtag: 'Gone', replaced_by: 61 });
const L = { entities, intents, entity: n => find(entities, 'handle', n), intent: n => find(intents, 'hashtag', n) };
const read = t => M.read(L, t), g = t => read(t).refs.map(r => r.prefix + r.sign + r.name).join(' ');

ok('an email is not a mention', g('write to sam@ada.com today') === '');
ok('the fragment of an address is not a hashtag', g('see https://x.org/page#JoinCamp now') === '');
ok('punctuation after it ends the name', g('start with #JoinCamp, then @ada.') === '#JoinCamp @ada');
ok('a Markdown heading is not a hashtag', g('# Heading') === '');
ok('a prefix needs a boundary before it', g('fine.#JoinCamp') === '' && g('ok .#JoinCamp') === '.#JoinCamp' && g('x#JoinCamp') === '' && g('=#JoinCamp') === '=#JoinCamp');
ok('a handle nobody has stays text, and is said', g('hi @nobody') === '' && read('hi @nobody').lost.join() === 'nobody' && read('hi @nobody').lines[0].segs.map(s => s.text).join('') === 'hi @nobody');
ok('what stands in code is as it is', g('```\n#JoinCamp\n```') === '' && g('Mention `@start` to begin') === '');
ok('a code block that is never closed is none, so who may read the intent is read under it', g('A secret\n```\nthe code is 1234\n;@ada\n;@you') === ';@ada ;@you' && g('```\n#JoinCamp\n```\n~~~\n;@you') === ';@you' && g('```\n;@you\n```') === '');
ok('a scoped handle is found, and a hashtag has no scope', g('follow @Instagram.dusty_lantern!') === '@Instagram.dusty_lantern' && g('see #JoinCamp.Extra') === '#JoinCamp');
ok('a hashtag nobody has begins an intent, one taken back too', read('#LeaveNoTrace').refs[0].creates === true && read('#JoinCamp').refs[0].creates === false && read('#Gone').refs[0].creates === true);
ok('a number is one that is there, or text', read('#51 @2').refs.map(r => r.node.id).join() === '51,2' && g('#999 @999') === '');
ok('a line that opens with a reference wires the intent, and one after a word does not', read('@start\n#YourName\nSee #YourName').lines.map(l => l.structural).join() === 'true,true,false');
ok('the value is the rest of such a line, after an entity alone', read('@MinSelection 2').refs[0].value === '2' && read('#JoinCamp now').refs[0].value === null && read('see @MinSelection 2').refs[0].value === null);
ok('the stored form has a number for every name', M.canonical(read('Join\n+@CampCrew\n#JoinCamp, with @ada and @nobody'), s => s.node.id) === 'Join\n+@3\n#51, with @1 and @nobody');

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
