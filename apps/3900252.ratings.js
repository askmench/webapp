// @ts-check
// App 3900252 on mench.com: Reviews (@Reviews, born @Channels). Ratings: ranked by when they were received, and read for what
// lies behind them.
//
// "Always rank the ratings by the time they are received. The very most recent rating received would always be ranked
// number 1... our rating aggregator would always be ranking the latest 100 ratings received. That way, as I scroll down, I
// can easily see which 100 are effectively impacting my overall rating. After that... I'll see 101, 102, and so forth, but
// I would also see that they're not impacting my rating... a toggle for averaging my last 100 ratings, which should kind
// of be the default. I can also go to the last 10 ratings or the last 1,000."
// "Ratings above 9, above 8... below 5, below 6... the specific rating itself or... between a range."
// "Each rating must be tied to a reservation, to a property, and to a guest... decipher each rating and create these
// suggested rating improvement tasks which should follow and be led by the rating itself... If that rating was negative
// and imperfect, there should be at least one task... the ultimate goal here is to get a 10 out of 10."
//
// This file is what needs no database: the windows and the score filter, the patterns a rating is mapped to, what an AI is
// asked about a batch of ratings, and how its answer is checked. apps/3900176.js reads the ratings; apps/3900252.ratingsread.js writes
// what was found.
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const warns = require('./7949897');                            // what the rules on Mench call late, or say asks for a task
const skill = require('../skills').reads({ LearnFromAGuestRating: { needs: 'patterns, the stay as a whole, no reason given', may: 'most reasons, why length, most tasks, title length, what length', lists: { ratings: 'n, score, site?, place?, categories?, words' }, holds: ['"ratings"', '"n"', '"reasons"', '"pattern"', '"feel"', '"why"', '"tasks"', '"title"', '"what"'], both: true } });      // what a model is told, as Mench has it

const N = v => Number(v) || 0;
const one = (s, max) => String(s == null ? '' : s).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);      // one line of plain words: nothing in it references anything

const COUNTS = require('../numbers')({ windows: 'RatingsAveragedAtATime', window: 'ReviewsARatingIsCountedOver', cleaner: 'ReviewsACleanersAverageIsOver' });
/* ---------- the windows ---------- */
const windowOf = v => COUNTS.windows.includes(N(v)) ? N(v) : COUNTS.window;
// The average of the latest `size` of these ratings (they stand latest first): { rating, of, total }
function rolling(rows, size = COUNTS.window) {
  const last = rows.slice(0, size), sum = last.reduce((t, x) => t + x.value, 0);
  return { rating: last.length ? Math.round(sum / last.length * 100) / 100 : null, of: last.length, total: rows.length };
}
// How many of these ratings are a 1, a 2 and so on up to 10. A 7.5 is a 7, as the filter for one rating reads it
const spread = rows => { const n = Array(10).fill(0); for (const x of rows) n[Math.min(10, Math.max(1, Math.floor(x.value))) - 1]++; return n; };

/* ---------- the score filter ----------
   min: this and up; below: under this; min and max together: between the two, both counted in; min equal to max: that
   rating itself. A rating is out of 10; a rating a site gave with a decimal (7.5) is "7" when one rating is asked for. */
function scoreOf(query = {}) {
  const num = v => { if (v === undefined || v === null || String(v).trim() === '') return null; const x = Number(v); return Number.isFinite(x) && x >= 0 && x <= 10 ? Math.round(x * 10) / 10 : null; };
  let min = num(query.min), max = num(query.max); const below = num(query.below);
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  return min === null && max === null && below === null ? null : { min, max, below };
}
function scoreFits(value, s) {
  if (!s) return true;
  if (s.min !== null && s.max !== null && s.min === s.max) return Math.floor(value) === s.min || value === s.min;
  return (s.min === null || value >= s.min) && (s.max === null || value <= s.max) && (s.below === null || value < s.below);
}

/* ---------- the patterns ----------
   What a rating is mapped to: the entities Mench places under @RatingPatterns, each offered to the AI by its name and what it says
   of itself. Two of them need no cause: no reason given, and the stay as a whole. */
const NO_REASON = 'noreason', OVERALL = 'overall';
// the key a pattern goes by when an AI is asked: what it was born as, without "Pattern"
const keyOf = born => String(born || '').toLowerCase().replace(/^pattern(?=.)/, '');

/** The reasons of a review, with what its guest ticked beside their scores (apps/3900252.sentiment.js). A tick that stands under a pattern is a reason of it, once for each pattern and feeling, and none where their words said the
 *  same already. Whoever ticked what was wrong gave a reason, so "no reason given" holds no more. `of`: the patterns each tick stands under, as links on Mench say it; `none`: the number of that pattern
 *  @param {{ p: number, feel: number, why: string, tick?: boolean }[]} reasons @param {{ id: number, name: string, feel: number }[]} ticked @param {Map<number, number[]>} of @param {number} [none] */
function withTicks(reasons, ticked, of, none) {
  const met = new Set(reasons.map(z => z.p + ':' + z.feel)), more = new Map(); let wrong = false;
  for (const t of ticked) for (const p of of.get(t.id) || []) { const key = p + ':' + t.feel, had = more.get(key); if (t.feel < 0) wrong = true; if (had) had.why += ', ' + t.name; else if (!met.has(key)) more.set(key, { p, feel: t.feel, why: t.name, tick: true }); }
  return [...(wrong ? reasons.filter(z => z.p !== none) : reasons), ...more.values()];
}

/* ---------- reading ----------
   A rating with words is read by an AI app its member connected, on that member's own key, several at a time. A rating
   with no words needs no AI: where a rule on Mench asks for a task (apps/7949897.js: below 10), it is mapped to "No reason given" with the one task
   there is, to ask the guest, and else there is nothing to do. */
const MOST = require('../numbers')({ batch: 'ReviewsReadAtOnce', reasons: 'ReasonsInAReview', tasks: 'TasksFromAReview', title: 'CharactersInTheTitleOfSuchATask',
  what: 'CharactersInWhatToDo', why: 'CharactersInAReason', words: 'CharactersReadOfAReview' });
const ASK_TITLE = () => Sx('SayAskTheGuestWhatKeptThisStayFromA100g29', "Ask the {guest} what kept this stay from a 10"), ASK_WHAT = rating => Sx('SayTheyRatedTheStayOutOf10AndWroteNothingAboutW6vmh', "They rated the stay {} out of 10 and wrote nothing about why. Message them through the {channel}, thank them, and ask what one thing would have made it a 10. Note the answer on this {rating} so it can be mapped.", rating);
// what the guest wrote: the intent without its first line, the lines that name things, and the line that says who wrote it when
const wordsOf = body => { const lines = String(body || '').split('\n'), at = lines.findIndex((l, i) => i > 0 && /^\[.*\]$/.test(l.trim()));
  const rest = (at >= 0 ? lines.slice(at + 1) : lines.slice(1).filter(l => !/^[;:.,_]?@\S/.test(l.trim()))).join('\n').trim();
  return /^\d+(\.\d+)? out of 10$/.test(rest) || rest === '(no words)' ? '' : rest.replace(/\n{3,}/g, '\n\n').slice(0, MOST.words); };
const needsAI = row => !!String(row.words || '').trim();
// whether a rating asks for a task, as the rules say it: every one below 10
const asks = row => warns.of('Channels').says({ score: row.value }).includes('suggest');
// what a rating with no words comes to, with no AI asked: nothing where there is nothing to do (a 10)
const silent = row => !asks(row) ? { reasons: [], tasks: [] } : { reasons: [{ pattern: NO_REASON, feel: -1, why: Sx('SayRatedOutOf10WithNoWords7q7s', "Rated {} out of 10 with no words", row.value) }], tasks: [{ pattern: NO_REASON, title: ASK_TITLE(), what: ASK_WHAT(row.value) }] };

// and the batch as it is asked: each rating by its number, its score, where it came from, its category scores, and the guest's words
const askFor = (patterns, batch) => skill.both('LearnFromAGuestRating', { patterns: patterns.map(p => '- ' + p.key + ': ' + p.name + '. ' + p.about).join('\n'), 'most reasons': MOST.reasons, 'why length': MOST.why, 'the stay as a whole': OVERALL, 'most tasks': MOST.tasks,
  'title length': MOST.title, 'what length': MOST.what, 'no reason given': NO_REASON, ratings: batch.map((r, i) => ({ n: i + 1, score: String(r.value), site: r.site, place: r.place ? one(r.place, 80) : '', categories: r.sub ? Object.entries(r.sub).map(([k, v]) => k + ' ' + v).join(', ') : '', words: String(r.words || '').replace(/[@#]/g, ' ').slice(0, MOST.words) })) });

// The JSON an answer holds, read forgivingly: fenced or with words around it
function parse(text) {
  const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}
// What an answer says of each rating of the batch, checked: [{ reasons, tasks } or null where it said nothing usable].
// Only patterns that exist are kept; a rating that asks for a task is never left without one.
function answer(text, batch, patterns) {
  const j = parse(text), list = j && Array.isArray(j.ratings) ? j.ratings : null, keys = new Set(patterns.map(p => p.key));
  if (!list) return batch.map(() => null);
  const pat = k => { const key = String(k || '').toLowerCase().replace(/[^a-z0-9]/g, ''); return keys.has(key) ? key : keys.has(OVERALL) ? OVERALL : null; };
  return batch.map((row, i) => {
    const got = list.find(x => x && N(x.n) === i + 1); if (!got) return null;
    const reasons = [], tasks = [], met = new Set();
    for (const r of Array.isArray(got.reasons) ? got.reasons : []) {
      const p = r && pat(r.pattern), why = r && one(r.why, MOST.why), feel = r && /^prais/i.test(String(r.feel || '')) ? 1 : -1;
      if (!p || !why || met.has(p + feel) || reasons.length >= MOST.reasons) continue;
      met.add(p + feel); reasons.push({ pattern: p, feel, why });
    }
    for (const t of Array.isArray(got.tasks) ? got.tasks : []) {
      const p = t && pat(t.pattern), title = t && one(t.title, MOST.title), what = t && one(t.what, MOST.what);
      if (!p || title.length < 6 || tasks.length >= MOST.tasks || tasks.some(x => x.title.toLowerCase() === title.toLowerCase())) continue;
      tasks.push({ pattern: p, title, what });
    }
    if (!reasons.length) reasons.push(!asks(row) ? { pattern: OVERALL, feel: 1, why: Sx('SayA10WithNothingParticularNamed2tld', "A 10 with nothing particular named") } : { pattern: tasks[0] ? tasks[0].pattern : NO_REASON, feel: -1, why: Sx('SayRatedOutOf10TheWordsNameNoClearCause6tn1', "Rated {} out of 10; the words name no clear cause", row.value) });
    if (asks(row) && !tasks.length) tasks.push({ pattern: NO_REASON, title: ASK_TITLE(), what: Sx('SayTheyRatedTheStayOutOf10AndTheirWordsDoNotSay00el', "They rated the stay {} out of 10 and their words do not say what cost the points. Message them through the {channel} and ask what one thing would have made it a 10.", row.value) });
    return { reasons, tasks };
  });
}

// what a rating with words comes to when an AI was asked twice and said nothing usable of it: it is not left unread for ever
const fallback = row => answer('{"ratings":[{"n":1,"reasons":[],"tasks":[]}]}', [row], [{ key: OVERALL }, { key: NO_REASON }])[0];

// A suggested task as an intent: its title, what to do, the rating it answers, the marker that makes it a suggestion, its
// pattern, what it is about (the property, the reservation, the guest), and the connection it is limited to, as the rating is.
function taskText({ title, what, rating, marker, pattern, about = [], limit }) {
  return [one(title, MOST.title), one(what, MOST.what), '', '+#' + rating, '@' + marker, ...(pattern ? ['@' + pattern] : []), ...[...new Set(about.filter(Boolean))].map(h => '@' + h), ';@' + limit].join('\n');
}
// what a suggestion says, read back from its intent: its first line, and the words under it up to its references
function taskWords(body) {
  const lines = String(body || '').split('\n'), at = lines.findIndex((l, i) => i > 0 && /^[+\-!;:.,_]?[@#]\S/.test(l.trim()));
  return { title: (lines[0] || '').trim(), what: (at < 0 ? lines.slice(1) : lines.slice(1, at)).join(' ').replace(/\s+/g, ' ').trim() };
}

// What several answers took, added up from the lines each ended with ("@InputTokens 1300"): one line a measure, and
// the line that names who asked once
function addLines(sets) {
  const sums = new Map(), said = [];
  for (const lines of sets) for (const l of lines || []) {
    const m = /^@(\S+) (-?\d+(?:\.\d+)?)$/.exec(String(l).trim());
    if (m) sums.set(m[1], (sums.get(m[1]) || 0) + Number(m[2])); else if (!said.includes(l)) said.push(l);
  }
  const amount = x => { const s = (Math.round(x * 1e6) / 1e6).toFixed(6).replace(/0+$/, '').replace(/\.$/, ''); return s || '0'; };
  return [...said, ...[...sums].map(([h, v]) => '@' + h + ' ' + amount(v))];
}

module.exports = { get WINDOWS() { return COUNTS.windows; }, get WINDOW() { return COUNTS.window; }, get CLEANER() { return COUNTS.cleaner; }, windowOf, rolling, spread, wordsOf, scoreOf, scoreFits, withTicks, NO_REASON, OVERALL, keyOf, MOST, needsAI, silent, fallback, askFor, parse, answer, taskText, taskWords, addLines, get ASK_TITLE() { return ASK_TITLE(); } };
