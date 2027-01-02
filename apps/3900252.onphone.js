// App 3900252 on mench.com: Reviews (@Reviews), as a page of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* How guests feel about their stays (Sentiment), every review, whoever cleaned and the homes, each a tab in the order Mench has them, and one review whole. Whoever reads no connection, as somebody who cleans, is shown the
   reviews of the stays they cleaned for and no others, as on the site (apps/3900252.cleaned.js). A rating is out of 10, and the one over all of them is a share of a perfect 10. */
const Sx = require('../say');
const SCORE = require('../numbers')({ good: 'RatingThatIsGood', poor: 'RatingThatIsPoor' });
const N = Number, ten = v => String(Math.round(N(v) * 10) / 10), share = v => Math.round(N(v) * 10) + '%', tone = v => (v === null || v === undefined ? undefined : N(v) >= SCORE.good ? 'green' : N(v) < SCORE.poor ? 'red' : 'orange');
const TABS = ['sentiment', 'ratings', 'cleaners', 'listings'];

module.exports = async c => {
  const { a } = c; if (a.rating) return one(c);
  const tab = TABS.includes(a.tab) ? a.tab : 'sentiment', r = await c.read('channels', { tab, skip: a.skip, cleaner: a.cleaner, listing: a.listing, min: a.min, max: a.max, sort: a.sort, turn: a.turn, ...(a.in ? { inwindow: 1 } : {}) }), title = (await c.called('Channels')).name, no = c.not(r, title); if (no) return no;
  if (r.mine) return mine(c, r, title);
  const names = new Map((await c.menu('RatingsTabs')).map(t => [t.key, t.name])), tabs = TABS.filter(k => names.has(k)).map(k => ({ name: names.get(k), at: c.here({ tab: k }), on: k === tab || undefined }));
  if (r.none || r.empty || !r.rolling) return { title, tabs, rows: [{ words: Sx('SayNoRatingsHere', "No {ratings} here"), quiet: true }] };
  return { title, tabs, ...(tab === 'sentiment' ? await feel(c, r) : tab === 'cleaners' ? cleaners(c, r) : tab === 'listings' ? homes(c, r) : list(c, r)) };
};
const many = (c, n) => (n === 1 ? Sx('Say1Review6qjh', "1 {review}") : Sx('SayReviews6etb', "{} {reviews}", c.n(n)));
// one review as a line: of which home, by whom and when, what they wrote, and the number
const line = (c, x) => ({ title: (x.listing && x.listing.t) || Sx('SayNoListingNamed', "No {listing} named"), about: [x.guest, x.channel, c.ago(x.at)].filter(Boolean).join(' · '), more: x.words ? String(x.words).replace(/\s+/g, ' ').slice(0, 240) : undefined, value: ten(x.rating), tone: tone(x.rating), at: c.here({ rating: x.tag }) });
const list = (c, r) => ({ about: r.rolling.of ? [share(r.rolling.rating), Sx('SayTheLatest5304', "the latest {}", c.n(r.rolling.of))].join(', ') : undefined, rows: (r.rows || []).length ? r.rows.map(x => line(c, x)) : [{ words: Sx('SayNoRatingsHere', "No {ratings} here"), quiet: true }], next: r.more > 0 ? c.here({ ...c.a, skip: r.skip + r.rows.length }) : undefined });

async function feel(c, r) {
  const roll = r.rolling, was = r.was || {}, moved = (now, had) => { const d = had === null || had === undefined ? null : Math.round((now - had) * 10) / 10; return d === null ? undefined : d > 0 ? Sx('SayUpBy7xwi', "up by {}", ten(d)) : d < 0 ? Sx('SayDownBy8qbn', "down by {}", ten(-d)) : Sx('SayNoChange6yb6', "no change"); };
  const called = new Map((await c.menu('ReviewCategories')).map(k => [String(k.key || k.id), k.name])), rated = (r.categories || []).filter(k => called.has(String(k.key)) && k.rating !== null).sort((x, y) => y.rating - x.rating), best = rated[0], worst = rated[rated.length - 1], low = (r.lowest || [])[0];
  const numbers = [{ name: Sx('SayAverageRating', "Average {rating}"), value: share(roll.rating), about: moved(roll.rating, was.rating) || Sx('SayTheLatest5304', "the latest {}", c.n(roll.of)), tone: tone(roll.rating), at: c.here({ tab: 'ratings' }) },
    best && { name: Sx('SayBestRated', "Best rated"), value: ten(best.rating), about: called.get(String(best.key)) }, worst && worst !== best && { name: Sx('SayLowestRated', "Lowest rated"), value: ten(worst.rating), about: called.get(String(worst.key)), tone: tone(worst.rating), at: c.here({ tab: 'ratings', sort: worst.key, turn: 1 }) },
    low && { name: Sx('SayLowestRatedListing', "Lowest rated {listing}"), value: ten(low.rating), about: low.name, tone: tone(low.rating), at: c.here({ tab: 'ratings', listing: low.h }) }].filter(Boolean);
  const words = ((r.written || {}).of || []).filter(w => w.missed || w.praised).sort((x, y) => y.missed - x.missed).slice(0, 8), most = Math.max(1, ...words.map(w => w.missed + w.praised));
  return { rows: [{ numbers }, ...(rated.length ? [{ head: (await c.called('ReviewCategories')).name }, { bars: rated.map(k => ({ name: called.get(String(k.key)), value: ten(k.rating), part: N(k.rating) / 10, about: moved(k.rating, k.was), tone: tone(k.rating), at: c.here({ tab: 'ratings', sort: k.key, turn: 1 }) })) }] : []),
    ...(words.length ? [{ head: Sx('SayWhatTheyWriteAbout', "What they write about") }, { bars: words.map(w => ({ name: w.name, value: c.n(w.missed), part: w.missed / most, about: Sx('SayPraisedIn2bm7', "{}: praised in {}", w.name, c.n(w.praised)), tone: w.missed > w.praised ? 'red' : 'green' })) }] : []),
    ...((r.worst || []).length ? [{ head: Sx('SayWorstReviews', "Worst {reviews}") }, ...r.worst.slice(0, 12).map(x => line(c, x))] : []),
    ...((r.lowest || []).length ? [{ head: Sx('SayLowestRatedListings', "Lowest rated {listings}") }, ...r.lowest.map(x => ({ title: x.name, about: many(c, x.n), value: ten(x.rating), tone: tone(x.rating), at: c.here({ tab: 'ratings', listing: x.h }) }))] : [])] };
}
const cleaners = (c, r) => ({ rows: (r.rows || []).length ? r.rows.map(x => ({ title: x.name, cover: x.cover, round: true, about: [x.ratings ? many(c, x.ratings) : '', x.last ? c.ago(x.last) : ''].filter(Boolean).join(' · ') || undefined, value: x.ratings ? share(x.rating) : '–', tone: x.ratings ? tone(x.rating) : 'muted', at: x.ratings ? c.here({ tab: 'ratings', cleaner: x.h }) : undefined })) : [{ words: Sx('SayNoCleaningIsDoneYet', "No cleaning is done yet"), quiet: true }] });
const homes = (c, r) => ({ rows: (r.rows || []).map(x => ({ title: x.t, value: x.ratings ? ten(x.rating) : '–', tone: x.ratings ? tone(x.rating) : 'muted', about: [x.ratings ? many(c, x.ratings) : '', x.last ? c.ago(x.last) : ''].filter(Boolean).join(' · ') || undefined, at: x.ratings ? c.here({ tab: 'ratings', listing: x.h }) : undefined })) });
// what somebody who cleaned is told: how the guests of those stays rated them, and not who wrote it
function mine(c, r, title) {
  const roll = r.rolling || {}; if (!roll.total) return { title, rows: [{ words: Sx('SayNoReviewsForYouYet513g', "No {reviews} for you yet."), quiet: true }] };
  return { title, rows: [...(c.a.skip ? [] : [{ numbers: [{ name: Sx('SayAverageRating', "Average {rating}"), value: share(roll.rating), about: Sx('SayTheLatest5304', "the latest {}", c.n(roll.of || Math.min(roll.total, r.window))), tone: tone(roll.rating) }, { name: title, value: c.n(roll.total) }] }]),
    ...r.rows.map(x => ({ title: (x.listing && x.listing.t) || Sx('SayNoListingNamed', "No {listing} named"), about: [x.channel, c.ago(x.at), x.cleaning && x.cleaning.day ? Sx('SayYourCleaningOn4wzd', "Your cleaning on {}", c.day(x.cleaning.day)) : ''].filter(Boolean).join(' · '), more: x.words ? String(x.words).replace(/\s+/g, ' ') : undefined, value: ten(x.rating), tone: tone(x.rating), at: x.cleaning && x.cleaning.tag ? 'task/' + x.cleaning.tag : undefined }))],
    next: r.more > 0 ? c.here({ skip: (r.skip || 0) + r.rows.length }) : undefined };
}
async function one(c) {
  const r = await c.read('channels/one', { rating: c.a.rating }), no = c.not(r); if (no) return no; const x = r.rating, called = new Map((await c.menu('ReviewCategories')).map(k => [String(k.key || k.id), k.name])), sub = Object.entries(x.sub || {}).filter(([k, v]) => called.has(k) && v !== null);
  return { title: (x.listing && x.listing.t) || '', rows: [{ numbers: [{ name: Sx('SayAverageRating', "Average {rating}"), value: ten(x.rating), about: Sx('SayOutOf101kvl', "{} out of 10", ten(x.rating)), tone: tone(x.rating) }, { name: x.channel || '–', value: x.guest || '–', about: c.ago(x.at) }] },
    { words: x.words || Sx('SayTheGuestWroteNothing81qh', "The {guest} wrote nothing."), quiet: !x.words || undefined }, ...(sub.length ? [{ head: (await c.called('ReviewCategories')).name }, { bars: sub.map(([k, v]) => ({ name: called.get(k), value: ten(v), part: N(v) / 10, tone: tone(v) })) }] : []),
    ...(x.reservation && x.reservation.h ? [{ title: Sx('SayOpenTheReservation', "Open the {reservation}"), about: [x.reservation.code, c.days(x.reservation.from, x.reservation.to)].filter(Boolean).join(' · '), at: c.to(3900264, { booking: x.reservation.h }) }] : []),
    ...(x.reasons || []).filter(w => w.why).map(w => ({ title: w.name, cover: w.cover, about: w.why, tone: w.feel < 0 ? 'red' : 'green' })), ...(x.tasks || []).map(t => ({ title: t.title, about: t.pattern && t.pattern.name, at: 'task/' + t.tag })), ...(x.cleaned || []).map(t => ({ title: t.by.map(u => u.name).join(', ') || Sx('SayOpenTheCleaning', "Open the cleaning"), about: t.by.length ? Sx('SayOpenTheCleaning', "Open the cleaning") : undefined, at: 'task/' + t.tag }))] };
}
