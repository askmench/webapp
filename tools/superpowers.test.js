// https://mench.com/@10957 Superpowers
// The proof that each superpower opens what it is for and nothing else (tools/superpowers.js), tried on a site of a few lines: it has to see each way in which such a door can be wrong. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), { proof, told, TRIES } = require('./superpowers'), { SUPERPOWERS } = require('../apps/3904955');

/* A site with the superpower to paint, which holds in a project and can wait for a yes. What one is given for is '' for everything, or the project. `wrong`: what does not work as it should */
function site(wrong = '') {
  const given = [], asked = new Map(), walls = []; let link = 0; const POWERS = [{ id: 1, born: 'superpowerofpainting', handle: 'SuperpowerOfPainting', one: true, waits: true }, { id: 2, born: 'superpowerofguestanswering', handle: 'SuperpowerOfGuestAnswering', one: true, waits: true }, { id: 3, born: 'superpowerofappmanagement', handle: 'SuperpowerOfAppManagement' }, { id: 4, born: 'superpowerofskillwriting', handle: 'SuperpowerOfSkillWriting' }];
  const has = (who, id) => { const its = given.filter(g => g.id === id && (g.who === who || g.who === 'ActiveHumans')); return its.some(g => !g.first) ? 'one' : its.length ? 'first' : ''; }, may = { boss: () => true, head: space => space === 'Crew', mate: () => false, third: () => false, stranger: () => false };
  const press = (who, id) => { const how = has(who, id); if (how === 'one' || wrong === 'open' || (wrong === 'kept open' && walls.length)) { if (wrong === 'shut') return { ok: false, lacks: { power: id } }; walls.push(who); return { ok: true }; }
    if (how === 'first' && wrong !== 'never waits') { const tag = 'S' + (asked.size + 1); asked.set(tag, { who, id, state: 'open', kind: 'does' }); if (wrong === 'does not wait') walls.push(who); return { ok: false, waits: tag }; } return { ok: false, error: 'No', lacks: { power: wrong === 'names another' ? 99 : id } }; };
  const follows = [], named = h => (POWERS.find(p => p.handle === h) || {}).id;      // (follows: who pressed Follow on a superpower, where the site wrongly wrote it)
  const as = handle => ({ handle, get: async path => { if (path === '/api/superpowers') return { powers: POWERS.map(p => ({ ...p, people: given.filter(g => g.id === p.id).map(g => ({ handle: g.who, link: String(g.link), all: g.who === 'ActiveHumans' })) })) };
      if (path === '/api/me') return { entity: { powers: follows.includes(handle) ? ['mayanswerguests'] : [] } }; if (path.startsWith('/api/entity/')) return { social: { asks: wrong === 'follow is silent' ? undefined : named(path.split('/').pop()), rel: { follow: follows.includes(handle) } } };
      const a = asked.get(path.split('/').pop()); return { waits: a && { kind: a.kind, yours: wrong === 'for anybody' || (handle !== a.who && may[handle]('Crew')) } }; },
    post: async (path, b) => { if (path === '/api/paint') return press(handle, b.id);
      if (path === '/api/act') { if (wrong === 'follow gives') { follows.push(handle); return { ok: true, on: true }; } return { ok: false, error: 'It cannot be followed', lacks: wrong === 'follow is silent' ? undefined : { power: named(b.entity) } }; }
      if (b.do === 'give') { if (!may[handle](b.space) || (b.space && b.who === 'stranger' && wrong !== 'to strangers')) return { ok: false, error: 'not yours' }; for (const g of given.filter(x => x.id === b.power && x.who === b.who)) given.splice(given.indexOf(g), 1); given.push({ id: b.power, who: b.who, first: b.first === true, link: ++link }); return { ok: true }; }
      if (b.do === 'take') { const at = given.findIndex(g => String(g.link) === b.link); if (at < 0) return { ok: false }; given.splice(at, 1); return { ok: true }; }
      if (b.do === 'ask') { if ([...asked.values()].some(a => a.who === handle && a.kind === 'power' && a.state === 'open')) return { ok: false }; asked.set('A1', { who: handle, id: b.power, kind: 'power', state: 'open' }); return { ok: true, ask: 'A1' }; }
      const a = asked.get(b.ask); if (!a || a.state !== 'open' || (handle === a.who && wrong !== 'by oneself') || !(may[handle]('Crew') || wrong === 'by oneself')) return { ok: false }; a.state = b.yes ? 'done' : 'no'; if (b.yes && a.kind === 'power') given.push({ id: a.id, who: a.who, first: b.first === true, link: ++link }); else if (b.yes && wrong !== 'forgets') walls.push(a.who); return { ok: true, state: a.state }; } });
  given.push({ id: 1, who: 'ActiveHumans', link: ++link }); const x = { boss: as('boss'), head: as('head'), mate: as('mate'), third: as('third'), stranger: as('stranger'), space: 'Crew', ids: {} }, paint = id => who => who.post('/api/paint', { id });
  return { x, tries: { Painting: [paint(1), undefined, { yes: async () => walls.length > 2 }], GuestAnswering: [paint(2)], AppManagement: [async as$ => (has(as$.handle, 3) ? { ok: true } : { ok: false, lacks: { power: 3 } })], SkillWriting: [async as$ => (has(as$.handle, 4) ? { ok: true } : { ok: false, lacks: { power: 4 } })] } };
}
const at = async (wrong, more = {}) => { const s = site(wrong); return proof(s.x, { tries: { ...s.tries, ...more }, pause: 0 }); };

(async () => {
  assert.deepStrictEqual(await at(''), { n: 4, wrong: [] }, 'what everybody had is taken back first, and then each is as it should be');
  for (const [wrong, says] of [['open', /^Painting: somebody does it who was not given it/], ['kept open', /^Painting: taken back, and done all the same/], ['shut', /^Painting: given, and refused all the same/], ['names another', /^Painting: refused, and not for lack of it/], ['never waits', /^Painting: done or refused, and not kept for a yes/],
    ['for anybody', /^Painting: what waits is not for the one who says yes/], ['by oneself', /^Painting: somebody said yes to what they asked for themselves/], ['to strangers', /^Painting was given in a project to somebody who is not in it/],
    ['follow gives', /^Follow on a superpower gave it, or did not say which one to ask for/], ['follow is silent', /^Follow on a superpower gave it, or did not say which one to ask for/]]) assert.ok((await at(wrong)).wrong.some(w => says.test(w)), wrong + ': ' + JSON.stringify((await at(wrong)).wrong));
  // one that nobody says how to try, and a way to try one that is not there
  const s = site(); delete s.tries.Painting; assert.match((await proof(s.x, { tries: s.tries, pause: 0 })).wrong.join(), /^nothing tries @SuperpowerOfPainting/); assert.deepStrictEqual((await at('', { Juggling: [async () => ({ ok: true })] })).wrong, ['there is no superpower for what tries Juggling']);
  // told in a line for each thing that is wrong, which Mench Tests finds by the file it names
  assert.deepStrictEqual(told({ n: 2, wrong: ['Deleting: taken back, and done all the same: {"ok":true}'] }), ['::error file=tools/superpowers.js,title=Deleting::taken back, and done all the same: {"ok":true}']); assert.match(told({ n: 66, wrong: [] }).join(), /^::notice file=tools\/superpowers\.js,title=Superpowers::66 superpowers were tried/); assert.strictEqual(SUPERPOWERS.tool, 'tools/superpowers.js');
  // whatever is new on Mench of them is tried, too
  const laid = require('../tray').entities.map(e => e.handle).filter(h => h.startsWith('SuperpowerOf')).map(h => h.slice('SuperpowerOf'.length)), x = { space: '', home: {}, stay: {}, later: {}, head: {}, boss: {}, homes: [{}, {}, {}, {}], field: {}, currency: { options: [] }, thing: {}, open: {}, rule: { text: '' }, ids: {}, third: {}, mine: {} }; for (const h of laid) assert.ok(h in TRIES(x), 'say in tools/superpowers.js what somebody does with @SuperpowerOf' + h);
  console.log('the proof of the superpowers: 4 tests passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
