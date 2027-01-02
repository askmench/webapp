// https://mench.com/@3904955 Mench Tests
// No word decides anything: what the site does hangs on an entity or an intent, and never on the words something is called by.
// Run: node wordsdecide.test.js. What Mench is: https://mench.com/about
//
// A word that decides fails in two ways, and nobody sees either: somebody renames the entity on Mench ("Canceled" to
// "Annulée") and its bookings hold their nights again; or the text comes in another language and is taken for something else.
// So this reads every file of the server and of the page with a parser, and finds what looks for words of a language in a text:
// a pattern with words in it, a text that begins or ends with a phrase, one held to be a phrase. Each has to stand below with the
// reason it is no word of ours. A new one is answered in one of these ways, best first:
//   - what is meant is an entity or a list of them: entities.js, apps/3900264.bookings.js, a menu (apps/7748583.js), a reference in an intent
//   - another service says it in words of its own: a line of the skill #KnowWhatOtherServicesMean (theirwords.js)
//   - it is a format, a word this code writes itself, or how something was written long ago: say so below
// The files under OUTSIDE read what another service sends, as it sends it, and hand on entities and fields, or answer in its place as it does: they are left out.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const OUTSIDE = /^(apps\/(3904955\.broke|43017(\.madeup)?|42935|20382|20326|19997|7694820(\.browser)?|7663199(\.browser)?|5707369(\.a2a)?|5711512|6290|3900252\.ratings|3904545|7930792|5840354|5700030|20144\.folder|5706500|12524|7694841\.oauth)|outbound|registry)\.js$/;
// words of formats, not of a language: addresses, kinds of file, tags, keys, how a request is made, statements to the database, names of the platform
const FORMAT = new Set(`post patch form base http https html json true false null javascript svg jpeg webp webm weba woff xlsx ascii select insert update delete table sequence function view schema create replace from where join order group limit append mench interactions links with begin
  image video audio plain markdown application bearer basic textarea button input checkbox radio iframe arrow left right home meta property description content title class href appref iphone ipad ipod macintosh windows cros android linux brave script style width head charame charset nbsp quot apos code strong small mark email time datetime month color font family text null numbers before find name look pmsr
  render github gitlab bitbucket cloudflare googledomains squarespacedns hostinger local localhost internal corp invalid example onion arpa node_modules coverage extension access secret signature password token auth test page browser each else const import public private include auto scroll session menchx`.split(/\s+/));
const REASONS = {
  own: 'a word this code writes itself, on no entity and in no text of Mench',
  born: 'the handle an entity was born with, which never changes',
  old: 'how a view or an intent was written before an entity said it: nothing written since is read by it',
  sent: 'what another service, a browser or the database sends, as it sends it',
  shown: 'it changes how a thing looks and nothing it does, and an unknown word shows it as it is',
  lock: 'it can only hide more: what is private is said by @PrivateValues'
};
const ACCEPTED = {
  own: ['/^(0|none)$/i', '/\\{(Followers|Followings)\\}/', '/^  const views = \\{/', '/^(say|tray)\\.js$/',
    '/^@?personal$/i', '/^last (\\d{1,4})$/', '/^remove/',      // keys the code gives a thing, and reads again
    "r.state === 'not mapped'", "item.event === 'made on Mench'", "got.how === 'no reply in time'", '/^status 5\\d\\d$/', '/texts/',
    '/^apps\\/(\\d+)\\./', '/\\.(?:closest|matches)\\(([^()]*(?:\\([^()]*\\)[^()]*)*)\\)/g', '/^  (?:async )?(?:function|const|let) ([\\w$]+)/', '/const OPENS = \\{([^}]*)\\}/g',      // how the page's code is written, which pageparts.js reads
    "/require\\('\\.\\.?\\/numbers'\\)\\(\\{([\\s\\S]*?)\\}\\)/g", "/\\b(?:decides|longest)\\('([A-Za-z][A-Za-z0-9]*)'/g",      // how a file of an app asks for a number, which apps/7885069.apps.js reads
    '/^#(compose|keep|lead)=/',                                     // the addresses Mench for Chrome opens the site at
    '/^Mench-Chat:\\s*@?(\\w{2,60})\\s*$/im', '/^Mench-Step:\\s*([\\d, ]+)$/im',      // the last lines of a commit: which chat made it, and for what (AGENTS.md)
    '/^free\\b/i',                                             // "Free until 2026-12-15", as the index of models writes a promotion
    '/\\b(?:(?:rights|readers|sitekey)\\.\\w+|(?:can|may[A-Z]\\w*|allowed|holds|seeable|readable|refused|Refuse|lock|unlock|seal\\w*|blind)(?=\\()|(?:LIMITS|limits|private\\w*|secret\\w*|password\\w*)\\b)/g',      // what this code calls whatever looks after who may see or do something: no model changes how often it is asked (apps/3904406.codecheck.js)
    '/\\{\\{today(?:([+-])(\\d{1,4}))?(?::(time|seconds|ms))?\\}\\}/gi', '/\\{\\{(call|time|header:[a-z0-9-]+)\\}\\}/gi',      // a day, as an intent that describes a connector asks for one, and what is signed of a call, as it says that
    '/^(text|number|url|email|tel|date|time|datetime-local|month|color)$/', '/^(node_modules|\\.git|genie|coverage|extension)$/', '/mench\\.append|advisory|nextval|setval|random\\(|FOR UPDATE/'],
  born: ['/^icon[a-z0-9]/', '/^icon/', '/^@?\\s*(say|words)/i', '/(id|username|domain|scope)$/', '/(versions|models)$/', '/(versions|imagemodels|videomodels)$/', '/imagemodels$/', '/videomodels$/', '/soundmodels$/'],
  old: ['/^nobody was asked/', '/^new models were not looked for/', '/^@\\S+ was not updated: /', '/^@\\S+ (updated|stopped|failed): (\\d+) new, (\\d+) changed(?:, (\\d+) gone)?/', '/^no new model/', '/taken off its list|index: [1-9]\\d* facts written/'],
  sent: ['/^(?:Type|Reference|Range|Syntax|URI|Internal|NotFound|InvalidState|InvalidCharacter|HierarchyRequest|DataClone|IndexSize)Error$/', '/JSON|fetch|load failed|networkerror|network|internet|offline|cancell?ed|abort|timed out|hostname|secure connection/i',      // what a browser calls an error, and how each says that no answer came (page/broke.js)
   '/^skill\\.md$/i', '/^license/i', '/\\.(zip|skill)$/i', '/^https:\\/\\/(?:www\\.)?github\\.com\\/([\\w.-]+)\\/([\\w.-]+)(?:\\/(blob|tree|raw)\\/([^/]+)(?:\\/(.+?))?)?\\/?$/i',      // the files of a skill as its open format calls them (https://agentskills.io), and where GitHub keeps one
   '/FontAwesomeKitConfig\\s*=\\s*(\\{[^;]*\\});/', '/(?:^| )(?:fa[lt]?|fad[rlt]?|fass|fas[rlt]|fasd[srlt]|fa-(?:light|thin|duotone|sharp)[a-z-]*)(?= |$)/',      // what Font Awesome calls the settings of a kit, and the styles of an icon
    '/_tool_result$/', '/^models\\//', '/\\/v1beta$/', '/SUCCESS$/',      // how an AI maker writes a block of an answer, a model's address, its own, and a job that is done
    '/\\.(md|mdx|markdown|mdown|txt|rst|adoc|asciidoc|org|textile)$|(^|\\/)readme$/i', '/<(div|blockquote)[^>]*class="[^"]*gmail_(quote|attr)[^"]*"[\\s\\S]*$/i',      // the kinds of file that hold words, and what Gmail calls a quoted mail in a page
    '/throttl|too many|rate exceeded|sending rate/i', '/quota|SendingPaused|AccountSuspended/i',      // Amazon and Twilio, asked to send faster or more than they let
    '/^\\W*(start|unstop)\\W*$/i',                             // the two words Twilio itself takes to text a phone again
    '/\\b(mutation|subscription)\\b/', '/^authorization\\s*:/i',      // how GraphQL begins what changes something, and the header a key stands in
    '/<\\/?(?:p|div|h[1-6]|li|[uod]l|dt|dd|table|tr|t[dh]|section|article|header|footer|nav|main|aside|form|blockquote|pre|center|[bh]r|heading|marginalnote|label|historicalnote)\\b[^>]*>/gi',      // the tags of a page that begin a line, and those of the acts of Canada as their government hands them out
    '/^(subject|title)\\s*:\\s*/i', '/statement timeout|canceling statement/i', '/AccessDenied|not authorized/i', '/^timeout exceeded when trying to connect/'],
  shown: ['/, a menu of the site\\.$/', '/^Data\\s+/i'],
  lock: ['/(secret|token|password|passcode|api ?key|\\bauth\\b|credential|private ?key|\\bsid\\b)/i']
};
const acorn = require('./tools/words.js').findAcorn(), files = [];
if (!acorn) { console.log('wordsdecide: not read (no parser here: npm install brings acorn)'); process.exit(0); }
for (const dir of ['.', 'apps', 'page']) for (const f of fs.readdirSync(path.join(__dirname, dir)).sort()) if (/\.js$/.test(f) && !/\.test\.js$|^tray\.js$/.test(f)) files.push(dir === '.' ? f : dir + '/' + f);

// the words of a language a pattern looks for: its runs of four letters and more, with classes, escapes, the names of groups and of the database's tables left out
const wordsIn = src => (src.replace(/\bactive_(?:entities|intents|links)\b|\\[pP]\{[^}]*\}|\\u[0-9a-fA-F]{4}|\\x[0-9a-fA-F]{2}|\\[a-zA-Z]|\(\?<[^>]+>|\[[^\]]*\]/g, ' ').match(/[A-Za-z]{4,}/g) || []).filter(w => !FORMAT.has(w.toLowerCase()));
const deciding = src => { const bare = src.replace(/\\[bsw]/g, ''); return wordsIn(src).length > 0 && (/[A-Za-z]{3,}\??\)?\|\(?[A-Za-z]{3,}/.test(bare) || /[A-Za-z]{3,}(\\s[+*]?| )[A-Za-z]{2,}/.test(src) || /[a-z]{4,}\)?\$$/.test(src) || /^\^?[a-z]{4,}/i.test(src)); };
function found(src) {
  const out = []; let ast;
  try { ast = acorn.parse(src, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, allowHashBang: true, locations: true }); }
  catch (e) { ast = acorn.parse('(async function(){' + src + '\n})', { ecmaVersion: 'latest', locations: true }); }
  const says = n => n && n.type === 'Literal' && typeof n.value === 'string' && /[A-Za-z]{3,} [A-Za-z]{2,}/.test(n.value), text = n => src.slice(n.start, n.end);
  const visit = n => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Literal' && n.regex && deciding(n.regex.pattern)) out.push([n.loc.start.line, '/' + n.regex.pattern + '/' + n.regex.flags]);
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && ['startsWith', 'endsWith', 'includes', 'indexOf'].includes(n.callee.property.name) && says(n.arguments[0]) && n.callee.object.type !== 'ArrayExpression') out.push([n.loc.start.line, text(n)]);
    if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator) && (says(n.left) || says(n.right))) out.push([n.loc.start.line, text(n)]);
    for (const k of Object.keys(n)) { const v = n[k]; if (k === 'loc') continue; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); }
  };
  visit(ast); return out;
}
// what it is there to find, and what it leaves alone
for (const was of ["/finish|cancel/i.test(t.state)", "/minutes$/.test(handle)", "/^\\s*(stop|unsubscribe|cancel)\\s*$/i.test(last.words)", "value.startsWith('Under way: started')", "say === 'Suggested from the name'"]) assert.strictEqual(found(was).length, 1, was);
for (const fine of ["/^[a-z0-9]+$/.test(x)", "/\\.(png|jpe?g|webp)$/.test(name)", "/^(INPUT|TEXTAREA)$/.test(el.tagName)", "['a b', 'c d'].includes(x)", "x === 'canceled'", "'one text'"]) assert.strictEqual(found(fine).length, 0, fine);

const fresh = [], met = new Set(), known = new Set(Object.entries(ACCEPTED).flatMap(([why, list]) => { assert.ok(REASONS[why], why + ' is no reason'); return list; }));
for (const f of files) if (!OUTSIDE.test(f)) for (const [line, what] of found(fs.readFileSync(path.join(__dirname, f), 'utf8'))) if (known.has(what)) met.add(what); else fresh.push(f + ':' + line + '  ' + what);
const gone = [...known].filter(x => !met.has(x));
assert.deepStrictEqual(fresh, [], 'a word decides here. Hang it on an entity, or on a line of #KnowWhatOtherServicesMean, or say at the top of wordsdecide.test.js why it is no word of ours:\n  ' + fresh.join('\n  '));
assert.deepStrictEqual(gone, [], 'no longer in the code: take it off the list in wordsdecide.test.js:\n  ' + gone.join('\n  '));
console.log('wordsdecide: ' + files.length + ' files, ' + met.size + ' patterns with a reason, no word that decides: 1 test passed');
