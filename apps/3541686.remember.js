// @ts-check
// App 3541686 on mench.com: Messages (@Messages). A message that AI models and agents remember, in one press. What Mench is, in full: https://mench.com/about
'use strict';
/* What somebody says in a conversation is out of sight a day later, and no AI model that is asked about them next month knows it. One press keeps it: an intent with the words worth keeping, which references whom and
   what they are about, each on a line of its own: a guest, a home, a stay, a person, or whoever keeps it. So every AI model and every agent that is asked about one of these is told it, as it is told any intent of theirs
   (apps/7723776.context.js), and what is about whoever asks goes with every question of theirs.

     who may know it     whoever keeps it alone, or a project of theirs: the limit (;@) of any intent. Never everybody, since what a guest or a colleague wrote was written to a few
     where it is from    a List Intent on @RememberedFrom ties it to the message. It does not answer the message (+#): an answer to an AI model asks that model once more
     changed, or taken   the message knows what was made of it, and a second press opens that: it is changed there, or not kept any more. Its own page does both as well

   What is kept asks nobody: an AI model or an agent its words name is a name there, and a # that leads to nothing starts no intent. */
const mench = require('../interactions'), spaces = require('../spaces'), { INCLUDE, INCLUDES_ANY, LISTED_INTENT } = require('../ids');
const Sx = require('../say');
const N = Number, MOST = require('../numbers')({ text: 'CharactersInAMessage', about: 'EntitiesToldOfAnIntent' });
const low = (/** @type {any} */ h) => String(h ?? '').replace(/^[@#]/, '').trim().toLowerCase(), ALONE = /^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_.]+\s*$/, WIRES = /^\s*(?:[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_.]+\s*)+$/;      // a line that is one reference; and one of an AI model's answer that is nothing but references
/** @typedef {{ handle: string, name: string, cover: string, you?: true, on?: boolean }} Face */
const face = (/** @type {any} */ u) => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '' });

/** The intent that is kept: its words, whom and what it is about, a line each, and who may know it. Pure @param {{ words: string, about: string[], who: string }} w by their handles */
const written = ({ words, about, who }) => [words.trim(), ...(about.length ? [''] : []), ...about.map(h => '@' + h), ';@' + who].join('\n');
/** Such an intent taken apart again. Pure @param {string} text @returns {{ words: string, about: string[], who: string }} */
function parted(text) {
  const lines = String(text || '').split('\n'), refs = lines.filter(l => ALONE.test(l)).map(l => l.trim());
  return { words: lines.filter(l => !ALONE.test(l)).join('\n').trim(), about: refs.filter(l => l[0] === '@').map(l => l.slice(1)), who: (refs.find(l => l.startsWith(';@')) || '').slice(2) };
}
/** These words with every name in them that is to stay a name: what `keeps` does not hold, by its sign and in small letters. Pure @param {string} words @param {Set<string>} keeps */
const quiet = (words, keeps) => words.replace(/([@#])([A-Za-z0-9_]+)/g, (all, sign, name) => (keeps.has(sign + name.toLowerCase()) ? all : sign + '\u200b' + name));
/** What these words name that is on Mench, and the intents among it that this reader may open (`opens`, in SQL), for `quiet`: with `also`, more handles that are looked for. { found: the entities, keeps } @param {Mench.Query} q @param {any} pub @param {string} words @param {string} opens @param {string[]} [also] */
async function leads(q, pub, words, opens, also = []) {
  const names = [...new Set([...also, ...pub.namesIn(words, '@')])], tags = [...pub.namesIn(words, '#')], [found, tagged] = await Promise.all([names.length ? mench.entities(q, { named: names }, 'id, handle') : [], tags.length ? mench.intents(q, { named: tags, if: opens }, 'p.hashtag') : []]);
  return { found, keeps: new Set([...found.map(u => '@' + low(u.handle)), ...tagged.map(p => '#' + low(p.hashtag))]) };
}

/* thread(site, me, tag, before)  a conversation a connection brought in, as its reader is told it (3541686.js)   card(me, tag)  an intent this member may open, as a card, or null   own(text)  what was said of an AI model's answer, without what it says of itself
   homes  3900242.homes.js   called(me, rows)  what those of some entities that a connection brought in are called to a member: entity → name, '' where they are not told it   robots()  the AI models and the agents, by number   bookings()  what every booking is placed under   list()  the number of @RememberedFrom   opens(me)  in SQL, whether the member may open the intent `p`   guard  who may not be named (social.guard)   remove  an intent of theirs taken away */
module.exports = (/** @type {any} */ { q, pool, pub, Say, Refuse, thread, card, own = async (/** @type {string} */ t) => t, homes, called = async () => new Map(), robots = async () => new Set(), bookings = async () => 0, list, opens, guard = async () => {}, remove }) => {
  const person = (/** @type {any} */ me) => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); }, gone = () => new Say(Sx('SayThatMessageIsNotThereAnyMore', "That {message} is not there any more"));
  /** What was made of these messages, as far as this member may open it, their own first: [{ of: the message's number, id, tag, mine, by }]. `at`: the list that ties it to them, this one or that of who else makes something of a message (apps/7704290.keep.js)
      @param {any} me @param {number[]} ids @param {number | null} [at] @returns {Promise<any[]>} */
  async function made(me, ids, at = null) {
    if (at === null) at = N(await list()) || 0; if (!me || !ids.length || !at) return [];
    return (await mench.links(q, { with: { p: 'intent_in', u: 'p.entity_creator' }, entity_type: LISTED_INTENT, entity_out: at, intent_out: ids, if: opens(me), given: { me: N(me.id) } }, `l.intent_out AS of, p.id, p.hashtag AS tag, p.entity_creator = :me AS mine, coalesce(nullif(u.name, ''), u.handle) AS by`, 'mine DESC, p.id DESC')).map((/** @type {any} */ r) => ({ ...r, of: N(r.of), id: N(r.id) }));
  }
  // these entities by the names they have to this member. What a connection brought in, such as a home, has none for everybody: it goes by what it is called to them, and is left out where they are not told that
  const faces = async (/** @type {any} */ me, /** @type {any[]} */ rows) => { const names = rows.length ? await called(me, rows) : new Map(); return rows.filter(u => names.get(N(u.id)) !== '').map(u => ({ ...u, ...face(u), name: names.get(N(u.id)) || face(u).name })); };
  /** What a message says, whom and what it may be about, which projects are nearest to it, and the one it is kept to already @param {any} site @param {any} me @param {any} w @returns {Promise<{ id: number, words: string, about: Face[], at: number[], to?: number }>} */
  async function message(site, me, w) {
    const tag = low(w.message), key = String(w.thread || '').replace(/^#/, '').trim(), numbers = async (/** @type {string[]} */ hs) => (hs.length ? mench.entities(q, { named: hs }, 'id, handle') : []);
    if (key) {
      const t = tag ? await thread(site, me, key, w.before) : null, m = t && t.ok ? t.items.find((/** @type {any} */ x) => x.type === 'msg' && low(x.tag) === tag) : null, [p] = m ? await mench.intents(q, { named: m.tag }, 'p.id') : []; if (!p) throw gone();
      const rows = await numbers(t.about.map((/** @type {any} */ x) => x.handle)), ids = rows.map(r => N(r.id)), home = ids.length ? await homes.among(me, ids) : null, held = ids.length ? await bookings() : 0;
      const stays = new Set(held ? (await mench.links(q, { entity_in: held, entity_out: ids, entity_type: INCLUDE, alone: true }, 'entity_out AS id')).map(r => N(r.id)) : []), of = (/** @type {any} */ h) => N((rows.find(r => low(r.handle) === low(h)) || {}).id);
      return { id: N(p.id), words: String(m.text || '').trim(), about: t.about.map((/** @type {any} */ u) => ({ ...face(u), on: !stays.has(of(u.handle)) })), at: home ? home.at : [], to: (home ? home.at : [])[0] };
    }
    const c = tag ? await card(me, tag) : null; if (!c || c.closed) throw gone();
    const p = await spaces.now(), bots = await robots(), kept = (await mench.links(q, { intent_in: c.id, entity_type: INCLUDES_ANY, entity_in: mench.SOME }, 'entity_in AS id', 'l.id')).map(l => N(l.id)), rooms = kept.filter(id => p.byId.has(id));
    const said = [c.head || c.title, c.text].filter(Boolean).join('\n'), bot = bots.has(N(c.author.id)), words = (bot ? await own(said) : said).split('\n').filter((/** @type {string} */ l) => !(bot ? WIRES : ALONE).test(l)).join('\n').trim(), folk = [...new Set([...kept, N(c.author.id)])].filter(id => id !== N(me.id) && !p.byId.has(id) && !bots.has(id));
    const named = [...new Set([...words.matchAll(/@([A-Za-z0-9_]+)/g)].map(m => m[1].toLowerCase()))], rows = [...(folk.length ? await mench.entities(q, { id: folk }, 'id, handle, name, cover') : []), ...(named.length ? await mench.entities(q, { named }, 'id, handle, name, cover') : [])];
    const all = [...new Map(rows.map(r => [N(r.id), r])).values()].filter(r => !bots.has(N(r.id)) && N(r.id) !== N(me.id)), about = (await faces(me, all)).map(u => ({ ...face(u), on: folk.length < 2 || !folk.includes(N(u.id)) }));
    return { id: N(c.id), words, about, at: rooms, to: rooms.length === 1 && kept.filter(id => !p.byId.has(id) && !bots.has(id)).length < 2 ? rooms[0] : undefined };      // (written in the group of a space. What two people write to each other there is theirs, though whoever runs it reads it)
  }
  // the projects a member may keep it for: those they open, the ones nearest to the message first
  const places = async (/** @type {any} */ me, /** @type {number[]} */ at = []) => { const p = await spaces.now(), all = (await spaces.told(me)).filter(t => t.opens && !(/** @type {any} */ (p.byId.get(t.id))).archived), near = (/** @type {any} */ t) => (at.includes(t.id) ? at.indexOf(t.id) : at.length); return [...all].sort((a, b) => near(a) - near(b)); };
  /** GET /api/inbox/remember: what its window begins with, or what stands already: { ok, words, about: [Face], who: [{ handle, name, on }], had: its hashtag, others: what colleagues made of it } @param {any} site @param {any} me @param {any} w */
  async function form(site, me, w) {
    person(me); const m = await message(site, me, w), all = (await made(me, [m.id])), had = all.find(x => x.mine), was = had ? await card(me, had.tag) : null, is = was && !was.closed ? parted([was.head || was.title, was.text].filter(Boolean).join('\n')) : null;
    const you = { ...face(me), you: /** @type {true} */ (true) }, offered = [...m.about, you], lack = is ? is.about.filter(h => !offered.some(u => low(u.handle) === low(h))) : [], more = lack.length ? (await faces(me, await mench.entities(q, { named: lack }, 'id, handle, name, cover'))).map(face) : [], any = m.about.some(u => u.on);
    const at = await places(me, m.at), to = is ? low(is.who) : low((at.find(t => t.id === m.to) || {}).handle);
    return { ok: true, words: is ? is.words : m.words.slice(0, MOST.text), about: [...offered, ...more].map(u => ({ ...u, on: is ? is.about.some(h => low(h) === low(u.handle)) : 'you' in u ? !any : !!(/** @type {Face} */ (u)).on })),
      who: [{ handle: '', on: !at.some(t => low(t.handle) === to) }, ...at.map(t => ({ handle: t.handle, name: t.name, on: low(t.handle) === to }))], had: is ? had.tag : undefined, others: all.filter(x => !x.mine).slice(0, 4).map(x => ({ tag: x.tag, by: x.by })) };
  }
  /** POST /api/inbox/remember { message, thread, before, words, about, who, forget }: { ok, hashtag } @param {any} site @param {any} me @param {any} w */
  async function keep(site, me, w) {
    person(me); const m = await message(site, me, w), had = (await made(me, [m.id])).find(x => x.mine);
    if (w.forget) { if (had) await remove(site, me, had); return { ok: true }; }
    const words = pub.clean(String(w.words || '')).trim(), wants = [...new Set((Array.isArray(w.about) ? w.about : []).map(low).filter((/** @type {string} */ h) => /^[a-z0-9_]{1,60}$/.test(h)))].slice(0, MOST.about); if (!words) throw new Say(Sx('SayWriteWhatIsToBeRemembered', "Write what is to be remembered"));
    if (words.length > MOST.text) throw new Say(Sx('SayThatIsTooLongCharactersAtMost2jtm', "That is too long: {} characters at most", MOST.text.toLocaleString('en-US')));
    const bots = await robots(), { found, keeps } = await leads(q, pub, words, opens(me), wants); for (const u of found) if (bots.has(N(u.id))) keeps.delete('@' + low(u.handle));
    const about = wants.map(h => found.find(u => low(u.handle) === h)), lost = wants.find((h, i) => !about[i]); if (lost) throw new Say(Sx('SayIsNotOnMench6z7s', "@{} is not on {Mench}", lost));
    if (!about.length && ![...pub.namesIn(words, '@')].some(h => keeps.has('@' + h))) throw new Say(Sx('SayChooseWhomOrWhatItIsAbout', "Choose whom or what it is about"));
    const to = w.who ? (await places(me)).find(t => low(t.handle) === low(w.who)) : me; if (!to) throw new Say(Sx('SayItIsKeptForYouOrForASpaceYouAreIn33h3', "It is kept for you, or for {a space} you are in"));
    const text = written({ words: quiet(words, keeps), about: about.map(u => u.handle), who: to.handle }), at = N(await list()) || 0; await guard(me, text, had ? String(had.id) : null); if (!at) throw new Say(Sx('SayThatIsNotThereYetTryAgainInAMoment6unp', "That is not there yet. Try again in a moment"));
    const done = await pub.publishTogether(pool, async (/** @type {any} */ write, /** @type {Mench.Query} */ run) => {
      const r = await write({ site, me, text, language: 'en', closed: true, ...(had ? { edit: String(had.id) } : {}) });
      if (!had) await mench.write(run, site.id, me.id, LISTED_INTENT, { entity_in: me.id, entity_out: at, intent_in: N(r.id), intent_out: m.id }); return r;
    });
    return { ok: true, hashtag: done.hashtag };
  }
  /** The messages of a conversation, each that something was made of with its hashtag (`kept`) @param {any} me @param {any} r @param {string} key what holds the hashtag of one */
  async function told(me, r, key) {
    const msgs = r && r.ok ? (r.items || []).filter((/** @type {any} */ x) => x[key] && (x.type === undefined || x.type === 'msg')) : []; if (!msgs.length || !(await list())) return r;
    const ids = new Map((await mench.intents(q, { named: msgs.map((/** @type {any} */ x) => x[key]) }, 'p.id, p.hashtag')).map(p => [low(p.hashtag), N(p.id)])), at = new Map((await made(me, [...ids.values()])).reverse().map(x => [x.of, x.tag]));
    for (const x of msgs) { const tag = at.get(/** @type {number} */ (ids.get(low(x[key])))); if (tag) x.kept = tag; } return r;
  }
  return { form, keep, told, made, message };
};
Object.assign(module.exports, { written, parted, quiet, leads });
