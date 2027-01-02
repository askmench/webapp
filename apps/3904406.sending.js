// App 3904406 on mench.com: Loops (@Loops). Its part that says how the emails and texts of the site arrived (@SendingReport). What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that references @SendingReport says at each run how what Mench sent arrived since the run before it (a week, for one that runs every Monday): how many emails and texts went out, which addresses took
   no mail or reported an email as spam for the first time, how many texts arrived and how many did not with what Twilio said most of those, and which phones answered STOP. Under what went wrong
   stands what to do about it, by rule. No AI model is asked, so it costs nothing.

     what it counts   what Mench keeps of its own sending (apps/7817864.reach.js): what went to one person (what a member is told, a sign-in code, what an app sent) and the sendings to a list
                      (apps/7817951.js). A text to a guest says in its own conversation when it did not arrive (apps/42935.js), and is no part of this
     for whom         a writer who may run the test cases (@MayRunTestCases): it says of the whole site what Mench Tests shows them. It names no address and no phone: each list it leads to is
                      opened by whoever may read private values
     then             its writer is emailed it, as Your Day is (apps/3904406.day.js), and the view of the run says it in one line. Where nothing went out and nothing came back, no email goes
                      out and the view is blank */
const Sx = require('../say');
const mail = require('./7817864'), { refused } = require('../rights');
const MAY = require('../numbers')({ bounce: 'PercentThatMayBounce', days: 'DaysOfSendingCounted' }), N = Number, DAY = 86400000;
const link = (says, to) => (to ? '[' + says + '](' + to + ')' : says);

/** What a run says: { title, words, said }, or null where nothing went out and nothing came back.
    went: { emails, texts }; back: { bounced, reported }, each { late }; texts: { arrived, lost, why, stoppedLately } (apps/7817864.reach.js); to: the address of each list it leads to, by the handle it was born with
    @param {{ went: any, back: any, texts: any, days: number, to?: Record<string, string> }} o */
function compose({ went, back, texts, days, to = {} }) {
  const e = N(went.emails) || 0, t = N(went.texts) || 0, b = N(back.bounced.late) || 0, r = N(back.reported.late) || 0, a = N(texts.arrived) || 0, l = N(texts.lost) || 0, s = N(texts.stoppedLately) || 0; if (!(e || t || b || r || a || l || s)) return null;
  const emails = [Sx('SayWentOut5i2q', "Went out: {}", e), link(Sx('SayTookNoMailForTheFirstTime', "Took no mail for the first time"), to.EmailBounced) + ': ' + b, link(Sx('SayReportedAnEmailAsSpam', "Reported an email as spam"), to.EmailReported) + ': ' + r,
    ...(b || r ? [Sx('SayNothingMoreIsSentToThoseAddressesAskEachOfTh8xq0', "Nothing more is sent to those addresses. Ask each of them for another one.")] : []),
    ...(e && b * 100 > MAY.bounce * e ? [Sx('SayThatIsMoreThanInAHundredThatTookNoMailLookAt129u', "That is more than {} in a hundred that took no mail. Look at where those addresses came from before anything goes to a list again.", MAY.bounce)] : [])];
  const sms = [Sx('SayWentOut5i2q', "Went out: {}", t), Sx('SayArrived2g2b', "Arrived: {}", a), Sx('SayDidNotArrive0v4o', "Did not arrive: {}", l), ...(l && texts.why ? [Sx('SayWhatWasSaidMostOfThose416k', "What was said most of those: {}", texts.why)] : []),
    ...(s ? [link(Sx('SayPhonesThatAnsweredSTOP2n93', "Phones that answered STOP"), to.TextStopped) + ': ' + s, Sx('SayNoTextGoesToThemUntilTheySendSTART4vlv', "No text goes to them until they send START.")] : [])];
  const said = Sx('SayEmailsTookNoMailReportedAsSpamTextsDidNotArr95d0', "emails {}, took no mail {}, reported as spam {}; texts {}, did not arrive {}", e, b, r, t, l);
  return { title: days === 1 ? Sx('SayHowEmailsAndTextsArrivedInTheLastDay', "How emails and texts arrived in the last day") : Sx('SayHowEmailsAndTextsArrivedInTheLastDays7ect', "How emails and texts arrived in the last {} days", days), said,
    words: ['## ' + Sx('SayEmails', "Emails") + '\n' + emails.map(x => '- ' + x).join('\n'), '## ' + Sx('SayTexts', "Texts") + '\n' + sms.map(x => '- ' + x).join('\n')].join('\n\n') };
}

/* reach: apps/7817864.reach.js; can(id, action): whether a member holds a key action; at(site): how an address of that site is made ((app, on) → text); handles(borns): what each of these entities goes by today;
   writeTo: server.js */
module.exports = ({ reach, can, at, handles = async () => ({}), writeTo, now = Date.now }) => {
  /** What it would say now, over so many days @param {any} site @param {number} days */
  async function said(site, days) {
    const [went, back, texts, to, named] = await Promise.all([reach.went(days), reach.tally(days), reach.texts(days), at(site), handles(['EmailBounced', 'EmailReported', 'TextStopped'])]);
    return compose({ went, back, texts, days, to: Object.fromEntries(Object.entries(named).map(([b, h]) => [b, to('', '@' + h)])) });
  }
  /** A run of a loop that references @SendingReport: its writer is written to @param {any} site @param {any} me @param {any} loop @param {number} [before] when the run before it was, in milliseconds */
  async function loopRun(site, me, loop, before = 0) {
    if (!(await can(me.id, 'MayRunTestCases').catch(() => false))) return { found: [], trouble: [refused()] };
    const days = Math.min(MAY.days, Math.max(1, before ? Math.round((now() - before) / DAY) : MAY.days)), m = await said(site, days); if (!m) return { found: [], trouble: [] };      // (since the run before it, or the time its own times named before this one; @DaysOfSendingCounted at the most, and where neither is known)
    const to = await at(site), out = mail.report({ site: site.name, title: m.title, words: m.words, link: '', why: Sx('SayYouGetThisEmailBecauseYourLoopOnSendsItChang50r6', "You get this email because your {loop} #{} on {} sends it. Change its times or pause it there: {}", loop.hashtag, site.name, to('', loop.hashtag)) });
    const why = await writeTo(me.id, { kind: 'loops', one: 'i' + loop.intent, subject: out.subject, text: out.text.replace(/\[([^\]\n]+)\]\((https?:[^)\s]+)\)/g, '$1: $2'), html: out.html, site });
    return why === 'noaddress' || why === 'nomail' ? { found: [m.said], trouble: [Sx('SayNoEmailWasSentYouKeepNoAddressThatTakesMail8mkc', "no email was sent: you keep no address that takes mail")] } : { found: [m.said], trouble: [] };
  }
  return { said, loopRun };
};
module.exports.compose = compose;
