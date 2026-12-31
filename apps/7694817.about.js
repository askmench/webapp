// App 7694817 on mench.com: Distill (@Distill), the people, places and things a text is about: each found on Mench again, or made.
// What Mench is, in full: https://mench.com/about
//
// Beside the pieces, the model names who and what they are about. Nothing is made of that until its member ticks it:
//
//   found     an entity the intents that were read name themselves, or one that goes by the same name, whatever its case and
//             spacing. Where several do, the member says which
//   made      an entity of the member's own, with its name and the line they wrote about it, under @Person, @Place or @Thing.
//             An entity is open to everyone, so what a model said of somebody in words only a few may read is never written on
//             it: the page shows it beside an empty line
//   its mark  the distillation on the list @Distilled once more, for its member: its number is the entity, its value @DistilledName and
//             which name it was chosen for. A piece kept from then on that is about it references it, so what is known of
//             somebody or something is what Mench links to it
'use strict';
const mench = require('../interactions');
const { mayAll } = require('../rights');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const born = require('../born');
const { plain, handleFor } = require('./5710276');              // how a name is made plain
const { same: key } = require('./7880057');                    // what two names of one thing share
const { made } = require('../memory');
const { named } = require('../entities');

const { INCLUDE, ENTITY, LISTED_INTENT: LISTED } = require('../ids');
const N = Number;
const KINDS = { p: 'Person', l: 'Place', t: 'Thing' };        // what a model may say it is, and the entity each stands under, by the handle it was born with
const NAMED = require('../named')(KINDS), SAYS = require('../named')({ source: 'DistilledSource', piece: 'DistilledPiece', chosen: 'DistilledName' }, { marks: true });      // what a link of Distill says, by an entity
const MOST = require('../numbers')({ names: 'NamesFoundInAText', name: 'CharactersInANameFound', says: 'CharactersAboutANameFound', found: 'EntitiesOfferedForAName' });

/* ---------- what needs no database ---------- */
// The names a model gave: [{ kind, name, says }], each once, and for each place in its own list the number it has here (0: left out)
function namesOf(list) {
  const out = [], at = [];
  for (const x of Array.isArray(list) ? list.slice(0, 60) : []) {
    const kind = x && typeof x.k === 'string' && KINDS[x.k.trim().toLowerCase().slice(0, 1)] ? x.k.trim().toLowerCase().slice(0, 1) : '', name = plain(x && typeof x.n === 'string' ? x.n : '', MOST.name).replace(/\s*\|\s*/g, ' / ');
    const had = name ? out.findIndex(o => key(o.name) === key(name)) : -1;
    if (had >= 0) { at.push(had + 1); continue; }
    if (!kind || key(name).length < 2 || out.length >= MOST.names) { at.push(0); continue; }
    at.push(out.push({ kind, name, says: plain(typeof x.w === 'string' ? x.w : '', MOST.says).replace(/\s*\|\s*/g, ' / ') }));
  }
  return { names: out, at };
}
// Which names each piece is about: the ones the model said, and those the piece says itself. A name no piece is about is left out
function joined(pieces, { names, at }) {
  const says = pieces.map(p => { const said = (p.about || []).map(n => at[N(n) - 1] || 0).filter(Boolean), low = ' ' + p.text.toLowerCase() + ' '; names.forEach((x, i) => { const w = low.indexOf(x.name.toLowerCase()); if (w > 0 && !/[\p{L}\p{N}]/u.test(low[w - 1]) && !/[\p{L}\p{N}]/u.test(low[w + x.name.length])) said.push(i + 1); }); return [...new Set(said)]; });
  const kept = names.map((x, i) => i + 1).filter(n => says.some(s => s.includes(n)));
  return kept.map(n => ({ ...names[n - 1], pieces: says.map((s, i) => (s.includes(n) ? i + 1 : 0)).filter(Boolean) }));
}
// The names as lines of the distillation, and read back from them: what each is stands in the link's value, by an entity
const linesOf = about => about.map(x => '- ' + x.name + ' | ' + x.says + ' | ' + x.pieces.join(', '));
function linesRead(words, kinds) {
  const out = [];
  for (const l of String(words || '').split('\n')) { const m = /^- (.+?) \| (.*?) \| ([\d, ]+)$/.exec(l.trim()); if (m && kinds[out.length]) out.push({ n: out.length + 1, kind: kinds[out.length], name: m[1], says: m[2].trim(), pieces: m[3].split(',').map(N).filter(Boolean) }); }
  return out;
}

/* q; things: the look-up of names (apps/7880057.js); freeHandle(run, name); may: { make(me) → whether they make entities here, once(me) → whether one more this hour } */
module.exports = ({ q, pub, things, freeHandle, may = { make: async () => false, once: async () => true } }) => {
  const { Say } = pub;
  const kinds = () => made('the kinds of entity Distill names', async () => { const at = await named(q, Object.values(KINDS)); return Object.fromEntries(Object.entries(KINDS).map(([k, h]) => [k, at[h.toLowerCase()]]).filter(([, s]) => s).map(([k, s]) => [k, { id: s.id, handle: s.handle, name: s.name, cover: s.cover }])); });
  // The entities each of these names may be of (apps/7880057.js): name → the likeliest first. `intents`: the intents that were read
  const found = async (me, names, intents = []) => { const hits = await things.found(names.map(name => ({ name })), { me, asked: intents }); return new Map(names.map((n, i) => [n, hits[i].slice(0, MOST.found)])); };
  // The entities a member chose for names of a distillation: Map(which name → the entity's id)
  async function chosen(me, list, intent, run = q) {
    return new Map((await mench.links(run, { with: { u: 'num' }, entity_type: LISTED, entity_out: list, entity_in: me.id, entity_creator: me.id, intent_out: intent, if: SAYS.at('l.value', 'chosen') }, 'l.value, l.num', 'l.id')).map(r => [N(/\d+$/.exec(String(r.value))), N(r.num)]));
  }
  // Each name its member ticked as an entity, in the change its intents are written in: the one they said it is, or a new one. picks: [{ n, kind, name, use: an entity's id or 0, says }]
  async function settle(run, site, me, list, intent, picks) {
    const had = await chosen(me, list, intent, run), at = await kinds(); let made = 0, linked = 0;
    for (const p of picks) {
      if (had.has(p.n)) continue; let id = p.use;
      if (!id) {
        const name = plain(p.name, MOST.name), says = plain(p.says, MOST.says), under = at[p.kind]; if (!under || !name) throw new Say(Sx('SayDistillIsNotSetUpOnThisMenchYet8u9g', "Distill is not set up on this {Mench} yet"));
        if (!(await may.make(me))) throw new Say(Sx('SayNewEntitiesAreMadeByAdministratorsHereChoose0fcr', "New {entities} are made by {administrators} here. Choose one that is on {Mench} already"));
        if (!(await may.once(me))) throw new Say(Sx('SayThatIsALotOfNewEntitiesInOneHourTryAgainALit5q09', "That is a lot of new {entities} in one hour. Try again a little later"));
        let handle = await freeHandle(run, handleFor(name) || name); if (!mayAll(me) && born.kept(handle)) handle = await freeHandle(run, under.handle + handle);      // (a handle the site keeps for itself is not taken: the kind stands before it)
        id = await mench.write(run, site.id, me.id, ENTITY, { value: '@' + handle + '\n' + under.cover + '\n' + name + (says ? '\n' + says : '') });
        await mench.write(run, site.id, me.id, INCLUDE, { entity_in: under.id, entity_out: id }); made++;
      } else linked++;
      await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: list, intent_out: intent, num: id, value: SAYS.say('chosen', p.n) }); had.set(p.n, id);
    }
    return { at: had, made, linked };
  }
  return { kinds, found, chosen, settle, mayMake: me => may.make(me) };
};
Object.assign(module.exports, { KINDS, NAMED, SAYS, MOST, key, namesOf, joined, linesOf, linesRead });
