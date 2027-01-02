// App 5705313 on mench.com: Fork (@fork). What is new on the Mench another one began as a copy of, and how that one comes to hold it too.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A Mench of its own runs the code of the one it began from, and that code finds on Mench what it works by: its apps, lists, menus, words, skills, the rules of the law. What a newer version needs is laid there once (tray.js) and then
   taken out of the code, and what is said there is changed every day. So a Mench that began as a copy takes over what is new where it began, each time it starts a newer version of the code (tools/begin.js). It reads the file it began
   from as that is given out today (apps/5705313.js), and looks at each thing in it:

     an entity or an intent it has not         comes, with the number it has there. One the server wrote here by itself meanwhile, born with the same name, is the same one
     one that reads otherwise there by now     reads so here too
     a link it has not                         comes
     a link that stands there no more          goes

   and leaves alone whatever somebody here changed or took away: who an entity is, which place it has, what an intent says with all that it references. Somebody is anybody but the site itself: what a server lays there by itself is nobody's
   word. No entity and no intent goes: somebody here may mean it.

   Which is which is seen by the number alone. What a Mench writes itself is numbered from START on, and what it took over keeps the number it has there, far below. So nothing has to be remembered, and read a second time the same file
   changes nothing. */
const mench = require('../interactions'), born = require('../born'), ID = require('../ids'), { START, COLUMNS } = require('./5705313'), { SOME, NONE } = mench;
const N = Number, { INTENT, ENTITY, INCLUDE, INTERACTION_DOMAIN: DOMAINS, FOLLOWS, VIEWS, MENTIONS, IDEAS } = ID, ENDS = ['entity_in', 'entity_out', 'intent_in', 'intent_out'], TEXTS = ['time', 'value'];
const PIECE = 200;              // how many are written at once: whoever else writes waits for no more than these
const MOST = 1 / 3;             // no more than this part of the links that came from there goes at once: a file that lacks so much was not made right
const LINE = "lower(left(split_part(c.value, E'\\n', 1), 130))", lineOf = value => String(value || '').split('\n')[0], nameOf = value => lineOf(value).toLowerCase();

/** The rows of the file (its COPY), as what they say: { nodes: each entity and intent, as it was born and as it reads now; links } @param {string} rows */
function read(rows) {
  const plain = t => (t === '\\N' ? null : t.includes('\\') ? t.replace(/\\(.)/g, (m, c) => ({ t: '\t', n: '\n', r: '\r' }[c] || c)) : t), nodes = new Map(), links = new Map();
  for (const line of rows.split('\n')) {
    if (!line) continue; const c = {}; line.split('\t').forEach((t, i) => { const k = COLUMNS[i], v = plain(t); c[k] = v === null || TEXTS.includes(k) ? v : N(v); });
    if (ENDS.filter(k => c[k] !== null).length > 1) { links.set(c.id, c); continue; }
    const id = c.entity_in || c.intent_in, x = nodes.get(id) || { id, sign: c.entity_in ? '@' : '#' }; if (c.id === id) x.born = c; if (!x.now || x.now.id < c.id) x.now = c; nodes.set(id, x);
  }
  return { nodes, links };
}

/* What of it is new to this Mench. `home` is the number of its home site, in whose name the server writes, and `app` that of this app, through which all of this is written.
   → { nodes: [{ id, sign, name, value, by, born, version, replaces }], links: [{ …, id, replaces }], off: [id], left: how much stays as somebody here has it, too: how many links were to go and do not } */
async function news(q, { nodes, links }, home, app) {
  const here = new Map(), at = new Map(), know = (r, sign) => here.set(N(r.id), { version: N(r.version), by: N(r.by), said: r.said, sign }), own = h => h.version >= START && h.by !== N(home), COLS = a => `${a}.id, ${a}.version, c.entity_creator AS by, c.value AS said`;
  const look = async where => { for (const r of await mench.entities(q, { ...where, with: { c: 'version' } }, COLS('u'))) know(r, '@'); for (const r of await mench.intents(q, { ...where, with: { c: 'version' } }, COLS('p'))) know(r, '#'); };
  await look({ id: { under: START } });
  const had = new Set((await mench.interactions(q, { id: { under: START } }, 'id')).map(r => N(r.id))), fresh = [...nodes.values()].filter(x => x.born && !here.has(x.id) && !had.has(x.id)); let left = 0;
  // one that the server wrote here by itself, before it came from there, is the same one: it is known by what both were born as
  const twins = fresh.length ? await mench.interactions(q, { id: { from: START }, entity_type: [INTENT, ENTITY], entity_creator: home, replaces: NONE, if: `${LINE} = ANY(:names)`, given: { names: [...new Set(fresh.map(x => nameOf(x.born.value)))] } }, `c.id, ${LINE} AS name`, 'c.id') : [];
  if (twins.length) await look({ id: twins.map(r => N(r.id)) }); const twin = new Map(twins.filter(r => here.has(N(r.id))).map(r => [r.name, N(r.id)]));
  for (const x of fresh) { const t = twin.get(nameOf(x.born.value)); if (t) at.set(x.id, t); }
  const its = id => (id === null ? null : at.get(id) || id), word = at.size ? t => t && t.replace(/([@#])(\{?)(\d+)(?![\dA-Za-z])/g, (m, sign, brace, n) => (at.has(N(n)) ? sign + brace + at.get(N(n)) : m)) : t => t;

  // the entities and the intents
  const out = [], doubt = [];
  for (const x of nodes.values()) {
    const id = its(x.id), h = here.get(id), c = x.now, said = { id, sign: x.sign, by: c.entity_creator, time: c.time, value: word(c.value), name: nameOf(c.value) };
    if (!h) { if (x.born && !had.has(x.id)) out.push({ ...said, born: x.born !== c ? x.born : null, version: c.id, replaces: x.born !== c ? x.id : null }); continue; }
    if (had.has(c.id)) continue; if (own(h)) { left++; continue; }
    (h.version >= START ? doubt : out).push({ ...said, born: null, version: h.version >= START ? null : c.id, replaces: h.version, was: h.said });      // (one that takes the place of what was written here is numbered here, after it)
  }
  // (one that had to take a number behind its name here is called the same)
  const behind = t => t.slice(lineOf(t).length), alike = (mine, theirs) => mine.startsWith(theirs) && /^\d*$/.test(mine.slice(theirs.length));
  if (doubt.length) { const same = new Set((await q('SELECT x.i FROM unnest($1::int[], $2::text[], $3::text[]) AS x(i, a, b) WHERE mench.by_name(x.a) = mench.by_name(x.b)', [doubt.map((x, i) => i), doubt.map(x => behind(x.value)), doubt.map(x => behind(x.was))])).map(r => N(r.i))); out.push(...doubt.filter((x, i) => !same.has(i) || !alike(nameOf(x.was), x.name))); }

  // the links that came from there: under the number they have there, or, where that was taken by then, numbered here and written through this app
  const coming = new Set(out.map(x => x.id)), stands = id => id === null || here.has(id) || coming.has(id), theirs = id => id !== null && here.has(id) && own(here.get(id)) && here.get(id).sign === '#';      // (theirs: an intent somebody here wrote anew says itself what it references)
  const COLUMNS$ = ['id', 'entity_type', ...ENDS, 'num', 'value'].map(k => 'l.' + k).join(', '), key = l => [l.entity_type, ...ENDS.map(k => l[k])].map(v => N(v) || 0).join(), known = l => ({ ...l, ...Object.fromEntries(['id', 'entity_type', 'num', ...ENDS].map(k => [k, l[k] === null || l[k] === undefined ? null : N(l[k])])) });
  const tied = new Map([...await mench.links(q, { id: { under: START } }, COLUMNS$), ...await mench.links(q, { with: { c: 'id' }, id: { from: START }, entity_creator: { under: START }, 'c.entity_app': app }, COLUMNS$)].map(known).map(l => [l.id, l])), want = [], found = new Set();
  for (const c of links.values()) {
    const l = { id: c.id, by: its(c.entity_creator), time: c.time, entity_type: its(c.entity_type), ...Object.fromEntries(ENDS.map(k => [k, its(c[k])])), num: c.num, value: word(c.value) }, t = tied.get(l.id);
    if (t && key(t) === key(l)) { found.add(l.id); continue; } if (theirs(l.intent_in)) { left++; continue; }      // (the same link may be of somebody else by now, who was merged into the other there: then it is another one)
    if ([l.entity_type, l.by, ...ENDS.map(k => l[k])].every(stands)) want.push(had.has(l.id) ? { ...l, id: null } : l);
  }
  const rest = new Map(), add = []; for (const l of tied.values()) if (!found.has(l.id)) rest.set(key(l), [...(rest.get(key(l)) || []), l]);
  // what somebody here took off or changed, and what else stands here of the same two
  const said = new Set((await mench.interactions(q, { with: { c2: 'replaces' }, id: { from: START }, replaces: { under: START }, entity_creator: { not: N(home) } }, ['entity_type', ...ENDS].map(k => 'c2.' + k).join(', '))).map(key)), already = new Set(), some = k => [...new Set(want.map(l => l[k]).filter(Boolean))];
  const standing = async where => { for (const l of await mench.links(q, { id: { from: START }, ...where }, COLUMNS$)) if (!tied.has(N(l.id))) already.add(key(l)); };
  if (some('entity_out').length) await standing({ entity_out: some('entity_out'), entity_in: some('entity_in'), alone: true }); if (some('intent_in').length) await standing({ intent_in: some('intent_in'), entity_type: some('entity_type') });
  for (const l of want) {
    if (said.has(key(l))) { left++; continue; } const these = rest.get(key(l)) || [], same = these.findIndex(t => N(t.num) === N(l.num) && (t.value || '') === (l.value || '')); if (same >= 0) { these.splice(same, 1); continue; }      // (it says the same under another number)
    const was = these.shift(); if (was) add.push({ ...l, id: was.id >= START ? null : l.id, replaces: was.id }); else if (!already.has(key(l))) add.push({ ...l, replaces: null });
  }
  // what stands there no more goes here too. Where the file brings none of a site this Mench began with, what only that site had is not missed
  const sites = [...tied.values()].filter(l => l.entity_in === DOMAINS && l.entity_type === INCLUDE).map(l => l.entity_out), whole = sites.every(id => nodes.has(id)), off = [...rest.values()].flat().filter(l => !theirs(l.intent_in) && !said.has(key(l)) && (whole || ENDS.every(k => l[k] === null || nodes.has(l[k])))).map(l => l.id);
  const much = off.length > Math.max(PIECE, MOST * tied.size);
  // (a type is placed under its kind before a link of it is written, and taken out of it after the last one went)
  const kind = l => (l.entity_type === INCLUDE && [FOLLOWS, VIEWS, MENTIONS, IDEAS].includes(l.entity_in) ? 0 : 1); add.sort((a, b) => kind(a) - kind(b) || (a.id || Infinity) - (b.id || Infinity) || 0);
  return { nodes: out, links: add, off: much ? [] : off.sort((a, b) => kind(tied.get(b)) - kind(tied.get(a)) || a - b), left, too: much ? off.length : 0 };
}

/* Two go by no one name. One that is to be called what another is called today waits until that one is called otherwise, and where the other is somebody's here it takes a number behind its name: the code knows it by what it was born as */
async function named(q, nodes) {
  const is = (h, sign) => sign + String(h).toLowerCase(), hold = new Map(), ask = async names => { for (const r of await mench.entities(q, { named: names.filter(n => n[0] === '@').map(n => n.slice(1)) }, 'id, handle')) hold.set(is(r.handle, '@'), N(r.id)); for (const r of await mench.intents(q, { named: names.filter(n => n[0] === '#').map(n => n.slice(1)) }, 'id, hashtag')) hold.set(is(r.hashtag, '#'), N(r.id)); };
  await ask([...nodes.map(x => x.name), ...nodes.filter(x => x.was).map(x => nameOf(x.was))]); const out = []; let wait = [...nodes].sort((a, b) => (a.version || Infinity) - (b.version || Infinity) || a.id - b.id);
  const take = x => { if (x.was && hold.get(nameOf(x.was)) === x.id) hold.delete(nameOf(x.was)); hold.set(x.name, x.id); out.push(x); };
  for (let more = true; more;) { more = false; wait = wait.filter(x => { const h = hold.get(x.name); if (h && h !== x.id) return true; take(x); more = true; return false; }); }
  for (const x of wait) { for (let n = 2; ; n++) { const word = lineOf(x.value).slice(0, 56 - String(n).length) + n, name = word.toLowerCase(); if (!hold.has(name)) await ask([name]); if (hold.has(name) && hold.get(name) !== x.id) continue; take({ ...x, name, value: word + x.value.slice(lineOf(x.value).length), called: true }); break; } }
  return out;
}

/* q      asks the database,  tx(fn)  does what fn does all at once or not at all, under the writer lock: fn(run) (together.js)
   home   the number of the home site
   rows   the rows of the file
   gives  (run, [ids]) what everybody may do, of these that are new, is given by whoever runs this Mench (apps/5705313.first.js)
   → { entities, intents, links: how many came; changed, gone, left, too, refused: [why] } */
module.exports = async function follow({ q, tx, home, rows, gives = async () => {} }) {
  const file = read(rows), app = N(await born.idOf(q, 'fork')) || 0, n = await news(q, file, home, app), nodes = await named(q, n.nodes), refused = [];
  const ROWS = '(SELECT * FROM jsonb_to_recordset($1::jsonb) AS r(i int, id bigint, by bigint, type bigint, entity_in bigint, entity_out bigint, intent_in bigint, intent_out bigint, num bigint, value text, replaces bigint, time timestamptz) ORDER BY i OFFSET 0) x', sent = list => [JSON.stringify(list.map((c, i) => ({ ...c, i })))];
  const append = (run, list) => run(`SELECT count(mench.append_via(${app}, ${N(home)}, x.by, x.type, x.entity_in, x.entity_out, x.intent_in, x.intent_out, x.num, x.value, x.replaces, x.id, x.time)) AS n FROM ${ROWS}`, sent(list));
  // a piece at a time. Where one of a piece is refused, each of it goes by itself, and the others are written
  const each = async (list, work) => { let done = 0; for (let i = 0; i < list.length; i += PIECE) { const some = list.slice(i, i + PIECE); try { await tx(run => work(run, some)); done += some.length; } catch { for (const x of some) try { await tx(run => work(run, [x])); done++; } catch (e) { refused.push(String(e && e.message).slice(0, 160)); } } } return done; };

  /* Each is written as it stands there, and said again rather than said: with its number and its time. One that was called otherwise when it was born is put in first as it was born, by itself: nobody goes by that name, and somebody
     here may. Of one whose name is taken here the word of today is written here */
  await each(nodes, async (run, some) => {
    await run("SELECT set_config('mench.bulk', 'on', true)"); const slot = x => (x.sign === '@' ? { entity_in: x.id } : { intent_in: x.id }), type = x => (x.sign === '@' ? ENTITY : INTENT);
    const first = some.filter(x => !x.was && (x.born || x.called)).map(x => { const c = x.born || file.nodes.get(x.id).now; return { id: x.id, by: c.entity_creator, type: type(x), ...slot(x), value: c.value, time: c.time }; });
    if (first.length) await run(`INSERT INTO mench.interactions (id, time, entity_domain, entity_creator, entity_type, entity_in, intent_in, value, entity_app) SELECT x.id, x.time, ${N(home)}, x.by, x.type, x.entity_in, x.intent_in, x.value, ${app} FROM ${ROWS}`, sent(first));
    await append(run, some.map(x => { const id = x.called ? null : x.version; return { id, by: x.by, type: type(x), ...slot(x), value: x.value, replaces: x.replaces || (x.called ? x.id : null), time: id ? x.time : null }; }));
  });
  // (whom one of them names may have come after it: said by name again, now that it has one)
  const came = nodes.filter(x => !x.was), its = new Set(came.map(x => x.sign + '{' + x.id + '}')), names = [...new Set(nodes.flatMap(x => (x.sign === '@' ? x.value.match(/[@#]\{\d+\}/g) || [] : [])))].filter(r => its.has(r)); if (names.length) await tx(run => run("SELECT count(mench.renamed(left(x, 1), substr(x, 3, length(x) - 3))) AS n FROM unnest($1::text[]) AS x", [names]));
  await each(n.links, async (run, some) => { await run("SELECT set_config('mench.lays', 'on', true)"); await append(run, some.map(l => ({ ...l, type: l.entity_type, time: l.id ? l.time : null }))); });
  const gone = await each(n.off, async (run, some) => { await run("SELECT set_config('mench.lays', 'on', true)"); await append(run, some.map(id => ({ by: N(home), type: ID.REMOVAL, replaces: id }))); });
  const fresh = came.filter(x => x.sign === '@').map(x => x.id); if (fresh.length) await tx(run => gives(run, fresh));
  return { entities: fresh.length, intents: came.length - fresh.length, links: n.links.filter(l => !l.replaces).length, changed: nodes.length - came.length + n.links.filter(l => l.replaces).length, gone, left: n.left, too: n.too, refused };
};
Object.assign(module.exports, { read, news, named });
