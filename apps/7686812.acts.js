// App 7686812 on mench.com: Mass Edit Links (@MassEditLinks). Many values changed by one sentence to an AI model, as the member who asks it. What Mench is, in full: https://mench.com/about
'use strict';
/* "Raise every cleaning price in CAD by 5": the model says of which entity, such as @FixedPayoutCAD, and by which rule (7686812.rule.js), and every value that would change is listed on its answer, as it is and as it would be. With the yes of its member each
   intent is edited once, as them, by the same rules as the window of Mass Edit Links. What was listed is worked out again at the yes: where it comes out otherwise meanwhile, nothing is changed. */
const crypto = require('crypto');
const Sx = require('../say');
const { PmsError } = require('./43017');
const refuse = say => { throw new PmsError(say, { kind: 'asked' }); };
const one = (v, most = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const MOST = require('../numbers')({ once: 'ValuesSavedAtOnce' });

/* values   Mass Edit Links: work(site, me, entity, { rule, kind }) and save(site, me, entity, { changes });  Say, Refuse: what they throw where they do not do it */
module.exports = ({ values, Say, Refuse }) => {
  const as = async work => { try { return await work(); } catch (e) { if (e instanceof Say || e instanceof Refuse || (e && e.status && e.status < 500)) refuse(e.message); throw e; } };
  const KINDS = { templates: 'template', booked: 'day' }, asked = g => ({ rule: one(g.which || '*') + ' : ' + one(g.how, 80), kind: KINDS[one(g.of_kind, 20).toLowerCase()] || '' });
  const sign = changes => crypto.createHash('sha256').update(JSON.stringify(changes.map(c => [c.intent, c.k, c.was, c.value]))).digest('base64url').slice(0, 16);      // what was listed, in a few letters
  return require('../skills').actions([
    { key: 'change_many_values', is: 'ChangeManyValuesOnceApproved', takes: ['of', 'how', 'which?', 'of_kind?'],
      plan: (client, g, { me, site }) => as(async () => {
        const of = one(g.of, 60).replace(/^@/, ''), r = await values.work(site, me, of, asked(g)), n = r.changes.length; if (!n) refuse(Sx('SayNoneOfItsValuesWouldChangeByThat79eh', "None of its {} values would change by that", r.of));
        if (n > MOST.once) refuse(Sx('SayThatWouldChangeValuesAndOneYesTakesAtMostHer3zvm', "That would change {} values, and one yes takes {} at most here. Say which of them, or change them in Mass Edit Links, in the menu of @{}", n, MOST.once, of));
        return { on: '@' + of, with: { of, ...asked(g), seen: sign(r.changes) }, says: Sx('SayChangeOfTheValuesOfEach9kd7', "Change {} of the {} values of @{}: each {}", n, r.of, of, r.says), shows: [{ path: '@' + of, what: 'change', lines: r.changes.map(c => '+' + one(c.title, 90) + ': ' + (c.was || Sx('SayNothing4bon', "nothing")) + ' → ' + (c.value || Sx('SayNothing4bon', "nothing"))) }] };
      }),
      run: (client, w, { me, site }) => as(async () => {
        const r = await values.work(site, me, w.of, { rule: w.rule, kind: w.kind }); if (sign(r.changes) !== w.seen) refuse(Sx('SayItsValuesChangedMeanwhileAskAgain6j5k', "Its values changed meanwhile. Ask again"));
        const s = await values.save(site, me, w.of, { changes: r.changes }), done = s.values, left = s.skipped;
        return { said: left.length ? Sx('SayChangedValuesAndLeftAsTheyWere4o7f', "Changed {} values, and left {} as they were: {}", done, left.length, one(left[0].why, 160)) : Sx('SayChangedValues5hiu', "Changed {} values", done), address: '/@' + w.of };
      }) }
  ]);
};
