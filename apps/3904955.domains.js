// App 3904955 on mench.com: Mench Tests, born @TestCases. Every site at its own address, and what whoever comes there finds. What Mench is, in full: https://mench.com/about
//
// A site is asked for twice: as this server answers it, and from outside, by its name, as a browser does. Only the second tells whether the name still leads here and whether its certificate holds.
'use strict';
const Sx = require('../say');
const { pass, fail, list, shell, heard } = require('./3904955.says');
const { behind } = require('./3904955.slow');
const LOOKS = require('../numbers')({ days: 'DaysACertificateIsToHold', slow: ['SecondsAPageMayTake', 1000], late: ['MinutesUntilNewCodeIsLive', 60000] });
const marks = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }, asHTML = v => String(v || '').toLowerCase().replace(/[&<>"']/g, c => marks[c]);

const ROWS = {
  // every site: its home page answers under its own address, and says its own name; and each of its addresses leads here from outside, with a certificate that holds
  async sites(x) {
    return (await x.sites()).map(s => ({ entity: s, run: async () => {
      if (!s.host) return fail(Sx('SayMenchGivesNoAddressToAnswerAt5h7y', "{Mench} gives @{} no address to answer at", s.handle));
      const got = await x.get('/', { host: s.host }), ok = shell(got, 'https://' + s.host + '/'); if (!ok.ok || got.status !== 200) return ok;
      if (!asHTML(got.text).includes(asHTML(asHTML(s.name || s.handle))) && !String(got.text || '').toLowerCase().includes(asHTML(s.name || s.handle))) return fail(Sx('SayAnsweredButNotUnderItsOwnNameAVisitorThereIs1vzv', "{} answered, but not under its own name, {}: a visitor there is shown another {site}", s.host, s.name));
      const said = Sx('SayAnsweredAsInMs1grt', "{} answered as {} in {} ms", s.host, s.name, got.ms), all = await Promise.all((s.hosts || [s.host]).map(async h => ({ h, r: await x.outside(h) }))), off = all.filter(o => !o.r.ok), soon = all.filter(o => o.r.ok && o.r.days !== null && o.r.days < LOOKS.days);
      if (off.length) return fail(said + '. ' + Sx('SayFromOutsideItCannotBeReached1q6v', "From outside it cannot be reached: {}", list(off.map(o => o.h + ' (' + (o.r.why || o.r.status) + ')'))));
      if (soon.length) return fail(said + '. ' + Sx('SayItsCertificateEndsSoon51tm', "Its certificate ends soon: {}", list(soon.map(o => Sx('SayInDays9aj5', "{} in {} days", o.h, o.r.days)))));
      return pass(said + '. ' + Sx('SayFromOutsideEachOfItsAddressesLeadsHere93nr', "From outside each of its addresses {leads} here: {}", list(all.map(o => o.h + (o.r.days === null ? '' : ' (' + Sx('SayCertificateForMoreDays92ra', "certificate for {} more days", o.r.days) + ')'))))); } }));
  }
};
const RUN = {
  // each entry of the left menu of each site leads to a page that is there, for a visitor and for an administrator
  async TestSitesMenus(x, m) {
    const off = [], seen = new Map(); let n = 0;
    await Promise.all((await x.sites()).filter(s => s.host).map(async s => {
      const [open, mine] = await Promise.all([x.get('/site.json', { host: s.host }), m.me ? x.get('/api/me', { host: s.host, me: m.me }).then(g => heard(g, s.host + '/api/me')) : null]), of = got => ((got && got.data && ((got.data.menu || (got.data.entity || {}).menu || {}).list)) || []);
      if (!of(open).length) { off.push(Sx('SayHasNothingInItsLeftMenu1tic', "{} has nothing in its {left menu}", s.host)); return; }
      for (const e of [...new Map([...of(open), ...of(mine)].map(e => [e.href, e])).values()]) { if (!String(e.href || '').startsWith('/')) continue; n++;
        const at = e.href, got = await (seen.get(s.host + at) || seen.set(s.host + at, x.get(at, { host: s.host })).get(s.host + at)); if (!shell(got, at).ok) off.push(s.host + at + ' ' + (got.status || got.error)); }
    }));
    return off.length ? fail(Sx('SayInALeftMenuAndLeadingNowhere0xp4', "In {a left menu}, and leading nowhere: {}", list(off))) : pass(Sx('SayEntriesOfTheLeftMenusOfAllSitesEachLeadingTo7j5r', "{} entries of the {left menus} of all {sites}, each leading to its page", n));
  },
  // an app says in its first line what it is: that line is all somebody has to go by in the Marketplace
  async TestAppsSayWhatTheyAre(x) {
    const apps = await x.apps(), bare = apps.filter(a => !String(a.about || '').trim());
    return bare.length ? fail(Sx('SayTheseAppsSayNothingOfWhatTheyAre1h6v', "These {apps} say nothing of what they are: {}", list(bare.map(a => '@' + a.handle)))) : pass(Sx('SayEachOfTheAppsWithAPageSaysWhatItIs1o5q', "Each of the {} {apps} with a page says what it is", apps.length));
  },
  // what was written last is found by the words it begins with, and an entity by its name
  // (one whose first line names an entity or an intent is found by what it names, and not by the sign before it)
  async TestSearchFinds(x) {
    const f = await x.get('/api/v1/feed', { api: true }), p = f.data && (f.data.intents || []).find(i => String(i.title || '').split(/\s+/).length > 3 && !/[@#]/.test(i.title)), site = await x.site(), off = [];
    const find = async (words, is) => { const g = await x.get('/api/search?q=' + encodeURIComponent(words)); if (g.status !== 200 || !JSON.stringify(g.data || '').toLowerCase().includes('"' + String(is).toLowerCase() + '"')) off.push(words); return g.ms || 0; };
    const ms = [await find(site.name || site.handle, site.handle), ...(p ? [await find(String(p.title).split(/\s+/).slice(0, 6).join(' '), p.hashtag)] : [])];
    return off.length ? fail(Sx('SaySearchedForAndNotAmongWhatWasFound8q0v', "Searched for, and not among what was found: {}", list(off))) : pass(Sx('SayAnEntityWasFoundByItsNameAndTheNewestIntentO70uf', "{An entity} was found by its name and the newest {intent} of the {feed} by its first words, in {} ms at most", Math.max(...ms)));
  },
  // the code that runs is the newest there is, unless it came just now: a deploy that failed leaves the site as it was, and says so nowhere here
  async TestNewestCodeIsLive(x) {
    const all = await x.newest(); if (!all || !all.length) return pass(Sx('SayGitHubDidNotSayWhichCodeIsTheNewest4ktx', "{GitHub} did not say which code is the newest"));
    const at = all.findIndex(c => c.sha.startsWith(x.code())), c = all[0], first = at < 0 ? all.at(-1) : all[at - 1];      // (the first change after the code that runs: others may have come since, and a stuck deploy is as old as the first that waits for it)
    return !at ? pass(Sx('SayTheNewestCodeThereIsRuns7xvp', "The newest code there is runs: {}", x.code())) : x.now() - first.at < LOOKS.late ? pass(Sx('SayNewerCodeIsOnItsWayAndRunsUntilItIsHere1lut', "Newer code is on its way: {}, and {} runs until it is here", c.sha.slice(0, 7), x.code()))
      : fail(Sx('SayNewerCodeHasWaitedForMinutesAndStillRunsTheD0p09', "Newer code has waited for {} minutes, and {} still runs: the deploy failed or is stuck. {Render} says why", Math.round((x.now() - first.at) / 60000), x.code()));
  },
  // how the apps opened for whoever used them in the last days, as their browsers say it (3904955.slow.js): one that kept people waiting too often is named, the worst first
  async TestAppsOpenInTime(x) {
    const all = await x.opened(), secs = (/** @type {number} */ ms) => Math.round(ms / 100) / 10; if (!all) return pass(Sx('SayNobodyOpenedAnAppSinceThisIsLookedAt', "Nobody opened {an app} since this is looked at"));
    const late = behind(all), says = a => Sx('SayOf100TimesOpenedTimes2ryy', "{} {} of 100 times, opened {} times", a.name, a.share, a.opened) + (a.late ? ' (' + [Sx('SayHalfOfTheSlowOnesTookNoMoreThanS3abo', "half of the slow ones took no more than {} s", secs(a.half)), a.on && Sx('SayMostOn54zg', "most on {}", a.on), a.first && Sx('SayOfAsTheFirstPageOfAVisit5smb', "{} of {} as the first page of a visit", a.first, a.late)].filter(Boolean).join(', ') + ')' : '');
    const whole = Sx('SayInTheLastDaysOf100OpeningsStoodWithinSOfInAl3mdp', "In the last {} days {} of 100 openings stood within {} s, of {} in all", all.days, all.share, secs(all.ms), all.opened);
    return late.length ? fail(whole + '. ' + Sx('SayTheseAppsFallBehind995q', "These {apps} fall behind: {}", late.slice(0, 10).map(says).join('; '))) : pass(whole + (all.late ? '. ' + Sx('SayTheSlowest39l7', "The slowest: {}", says(all.apps[0])) : ''));
  },
  // (asked last: how long each page of this run took to say what it reads)
  TestPagesAreQuick: Object.assign(async (x, m) => {
    const rows = (m.seen || []).filter(c => c.listed && c.ok), slow = rows.filter(c => c.ms > LOOKS.slow).sort((a, b) => b.ms - a.ms), half = rows.map(c => c.ms).sort((a, b) => a - b)[Math.floor(rows.length / 2)] || 0, secs = c => '@' + c.handle + ' ' + (c.ms / 1000).toFixed(1) + ' s';
    if (!slow.length) return pass(Sx('SayHalfOfPagesAndAddressesAnsweredWithinMsAndNo3om7', "Half of {} pages and addresses answered within {} ms, and none took longer than {} seconds", rows.length, half, LOOKS.slow / 1000));
    const still = []; for (const c of slow.slice(0, 4)) { const a = (await x.apps()).find(a => a.handle === c.handle); if (!a || !a.data) continue; const g = await x.get(a.data, { me: m.me }); if ((g.ms || LOOKS.slow + 1) > LOOKS.slow) still.push(c); }      // (asked alone: what was only held up by the others is not slow)
    return still.length ? fail(Sx('SaySlowAlsoWhenNothingElseIsAsked9smm', "Slow also when nothing else is asked: {}", list(still.map(secs)))) : pass(Sx('SayHalfOfPagesAndAddressesAnsweredWithinMsHeldU80ov', "Half of {} pages and addresses answered within {} ms. Held up by the others, and quick alone: {}", rows.length, half, list(slow.map(secs)))); }, { last: true })
};
module.exports = { RUN, ROWS };
