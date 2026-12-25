// The versions of an intent: what of it may be written again, a new version saved, and the ones before read and brought back.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An intent has one address, and every change of it is a version: a chain of its own that takes the place of the one before and names
   it. So whoever reads the intent (a person, an AI model, a search, a loop) reads its newest version, and nothing has to point from
   an old one to a new one. The ones before stay on the ledger. Their writer reads them here, sees what each changed, and brings
   one back, which is a new version again.

   What is written again is the intent's words. A line that begins with a reference wires the intent (who reads it, what it is, an intent
   it leads to, a field and its value), so no model is asked to rewrite one:
     above and under the words   such lines are kept apart and stand as they stand
     between the words           the model is shown [[1]] in the place of each. What it sends back has the line again where the
                                 model left it, or under the words where the model left it out
     a sentence that begins so   in "@Claude go through the options for ...", [[1]] stands for the reference and the rest is words
   A reference inside a sentence is shown as it is. The ones the intent makes stay references; any other a model writes is plain
   text, so no model makes a link its writer did not.

   On the ledger, besides the version itself: a hidden link of the type @VersionFrom, from the intent to the intent a version came
   from (what an AI model wrote for its writer, or what somebody offered them), its number the chain of that version. */
const { idsOf } = require('./born');
const { made } = require('./memory');
const Sx = require('./say');

const N = Number, INTENT = 12273, WJ = '\u2060';
const BORN = { from: 'VersionFrom' };
const MOST = { list: 60, from: 6 };

/* ---------- what needs no ledger ---------- */
const LINE = /^[ \t]*[-+!?:;.,|=_~^*]{0,2}[@#][A-Za-z0-9_]+(?![A-Za-z0-9_])/;                     // a line that begins with a reference
const PLAIN = /^[ \t]*@[A-Za-z0-9_]+(?=[ \t])/;                                                  // ...to an entity, without a mark, and with something after it
const REF = /(?<![A-Za-z0-9_@#\u2060])([-+!?:;.,|=_~^*]{0,2})([@#])([A-Za-z0-9_]+)/g;             // a reference anywhere, with the mark before it
const sentence = l => PLAIN.test(l) && (l.replace(PLAIN, '').match(/\S*\p{L}\S*/gu) || []).length >= 5;
const wire = l => LINE.test(l) && !sentence(l);
const tidy = t => String(t ?? '').replace(/\r\n?/g, '\n');

/** An intent's words, apart from the lines above and under them that wire it. @param {string} text */
function laid(text) {
  const lines = tidy(text).split('\n'), says = l => !!l.trim() && !wire(l), a = lines.findIndex(says);
  if (a < 0) return { head: lines, words: '', tail: [] };
  let b = lines.length - 1; while (!says(lines[b])) b--;
  return { head: lines.slice(0, a), words: lines.slice(a, b + 1).join('\n'), tail: lines.slice(b + 1) };
}
const join = (head, words, tail) => [...head, words, ...tail].join('\n');
/** The references a text makes, each with its mark, in lower case. @param {string} text */
const refsOf = text => new Set([...tidy(text).matchAll(REF)].map(m => (m[1] + m[2] + m[3]).toLowerCase()));
/** The words as a model is shown them, and the lines [[1]], [[2]] ... stand for. `known`: the lines of an earlier version, whose
 *  numbers these keep. @param {string} words @param {string[]} [known] */
function masked(words, known = []) {
  const lines = [...known], used = new Set(), put = l => { let i = lines.findIndex((x, j) => x === l && !used.has(j)); if (i < 0) i = lines.push(l) - 1; used.add(i); return '[[' + (i + 1) + ']]'; };
  const text = tidy(words).split('\n').map(l => { if (!LINE.test(l)) return l; const m = sentence(l) ? PLAIN.exec(l) : null; return m ? put(m[0].trim()) + l.slice(m[0].length) : put(l); }).join('\n');
  return { text, lines };
}
// what a model wraps its answer in though it is told not to: a code fence, the lines BEGIN and END, one pair of quotation marks
function unwrapped(raw) {
  let s = tidy(raw).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]|\u0000|\u2060/g, '').replace(/^\s*```[a-z]*\n?/i, '').replace(/\n?```\s*$/, '').trim();
  s = s.replace(/^BEGIN[ \t]*\n/, '').replace(/\nEND[ \t]*$/, '').trim();
  const q = /^(["“])([\s\S]*)(["”])$/.exec(s);
  return q && !/["“”]/.test(q[2]) ? q[2].trim() : s;
}
/** What a model sent back, as words to stand in the intent: the lines it was shown [[1]] for in their places again, and no
 *  reference but the ones there were. @param {string} raw @param {string[]} lines @param {Set<string>} had @param {number} most */
function read(raw, lines, had, most = 20000) {
  const used = new Set(), out = [];
  const take = i => { const l = lines[N(i) - 1]; if (l === undefined || used.has(N(i))) return ''; used.add(N(i)); return l; };
  const plain = t => t.replace(REF, (m, mark, sign, name) => had.has(m.toLowerCase()) ? m : mark + sign + WJ + name);
  for (const l of unwrapped(raw).slice(0, most).split('\n')) {
    const at = [...l.matchAll(/\[\[(\d{1,3})\]\]/g)]; if (!at.length) { out.push(plain(l)); continue; }
    const rest = l.replace(/\[\[\d{1,3}\]\][ \t]?/g, '').replace(/[ \t]+$/, ''), first = /^[ \t]*\[\[(\d{1,3})\]\]/.test(l) ? take(at[0][1]) : '';
    const others = at.slice(first || used.has(N(at[0][1])) ? 1 : 0).map(m => take(m[1])).filter(Boolean), says = /[\p{L}\p{N}]/u.test(rest);
    if (first && says && /^@[A-Za-z0-9_]+$/.test(first)) out.push(first + ' ' + plain(rest.trim()));      // the reference a sentence begins with
    else { if (first) out.push(first); if (says) out.push(plain(rest)); }
    out.push(...others);
  }
  lines.forEach((l, i) => { if (!used.has(i + 1)) out.push(l); });      // what the model left out is the intent's, and stays
  return out.join('\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}
/** An offered version was written with its references as plain text: the ones the intent itself makes are references again.
 *  @param {string} words @param {Set<string>} had */
const revived = (words, had) => tidy(words).replace(new RegExp('([-+!?:;.,|=_~^*]{0,2})([@#])' + WJ + '([A-Za-z0-9_]+)', 'g'), (m, mark, sign, name) => had.has((mark + sign + name).toLowerCase()) ? mark + sign + name : m);

/**
 * @param {{ q: Mench.Query, pub: any, readAs: (row: any, me: any) => Promise<string | null>, owns: (row: any, me: any) => Promise<boolean>, write: (site: any, me: any, body: any) => Promise<any>, still: (id: number, text: string) => Promise<string[]>, limits: number[], log?: (line: string) => void }} at
 *   owns: may this member change the intent; write: the door a changed intent is saved through; still: who reads an intent, where its new words leave it out; limits: the kinds of link that say who reads it
 */
module.exports = ({ q, pub, readAs, owns, write, still, limits, log = () => {} }) => {
  const { Say } = pub;
  const known = () => made('the entities of versions', async () => ({ from: N((await idsOf(q, [BORN.from])).versionfrom) || 0 }));

  /** An intent as this member reads it: { row, text, head, words, tail, mine }. Said, where there is none or it is not theirs to read */
  async function intentOf(me, tag) {
    const t = String(tag || '').replace(/^#/, '').trim();
    const [p] = /^[A-Za-z0-9]{1,80}$/.test(t) ? await q(`SELECT id, hashtag, body, creator, version FROM mench.intents WHERE lower(hashtag) = lower($1) AND body IS NOT NULL`, [t]) : [];
    if (!p) throw new Say(Sx('SayThereIsNoIntent3tfz', "There is no {intent} #{}", t.slice(0, 80)));
    const words = await readAs(p, me);
    if (words === null || words === undefined) throw new Say(Sx('SayThatIntentIsNotYoursToRead', "That {intent} is not yours to read"));
    return { row: p, text: String(words), ...laid(words), mine: await owns(p, me) };
  }
  const unlessChanged = (n, version) => { if (!n.mine) throw new Say(Sx('SayOnlyWhoeverMayChangeSavesANewVersionOfIt8fiz', "Only whoever may change #{} saves a new {version} of it", n.row.hashtag)); if (N(version) !== N(n.row.version)) throw new Say(Sx('SayWasChangedSinceYouOpenedItOpenItAgainToSeeIt32a7', "#{} was changed since you opened it. Open it again to see its newest {version}", n.row.hashtag)); };
  /** A new version of an intent: these words between the lines that wire it, which stand as they stand. `from`: the intents its words came from.
   *  Nothing is written where the words are the ones it has. */
  async function save(site, me, { intent, version, text, from = [] }) {
    const n = await intentOf(me, intent); unlessChanged(n, version);
    const words = tidy(text).replace(/[ \t]+$/gm, '').trim();
    if (words.length < 2) throw new Say(Sx('SayTheNewVersionHasNoWords', "The new {version} has no words"));
    if (words === n.words.trim()) return { ok: true, hashtag: n.row.hashtag, same: true, chains: 0 };
    return put(site, me, n, join(n.head, words, n.tail), from);
  }
  // a change of its words never opens an intent: who reads it stays said, where the new words left it out
  async function put(site, me, n, text, from) {
    const kept = await still(N(n.row.id), text), done = await write(site, me, { edit: String(n.row.id), text: kept.length ? text.replace(/\s+$/, '') + '\n' + kept.join('\n') : text });
    const [now] = await q(`SELECT version FROM mench.intents WHERE id = $1`, [n.row.id]);
    await came(site, me, n, now && N(now.version), from).catch(e => log('where a version of #' + n.row.hashtag + ' came from was not written: ' + String(e && e.message).slice(0, 160)));
    log('member ' + me.id + ' saved a new version of #' + n.row.hashtag);
    return { ok: true, hashtag: done.hashtag || n.row.hashtag, chains: done.chains || 1, id: N(n.row.id) };
  }
  // where a version came from: the intents that hold what a model wrote for this member, or what somebody offered on this intent
  async function came(site, me, n, version, from) {
    const k = await known(), tags = [...new Set((Array.isArray(from) ? from : [from]).map(t => String(t || '').replace(/^#/, '').toLowerCase()).filter(t => /^[a-z0-9]{1,80}$/.test(t)))].slice(0, MOST.from);
    if (!k.from || !version || !tags.length) return;
    for (const r of await q(`SELECT id, hashtag, body, creator FROM mench.intents WHERE lower(hashtag) = ANY($1) AND body IS NOT NULL ORDER BY id`, [tags]))
      if (N(r.id) !== N(n.row.id) && (await readAs(r, me)) !== null) await q(`SELECT mench.append($1, $2, $3, p_intent_in => $4, p_intent_out => $5, p_num => $6)`, [site.id, me.id, k.from, n.row.id, r.id, version]);
  }

  /** Every version of an intent, the newest first, for whoever may change it: [{ id, n, at, by, app, text, from: [{ hashtag, by }] }] */
  async function list(me, tag) {
    const n = await intentOf(me, tag); if (!n.mine) throw new Say(Sx('SayOnlyWhoeverMayChangeAnIntentReadsItsEarlierV3bfa', "Only whoever may change {an intent} reads its earlier {versions}"));
    const rows = await q(`SELECT c.id, c.time, c.value, c.creator, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(nullif(a.name, ''), a.handle) AS app, count(*) OVER () AS all_of
        FROM mench.chains c LEFT JOIN mench.entities u ON u.id = c.creator LEFT JOIN mench.entities a ON a.id = c.app
       WHERE c.intent_in = $1 AND c.type = ${INTENT} AND c.entity_in IS NULL AND c.entity_out IS NULL AND c.intent_out IS NULL AND c.value IS NOT NULL ORDER BY c.id DESC LIMIT ${MOST.list}`, [n.row.id]);
    const bodies = rows.map(r => String(r.value).split('\n').slice(1).join('\n')), names = await pub.lookup(q, bodies, []), k = await known();
    const from = k.from ? await q(`SELECT l.num, p.hashtag, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.links l JOIN mench.intents p ON p.id = l.intent_out JOIN mench.entities u ON u.id = p.creator WHERE l.type = $1 AND l.intent_in = $2 ORDER BY l.id`, [k.from, n.row.id]) : [];
    const all = N(rows[0] && rows[0].all_of) || 0;
    return { ok: true, intent: n.row.hashtag, version: N(n.row.version), title: laid(n.text).words.split('\n')[0] || '#' + n.row.hashtag, more: Math.max(0, all - rows.length),
      versions: rows.map((r, i) => ({ id: N(r.id), n: all - i, at: r.time, by: { id: N(r.creator), handle: r.handle || '', name: r.name || '' }, app: r.app || '', text: String(pub.named(bodies[i], names)).trim(),
        from: from.filter(f => N(f.num) === N(r.id)).map(f => ({ hashtag: f.hashtag, handle: f.handle, by: f.name })) })) };
  }
  /** An earlier version is the intent's words again: a new version, read by whoever reads the intent now. What it said of its readers then is not brought back */
  async function back(site, me, { intent, to, version }) {
    const n = await intentOf(me, intent); unlessChanged(n, version);
    const [r] = /^\d{1,18}$/.test(String(to || '')) ? await q(`SELECT id, value FROM mench.chains WHERE id = $1 AND intent_in = $2 AND type = ${INTENT} AND entity_in IS NULL AND entity_out IS NULL AND intent_out IS NULL AND value IS NOT NULL`, [to, n.row.id]) : [];
    if (!r || N(r.id) === N(n.row.version)) throw new Say(Sx('SayThatIsNotAnEarlierVersionOf6adp', "That is not an earlier {version} of #{}", n.row.hashtag));
    const body = String(r.value).split('\n').slice(1).join('\n'), was = await openly(String(pub.named(body, await pub.lookup(q, [body], []))));
    return was === (await openly(n.text)) ? { ok: true, hashtag: n.row.hashtag, same: true, chains: 0 } : put(site, me, n, was, []);
  }
  // a text without what it says of who reads it: a line of that alone is left out, and inside a sentence it is plain text
  async function openly(text) {
    const parsed = await pub.parse(q, tidy(text)), limit = x => !!x.as && limits.includes(N(x.as.id)), lines = tidy(text).split('\n');
    const gone = new Set(parsed.refs.filter(x => parsed.lines[x.line].structural && parsed.refs.every(y => y.line !== x.line || limit(y))).map(x => x.line));
    for (const x of parsed.refs.filter(y => limit(y) && !gone.has(y.line)).sort((a, b) => b.start - a.start)) { const at = x.start + x.prefix.length + 1; lines[x.line] = lines[x.line].slice(0, at) + WJ + lines[x.line].slice(at); }
    return lines.filter((l, i) => !gone.has(i)).join('\n').trim();
  }

  async function act(site, me, body) {
    body = body && typeof body === 'object' ? body : {};
    if (body.do === 'back') return back(site, me, body);
    if (body.intent && !body.do) return list(me, body.intent);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { act, intentOf, save, list, back, known };
};
Object.assign(module.exports, { BORN, MOST, LINE, laid, join, refsOf, masked, unwrapped, read, revived });
