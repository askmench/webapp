// What the site says in its own words, as entities on Mench.
//
// The rule: the site invents no names. A text the page writes itself (a label, a heading, a sentence, a message) is
// therefore also an entity on Mench, born with that text as its name, written by the site and listed under @Words. The
// page shows the name Mench gives that entity today: rename it there and the page follows.
//
// In the source such a text is written through one of a few small functions, always in the same shape:
//
//     Hx('SayOpenTheChat', "Open the {conversation}")                       inside HTML: escaped
//     Mx('SayPressNewMessag1k2j', "Press <b>New message</b>.")   inside HTML: escaped, with <b>, <i>, <code>… kept
//     Tx('SaySavedItemsq0f3', "Saved {} items", n)                a place that takes plain text; {} is where a value goes
//     Sx('SayEnterAName', "Enter a name")                         what the server answers (say.js)
//
// What Mench calls a thing is no word of the text but an entity of its own, so a text says it in braces, and the name that
// entity has today stands there (apps/7780728.js): "Nobody else is in this {space}". Rename @Spaces, and every text that says it follows.
//
// The first argument is the handle the text's entity is born with, made from the text by handleOf() below, so the same
// text is the same entity wherever it is written. Nobody writes these calls by hand: write the text plainly and run
// `node tools/words.js --write`, which wraps every text it finds and puts the braces. This file is the part that needs no
// parser: it finds the calls, says which entities they ask for, and checks that each handle matches its text. The server reads it
// at its start (registry.js writes the entities that are missing) and whenever Mench moves (the names that were changed).
'use strict';
const terms = require('./7780728'), { picture } = require('./3898679.pictures');

const NAME_MAX = 233;                                        // a name on Mench is this long at most; a longer text keeps its whole self in the description
const oneLine = t => String(t).replace(/[ \t\r\n\f]+/g, ' ').trim();
// four characters that tell one text from another with the same words in it (FNV-1a over the text): a digit first, so a
// marked handle is never the plain handle of another text, which holds letters alone
const mark = text => { let h = 0x811c9dc5; for (const b of Buffer.from(text, 'utf8')) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return (h % 10) + Math.floor(h / 10).toString(36).padStart(6, '0').slice(-3); };

// The handle a text's entity is born with: "Say" and the text's words run together. A text in plain sentence case
// ("Open the chat") is that alone; any other (punctuation, capitals inside, a value, a long one) also carries its mark,
// so no two texts share a handle and a text's handle never depends on what else the page says. It is made from the text as it
// reads, its braces left out, so that it stays the same when a word of it becomes a term.
function handleOf(text) {
  const name = oneLine(terms.plain(text)), words = name.replace(/<\/?[a-z]+>/g, ' ').replace(/[’']/g, '').match(/[A-Za-z0-9]+/g) || [];
  const camel = words.map(w => w[0].toUpperCase() + w.slice(1)).join('');
  const simple = /^[A-Z][a-z]*( [a-z]+)*$/.test(name) && camel.length <= 44;
  return 'Say' + camel.slice(0, 44) + (simple ? '' : mark(name));
}

// Every call in a source, in the order they are written: { fn, handle, text, at } (at: where it starts).
const CALL = /\b(Tx|Hx|Mx|Sx)\('([A-Za-z0-9]*)', ("(?:[^"\\\n]|\\.)*")/g;
function calls(src) {
  const out = [];
  for (const m of src.matchAll(CALL)) { let text; try { text = JSON.parse(m[3]); } catch (e) { continue; } out.push({ fn: m[1], handle: m[2], text, at: m.index }); }
  return out;
}
// The calls whose handle is not the one their text makes: a text edited by hand, or a call written with no handle yet.
const wrong = src => calls(src).filter(c => c.handle !== handleOf(c.text));
// The same source with every such handle put right.
const fix = src => src.replace(CALL, (all, fn, handle, text) => { let t; try { t = JSON.parse(text); } catch (e) { return all; } return fn + "('" + handleOf(t) + "', " + text; });

// The part of a source a position is in, as the source itself names its parts: the last heading comment above it
// ("/* ---------- tasks: the app @tasks ----------"), and inside the page's table of screens the screen's own name.
// The page is written in several files that are joined in order (pageparts.js): `from` is the heading the files before
// this one ended under, which holds here until this one writes a heading of its own.
const headOf = line => { const h = /^\s*\/\* -{10} (.+?)(?: -{10}.*)?$/.exec(line); return h ? h[1].replace(/\s*[:(].*$/, '').replace(/\s+-+$/, '').trim() : null; };
const lastHead = src => { let out = ''; for (const line of src.split('\n')) { const h = headOf(line); if (h !== null) out = h; } return out; };
function parts(src, from = '') {
  const heads = [], views = [];
  let pos = 0, inViews = false;
  for (const line of src.split('\n')) {
    const h = headOf(line);
    if (h !== null) { heads.push([pos, h]); inViews = false; }
    if (/^  const views = \{/.test(line)) inViews = true; else if (inViews && /^  \};/.test(line)) { inViews = false; views.push([pos, '']); }
    const v = inViews && /^    (?:async )?([A-Za-z]+)\(/.exec(line);
    if (v) views.push([pos, v[1]]);
    pos += line.length + 1;
  }
  const last = (list, at) => { let out = ''; for (const [p, name] of list) { if (p > at) break; out = name; } return out; };
  return at => { const view = last(views, at); return view ? 'the page ' + view : last(heads, at) || from || 'the page'; };
}

// What Mench is asked to hold for these sources: @Words, a list under it for each part of the site, and under each
// list its texts in the order they are written. `sources` is [{ file, src }]; a text written in several parts is listed
// under the first. Each entry is in the shape registry.write() takes.
const ROOT = { handle: 'Words', name: 'Words', get cover() { return picture('PictureOfAText'); }, under: [['Interface']],
  bio: 'Every text the site writes in its own words: labels, headings, sentences and messages. Each is an entity, listed under the part of the site it is written in. Rename one here and the site says the new words; {} in a name is where a value goes. A word in braces is said by the entity it stands for (Terminology), so renaming that entity changes every text that says it.' };
const capital = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// The sources the site writes its own texts in: the page first, part by part in the order the parts are joined
// (pageparts.js), then every source of the server: server.js, the shared ones by name, then each app's own (apps/, named
// by the id of the app's entity). Each is { file, src, server }, and a part of the page says the heading it goes on under
// (head). Tests, the script an app sends to a browser by itself (.browser.js), this file's own kind (the two that define the
// calls) and the tray, which lays entities by their own names, are not among them.
// Mench for Chrome's own windows (extension/): programs of their own in a member's browser, each read by itself (alone)
const EXTENSION = ['popup', 'snap', 'kept', 'website', 'websites', 'background', 'shared', 'content', 'vault', 'spaces', 'asks', 'ways', 'unlock', 'passwords'].map(f => 'extension/' + f + '.js');
const APP_SOURCE = /^\d+(\.(?!(?:test|page|browser)\.js$)[a-z0-9]+)?\.js$/;
function sources(root) {
  const fs = require('fs'), path = require('path'), read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const shared = fs.readdirSync(root).filter(f => /^[a-z0-9]+\.js$/.test(f) && !/^(say|tray)\.js$/.test(f)).sort((a, b) => (b === 'server.js') - (a === 'server.js') || (a < b ? -1 : 1));
  const apps = fs.existsSync(path.join(root, 'apps')) ? fs.readdirSync(path.join(root, 'apps')).filter(f => APP_SOURCE.test(f) && f !== path.basename(__filename)).sort().map(f => 'apps/' + f) : [];
  let head = '';
  const page = require('../pageparts').files(root).map(file => { const src = read(file), part = { file, src, server: false, head }; head = lastHead(src) || head; return part; });
  return [...page, ...[...shared, ...apps].map(file => ({ file, src: read(file), server: true })), ...EXTENSION.filter(f => fs.existsSync(path.join(root, f))).map(file => ({ file, src: read(file), server: false, alone: true, head: 'Mench for Chrome' }))];
}
// The part of the site a source of the server answers for. Its texts are listed under "what the server answers", those
// of a file with a subject of its own under that subject. A file of apps/ is named here as it is there: the id of its
// app, and the part of the app it is when it is not the app's own module.
const SERVER_ABOUT = { '7722704': 'Mench for Chrome', publish: 'writing an intent', '31912': 'managing', '3897375': 'tasks', '3453406': 'likes, saves and follows', '3467924': 'AI apps', '44328': 'focus', '12524': 'photos and videos', '42145': 'profiles',
  '3900164': 'connectors', '3900164.pmsimport': 'connectors', '43017': 'connectors', '3904545': 'connectors', '3900164.pmsmodel': 'connectors', '3900164.connectors': 'connectors', '3901682': 'the API', '7694841.mcp': 'AI agents', '7694841.oauth': 'AI agents', '3467947': 'AI agents',
  '44349': 'the calendar', '3904955': 'test cases', '3904955.says': 'test cases', '3904955.protocol': 'test cases', '3904955.access': 'test cases', '3904955.domains': 'test cases', '3904955.asks': 'test cases', '11550558': 'test cases', '11550558.asks': 'test cases', '3904406.cron': 'loops', '42582.fonts': 'fonts and sizes', '3904641': 'ranges of time', '7817864': 'email', '3904759': 'the left menu' };
const serverPart = file => { const about = SERVER_ABOUT[String(file).replace(/^.*\//, '').replace(/\.js$/, '')]; return 'what the server answers' + (about ? ' about ' + about : ''); };
function want(sources) {
  const lists = new Map(), words = new Map(), split = [];
  for (const { file, src, server: said, head } of sources) {
    const partOf = parts(src, head), server = said === undefined ? !/(^|\/)web\//.test(file) : said;      // (a source handed in with no word on it is the page's when it lies in web/)
    for (const c of calls(src)) {
      if (!c.handle || c.handle !== handleOf(c.text)) continue;
      const had = words.get(c.handle.toLowerCase());
      if (had) { if (oneLine(had.text) !== oneLine(c.text)) split.push([had.text, c.text, file]); continue; }      // one text, and its terms not said the same way in two places
      const part = server ? serverPart(file) : partOf(c.at), key = part.toLowerCase();
      if (!lists.has(key)) { const camel = (part.replace(/[’']/g, '').match(/[A-Za-z0-9]+/g) || []).map(capital).join('').slice(0, 44);
        lists.set(key, { handle: 'Words' + camel, name: ('Words: ' + capital(part)).slice(0, NAME_MAX), cover: picture('PictureOfAText'), under: [['Words', lists.size + 1]], bio: 'The texts of this part of the site, in the order it writes them.', n: 0 }); }
      const list = lists.get(key), name = oneLine(c.text), long = name.length > NAME_MAX;
      words.set(c.handle.toLowerCase(), { handle: c.handle, name: long ? name.slice(0, NAME_MAX - 1) + '…' : name, cover: picture('PictureOfAText'), under: [[list.handle, ++list.n]], bio: long ? name : '', text: c.text });
    }
  }
  return { root: ROOT, lists: [...lists.values()].map(({ n, ...l }) => l), words: [...words.values()], split };
}

// What a text's entity says today, when that is no longer what the source says: null while it is unchanged. `entity` is its
// row on Mench ({ name, bio }); a long text lives in the description, its name being only its beginning.
const kept = (born, entity) => oneLine((born.length > NAME_MAX && entity.bio) || entity.name || '');
function saidNow(word, entity) {
  const born = oneLine(word.text), now = kept(born, entity);
  return now && terms.plain(now) !== terms.plain(born) ? now : null;
}
// ...and whether Mench holds the same words with their terms said another way: with no braces, as before a term had an entity, or with
// others than the code has now. Such a text is written there anew (server.js), so that what a reader of Mench sees is what the site goes by.
const bare = (word, entity) => { const born = oneLine(word.text), now = kept(born, entity); return now !== born && terms.plain(now) === terms.plain(born); };

module.exports = { EXTENSION, NAME_MAX, oneLine, handleOf, calls, wrong, fix, parts, lastHead, sources, serverPart, want, saidNow, bare, ROOT };
