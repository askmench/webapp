// words in a string, a pattern, a comment and a document
const R = require('./rules.js');
const PLAIN = /^(user|post|note|source)s?$/i, W = /user|post|note|source/i;
/* ---------- what stands for something else in prose ---------- */
const PHRASES = [/open[- ]source[ds]?/gi, /type notes?/gi, /(a )?server(?:'s)? sources?/gi, /in the sources \(the page/g, /every source of the server/g, /than in the source\b/g, /as the source has it, until/g, /found in the sources\b/g, /source of truth/gi, /sources of truth/gi, /source code/gi, /\bsource text\b/gi, /user[- ]agents?/gi, /(?<!or )(?<!and )user ?names?(?![A-Za-z_])/gi, /voice notes?/gi, /community notes?/gi, /(cleaning|guest|payroll|private|house|internal|release|foot|side|reservation|owner's|team's) notes?/gi, /\bnotes? (under a report|of the team's|to them)/gi, /\btakes? note\b/gi,
  /(?:^|[.:;] )Note that\b/g, /\bpost office\b/gi, /\bHTTP POST\b/g, /\b(POST|GET|PATCH|PUT|DELETE) [/.h]\S*/g, /https?:\/\/(?!mench\.com)[^\s)'"`]+/g, /MIT-licen\w+/g, /sources? (its|their) prices/g, /Font Awesome's? user/g, /(ChatGPT|Claude|WhatsApp|Meta|Google|GitHub|IAM|AWS)('s)? users?/g, /blog posts?/gi, /LinkedIn posts?/gi];
// files whose comments mean something else by a note, or by a source
const NO_NOTE = /^(apps\/(3541686\.messaging|43017|42935|20382|5707023|7687070|5840354|3900264|3900252\.ratingsread|3900164\.pmsimport|3541686\.page|43758)|portfolio|say|words\.js|tools\/words|web\/icons)/;
const NO_SOURCE = /^(types|apps\/(3541686|3895802|43017|7663199|7691979\.checkout|3900242|5699101|3904545)|words\.js|say|tools\/|sources\.test|layout\.test|sendpreview\.test|escape\.test|page\/portfolio|portfolio|extension\/(read|snap))/;
const CODEISH = /[_$]|[a-z][A-Z]|-/;
function hide(text, res) { const held = []; for (const re of res) text = text.replace(re, m => { held.push(m); return '\uE000' + (held.length - 1) + '\uE001'; }); return { text, back: s => { for (let i = 0; i < 4 && s.includes('\uE000'); i++) s = s.replace(/\uE000(\d+)\uE001/g, (_, n) => held[n]); return s; } }; }
const articles = s => s.replace(/(?<![A-Za-z0-9_#@.-])(?<![A-Za-z]['’])([Aa])(?=(?:[ \t]|\r?\n[ \t]*(?:\/\/|\*|\|)?[ \t]*)(?:<b>|[`"'“*_[({])*(?:intent|entit)(?!\w*\())/g, '$1n');
/** @param {string} text @param {string} file @param {{ note?: boolean, source?: boolean }} [o] */
function prose(text, file, o = {}) {
  const f = file.replace(/^web\//, ''), noNote = o.note === false || NO_NOTE.test(f), noSource = o.source === false || NO_SOURCE.test(f);
  const h = hide(text.replace(/Knowledge Sources/g, 'Knowledge').replace(/New (Note|Source) window/g, (m, w) => w === 'Note' ? 'New window' : 'New Entity window').replace(/\b(New) Note\b(?! reservation)/g, '$1').replace(/Note Editor/g, 'Editor'), PHRASES);
  let s = h.text.replace(/(?<![@#\w$])[A-Za-z][A-Za-z0-9_$]*(?:-[A-Za-z0-9_$]+)*/g, w => {
    if (!W.test(w) || R.KEEP.has(w)) return w;
    if (/^https?$/.test(w)) return w;
    if (PLAIN.test(w)) { if (/^note/i.test(w) && noNote) return w; if (/^source/i.test(w) && noSource) return w; if (w === 'POST') return w; return R.like(w, R.PART[w.toLowerCase()]); }
    if (Object.hasOwn(R.GLUED, w)) return R.GLUED[w];
    if (/^[A-Z][a-z]+([A-Z]|$)/.test(w) || /^API[A-Z]/.test(w)) return w;      // a birth, a field of a PMS
    if (!CODEISH.test(w)) return w;                                  // resource, notebook, posted
    return R.parts(w).map(p => { const to = R.PART[p.toLowerCase()]; if (!to) return p; if (/note/i.test(p) && noNote) return p; if (/source/i.test(p) && noSource) return p; return R.like(p, to); }).join(''); });
  return h.back(articles(s));
}
const comment = (text, file) => /^\s*@ts-/.test(text) ? text : prose(text, file);
/* ---------- a text of the site: what stands in braces ---------- */
const TERM = { note: 'intent', notes: 'intents', Note: 'Intent', Notes: 'Intents', source: 'entity', sources: 'entities', Source: 'Entity', Sources: 'Entities', 'a note': 'an intent', 'A note': 'An intent', 'a source': 'an entity', 'A source': 'An entity', 'New Note': 'New', 'Note Editor': 'Editor', 'Source Editor': 'Entity Editor', 'Knowledge Sources': 'Knowledge' };
const site = text => text.replace(/\{([A-Za-z][A-Za-z ]*)\}/g, (all, k) => Object.hasOwn(TERM, k) ? '{' + TERM[k] + '}' : all);
/* ---------- strings ---------- */
const ICON = /=== '(?:placed|follow)' \? \[$|r\.counts\.followers, $|'\/@' \+ ME\.handle, '', $|o\.pin === 'user' \? $|PMSCompanyOf'\) \|\| \{\}\)\.cover, $|(?:\bicon|\bic|\bfa)\((?:[^()]*(?:\? *|: *|\|\| *))?$|coverIcon\((?:[^()]|\([^()]*\))*(?:, *|\? *|: *)$|pic\((?:[^()]|\([^()]*\))*(?:, *|\|\| *|\? *|: *)$|, (?:who|g\.you) \? $|\? 'user' : $|'plug' : $|\bor = $|PF_KIND\[[^\]]*\] \|\| $|Guests: $|inviteLink: $|mergeUsers: $|'heart', 'hand-holding-heart', $|'hand-holding-heart', 'users', $|team: $|crew: $|friends: $/;
const ROLE = /\brole(?:: | === | !== |\) ?=== ?)$|\bfrom: $|author: \{ role: |m\.r === 'u' \? $|\bby === $|=== 'user' \|\| by === $/;
const BIRTH = /(?:\bW|\bH|\btile|\bbornAs|\bhas)\($|\btile\('[a-z]+', $/;
const DATA = /data-vcopyuser|data-newuser/;
const EXTERNAL = { 'apps/7663199.browser.js': /./, 'web/icons.js': /./, 'apps/43017.js': /^'(users?|\/users|\/posts)'$/, 'apps/43017.test.js': /^'(\/users|\/posts)'$|\/users|\/posts/, 'apps/3904529.js': /^'\/users\/me/, 'apps/3904529.test.js': /\/users\/me/, 'extension/read.js': /^'\.post'$|website online post|^\/\(doubleclick/, 'apps/5840354.js': /^\//, 'extension/content.js': /^\/|^'user'$/, 'apps/7663199.browser.test.js': /./, 'apps/5707369.js': /^'user'$/, 'apps/3303.js': /^'\/user/, 'apps/3303.test.js': /./, 'terms.js': /./ };
const TEXT = /\b[THMS]x\('[A-Za-z0-9]*', $/;
function string(v, file, src, tok) {
  if (/^['"`]Say[A-Z0-9]/.test(v)) return v;
  const before = src.slice(Math.max(0, tok.start - 120), tok.start);
  if (v[0] === '"' && TEXT.test(before)) return site(v);
  if (R.STAY.test(file) || EXTERNAL[file] && EXTERNAL[file].test(v)) return v;
  if (/\bmade\($/.test(before) && / /.test(v)) return v[0] + prose(v.slice(1, -1), 'x', {}) + v[0];      // what is kept in memory, said in words
  if (tok.kind === 'string') { const bare = v.slice(1, -1);
    if (Object.hasOwn(R.BY_ID, bare) && (BIRTH.test(before) || /\bpic\($/.test(before))) return v[0] + R.BY_ID[bare] + v[0];
    if (/^users?$/.test(bare) && (ICON.test(before) || ROLE.test(before))) return v; }
  if (file === 'related.test.js') return v.replace(/\bp_(user|post)_(in|out)\b|\b(user|post)_(in|out)\b|\bmench\.(users|posts)\b/g, w => w.split('.').map(p => R.name(p, file)).join('.')).replace(/^'(post|user)s?'$/, w => "'" + R.name(w.slice(1, -1), file) + "'");
  if (tok.kind === 'regexp' && /^wordsdecide|^words\.test|^terms\.test/.test(file)) return v;
  const urls = hide(v, [/User-agent/gi, /https?:\/\/(?!mench\.com|\$\{)[^\s'"`<>)]+/g, /open[- ]source/gi, /source of truth/gi, /voice notes?/gi, /user name/gi, /role: ?"user"/g, /"role": ?"user"/g, /<source\b/g]);
  // what a test expects a person to be told is a sentence: it says the new words whatever the file is about
  const said = /\.test\.js$/.test(file) && tok.kind !== 'template' && / /.test(v) && !/mench\.|SELECT|class=|=> /.test(v);
  let s = urls.text.replace(/(?<![\w$])[A-Za-z][A-Za-z0-9_$]*(?:-[A-Za-z0-9_$]+)*/g, (w, i, whole) => {
    if (!W.test(w) || w === 'POST') return w;
    const c = R.kept(file), around = whole.slice(Math.max(0, i - 40), i) + '⟪' + w + '⟫' + whole.slice(i + w.length, i + w.length + 30);
    if ([...(c || []), ...R.KEEP_ALL].some(re => re.test(before.slice(-40) + around))) return w;
    if (/class="[^"]*$/.test(whole.slice(0, i)) && /^notes?$/.test(w)) return w;            // the look of a hint, and of the notifications
    if (whole[i - 1] === '@' || whole[i - 1] === '#') return /^[a-z]+$/.test(w) && /^(note|source|post|user)s?$/.test(w) && /[ "'(]/.test(whole[i - 2] || ' ') ? w : w;
    return R.name(w, file, { all: said || R.forced(file, before.slice(-40) + around) }); });
  s = articles(s); if (/\.test\.js$/.test(file)) s = s.replace(/New (Note|Intent)(?![A-Za-z])/g, 'New').replace(/(Note|Intent) Editor/g, 'Editor');
  return urls.back(s);
}
module.exports = { prose, comment, string, site, articles, TERM };
