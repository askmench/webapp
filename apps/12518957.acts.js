// App 12518957 on mench.com: Fact Check (@FactCheck). What an AI model may propose that an entity says, as the member who asks it. What Mench is, in full: https://mench.com/about
'use strict';
/* What a model learns in a conversation or reads on the web of a company, a place or a thing is kept as what that entity says, and everybody who asks later is told it, people and models. It is proposed as every change is (5699954.doing.js): line by line on
   its answer, with the page that says so, and nothing is done before its member presses yes. With that yes the entity says it, where that member may change it. Where not, it goes on waiting at the entity for whoever may (12518957.js). */
const Sx = require('../say');
const { PmsError } = require('./43017');
const refuse = say => { throw new PmsError(say, { kind: 'asked' }); };
const one = (v, most = 400) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
// one line of what is proposed, as a person reads it
const line = x => [x.field && x.field.name, x.to ? x.to.name + ' (@' + x.to.handle + ')' : x.pic || x.value].filter(Boolean).join(': ') || (x.list && x.list.name) || '';

/* facts          what is proposed, and the yes or the no to it (12518957.js)
   Say, Refuse    what that throws where it does not do it: said to the model, and on the proposal once it was approved */
module.exports = ({ facts, Say, Refuse }) => {
  const as = async work => { try { return await work(); } catch (e) { if (e instanceof Say || e instanceof Refuse || (e && e.status && e.status < 500)) refuse(e.message); throw e; } };
  return require('../skills').actions([
    { key: 'write_fact', is: 'KeepAFactOnceApproved', soon: true, takes: ['of', 'fact', 'says', 'page?'],
      plan: (client, g, { me }) => as(async () => {
        const u = await facts.named(one(g.of, 120)); if (!u) refuse(Sx('SayThereIsNo0o05', "There is no {}", one(g.of, 120))); const f = await facts.fieldOf(one(g.fact, 120)); if (!f) refuse(Sx('SayNoFactIsCalledThereAre181e', "No fact is called {}. There are: {}", one(g.fact, 80), (await facts.offers()).map(x => x.name).join(', ')));
        const says = one(g.says), page = one(g.page, 480), x = await facts.typed(u, { field: f.handle, value: says }), [now] = await facts.shown([{ id: 1, entity_out: u.id, value: facts.sayOf(x.under, x.value), num: x.instead || null, by: me.id, time: null }]); if (!now) refuse(Sx('SayThatCouldNotBeRead', "That could not be read"));
        return { on: u.name, with: { entity: u.handle, field: f.handle, value: says, source: /^https:\/\//.test(page) ? page : '' }, says: Sx('SaySayOf17um', "Say of {}: {}", u.name, line(now)),
          shows: [{ path: '@' + u.handle, what: 'change', lines: [...(now.was ? ['-' + line({ ...now.was, field: now.field })] : []), '+' + line(now), ...(page ? ['+' + page] : [])] }] };
      }),
      run: (client, w, { me, site }) => as(async () => { const r = await facts.act(site, me, { do: 'propose', ...w }); if (r.may) await facts.act(site, me, { do: 'decide', yes: [r.waits] }); return { said: r.may ? '' : Sx('SayItWaitsForAYesOfWhoeverMayChangeIt', "It waits for a yes of whoever may change it"), address: '/@' + w.entity }; }) }
  ]);
};
Object.assign(module.exports, { line });
