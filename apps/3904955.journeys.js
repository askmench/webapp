// App 3904955 on mench.com: Mench Tests (@TestCases). What people come here to do, gone through from end to end.
// Of the 138 cases there were, 97 ask whether an address answers, and none did what a person does.
//
//   tried        signing in, joining, publishing, and a task given and finished are done for real, by the code that does them for
//                everybody, inside one change to Mench that is always taken back (trial). Nobody ever sees it, nothing of it
//                stays, and nothing is sent: the email with the code is handed to the test instead. Whoever joins is made up on the spot
//   measured     asking an AI costs its member money, and a guest's message is written by a guest. Neither is made up: what really
//                came of the last day is counted, and how long it took
//
// Each says one figure beside its words (`figure`): what the head of Mench Tests shows of it.
'use strict';
const mench = require('../interactions');
const crypto = require('crypto');
const { REPLY } = require('../ids');
const Sx = require('../say');
const { WHEN } = require('../listorder');

const N = Number, DAY = 86400, COMES = require('../numbers')({ late: 'MinutesAMessageOfAGuestMayTake', just: 'HoursOfMessagesATestLooksAt' });      // how long what a guest wrote may take to be here, and over how many hours it is looked at
const clip = (s, most = 600) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1) + '…' : t; };
const pass = (says, figure = '') => ({ ok: true, says: clip(says), figure }), fail = (says, figure = '') => ({ ok: false, says: clip(says), figure });
const secs = ms => ms < 1000 ? Sx('SayMs502x', "{} ms", Math.round(ms)) : ms < 90000 ? Sx('SayS4n1c', "{} s", ms < 9950 ? (ms / 1000).toFixed(1) : Math.round(ms / 1000)) : ms < 5400000 ? Sx('SayMin1ukc', "{} min", Math.round(ms / 60000)) : Sx('SayH37at', "{} h", Math.round(ms / 360000) / 10);
const middle = list => { const a = [...list].sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; };

/* One change to Mench that is always taken back. `work` is given a { pool, q } of its own: whatever is written and read through
   them is one connection's, inside one change, so code that begins and ends changes of its own does so inside this one. It holds
   Mench's one writer while it lasts, so it is short: no question of it may take four seconds, and after six it is ended. */
async function trial(pool, work, { most = 6000 } = {}) {
  const client = await pool.connect(); let line = Promise.resolve(), gone = false;
  const ask = (sql, args) => { const next = line.then(() => { if (gone) throw new Error('the trial is over'); return client.query(sql, args); }); line = next.then(() => {}, () => {}); return next; };
  const OWN = { BEGIN: 'SAVEPOINT a_trial', COMMIT: 'RELEASE SAVEPOINT a_trial', ROLLBACK: 'ROLLBACK TO SAVEPOINT a_trial' };      // where a change of its own begins and ends inside this one
  const inside = { release() {}, query: (sql, args) => { const own = typeof sql === 'string' && OWN[sql.trim().toUpperCase()]; return own ? ask(own) : ask(sql, args); } };
  let end; const late = new Promise((_, stop) => { end = setTimeout(() => stop(new Error(Sx('SayItTookLongerThanSeconds2c69', "it took longer than {} seconds", most / 1000))), most); });
  try {
    await ask('BEGIN'); await ask(`SET LOCAL statement_timeout = '4s'`); await ask(`SET LOCAL lock_timeout = '4s'`);
    return await Promise.race([work({ q: async (sql, args) => (await inside.query(sql, args)).rows, pool: { connect: async () => inside, query: inside.query } }), late]);
  } finally {
    clearTimeout(end); gone = true; let kept = false;
    await client.query('ROLLBACK').catch(() => { kept = true; });
    client.release(kept || undefined);                       // a connection that could not take it back is closed, which takes it back
  }
}

// The way in with nothing sent: the code that would be emailed is put in `mail`, and so Mench is not told that one went out
const wayIn = (x, T, mail) => x.signIn({ pool: T.pool, q: T.q, DEV: false, beat: {}, log: () => {}, sendEmail: async (to, subject, text) => { mail.push({ to, text }); }, sendText: async (to, text) => { mail.push({ to, text }); }, reach: { ...x.reach, wentOut: async () => {} } });
const codeIn = m => (/(?:^|\D)(\d{6})(?:\D|$)/.exec((m && m.text) || '') || [])[1] || '';

/* Somebody new: they join, publish an intent, are given a task and finish it. Gone through once in a run, for the three cases that ask of it.
   → { joined, published, done: how many milliseconds each took, or missing where it was not reached; stopped: the first thing that went wrong } */
async function newcomer(x) {
  const out = {}; let at = x.now(); const took = name => { out[name] = x.now() - at; at = x.now(); };
  try {
    await x.trial(async T => {
      const site = await x.site(), app = await x.app(), mail = [], door = wayIn(x, T, mail), contact = 'trial-' + crypto.randomBytes(6).toString('hex') + '@example.com';
      out.at = 'joined';
      const asked = await door.loginStart(site, { contact, by: 'email' }, 'trial'), code = codeIn(mail[0]);
      if (!asked.ok || !code) throw new Error(asked.error || Sx('SayNoCodeCameForANewAddress52qw', "no code came for a new address"));
      const taken = await door.loginVerify(site, { contact, code, ticket: asked.ticket }, 'trial'); if (!taken.ok || !taken.fresh) throw new Error(taken.error || Sx('SayTheCodeWasNotTakenAsSomebodyNews0zv3', "the code was not taken as somebody new's"));
      const made = await door.signup(site, { ticket: taken.ticket, name: Sx('SayTrialMember35h6', "Trial {Member}") }, 'trial'); if (!made.ok || !made.cookie) throw new Error(made.error || Sx('SayNoAccountWasMade9px8', "no account was made"));
      const [u] = await mench.entities(T.q, { named: made.handle }, 'id, handle, name'); if (!u) throw new Error(Sx('SayTheAccountThatWasMadeIsNotOnMench53zd', "the account that was made is not on {Mench}"));
      took('joined'); out.at = 'published';
      const me = { id: N(u.id), handle: u.handle, name: u.name, cover: '', admin: false };
      const intent = await x.pub.publish(T.pool, T.q, { site, me, text: Sx('SayATrialOfPublishingTakenBackAtOnce22ck', "A trial of publishing, taken back at once") + '\n@' + app.handle });
      const [held] = await mench.intents(T.q, { id: intent.id, entity_creator: me.id, given: { app: app.id } }, 'p.hashtag, (SELECT count(*) FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = :app AND l.entity_out IS NULL) AS refs');
      if (!held || !held.hashtag || !N(held.refs)) throw new Error(held ? Sx('SayTheIntentWasWrittenWithoutItsReference5lcl', "the {intent} was written without its reference") : Sx('SayTheIntentWasNotOnMenchOnceItWasPublished1x3i', "the {intent} was not on {Mench} once it was published"));
      took('published'); out.at = 'done';
      const desk = x.desk({ pool: T.pool, q: T.q }), task = await desk.create(site, { id: site.id, handle: site.handle, name: site.name, admin: false }, { title: Sx('SayATrialOfATaskTakenBackAtOnce1bqt', "A trial of {a task}, taken back at once"), people: [me.handle] });
      const theirs = async () => ((await desk.list(site, me)).tasks || []).find(t => t.hashtag === task.hashtag), before = await theirs(); if (!before || before.done) throw new Error(Sx('SayItWasNotInTheTasksOfWhoeverItWasGivenTo5mm4', "it was not in the {tasks} of whoever it was given to"));
      const end = await desk.setState(site, me, { task: task.hashtag, state: 'Finished' }); if (!end.ok || end.state !== 'Finished') throw new Error(end.error || Sx('SayWhoeverWasGivenTheTaskCouldNotFinishIt9vje', "whoever was given the {task} could not finish it"));
      const after = await theirs(); if (after && !after.done) throw new Error(Sx('SayItWasStillOpenInTheirTasksOnceItWasFinished31u9', "it was still open in their {tasks} once it was finished"));
      took('done'); out.who = me.id;
    });
    if (out.who && (await mench.interactions(x.q, { entity_creator: out.who }, '1', '', 1)).length) { out.at = 'joined'; delete out.joined; throw new Error(Sx('SayWhatWasTriedWasNotTakenBackItIsOnMench5n68', "what was tried was not taken back: it is on {Mench}")); }
  } catch (e) { out.stopped = clip(e && e.message ? e.message : e, 300); }
  return out;
}
const step = async (x, m, name, yes, no) => { const r = await (m.newcomer = m.newcomer || newcomer(x));
  return r[name] !== undefined ? pass(yes(secs(r[name])), secs(r[name])) : fail(r.at === name || !r.at ? no(r.stopped || '?') : Sx('SayNotReachedSomebodyNewCouldNotGetThisFar1zop', "Not reached: somebody new could not get this far. {}", r.stopped || '')); };

const RUN = {
  // A member signs in: the code is asked for, a wrong one is refused, the right one is taken by a server that never heard of it (a deploy between
  // the two), and the page then knows who came
  async TestSignIn(x, m) {
    const at = m.me ? await x.contact(m.me.id) : null, t = x.now(); if (!at) return pass(Sx('SayNotTriedNoAdministratorKeepsAnEmailAddressTo89a9', "Not tried: no {administrator} keeps an email address to try it with"));
    const got = await x.trial(async T => {
      const site = await x.site(), mail = [], one = wayIn(x, T, mail), next = wayIn(x, T, mail), asked = await one.loginStart(site, { contact: at, by: 'email' }, 'trial'), code = codeIn(mail[0]);
      if (!asked.ok || !code || mail[0].to !== at) return { why: Sx('SayNoCodeWasSentToAMembersAddress2fb4', "No code was sent to {a member}'s address") };
      if ((await one.loginVerify(site, { contact: at, code: String((N(code) + 1) % 1000000).padStart(6, '0'), ticket: asked.ticket }, 'trial')).ok) return { why: Sx('SayAWrongCodeWasTaken', "A wrong code was taken") };
      const later = await next.loginVerify(site, { contact: at, code, ticket: asked.ticket }, 'trial'), now = await one.loginVerify(site, { contact: at, code, ticket: asked.ticket }, 'trial');
      return !now.ok || !now.cookie ? { why: Sx('SayTheRightCodeWasRefused', "The right code was refused") } : !later.ok ? { why: Sx('SayTheRightCodeWasRefusedAfterADeploy', "The right code was refused after a deploy") } : { cookie: String(now.cookie).split(';')[0] };
    });
    if (got.why) return fail(got.why);
    const who = await x.get('/api/me', { cookie: got.cookie }), u = who.data && who.data.entity;
    return u && N(u.id) === N(m.me.id) || (u && String(u.handle).toLowerCase() === String(m.me.handle).toLowerCase()) ? pass(Sx('SayACodeWasMadeAndTakenAWrongOneRefusedAndThePa6c1b', "A code was made and taken, a wrong one refused, and the page knew who came, in {}", secs(x.now() - t)), secs(x.now() - t))
      : fail(Sx('SayTheCodeWasTakenAndThePageStillDidNotKnowWhoC2i2t', "The code was taken, and the page still did not know who came: /api/me answered {}", who.status || who.error));
  },
  TestJoin: (x, m) => step(x, m, 'joined', ms => Sx('SaySomebodyNewGotACodeAndAnAccountInItWasTakenB79o6', "Somebody new got a code and an account, in {}. It was taken back at once", ms), why => Sx('SaySomebodyNewCouldNotJoin9mxp', "Somebody new could not join: {}", why)),
  TestPublish: (x, m) => step(x, m, 'published', ms => Sx('SayAnIntentWasWrittenWithItsReferenceInItWasTak2sjf', "{An intent} was written, with its reference, in {}. It was taken back at once", ms), why => Sx('SayAnIntentCouldNotBePublished15ts', "{An intent} could not be published: {}", why)),
  TestTaskDone: (x, m) => step(x, m, 'done', ms => Sx('SayATaskWasGivenToAMemberWhoFinishedItInItWasTa1840', "{A task} was given to {a member}, who finished it, in {}. It was taken back at once", ms), why => Sx('SayATaskCouldNotBeGivenAndFinished6tse', "{A task} could not be given and finished: {}", why)),
  // What was asked of AI models in the last day, by everybody, on their own keys
  async TestAIAnswers(x) {
    const a = await x.answered(DAY / 3600), all = a.came.length + a.missed.length, figure = Sx('SayOf0d97', "{} of {}", a.came.length, all); if (!all) return pass(Sx('SayNobodyAskedAnAIModelInTheLastDay8g37', "Nobody asked {an AI model} in the last day"));
    const of = kind => a.missed.filter(k => k.kind === kind).length, rest = a.missed.length - of('credit') - of('busy') - of('key');
    const why = [of('credit') && Sx('SayBecauseTheMakersCreditWasUsedUp805f', "{} because the maker's credit was used up", of('credit')), of('busy') && Sx('SayBecauseTheMakerTookNoMoreRequests1bfc', "{} because the maker took no more requests", of('busy')), of('key') && Sx('SayBecauseTheKeyWasNotAccepted6ju0', "{} because the key was not accepted", of('key')), rest && Sx('SayForAnotherReason5njl', "{} for another reason", rest)].filter(Boolean).join(', ');
    const times = a.came.filter(t => t !== null), said = Sx('SayOfTheAnswersAskedForInTheLastDayCame5rlc', "{} of the {} answers asked for in the last day came", a.came.length, all) + (times.length ? ', ' + Sx('SayHalfOfThemWithin24dr', "half of them within {}", secs(middle(times) * 1000)) : '') + (why ? '. ' + Sx('SayNotAnswered57x1', "Not answered: {}", why) : '');
    return a.missed.length >= 3 && a.missed.length > a.came.length ? fail(said, figure) : pass(said, figure);
  },
  // How long after a guest wrote was their message here: the time their booking system gives it, against the time it was written on Mench
  async TestGuestMessages(x) {
    const k = await x.guests(), now = x.now() / 1000; if (!k.at || !k.list) return pass(Sx('SayNoConnectionBringsInMessages', "No {connection} brings in {messages}"));
    const rows = await x.q(`SELECT extract(epoch FROM c.time)::float8 AS came, l.sent::float8 AS sent FROM (
        SELECT intent_in, split_part(value, '.', 1)::bigint AS sent FROM mench.active_links WHERE entity_in = $1 AND intent_in IS NOT NULL AND value ~ '^[0-9]{10}[.]' AND split_part(value, '.', 1)::bigint > $3
        UNION ALL SELECT r.intent_in, r.num FROM mench.active_links r WHERE r.entity_type = ${REPLY} AND ${WHEN('r')} AND r.num > $3) l
      JOIN mench.active_intents p ON p.id = l.intent_in JOIN mench.interactions c ON c.id = p.id WHERE EXISTS (SELECT 1 FROM mench.active_links g WHERE g.entity_out = p.entity_creator AND g.entity_in = $2 AND g.intent_in IS NULL AND g.intent_out IS NULL)`, [k.at, k.list, Math.floor(now - DAY)]);
    if (!rows.length) return pass(Sx('SayNoGuestWroteInTheLastDay', "No {guest} wrote in the last day"));
    const waits = rows.map(r => Math.max(0, N(r.came) - N(r.sent))), half = secs(middle(waits) * 1000), isLate = r => N(r.came) - N(r.sent) > COMES.late * 60, late = rows.filter(isLate), just = rows.filter(r => now - N(r.sent) < COMES.just * 3600), slow = just.filter(isLate);
    const said = Sx('SayMessagesFromGuestsInTheLastDayHalfWereHereWi2n6l', "{} {messages} from {guests} in the last day: half were here within {}, and {} took more than {} minutes", rows.length, half, late.length, COMES.late);
    return slow.length >= 3 && slow.length * 2 > just.length ? fail(said + Sx('SayOfTheInTheLastHoursDid1hwf', ". Of the {} in the last {} hours, {} did", just.length, COMES.just, slow.length), half) : pass(said, half);
  }
};
module.exports = { RUN, trial, newcomer };
