/* What a program sees of the official pages of Genie Law on the site it stands on, read as apps/9347229.check.js reads them. https://mench.com/about */
(async (how = {}) => {
const { most = 40, only = '', pause = 1200, show = 0, skip = 0 } = how, N = Number;
/* ---------- pure ---------- */
/** Where a program reads a rule: an address for each of its sections, else its official page @param {any} r @returns {string[]} */
const pagesOf = r => (r.texts && r.texts.length ? r.texts : [r.url || '']).filter(u => /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(u));
/** The words of a page @param {any} html */
const plain = html => String(html || '').replace(/<(script|style|head|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#(x?)([0-9a-f]+);/gi, (m, x, c) => String.fromCodePoint(Math.min(parseInt(c, x ? 16 : 10) || 32, 1114111))).replace(/&quot;/g, '"').replace(/&sect;/g, '§').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** What was sent as the words of a page: what a service hands over as JSON is every text in it, and a page that is no Unicode says so @param {Uint8Array} bytes @param {string} type */
function wordsOf(bytes, type) {
  let text = ''; try { text = new TextDecoder((/charset="?([\w-]+)/i.exec(type) || [])[1] || 'utf-8').decode(bytes); } catch { text = new TextDecoder().decode(bytes); } if (!/json/.test(type)) return plain(text); try { return plain(textsIn(JSON.parse(text))); } catch { return ''; }
}
/** Every text in what a service hands over as JSON @param {any} v @returns {string} */
const textsIn = v => (typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).map(textsIn).join(' ') : '');
const rx = v => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// the words of a rule a page that speaks of it holds too: the long ones, and its numbers
const wordsIn = says => [...new Set(String(says || '').toLowerCase().match(/\p{L}{5,}|\d[\d,.]*\d|\d/gu) || [])], near = (/** @type {string} */ text, /** @type {string[]} */ words) => { const t = text.toLowerCase(); return words.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0); };
const LONG = 40000;      // what is read of one section at the most
/** Every section a rule stands on, as it is cited: what a semicolon parts, and the numbers of a list, as in "ss. 151 and 8" @param {any} cite @returns {string[]} */
const sectionsOf = cite => String(cite || '').split(';').flatMap(c => { const m = /^(.*?(?:§§|\b(?:ss|arts)\.)\s*)(\S.*)$/.exec(c.trim()); return m ? m[2].split(/,\s*|\s+(?:and|to)\s+/).filter(x => /\d/.test(x)).map(x => m[1] + x) : c.trim() || []; });
/** The number of a section @param {string} cite */
const numberOf = cite => (/(?:§§?|\b(?:ss?|arts?)\.)\s*(\w*\d[\w.:-]*\w|\d)/.exec(cite) || /(\d*[A-Za-z]?[\w.:-]*\d[\w-]*)[^\w]*$/.exec(cite) || [])[1] || '';
/** Where on a page a section stands: [from, to] of each place its own text begins at, up to where the next section does. `how`: 2 where no sentence leads up to the number, as one that speaks of the section does, 1 where
    something begins behind it, 0 wherever it is said. Of a whole act, whose sections are 1, 2 and 3, a number counts only where something begins @param {string} text @param {string} cite one section @param {number} how
    @returns {[number, number][]} */
function places(text, cite, how) {
  const num = numberOf(cite), act = /^\d{1,3}$/.test(num), head = '[.\\]]?\\s*(?:\\([1aA]\\)\\s*(?:\\([1aAi]\\)\\s*)?)?[A-Z“"]', out = /** @type {[number, number][]} */ ([]); if (!num || (act && !how)) return out;
  const kin = rx(num.replace(/\d+[A-Za-z]*$/, '')), next = new RegExp(act ? '\\s' + (N(num) + 1) + head : (kin ? '[^\\w.]' + kin : '§\\s*') + '\\d[\\w.:-]*\\.?\\s+[A-Z“"]');
  for (const m of text.matchAll(new RegExp((how > 1 ? '(?:^|(?<![a-z,]|ORS)[^\\w.])' : '(?:^|[^\\w.])') + num.split(/(?<=[A-Za-z])(?=\.)/).map(rx).join('\\s?') + (how ? head : '(?!\\w)'), 'g'))) { const from = m.index + num.length + 2, end = text.slice(from, from + LONG).search(next); out.push([m.index, end < 0 ? Math.min(text.length, from + LONG) : from + end]); if (out.length === 100) break; }
  return out;
}
/** Where each section of a rule stands on a page, [from, to]: of the places its text begins at the one with the most words of the rule in it, the last of several, so that the list of sections a chapter or an act begins with is
    not taken for the section. Where no text begins with the number of the first one, as on a page that says it in its title alone, what follows the number @param {string} text @param {any} cite @param {string[]} words
    @returns {[number, number][]} */
function stands(text, cite, words) {
  const out = /** @type {[number, number][]} */ ([]), best = (c, how, least) => { let at = /** @type {[number, number] | null} */ (null), most = -1; for (const [from, to] of places(text, c, how)) { const n = to - from < least ? -1 : near(text.slice(from, how ? to : Math.min(to, from + 4000)), words); if (n >= 0 && (how ? n >= most : n > most)) { at = [from, to]; most = n; } } return at; };
  sectionsOf(cite).forEach((c, i) => { const at = best(c, 2, 80) || best(c, 1, 80) || (i ? null : best(c, 0, 200)); if (at && !out.some(x => x[0] === at[0])) out.push(at); });
  return out.map(([from, to]) => [from, Math.min(to, ...out.map(x => x[0]).filter(x => x > from + 80))]);
}
/** What counts of a page for a rule: its sections, 4,000 characters of each at the most. A page that names no section, as a city's own does not: the sentences that speak of what the rule speaks of. '' where there is neither
    @param {string} text @param {any} cite @param {any} [says] the words of the rule */
function part(text, cite, says = '') {
  const words = wordsIn(says), its = stands(text, cite, words); if (its.length) return its.map(([from, to]) => text.slice(from, Math.min(to, from + 4000)).trim()).join('\n');
  const long = words.filter(w => /^\p{L}/u.test(w)); if (long.length < 3) return '';
  const best = text.split(/(?<=[.!?])\s+/).filter(s => s.length < 600 && near(s, long) > 2).join(' '); return best.length > 200 ? best : '';
}
/** Of a text that is longer than it may be, the pieces that hold the most of some words, in their order, and its beginning where that says what it is; […] stands where something was left out
    @param {string} text @param {string[]} words @param {number} most @param {boolean} begins */
function pieces(text, words, most, begins) {
  if (text.length <= most) return text.trim(); const all = ['']; for (const s of text.split(/(?<=[.;:])\s+/).flatMap(x => x.match(/[^]{1,1200}/g) || [])) { if (all[all.length - 1].length > 500) all.push(''); all[all.length - 1] += s + ' '; }
  const kept = new Set(begins ? [0] : []); let left = most - (begins ? all[0].length : 0); for (const [i] of all.map((p, i) => /** @type {[number, number]} */ ([i, near(p, words)])).sort((a, b) => b[1] - a[1] || a[0] - b[0])) if (!kept.has(i) && all[i].length <= left) { kept.add(i); left -= all[i].length; }
  return [...kept].sort((a, b) => a - b).map((i, n, list) => (n && list[n - 1] !== i - 1 ? '[…] ' : '') + all[i]).join('').trim();
}
/** What of a page a model is shown beside a rule, `most` characters at the most: its sections, or the whole page where it names none @param {string} text @param {any} r @param {number} most */
function passages(text, r, most) {
  const says = [r.title, r.says, r.value].join(' '), words = wordsIn(says), its = stands(text, r.cite, words); if (!its.length) return part(text, r.cite, says) && pieces(text, words, most, false);
  return its.map(([from, to]) => pieces(text.slice(from, to), words, Math.floor(most / its.length), true)).join('\n\n');
}
/** The mark of a text. It begins with how the text was cut out of its page (CUT): one that was cut otherwise says nothing of whether the law changed @param {string} t */
// a file no word could be taken out of is known by its mark alone
const isFile = t => t.startsWith('pdf ');
/** What counts of its pages for a rule, '' where one of them could not be read @param {string[]} texts @param {any} r */
const partOf = (texts, r) => { if (!texts.length || texts.some(t => !t)) return ''; const files = texts.filter(isFile), its = part(texts.filter(t => !isFile(t)).join(' '), r.cite, r.title + ' ' + r.says); return its || files.length === texts.length ? [...files, its].join(' ').trim() : ''; };


const law = how.law || await fetch('https://raw.githubusercontent.com/askmench/webapp/genie-law-rows/out/law.json').then(r => r.json()), host = location.host.replace(/^www\./, ''), HU = u => { try { return new URL(u).host.replace(/^www\./, '') } catch { return '' } };
const all = law.intents.map(x => ({ id: x.h, hashtag: x.h, title: x.text.split('\n')[0], url: (x.text.match(/@LawPage (\S+)/) || [])[1] || '', texts: [...x.text.matchAll(/@LawPageForPrograms (\S+)/g)].map(m => m[1]), cite: (x.text.match(/@LawCitation (.+)/) || [])[1] || '', value: (x.text.match(/@LawValue (.+)/) || [])[1] || '', says: x.text.split('\n').slice(3).filter(l => l && !/^[@+#;]/.test(l)).join(' ') }));
const rules = all.filter(r => pagesOf(r).some(u => HU(u) === host)).filter(r => !only || r.id.includes(only) || pagesOf(r).some(u => u.includes(only))).slice(skip), got = new Map(), out = [], t0 = Date.now(); let n = 0;
const open = async u => { if (got.has(u)) return got.get(u); if (HU(u) !== host) return 'ELSEWHERE'; if (n++) await new Promise(r => setTimeout(r, pause)); let t = ''; try { const r = await fetch(u.replace(/^https:\/\/[^/]+/, location.origin), { credentials: 'omit' }), ct = r.headers.get('content-type') || ''; if (!r.ok) t = ''; else { const b = new Uint8Array(await r.arrayBuffer()); if (String.fromCharCode(...b.subarray(0, 5)) === '%PDF-') { if (!window.MenchKnowledge) (0, eval)(await fetch('https://raw.githubusercontent.com/askmench/webapp/main/apps/7694820.browser.js').then(r => r.text())); const s = await window.MenchKnowledge.pdfText(b); t = String(s.text || '').replace(/\s+/g, ' ').trim(); if (!t) out.push('PDF ' + (s.why || '') + ' ' + b.length + ' ' + u); } else t = wordsOf(b, ct); } if (!t) out.push(r.status + ' ' + ct.split(';')[0] + ' ' + u); } catch (e) { out.push('ERR ' + String(e.message).slice(0, 60) + ' ' + u); } got.set(u, t); return t; };
let ok = 0; for (const r of rules.slice(0, most)) { if (Date.now() - t0 > 38000) { out.push('LATE ' + r.id); continue; } const texts = []; for (const u of pagesOf(r)) texts.push(await open(u)); const text = texts.filter(t => t !== 'ELSEWHERE').join(' '), says = r.title + ' ' + r.says, its = stands(text, r.cite, wordsIn(says)), p = part(text, r.cite, says), want = sectionsOf(r.cite).length; if (p && (its.length === want || !its.length)) ok++; if (show || !p || (its.length && its.length !== want)) out.push((p ? its.length + '/' + want : 'NONE of ' + text.length) + ' ' + r.id + ' | ' + r.cite.slice(0, 90) + (show ? ' | ' + (its.length ? its.map(([a, b]) => '[' + (b - a) + '] ' + text.slice(a, a + show)).join(' || ') : p.slice(0, show)) : '')); }
return host + ': ' + rules.length + ' rules; ok ' + ok + '\n' + out.join('\n');
})
