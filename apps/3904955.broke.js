// @ts-check
// App 3904955 on mench.com: Mench Tests (@TestCases). What breaks on a page, on anybody's phone or computer. What Mench is, in full: https://mench.com/about
'use strict';
/* An error of the page's code is a line in the console of somebody's browser, and they see that a press does nothing. So the page tells the server when one comes (page/broke.js), and it is heard here as an error
   of the server is (3904955.errors.js): what comes as often within a day as @ErrorsOfAKind says fails a test, and so becomes a task, or is mended by the loop that repairs errors (3904406.repair.js).

     the page tells     what the browser says of it, the lines of the code it came through, which app was open, and whether the screen is touched. It is sent without the cookie that says who is signed in
     the server keeps   what it finds in its own code: the line, by the file and the version the browser names, with the function it stands in and the entity whose file that is; the app that was open; and
                        the kind of device (@DeviceKinds), as every browser says it with each request. Of what the browser says only the words every browser has for such an error, and the names that stand
                        in that line of the code. Anything else could be somebody's, or a sentence that whoever sent it wants an AI model to read, and is left out: "…"
     left out           an error of another script, such as an extension; one of a page that is older than the code that runs now, which may be mended since; what was no answer at all; and what comes from
                        one address more often than @ErrorsHeardFromOneAddressAnHour says

   So nothing here says who it was. */
const parts = require('../pageparts'), often = require('../often'), { ofFile } = require('./6287.code');
const MAY = require('../numbers')({ address: 'ErrorsHeardFromOneAddressAnHour' }), N = Number, DEEP = 12;      // DEEP: how many of the lines it came through are looked at
/** @typedef {{ file: string, line: number }} Place */

// What the browsers say of one and the same mistake, each in its own words, and the words all of them are given here. The name in it is the last of a path: a.b.c → c
const LAST = (/** @type {string} */ path) => (/([\w$]+)$/.exec(path) || ['', '…'])[1], READS = (/** @type {string} */ name) => "Cannot read properties of undefined (reading '" + name + "')";
/** @type {[RegExp, (...m: string[]) => string][]} */ const ALIKE = [
  [/^Cannot (?:read|set) propert(?:y|ies) (?:of (?:undefined|null) \((?:reading|setting) )?'([^']*)'.*$/, (_, name) => READS(LAST(name))],
  [/^(?:undefined|null) is not an object \(evaluating '(.*)'\).*$/, (_, path) => READS(LAST(path))],
  [/^can't access property "([\w$]*)",? .* (?:undefined|null).*$/, (_, name) => READS(name || '…')],
  [/^(.*?) is not a function\b.*$/, (_, path) => LAST(path) + ' is not a function'],
  [/^(?:Can't find variable: ([\w$]+)|([\w$]+) is not defined).*$/, (_, a, b) => (a || b) + ' is not defined'],
  [/^(.*?) is not iterable\b.*$/, (_, path) => LAST(path) + ' is not iterable'],
  [/^(?:Cannot access|can't access lexical declaration) '([\w$]+)' before initialization.*$/, (_, name) => "Cannot access '" + name + "' before initialization"],
  [/^(?:Maximum call stack size exceeded|too much recursion).*$/, () => 'Maximum call stack size exceeded'],
  [/^(?:Assignment to constant variable|Attempted to assign to readonly property|invalid assignment to const).*$/, () => 'Assignment to constant variable']
];
// The words browsers say errors with
const WORDS = new Set(('a an the is are as at be been in it its of on or to too by with without no not and for from this that which than more only already '
  + "can cannot can't could did do does access read reading set setting convert destructure property properties undefined null nan object objects function functions variable constant constructor iterable iterator defined declared before after "
  + 'initialization assignment assign readonly maximum minimum call stack size exceeded much recursion invalid value values time date array length count regular expression flags group reduce empty initial '
  + 'unexpected token identifier reserved word keyword string number symbol template end input missing unterminated expected pattern match found failed execute node nodes child parent document element elements '
  + 'inserted insert removed remove new one here state type error argument arguments parameter required present requires range must between structure circular converting key keys used weak map illegal operation invocation '
  + 'selector valid character characters contains attribute name index super class return statement await async').split(' '));
const ANSWER = /\.json\(\)|JSON\.parse/, NO_ANSWER = /expected pattern/;      // a line that reads an answer, and how Safari says that it was none: no fault of the page

/** What a browser said of an error, in words that say nothing but what is wrong in the code: each of the browsers' own, or a name of that line. '' where nothing is left of it @param {any} said @param {string} line the line it broke in */
function words(said, line) {
  let text = String(said || '').slice(0, 400).split('\n')[0].replace(/^Uncaught (?:\(in promise\) )?/, '').replace(/^\w*(?:Error|Exception): /, '').trim();
  for (const [is, as] of ALIKE) if (is.test(text)) { text = text.replace(is, as); break; }
  const names = new Set(line.match(/[A-Za-z_$][\w$]*/g) || []); let all = 0, kept = 0;
  const out = text.replace(/[^\s"'“”‘’`(),.:;=<>{}[\]|&!?+*/\\-]+/g, w => { all++; if (!WORDS.has(w.toLowerCase()) && !names.has(w)) return '…'; kept++; return w; }).replace(/…(?:[\s.,'"“”:;/=-]*…)+/g, '…').replace(/\s+/g, ' ').slice(0, 160).replace(/[\s.:,]+$/, '');
  return kept * 2 > all ? out : '';                         // (a sentence most of whose words no browser says is none of theirs)
}
/** The line of this code that a browser names, { file, line }: by the address of the script, as it is sent now, and its line there. Null where it is no script of ours, or another version of one @param {any} address @param {any} line @returns {Place | null} */
function placeOf(address, line) {
  const m = /^\/app(?:\.(\d+(?:\.browser)?))?\.js\?v=([0-9a-f]{10})(?:-[\w-]*)?$/.exec(String(address || '')), id = m ? m[1] || '' : '', n = N(line); if (!m || !Number.isInteger(n) || n < 1) return null;
  if ((id ? parts.said().v[id] : parts.shared()) !== m[2]) return null;
  return id.includes('.') ? { file: 'apps/' + id + '.js', line: n } : parts.sentAt(n, id);
}
/** What a line of the code stands in: the function or the name that begins above it, or the beginning of the line that does where it has none @param {string[]} lines @param {number} line */
function within(lines, line) {
  for (let i = Math.min(line, lines.length) - 1; i >= 0; i--) {
    const l = lines[i]; if (!/^ {0,2}[^\s)}\]/*]/.test(l)) continue;      // (what goes on from the line above, ends something, or is a comment)
    const m = /^ *(?:async )?(?:function\*?|const|let|class) ([\w$]+)/.exec(l) || /^ *([\w$]+\.[\w$]+) = /.exec(l); return m ? m[1] : l.trim().slice(0, 90).trim();
  }
  return '';
}

/* A kind of such an error says where it was: "… is not a function, in taskRow (apps/1.page.js), called in tasks (apps/2.page.js)". `placesIn` reads it back, for whoever mends it: [{ name, file }] */
const IN = ', in ', BY = ', called in ', at = (/** @type {Place} */ p) => (within(parts.read(p.file).split('\n'), p.line) || '…') + ' (' + p.file + ')';
const placesIn = (/** @type {string} */ kind) => { const i = kind.indexOf(IN), by = kind.lastIndexOf(BY), cut = [i < 0 ? '' : kind.slice(i + IN.length, by > i ? by : undefined), by > i && i >= 0 ? kind.slice(by + BY.length) : '']; return cut.map(x => /^(.*) \(([\w./-]+)\)$/.exec(x)).filter(m => m !== null).map(m => ({ name: m[1], file: m[2] })); };

/** `came`: one more error of a kind is heard (3904955.errors.js). `app`: the number of an app, by the handle it was born with, or 0. `device`: what kind of phone or computer a browser is on, as it says with every request, among the keys of the menu DeviceKinds
    @param {{ came: (kind: string, at: { of: number, app: number, on: string }) => any, app: (born: string) => Promise<any>, device?: (agent: any, touched: boolean) => string, now?: () => number }} at */
const pages = ({ came, app, device = deviceOf, now = Date.now }) => {
  const hears = often(() => MAY.address, { now });
  /** POST /api/broke { is, says, at: [[address, line], …], app, touch }: something broke on a page. It answers the same whatever becomes of it, so it tells nobody what is kept @param {any} body @param {{ from: string, agent?: any }} by */
  async function told(body, { from, agent }) {
    const list = (Array.isArray(body.at) ? body.at : []).slice(0, DEEP).filter(Array.isArray).map((/** @type {any[]} */ [address, line]) => placeOf(address, line)), first = list[0]; if (!first || !hears(from)) return { ok: true };
    const line = parts.read(first.file).split('\n')[first.line - 1] || '', says = ANSWER.test(line) && NO_ANSWER.test(String(body.says)) ? '' : words(body.says, line); if (!says) return { ok: true };
    // what broke in a part every page shares was handed something by an app, as a rule: the first line of an app's own on the way there is said with it
    const own = first.file.startsWith('apps/') ? null : list.find((/** @type {Place | null} */ p) => p && p.file.startsWith('apps/'));
    came(says + IN + at(first) + (own ? BY + at(own) : ''), { of: N(ofFile((own || first).file)) || 0, app: body.app ? N(await app(String(body.app).slice(0, 60)).catch(() => 0)) || 0 : 0, on: device(agent, body.touch === true) });
    return { ok: true };
  }
  return { told };
};
/** What kind of phone or computer a browser is on: a key of the menu DeviceKinds. An iPad says it is a Mac, and is the only one that is touched @param {any} agent @param {boolean} touched */
function deviceOf(agent, touched) {
  const a = String(agent || ''); return /iPhone|iPod/.test(a) ? 'iphone' : /iPad/.test(a) || (/Macintosh/.test(a) && touched) ? 'ipad' : /Android/.test(a) ? 'android' : /Macintosh/.test(a) ? 'mac' : /Windows/.test(a) ? 'windows' : 'other';
}
module.exports = Object.assign(pages, { words, placeOf, within, placesIn, deviceOf });
