// App 7722704 on mench.com: Mench for Chrome (@ChromeExtension). An AI model that asks to sign in, and its member's yes. What Mench is, in full: https://mench.com/about
'use strict';
/* An AI model that works in its member's own Chrome comes to a page that wants a password. It asks here (the API's APISignIn, a tool of /mcp), naming the page.
   Mench for Chrome in that browser hears of it while a sign-in form of that very site is in front, and its member says yes in a window of the extension, with
   their passkey, each time (extension/asks.js). The extension fills the form in and sends it. The model is told that this was done, and never the password: the
   server has none to tell (../5840354.keep.js).

   What waits is held in this server's memory alone, for a few minutes, and is on no database: an answer nobody waits for any more is worth nothing. The log says
   that somebody was asked, and never for which site.

     ask      by a key of the member (an agent, a program): { status, says, ask }. status: waiting, done, no, none (nothing kept for that site), failed,
              nowhere (no browser of theirs has such a page in front). The same question asked again goes on waiting for the same answer
     waiting  for a browser: what is asked now
     answer   from a browser */
const crypto = require('crypto'), often = require('../often');
const Sx = require('../say');
const MOST = require('../numbers')({ hour: 'SignInsAnAIAsksForAnHour', lives: ['MinutesASignInWaits', 60000], turn: ['SecondsAnAIWaitsForAYes', 1000] });
const HEARS = 8000;      // (a browser with such a page in front hears of a question within three seconds)
const N = Number, oneLine = (v, most) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
const SAYS = {
  waiting: () => Sx('SayAWindowInTheirChromeAsksThemNowCallThisAgain78t7', "A window in their {Chrome} asks them now. Call this again with the same address to go on waiting."),
  nowhere: () => Sx('SayNoChromeOfTheirsWithMenchForChromeHasASignIn4i7e', "No {Chrome} of theirs with {Mench for Chrome} has a sign-in {form} of that {site} in front. Open its sign-in page in the browser they work in, leave it in front, and call this again. If you do not work in their own browser, ask them to sign in themselves."),
  done: () => Sx('SayTheySaidYesMenchForChromeFilledTheFormInAndS55he', "They said yes. {Mench for Chrome} filled the {form} in and sent it, and does the same with a password or a code the {site} asks for on the next page. Look at the page to see whether it let them in. You are not told the password."),
  no: () => Sx('SayTheySaidNoDoNotAskAgainForThisSiteUnlessThey5bd2', "They said no. Do not ask again for this {site} unless they tell you to."),
  none: () => Sx('SayTheyKeepNoPasswordForThatSiteOnMenchAskThemT7k1i', "They keep no password for that {site} on {Mench}. Ask them to sign in themselves."),
  failed: () => Sx('SayTheySaidYesButTheFormCouldNotBeFilledInAskTh53zu', "They said yes, but the {form} could not be filled in. Ask them to sign in themselves.") };

module.exports = ({ Say, can, log = () => {}, now = Date.now }) => {
  const all = new Map(), may = often(() => MOST.hour);      // member → what is asked of them
  const of = id => { const mine = (all.get(id) || []).filter(a => now() - a.at < MOST.lives); if (mine.length) all.set(id, mine); else all.delete(id); return mine; };
  const told = a => { const at = a.status === 'waiting' && !a.heard ? 'nowhere' : a.status; a.told = a.status !== 'waiting'; return { ok: true, ask: a.id, status: at, says: SAYS[at]() }; };
  async function ask(me, body = {}) {
    if (!me || !me.viaKey || me.viaLoop) throw new Say(Sx('SayThisIsForAnAIModelOrAProgramThatAMemberConne3ad6', "This is for {an AI model} or a program that {a member} connected"));
    let u; try { u = new URL(String(body.url || '')); } catch (e) { u = null; } if (!u || !/^https?:$/.test(u.protocol) || !u.hostname || u.username || u.password) throw new Say(Sx('SaySendTheAddressOfTheSignInPageAsUrl7m52', "Send the address of the sign-in page as \"url\""));
    if (!(await can(me.id, 'MayKeepPasswords').catch(() => false))) return { ok: true, status: 'none', says: SAYS.none() };
    const mine = of(N(me.id)), host = u.hostname.toLowerCase(), words = { url: u.origin + u.pathname.slice(0, 300), why: oneLine(body.why, 200), user: oneLine(body.user, 200) };
    let a = mine.find(x => x.host === host && x.by === String(me.keyLink) && (x.status === 'waiting' || !x.told || (x.status !== 'done' && now() - x.answered < 60000)));      // (an answer is told once, and a no, or that it did not work, for a minute more)
    if (!a) {
      if (!may(N(me.id))) throw new Say(Sx('SayTheyWereAskedTimesInAnHourTheMostThereIsAskT6x4w', "They were asked {} times in an hour, the most there is. Ask them to sign in themselves", MOST.hour));
      a = { id: crypto.randomBytes(9).toString('base64url'), by: String(me.keyLink), who: oneLine(me.keyName, 60) || Sx('SayAProgram', "A program"), host, ...words, at: now(), heard: 0, status: 'waiting', answered: 0, told: false, wake: [] };
      all.set(N(me.id), [...mine, a]); log('a program of member ' + me.id + ' asks to sign in');
    }
    else if (!a.heard && a.status === 'waiting') Object.assign(a, words, { at: now() });      // (asked again before its member saw it: in the words of now)
    const from = now(), woken = ms => new Promise(done => { const t = setTimeout(done, Math.max(0, ms)); a.wake.push(() => { clearTimeout(t); done(); }); });
    if (a.status === 'waiting' && !a.heard) await woken(HEARS);
    if (a.status === 'waiting' && a.heard) await woken(MOST.turn - (now() - from));
    return told(a);
  }
  // for a browser: what waits for an answer. It is held against the page in front there, and `heard` says that its member is being asked
  const waiting = me => ({ ok: true, asks: of(N(me.id)).filter(a => a.status === 'waiting').map(({ id, who, url, why, user }) => ({ id, who, url, why, user, lives: MOST.lives })) });
  function answer(me, { id, answer: said } = {}) {
    const a = of(N(me.id)).find(x => x.id === String(id)); if (!a || a.status !== 'waiting' || !['heard', 'done', 'no', 'none', 'failed'].includes(said)) return { ok: true };
    if (said === 'heard') a.heard = a.at = now(); else Object.assign(a, { status: said, answered: now() }); for (const f of a.wake.splice(0)) f(); if (said !== 'heard') log('member ' + me.id + ' answered a program that asked to sign in: ' + said); return { ok: true };
  }
  return { ask, waiting, answer };
};
