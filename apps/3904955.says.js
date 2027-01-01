// App 3904955 on mench.com: Mench Tests, born @TestCases. What a case says of what it found. What Mench is, in full: https://mench.com/about
//
// A case passes, fails, or waits: what it found is nobody's fault and somebody's to do, such as a stay that has no home yet. That one passes, and is marked for whoever runs the homes.
// Or it could not look: what it goes by was still being put together (Later). It is asked again when the others are done, and says that it was not looked at where it still could not.
'use strict';
const Sx = require('../say');
const clip = (s, most = 300) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1) + '…' : t; };
const pass = (says, figure) => ({ ok: true, says: clip(says, 600), figure }), fail = (says, figure) => ({ ok: false, says: clip(says, 600), figure }), waits = (says, figure) => ({ ok: true, waits: true, says: clip(says, 600), figure });
/** Thrown by whatever a case asks, where the answer is still being put together */
class Later extends Error {}
/** What the site answered. Where no answer came there is nothing to go by: what did not come was neither shown to somebody nor kept from them. Nor is there nothing of a kind, where nobody said what there is
    @param {any} got @param {string} path */
const heard = (got, path) => { if (!got || !got.status) throw new Error(path + ': ' + ((got && got.error) || '')); return got; };
const ago = (t, now) => { const s = Math.max(0, Math.round((now - new Date(t).getTime()) / 1000)); return s < 90 ? Sx('SaySecondsAgo1zxu', "{} seconds ago", s) : s < 5400 ? Sx('SayMinutesAgo3j8p', "{} minutes ago", Math.round(s / 60)) : s < 129600 ? Sx('SayHoursAgo1d5r', "{} hours ago", Math.round(s / 3600)) : Sx('SayDaysAgo3c6z', "{} days ago", Math.round(s / 86400)); };
const list = (items, most = 8) => items.length > most ? Sx('SayAndMore1e7y', "{} and {} more", items.slice(0, most).join(', '), items.length - most) : items.join(', ');
// A page asked for as a visitor: answered as a page, by the shell every page is drawn in
function shell(got, path) {
  if (got.error) return fail(Sx('SayWasNotAnswered2a0y', "{} was not answered: {}", path, got.error));
  if ([301, 302, 303, 307, 308].includes(got.status)) return pass(Sx('SayLeadsOnToInMs5qhw', "Leads on to {}, in {} ms", (clip(got.location || Sx('SayAnotherAddress40gk', "another address"), 80)), got.ms));
  if (got.status !== 200) return fail(Sx('SayAnswered2639', "{} answered {}", path, got.status));
  if (!/text\/html/.test(got.type || '')) return fail(Sx('SayWasAnsweredAsNotAsAPage4hdh', "{} was answered as {}, not as a page", path, (got.type || Sx('SayNothing4bon', "nothing"))));
  if (!/<script[^>]+src="\/app\.js/.test(got.text || '')) return fail(Sx('SayWasAnsweredWithoutThePagesOwnScriptThePageWo5odv', "{} was answered without the page's own script: the page would stay empty", path));
  return pass(Sx('SayAnsweredInMs3zux', "Answered in {} ms", got.ms));
}
module.exports = { clip, pass, fail, waits, ago, list, shell, heard, Later };
