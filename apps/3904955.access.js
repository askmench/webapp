// App 3904955 on mench.com: Mench Tests, born @TestCases. Who may see what. What Mench is, in full: https://mench.com/about
//
// The site is asked for what is somebody's as a stranger, and as a member it is nothing to. What comes back is held against the thing itself, and what a case says names
// an intent or a member, never what stands there.
'use strict';
const mench = require('../interactions');
const Sx = require('../say');
const { pass, fail, list, heard } = require('./3904955.says');
const LOOKS = require('../numbers')({ few: 'ClosedThingsATestAsksFor', newest: 'InteractionsAFindingLooksAt' }), N = Number;
// How a key of a service begins, and how many letters, digits, _ and - follow at the least, as Mench lists them (@KeyForms): "sk- 32" → what finds one in a text. So the form alone decides, and no word
const formOf = said => said.flatMap(v => String(v || '').split(',')).map(v => /^\s*(\S.*?)\s+(\d+)\s*$/.exec(v)).filter(Boolean).map(([, begins, n]) => begins.replace(/[^A-Za-z0-9_ -]/g, c => '\\' + c) + '[A-Za-z0-9_-]{' + n + ',}').join('|');
const some = async (rows, work, at = 8) => { const out = []; let next = 0; await Promise.all(Array.from({ length: at }, async () => { while (next < rows.length) { const r = rows[next++]; out.push(await work(r)); } })); return out.filter(Boolean); };
const said = got => JSON.stringify(got.data || '') + String(got.text || '');
// the newest intents only some may read, each with the words its title begins with: what nobody else is to be shown
async function closed(x) {
  const rows = await x.q(`SELECT DISTINCT ON (p.entity_creator) p.id, p.hashtag, p.body FROM (SELECT DISTINCT intent_in AS id FROM (SELECT intent_in FROM mench.active_links WHERE entity_type = ANY($1) AND intent_in IS NOT NULL ORDER BY id DESC LIMIT 4000) l) c JOIN mench.active_intents p ON p.id = c.id WHERE length(split_part(p.body, E'\\n', 1)) > 24 AND split_part(p.body, E'\\n', 1) !~ '[@#]' ORDER BY p.entity_creator, p.id DESC`, [x.limits || []]);
  return rows.sort((a, b) => N(b.id) - N(a.id)).slice(0, LOOKS.few).map(r => ({ hashtag: r.hashtag, words: String(r.body).split('\n')[0].trim().slice(0, 40) }));
}
const shows = async (x, rows, me) => some(rows, async r => {
  const at = encodeURIComponent(r.hashtag), got = await Promise.all([x.get('/api/intent/' + at, me ? { me } : {}), x.get('/api/source/' + at, me ? { me } : {}), ...(me ? [] : [x.get('/' + at), x.get('/' + at + '.md')])]);
  return got.some(g => said(heard(g, '#' + r.hashtag)).includes(r.words)) ? '#' + r.hashtag : ''; }, 4);

const RUN = {
  // What is for members is asked for with nobody signed in, and has to say "sign in" and nothing else. What changes something is asked with nothing in it: it has to be refused before it is looked at
  async TestStrangersAreTurnedAway(x) {
    const { reads, doors } = x.doors(), off = [...await some(reads.filter(r => r.who !== 'anyone'), async r => { const g = await x.get('/api/' + r.at); return g.status === 401 || g.status === 403 || (g.status === 200 && g.data && g.data.signin && Object.keys(g.data).every(k => ['ok', 'signin'].includes(k))) ? '' : 'GET /api/' + r.at + ' ' + (g.status || g.error); }),
      ...await some(doors.filter(d => d.who !== 'anyone'), async d => { const g = await x.get('/api/' + d.at, { method: 'POST', body: {} }); return g.status === 401 || g.status === 403 ? '' : 'POST /api/' + d.at + ' ' + (g.status || g.error); })];
    return off.length ? fail(Sx('SayAnsweredToSomebodyWhoIsNotSignedInAndShouldN5led', "Answered to somebody who is not signed in, and should not be: {}", list(off))) : pass(Sx('SayAddressesThatGiveSomethingAndThatChangeSomet9xfq', "{} addresses that give something and {} that change something each turn away whoever is not signed in", reads.filter(r => r.who !== 'anyone').length, doors.filter(d => d.who !== 'anyone').length));
  },
  async TestClosedToStrangers(x) {
    const rows = await closed(x), open = await shows(x, rows, null); if (!rows.length) return pass(Sx('SayNoIntentOnMenchIsForSomeAlone4toc', "No {intent} on {Mench} is for some alone"));
    return open.length ? fail(Sx('SayForSomeAloneAndShownToSomebodyWhoIsNotSigned0ggz', "For some alone, and shown to somebody who is not signed in: {}", list(open))) : pass(Sx('SayIntentsThatAreForSomeAloneEachOfSomebodyElse4gof', "{} {intents} that are for some alone, each of somebody else, were asked for with nobody signed in. None was shown", rows.length));
  },
  async TestClosedToOthers(x) {
    const me = await x.outsider(), rows = me ? (await closed(x)).slice(0, LOOKS.few) : []; if (!rows.length) return pass(Sx('SayNotTriedNobodyHereIsInNoSpace5rwq', "Not tried: nobody here is in no {space}"));
    const open = await shows(x, rows, me); return open.length ? fail(Sx('SayForSomeAloneAndShownToAMemberWhoIsNoneOfThem2o7r', "For some alone, and shown to {a member} who is none of them: {}", list(open))) : pass(Sx('SayIntentsThatAreForSomeAloneWereAskedForAsAMem9488', "{} {intents} that are for some alone were asked for as {a member} who is none of them. None was shown", rows.length));
  },
  // A phone app asks for its pages before anybody has signed in, and for whoever is in no space. An app on Mench that takes its addresses for its own shuts it to both
  async TestPhonesAreAnswered(x) {
    const me = await x.outsider(), off = await some([['GET', 'site'], ['GET', 'store'], ['POST', 'page'], ...(me ? [['POST', 'page', me]] : [])], async ([method, at, me]) => { const g = heard(await x.get('/api/phone/' + at, { ...(me ? { me } : {}), ...(method === 'POST' ? { method, body: { pages: [] } } : {}) }), 'phone/' + at); return g.status === 200 && g.data && g.data.ok ? '' : method + ' /api/phone/' + at + ' ' + g.status + (me ? ' @' + me.handle : ''); });
    return off.length ? fail(Sx('SayAPhoneAppIsTurnedAway9g0d', "A phone {app} is turned away: {}", list(off))) : pass(Sx('SayWhatAPhoneAppAsksForIsAnsweredBeforeAnybodyH21yd', "What a phone {app} asks for is answered before anybody has signed in, and to {a member} who is in no {space}"));
  },
  // how to reach somebody is theirs: no page of theirs says it to a stranger
  async TestContactsStayPrivate(x) {
    const people = (await x.reachable()).slice(0, LOOKS.few), off = await some(people, async p => { const got = await Promise.all([x.get('/api/entity/' + encodeURIComponent(p.handle)), x.get('/@' + encodeURIComponent(p.handle)), x.get('/@' + encodeURIComponent(p.handle) + '.md')]), words = got.map(g => said(heard(g, '@' + p.handle))).join('\n').toLowerCase(), bare = words.replace(/[^0-9]/g, ''); return p.ways.some(w => (/@/.test(w) ? words.includes(w.toLowerCase()) : w.replace(/\D/g, '').length > 9 && bare.includes(w.replace(/\D/g, '').slice(-10)))) ? '@' + p.handle : ''; }, 3);
    return off.length ? fail(Sx('SayHowToReachThemIsShownToEverybody26ta', "How to reach them is shown to everybody: {}", list(off))) : pass(Sx('SayThePagesOfMembersSayNeitherTheirEmailAddress6b5f', "The pages of {} {members} say neither their email address nor their {phone number}", people.length));
  },
  // A key somebody pasted into an intent everybody may read is as good as public. Which intent it is, is said, and nothing of the key
  async TestNoKeyInTheOpen(x) {
    const forms = await x.keyForms(), found = formOf(forms); if (!found) return pass(Sx('SayMenchListsNoFormAKeyHas', "{Mench} lists no {form} a key has")); const form = '(^|[^A-Za-z0-9_])(' + found + ')', rows = await x.q(`SELECT hashtag FROM (SELECT p.id, p.hashtag, p.body FROM mench.active_intents p WHERE p.body IS NOT NULL ORDER BY p.id DESC LIMIT $1) p WHERE p.body ~ $2 AND NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = ANY($3)) LIMIT 20`, [LOOKS.newest, form, x.limits || []]);
    const held = await x.q(`SELECT DISTINCT u.handle FROM (SELECT entity_in, entity_out, value FROM mench.active_links WHERE intent_in IS NULL AND intent_out IS NULL AND value IS NOT NULL ORDER BY id DESC LIMIT $1) l JOIN mench.active_entities u ON u.id = l.entity_in WHERE l.value ~ $2 AND NOT l.value = ANY($3::text[]) LIMIT 20`, [LOOKS.newest, form, forms]);      // (the forms themselves are links as well)
    return rows.length || held.length ? fail(Sx('SayWhatLooksLikeAKeyOfAServiceStandsWhereOthers8ilf', "What looks like a key of {a service} stands where others can read it: {}. Take it out, and make a new one at that {service}", list([...rows.map(r => '#' + r.hashtag), ...held.map(r => '@' + r.handle)]))) : pass(Sx('SayNoKeyOfAServiceStandsInTheNewestIntentsAndAs7lf4', "No key of {a service} stands in the newest {} {intents} and as many {links}", LOOKS.newest.toLocaleString('en')));
  }
};
module.exports = { RUN, formOf };
