// chain, ledger and void in what is written for a person: a comment, a document, the name of a test, a line of the log
const R = require('./rules.js');
const NL = '(?:[ \\t]+|[ \\t]*\\r?\\n[ \\t]*(?:\\/\\/|\\*(?!\\/)|--|\\|)?[ \\t]*)';
// a phrase, its words parted by a space or by the end of a line; what takes its place keeps the end of the line where it stood
const re = (s, flags = 'g') => new RegExp(s.replace(/ /g, NL), flags);
const put = (text, from, to) => text.replace(from, (...m) => { const all = m[0]; let out = typeof to === 'function' ? to(...m) : to.replace(/\$(\d)/g, (_, i) => m[+i] || ''); const nl = /[ \t]*\r?\n[ \t]*(?:\/\/|\*(?!\/)|--|\|)?[ \t]*/.exec(all); if (!nl || /\n/.test(out)) return out;
  const k = all.slice(0, nl.index).trim().split(/\s+/).length, w = out.split(' '); if (w.length < 2) return nl.index === 0 ? nl[0] + out : (all.slice(nl.index + nl[0].length).length > 0 && k ? nl[0] + out : out); const at = Math.min(k, w.length - 1); return w.slice(0, at).join(' ') + nl[0] + w.slice(at).join(' '); });
/* ---------- names of the code, wherever they are spoken of ---------- */
const CODE = [
  [/\bmench\.chains_(?=<)/g, 'mench.interactions_'], [/`chains`/g, '`interactions`'], [/@ChainUserCreator\b/g, '@InteractionCreator'],
  [/\bmench\.chains_(postfix)\b/g, 'mench.interactions_$1'], [/\bmench\.chains\b/g, 'mench.interactions'], [/\bchains_([a-z]\w*)/g, 'interactions_$1'], [/\bdocs\/ledger\.md\b/g, 'docs/interactions.md'], [/\btools\/ledger\.js\b/g, 'tools/interactions.js'],
  [/\bledgerorder(\.thread)?(\.test)?\.js\b/g, 'listorder$1$2.js'], [/\bledger(\.test)?\.js\b/g, 'interactions$1.js'], [/\bledger\.md\b/g, 'interactions.md'], [/\.\/ledgerorder\b/g, './listorder'], [/\.\/ledger\b/g, './interactions'],
  [/\bledgerOrder\b/g, 'listOrder'], [/\bLEDGER\b/g, 'LEGEND'], [/\bVOID\b/g, 'REMOVAL'], [/\bMench\.Chain\b/g, 'Mench.Interaction'], [/\bp_voids\b/g, 'p_replaces'], [/`voids`/g, '`replaces`'], [/\bvoids\?: any\b/g, 'replaces?: any'], [/\{ voids \}/g, '{ replaces }'], [/, voids \}/g, ', replaces }'], [/\bvoids (?==>)/g, 'replaces '], [/\bvoids(?=: )/g, 'replaces'], [/\bvoids(?= =>)/g, 'replaces'],
  [/\/api\/chains\b/g, '/api/interactions'], [/\/ledger\.json\b/g, '/numbers.json'], [/`state=` is `live` or `voided`/g, '`state=` is `live` or `archived`'], [/state=live\|voided/g, 'state=live|archived'], [/(\{[^{}]*)\bchains\b(?=[^{}]*\})/g, '$1interactions'],
];
const births = s => s.replace(/@([A-Za-z]+)\b/g, (m, h) => Object.hasOwn(R.BIRTHS, h) ? '@' + R.BIRTHS[h] : h === 'ideachains' ? '@Interactions' : /^chain[a-z]+$/.test(h) && R.PAGEWORD[h] ? '@' + R.PAGEWORD[h] : m).replace(/#([A-Za-z]+)\b/g, (m, h) => Object.hasOwn(R.TAGS, h) ? '#' + R.TAGS[h] : m);
/* ---------- a removal, or one in the place of another ---------- */
const VOIDS = [
  ['the link is voided under the ledger\'s writer lock', 'the link is taken back under the writer lock'], ['whether a later chain voided it', 'whether a later interaction replaced or removed it'], ['live: no later chain voids it\\. voided: one does', 'live: no later interaction replaced or removed it. archived: one did'],
  ['chains that only void another', 'interactions that only remove another'], ['(limit|link) before(?: it)? is voided', '$1 before it is replaced'], ['Setting another voids the one before', 'Setting another replaces the one before'], ['a voided one included', 'an archived one included'], ['taken back, voided', 'taken back, removed'],
  ['old key\'s link is voided', 'old key\'s link is taken back'], ['its key are voided', 'its key are taken back'], ['voids its place on', 'takes back its place on'], ['token voided\\.', 'token taken back.'], ['a void of the old one', 'a removal of the old one'], ['the chain it voids', 'the interaction it replaces'], ['voids the follow', 'takes back the follow'],
  ['Revoking a key voids the link', 'Revoking a key takes back the link'], ['link was voided by hand', 'link was taken back by hand'], ['that voids this one', 'that replaces this one'], ['a list of views that voids as the ledger does', 'a list of views, where one takes the place of another as on Mench'], ['one that replaces another voids it', 'one that replaces another archives it'],
  ['voided when all is well', 'taken back when all is well'], ['voids the old link and writes', 'takes back the old link and writes'], ['no longer picked are voided', 'no longer picked are taken back'], ['back, it is voided', 'back, it is removed'], ['and voided by whoever takes', 'and removed by whoever takes'], ['voids their own link', 'takes back their own link'],
  ['voids their own earlier one', 'replaces their own earlier one'], ['Voided when', 'Taken back when'], ['Voided, it keeps none', 'Taken back, it keeps none'], ['those voided, and', 'those taken back, and'], ['\\(the link voided\\)', '(the link taken back)'], ['Disconnect voids it', 'Disconnect takes it back'], ['stays on the ledger, voided', 'stays on Mench, archived'],
  ['voids both', 'takes back both'], ['voiding the entity\'s own version', 'replacing the entity\'s own version'], ['voiding the old one', 'replacing the old one'], ['the (version|chain) it voids', (m, w) => 'the ' + (w === 'chain' ? 'interaction' : w) + ' it replaces'], ['the voids of the last seven days', 'the removals of the last seven days'], ['counted with the voids', 'counted with the removals'],
  ['A new one voids the one before; voided, there is no limit', 'A new one replaces the one before; taken back, there is no limit'], ['one that is gone is voided', 'one that is gone is taken back'], ['a removal is a void, and each', 'a removal is one that takes it away, and each'], ['voids the one before', 'replaces the one before'], ['voids the old one', 'replaces the old one'], ['voids the first entity\'s own version', 'replaces the first entity\'s own version'], ['voids the entity\'s own version', 'replaces the entity\'s own version'],
  ['with its chain voided', 'with its interaction removed'], ['voids every link that turned it on', 'takes back every link that turned it on'], ['or a link of these voided\\)', 'or one of these links removed)'], ['until a chain voided it\\)', 'until it was taken back)'], ['by voiding every link that set it', 'by taking back every link that set it'], ['given up voids that link', 'given up takes back that link'], ['links to void', 'links to take back'],
  ['void the ones that left', 'take back the ones that left'], ['voids the ones that left', 'takes back the ones that left'], ['the old one is voided', 'the old one is archived'], ['is a chain that voids it', 'is an interaction that removes it'], ['again voids it', 'again takes it back'], ['the one before is voided', 'the one before is replaced'], ['a new link that voids it', 'a new link that replaces it'], ['Off voids those links', 'Off takes back those links'],
  ['own link voided', 'own link taken back'], ['what taking it back voids', 'what taking it back removes'], ['taken back \\(voided\\)', 'taken back'], ['voids the link', 'takes back the link'], ['the voided chain still holds', 'the interaction that was taken back still holds'], ['is voided and its member told', 'is taken back and its member told'], ['Include, Void, Mention', 'Include, Removal, Mention'],
  ['not by a void of its chain either', 'not by a removal of its interaction either'], ['appends its void', 'takes it back'], ['Voids a link', 'Removes a link'], ['no slots, voids set', 'no slots, replaces set'], ['nothing voids', 'nothing replaces or removes'], ['one that nothing voids', 'one that nothing replaces or removes'], ['a voided entity', 'a removed entity'], ['the void type', 'the removal type'],
  ['<void type>', '<removal type>'], ['the chain this one voids', 'the interaction this one replaces'], ['taking an import back voids', 'taking an import back removes'], ['a void', 'a removal'], ['A void', 'A removal'],
];
/* ---------- the list of all that happened, and Mench itself ---------- */
const LEDGERS = [
  ['the ledger\'s writer lock', 'the writer lock'], ['the ledger\'s one lock', 'the one lock'], ['the ledger page', 'History'], ['The ledger page', 'History'], ['the whole ledger', 'all of Mench'], ['The whole ledger', 'All of Mench'], ['a ledger page', 'a page of History'], ['([Tt])he ledger chain by chain', (m, t) => (t === 'T' ? 'Every' : 'every') + ' interaction, one after another'],
  ['(on|against|of|from) a real ledger', '$1 a real database'], ['(On|Against) a real ledger', '$1 a real database'], ['real ledger', 'real database'], ['(a|the) scratch ledger', '$1 scratch database'], ['a (local |)PostgreSQL ledger', 'a $1PostgreSQL database'], ['test ledger', 'test database'],
  ['(needs?|has|have|with|without|asks?|on|of) no ledger', '$1 no database'], ['reads? no ledger', 'reads nothing of Mench'], ['no ledger is read here', 'nothing of Mench is read here'], ['pure, no ledger', 'pure: no database'], ['Pure: no ledger', 'Pure: no database'], ['no ledger', 'no database'], ['a ledger of (its|our) own', (m, w) => 'a Mench of ' + w + ' own'],
  ['Mench\'s ledger', 'Mench'], ['the Mench ledger', 'Mench'], ['Mench ledger', 'Mench'], ['today\'s ledger', 'what Mench holds today'], ['whose ledgers change', 'whose Mench changes'], ['ledgers', 'Menches'],
];
const LINKS = [
  ['on the Mench chain', 'on Mench'], ['to the Mench chain', 'to Mench'], ['of [Ss]earch and of the ledger', 'of Search and of History'],
  ['one intent chain and one link chain per reference', 'one interaction for the intent and one for each reference'], ['one intent chain, one link chain for every reference', 'an interaction for the intent, and one for every reference'], ['a link chain of its own', 'a link of its own'], ['link chains', 'links'], ['link chain', 'link'],
  ['never chain by chain', 'never one interaction after another'], ['chain by chain', 'one interaction after another'], ['On the chain\\.', 'On Mench.'], ['its links on the chain', 'its links in History'], ['is on the chain with', 'is on Mench with'], ['a loop intent on the chain', 'a loop intent on Mench'], ['the site and its chain to work', 'the site and Mench to work'], ['from the chain as it is', 'from Mench as it is'],
  ['the frontend chain through Mench', 'the frontend through Mench'], ['in the chain\'s own app', 'in the interaction\'s own app'],
];
const like = (w, to) => /^[A-Z]/.test(w) ? to[0].toUpperCase() + to.slice(1) : to;
const open = [];      // what the rules leave: read by hand
function prose(text, file) {
  let s = births(text); for (const [a, b] of CODE) s = s.replace(a, b);
  if (/^tools\/words\.js$/.test(file)) s = s.replace(/joined chain/g, 'joined text').replace(/a bigger chain/g, 'a bigger text').replace(/the whole chain/g, 'the whole text').replace(/a chain's value/g, 'the value of a joined text').replace(/this chain\b/g, 'this text').replace(/the chain\b/g, 'the text');
  for (const [a, b] of [...VOIDS, ...LINKS, ...LEDGERS]) s = put(s, re('(?<![\\w@#.])' + a + '(?![\\w])'), b);
  // the ledger is Mench
  s = s.replace(new RegExp('( ?)\\b[Tt]he(' + NL + ')ledger\\b', 'g'), (m, sp, ws) => /\n/.test(ws) ? ws + 'Mench' : sp + 'Mench');
  s = s.replace(/(?<![\w@#./`'"-])ledger(?!\w|\.\w|-)/g, 'Mench').replace(/(?<![\w@#./`'"-])Ledger(?!\w|\.\w|-)/g, 'Mench');
  s = s.replace(/(?<![\w@#./`-])([Cc])hain(s?)(?!\w|\.\w|-\w)/g, (m, c, p) => (c === 'C' ? 'I' : 'i') + 'nteraction' + p);
  s = s.replace(/(?<![\w@#./`-])([Vv])oided(?!\w)/g, (m, v) => (v === 'V' ? 'R' : 'r') + 'emoved').replace(/(?<![\w@#./`-])voids(?!\w)/g, 'removes').replace(/(?<![\w@#./`-])voiding(?!\w)/g, 'removing');
  s = s.replace(new RegExp('(?<![A-Za-z0-9_#@.-])([Aa])(?=' + NL + '(?:<b>|[`"\'“*_\\[({])*interaction)', 'g'), '$1n');
  for (const m of s.matchAll(/.{0,60}\b\w*(?:chain|ledger|void(?!<|\)|\[| \}|,|;))\w*.{0,50}/gi)) if (!/=> void|Promise<void>|Keychain|avoid|blockchain/.test(m[0])) open.push(file + ': ' + m[0].replace(/\s+/g, ' ').trim());
  return s;
}
module.exports = { prose, open, births, CODE };
