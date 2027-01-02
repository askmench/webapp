// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). What an app can be told to do, found out by an AI model of whoever asks, and kept once they say yes.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An app that is described on Mench is only read, until a line of its description says how it is told to do something (3900164.does.js). Such a line is a person's. Here an AI model drafts it, and a person says yes to it:

     asked        a member asks their AI model, in an intent that names Connectors, to have an app told something it cannot be told from here yet. The model proposes to find out how, as it proposes every change on Mench
                  (5699954.js: teach_app, by the skill #TeachAnAppOneThingOnceApproved)
     found out    a model of that member that looks things up reads what the maker of the app wrote for programs, and writes the line, told by the skill #WriteDownHowAnAppIsToldOneThing. On their own key and within their
                  budget, as an answer is (3467924.js, lookedUp). It is handed no key and nothing the app holds. The model that answers is told none of its words: what was read on the web reaches nothing that acts
     understood   what it wrote has to hold one change, with what is sent with it, by the names a description is made of, and the description has to work with it as it did without (3900164.said.js). Whatever else it wrote
                  is read by nobody. What is proposed is what was understood of it, said again, and no other word. It names no field of ours, since a change that does is made by a press of its own (a calendar, a
                  booking); it asks whoever connects for nothing, and sends nothing they typed; and it goes to the address the app is asked at, as every line does
     shown        on the answer: the lines that would come to the description, and what would be sent where, with what whoever asks fills in still in double braces. Each of them whole: what is too long to show is not
                  proposed
     kept         once that member says yes, in their name, by the function their own change of that intent goes through. Only who may approve connectors is asked at all: what anybody else writes of a connector
                  describes nothing (3900164.said.js, look)

   From then on an AI model proposes that change at a connection to the app, and each such change waits for a yes of its own (5699954.js). */
const mench = require('../interactions'), born = require('../born'), Said = require('./3900164.said'), Does = require('./3900164.does');
const Sx = require('../say');
const { PmsError } = require('./43017'), { FITS } = require('./5699954');      // FITS: as many letters of a line as a proposal shows
const N = Number, low = s => String(s ?? '').trim().toLowerCase(), one = (v, most = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const refuse = (say, why = '') => { throw new PmsError(say, { kind: 'asked', why }); };      // why: which check it was, for the log alone
const CHANGE = 'connectorchange', ASKS = 'connectorasks', WRITES = 'WriteDownHowAnAppIsToldOneThing';
const skill = require('../skills').reads({ [WRITES]: { needs: 'app, what, address, text, sample', may: 'pages', both: true, lists: { parts: 'part, says', kinds: 'kind, holds, takes?', 'examples?': 'example' } } });
// the names in double braces of a change: what whoever proposes it fills in
const braced = c => [...new Set([...(c.path + ' ' + (c.body || '')).matchAll(/\{\{=?([a-z0-9_]+)\??(?::[a-z0-9]+)?\}\}/gi)].map(m => m[1].toLowerCase()))];
// a change an AI model proposes by its own words: one that names no field of ours, and is of no calendar
const byWords = c => !c.of.length && c.kind !== 'PMSBlocks';
// a path that leads where it says: under the address the app is asked at, with no step back, no doubled slash and nothing a browser would read otherwise
const straight = p => /^\/[^\s#\\]*$/.test(p) && !/\/\.\.?(\/|$|\?)/.test(p) && !/\/\//.test(p.split('?')[0]);

/** What was written, as far as it is one change and what is sent with it: its one or two lines. Words around them are left out, and read by nobody. null where it holds no such line, several, or any other line that
    begins with a name. `change` and `asks`: what each of the two lines may begin with, as that name is called today and as it was born @param {string} written @param {string[]} change @param {string[]} asks */
function linesOf(written, change, asks) {
  const all = String(written || '').replace(/\r/g, '').split('\n').map(l => l.replace(/^[\s>*`-]+|[\s`]+$/g, '')).filter(Boolean), is = (l, names) => names.some(n => low(l).startsWith('@' + low(n) + ' '));
  const lines = all.filter(l => l.startsWith('@')); if (lines.length < 1 || lines.length > 2 || !is(lines[0], change)) return null;
  return lines.length === 2 && (!is(lines[1], asks) || all[all.indexOf(lines[0]) + 1] !== lines[1]) ? null : lines;      // (what is sent stands right under what it is sent with)
}
/** One change of a description said again, as every line of one is (3900164.said.js, lines): its line, and under it what is sent with it. called(born): what an entity is called today
    @param {any} d @param {any} c @param {(born: string) => string} called @param {string} app its handle */
function saidOf(d, c, called, app) {
  const all = Said.lines({ ...d, changes: [c], calls: null }, called, app).split('\n'), starts = (l, b) => low(l).startsWith('@' + low(called(b)) + ' '), i = all.findIndex(l => starts(l, CHANGE));
  return i < 0 ? [] : [all[i], ...(starts(all[i + 1] || '', ASKS) ? [all[i + 1]] : [])];
}
// what an entity says of itself, as far as a model is told it: its first paragraph, or its name
const saysOf = (u, most) => one(String((u && (u.bio || u.name)) || '').split('\n')[0], most);
// every name a description is said again with, by the handle it was born with
const namesOf = (d, app) => { const seen = new Set(); Said.lines(d, b => { seen.add(low(b)); return b; }, app); return [...seen]; };

/* described   the connectors that are described on Mench, and what a text would say as one: { all(), check(text) } (3900164.said.js)
   reads       a model of a member that looks things up: write(me, { title, system, text, web }) → { text } or { error } (3467924.js, lookedUp)
   approvers   who may approve connectors, by number
   source      the words of an intent as they are changed, for whoever may change it: source(site, hashtag, me) → { id, v, text }, or null
   publish     what a member's own change of an intent goes through: publish(site, me, { text, hashtag, tag, edit, from, was })
   Say, Refuse what that throws where it does not do it: said to the model, and on the proposal once it was approved */
module.exports = ({ q, described, reads, approvers, source, publish, Say, Refuse, log = () => {} }) => {
  const as = async work => { try { return await work(); } catch (e) { if (e instanceof Say || e instanceof Refuse || (e && e.status && e.status < 500)) refuse(e.message); throw e; } };
  // what the entities born so are today: born → { handle, name, bio }, and what one of them is called
  const today = async births => { const at = await born.idsOf(q, [...new Set(births.map(low))]), by = new Map((await mench.entities(q, { id: Object.values(at).map(N).filter(Boolean) }, 'id, handle, name, bio')).map(u => [N(u.id), u])), of = b => by.get(N(at[low(b)])) || null; return Object.assign(of, { called: b => (of(b) || { handle: b }).handle }); };
  const none = who => Sx('SayYourAIModelDidNotFindHowIsToldThatInWhatItsM6li3', "Your {AI model} did not find how {} is told that in what its maker wrote for programs", who);
  // the app a name means, with its description and the words of that as its member may change them
  async function appOf(site, me, asked) {
    if (!(await approvers()).map(N).includes(N(me && me.id))) refuse(Sx('SayHowAnAppIsToldToDoSomethingIsKeptByWhoeverMa048d', "How {an app} is told to do something is kept by whoever may approve {connectors}. Ask one of them to ask for this"));
    const want = low(String(asked ?? '').replace(/^@/, '')), { by } = await described.all(), apps = by.size ? await mench.entities(q, { id: [...by.keys()] }, 'id, handle, name') : [];
    const hit = apps.filter(u => low(u.handle) === want || low(u.name) === want); if (hit.length !== 1) refuse(Sx('SayNoAppThatIsDescribedOnMenchIsCalledThereAre06ia', "No {app} that is described on {Mench} is called {}. There are: {}", one(asked, 80) || '?', apps.map(u => u.name || u.handle).sort().slice(0, 40).join(', ')));
    const app = hit[0], d = by.get(N(app.id)), who = app.name || app.handle, src = await source(site, d.hashtag, me); if (!src || !src.text) refuse(Sx('SayYouMayNotChangeTheIntentThatSaysHowIsAskedSo37ve', "You may not change the {intent} that says how {} is asked, so this is not yours to keep", who));
    const was = await described.check(src.text); if (was.wrong.length || N(was.app) !== N(app.id)) refuse(Sx('SayHowIsAskedCannotBeReadJustNow52of', "How {} is asked cannot be read just now", who));
    return { app, who, tag: d.hashtag, src, was };
  }

  /** The change some lines add to a description, said again: { c: the change, lines: the lines that come, text: the description with them }. What is no such change is refused, in words of ours alone
      @param {any} was the description as it stands @param {string} text its words @param {string[]} added the lines that were written @param {{ handle: string }} app @param {string} who what the app is called */
  async function understood(was, text, added, app, who) {
    const d = await described.check(text.replace(/\s+$/, '') + '\n' + added.join('\n'));
    if (d.wrong.length || N(d.app) !== N(was.app) || d.changes.length !== was.changes.length + 1 || d.lists.length !== was.lists.length || d.lookups.length !== was.lookups.length || !!d.calls !== !!was.calls) refuse(none(who), d.wrong.length ? 'read' : 'more');
    const c = d.changes[d.changes.length - 1]; if (!one(c.does) || !straight(c.path)) refuse(none(who), one(c.does) ? 'path' : 'does');
    if (!byWords(c)) refuse(Sx('SayThatIsChangedByAPressOfItsOwnInCalendarReser4iji', "That is changed by a press of its own, in {Calendar}, {Reservations} or {Editor}, and a person writes how {} takes it", who), 'ours');
    if (d.needs.length !== was.needs.length || braced(c).some(n => d.needs.includes(n))) refuse(none(who), 'typed');      // (it asks whoever connects for nothing, and sends nothing they typed)
    if (was.changes.some(x => x.method === c.method && x.path === c.path)) refuse(Sx('SayCanBeToldThatFromHereAlready474v', "{} can be told that from here already: {}", who, one(c.does, 160)), 'there');
    // said again, as every line of a description is: by today's names, its words on one line and naming nobody
    const at = await today([CHANGE, ASKS, c.kind, ...Object.values(Does.WORDS), ...d.needs]), lines = saidOf(d, c, at.called, app.handle); if (!lines.length) refuse(none(who), 'again');
    if (lines.some(l => l.length >= FITS.line) || (c.body || '').length >= FITS.line || (c.method + ' ' + was.address + c.path).length > FITS.path) refuse(Sx('SayWhatYourAIModelWroteForIsTooLongToBeShownWho9m7i', "What your {AI model} wrote for {} is too long to be shown whole, so it is not proposed", who), 'long');
    // and read once more as it will stand: the same change, and nothing else
    const whole = text.replace(/\s+$/, '') + '\n' + lines.join('\n'), now = await described.check(whole), c2 = now.changes[now.changes.length - 1];
    if (now.wrong.length || now.changes.length !== was.changes.length + 1 || now.needs.length !== was.needs.length || c2.method !== c.method || c2.path !== c.path || (c2.body || '') !== (c.body || '') || c2.kind !== c.kind || !byWords(c2)) refuse(none(who), 'other');
    return { c: c2, lines, text: whole };
  }

  return require('../skills').actions([
    { key: 'teach_app', is: 'TeachAnAppOneThingOnceApproved', takes: ['app', 'what'],
      plan: (client, g, { me, site }) => as(async () => {
        const what = one(g.what, 240); if (!what) refuse(Sx('SaySayWhatTheAppIsToBeToldToDo', "Say what the {app} is to be told to do"));
        const { app, who, tag, src, was } = await appOf(site, me, g.app); if (!skill.has(WRITES)) refuse(Sx('SayThisWaitsForAYesOfWhoeverRunsMench8gtr', "This waits for a yes of whoever runs {Mench}"));
        // what the model is shown: the two lines as Mench says them, the kinds a change may be of, with how the number of one is written where the app gives it one, and changes that stand in other descriptions
        const kinds = [...new Set([...was.lists.map(l => l.kind), ...Object.values(Does.WORDS)])], others = [...(await described.all()).by.values()].filter(x => N(x.app) !== N(app.id) && x.changes.some(byWords)).slice(0, 2);
        const at = await today([CHANGE, ASKS, ...kinds, ...namesOf(was, app.handle), ...others.flatMap(x => [...x.changes.map(c => c.kind), ...x.needs])]), shown = [];
        for (const x of others) { const [u] = await mench.entities(q, { id: N(x.app) }, 'handle'); for (const c of u ? x.changes.filter(byWords).slice(0, 2) : []) { const said = saidOf(x, c, at.called, u.handle); if (said.length) shown.push({ example: said.join('\n') }); } }
        const told = skill.both(WRITES, { app: who, what, address: was.address, pages: was.pages.slice(0, 4).join(', '), text: Said.lines(was, at.called, app.handle), sample: '{{words}}', examples: shown,
          parts: [CHANGE, ASKS].map(b => ({ part: at.called(b), says: saysOf(at(b), 700) })), kinds: kinds.map(k => ({ kind: at.called(k), holds: saysOf(at(k), 200), takes: Does.wordOf(k) ? '{{@' + at.called(k) + '}}' : '' })) });
        const got = await reads.write(me, { title: Sx('SayHowIsToldToDoOneThingWrittenDown1872', "How {} is told to do one thing, written down", who), system: told.system, text: told.text, web: true }); if (!got || got.error) { log('[pms] no AI model of member ' + me.id + ' wrote how @' + app.handle + ' is told one thing'); refuse((got && got.error) || none(who)); }
        let c, lines; try {
          const added = linesOf(got.text, [at.called(CHANGE), CHANGE], [at.called(ASKS), ASKS]); if (!added) refuse(none(who), 'line');
          // (the address the app is asked at, written out before the path, says the same as the path alone)
          if (!was.address.includes('{{')) added[0] = added[0].replace(/^(\S+(?:\s+@\S+,?)+\s+(?:POST|PUT|PATCH|DELETE)\s+)(https:\/\/\S+)/i, (m, before, whole) => (whole.startsWith(was.address + '/') ? before + whole.slice(was.address.length) : m));
          ({ c, lines } = await understood(was, src.text, added, app, who));
        } catch (e) { if (e instanceof PmsError) log('[pms] what an AI model of member ' + me.id + ' wrote of how @' + app.handle + ' is told one thing was not taken: ' + ({ line: 'no such line, or more than these', read: 'with it the description cannot be read', more: 'it says more than one change', does: 'it does not say what it does', path: 'its path', ours: 'a field of ours, or a calendar', typed: 'it names what whoever connects typed', there: 'it stands there already', again: 'it is not said again', long: 'too long', other: 'said again, it reads otherwise' }[e.why] || 'it was refused')); throw e; }      // (the check, and never a word of the answer)
        log('[pms] an AI model of member ' + me.id + ' wrote how @' + app.handle + ' is told one thing: ' + c.method + ' ' + one(c.path, 120));
        return { on: who, with: { app: app.handle, said: tag, lines }, says: Sx('SayKeepHowIsToldTo8jq9', "Keep how {} is told to: {}", who, what),
          shows: [{ path: '#' + tag, what: 'change', lines: lines.map(l => '+' + l) }, { path: c.method + ' ' + was.address + c.path, what: 'change', lines: c.body ? ['+' + c.body] : [] }] };
      }),
      run: (client, w, { me, site }) => as(async () => {
        const { app, who, tag, src, was } = await appOf(site, me, w.app); if (tag !== w.said) refuse(Sx('SayHowIsAskedWasWrittenAnewSinceThisWasProposed4tld', "How {} is asked was written anew since this was proposed. Ask for it once more", who));
        const at = await today([CHANGE, ASKS]), added = linesOf((Array.isArray(w.lines) ? w.lines : []).join('\n'), [at.called(CHANGE), CHANGE], [at.called(ASKS), ASKS]); if (!added) refuse(Sx('SayWhatWasProposedCanNoLongerBeRead', "What was proposed can no longer be read"));
        const { c, text } = await understood(was, src.text, added, app, who);
        const done = await publish(site, me, { text, hashtag: tag, tag, edit: String(src.id), from: src.v, was: src.text }); if (done && done.ok === false) refuse(done.error || Sx('SayHowIsAskedWasChangedMeanwhileAskForItOnceMor3io1', "How {} is asked was changed meanwhile. Ask for it once more", who));
        log('[pms] member ' + me.id + ' kept how @' + app.handle + ' is told one thing: ' + c.method + ' ' + one(c.path, 120));
        return { said: Sx('SayCanBeToldThatFromHereNowAskForItAndItWaitsFo6rjw', "{} can be told that from here now. Ask for it, and it waits for your yes", who), address: '/' + tag };
      }) }
  ]);
};
Object.assign(module.exports, { linesOf, saidOf, braced, byWords, straight });
