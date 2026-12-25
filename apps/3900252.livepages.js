// @ts-check
// App 3900252 on mench.com: Reviews (@Reviews, born @Channels). Live channel pages: "a new loop that updates the live ratings of
// all the listings across all the channels ... take a look at the live website of those channels, the ones that it has the
// website URL for ... the average review ... and the total number of reviews that have contributed to that average rating. That's
// the data that we need to get pulled."
//
// One page at a time, as anyone opening it would: a plain request that says who it is from (Mench), and the page as it comes. A
// page that asks to prove a person is there, or that the site refuses, is not read and is not answered: the run says so. What a
// page says is read from what the site writes for search engines (schema.org's aggregateRating), else from what Booking.com and
// Vrbo write into their pages:
//   Airbnb       schema.org VacationRental, aggregateRating { ratingValue 4.66, ratingCount "61" }, out of 5; a listing
//                taken down answers 410
//   Booking.com  "totalScore": { "score": 0, "reviewsCount": 0, "scoreOutOf10": 0 }, out of 10; a property it closed is
//                sent on to its search, with closed_msg in the address
//   Vrbo         "guest_rating": 4.6, "guest_rating_count": 4, written escaped inside its page's data, out of 10
'use strict';
const Sx = require('../say');                                  // why a page was not read: a text on the ledger
const N = Number;
const UA = 'Mozilla/5.0 (compatible; MenchLiveRatings/1.0; +https://mench.com)';
const READS = require('../numbers')({ most: ['LargestPageOfABookingSiteInMB', 1000000] });                                        // the most of a page that is read

const hostOf = url => { try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; } };
// what a rating is out of, where the page does not say: Airbnb's stars are out of 5, Booking.com's and Vrbo's scores out of 10
const scaleOf = (host, v) => /(^|\.)airbnb\./.test(host) ? 5 : /(^|\.)(booking\.com|vrbo\.com|expedia\.|hotels\.com)/.test(host) ? 10 : v > 5 ? 10 : 5;
// a page's data written as a string inside a script, its quotes escaped once or twice: read as it would be once unescaped
function plain(html) { let s = html; for (let i = 0; i < 3 && /\\"/.test(s); i++) s = s.replace(/\\\\/g, '\\').replace(/\\"/g, '"'); return s; }
const num = v => { const x = N(v); return Number.isFinite(x) ? x : null; };

// What a page says of its rating: { rating, of, n }, n 0 with rating null for one with no reviews yet; null when it says
// nothing this can read
function parse(html, url) {
  const host = hostOf(url), page = String(html || '');
  for (const m of page.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let j; try { j = JSON.parse(m[1]); } catch (e) { continue; }
    for (const x of [].concat(j, (j && j['@graph']) || [])) {
      const a = x && x.aggregateRating; if (!a) continue;
      const v = num(a.ratingValue), n = num(a.reviewCount ?? a.ratingCount); if (v === null) continue;
      return { rating: v, of: num(a.bestRating) || scaleOf(host, v), n: n === null ? null : Math.round(n) };
    }
  }
  const flat = plain(page);
  let m = /"totalScore"\s*:\s*\{[^{}]*?"score"\s*:\s*([0-9.]+)[^{}]*?"reviewsCount"\s*:\s*(\d+)/.exec(flat);
  if (m) return N(m[2]) ? { rating: N(m[1]), of: 10, n: N(m[2]) } : { rating: null, of: 10, n: 0 };
  m = /"guest_rating"\s*:\s*([0-9.]+)\s*,\s*"guest_rating_count"\s*:\s*(\d+)/.exec(flat);
  if (m) return N(m[2]) ? { rating: N(m[1]), of: 10, n: N(m[2]) } : { rating: null, of: 10, n: 0 };
  if (/"isNewListing"\s*:\s*true/.test(flat)) return { rating: null, of: scaleOf(host, 0), n: 0 };
  return null;
}

// Whether a page shows each of these numbers (a license's): its letters and digits alone, in any case, anywhere on the page,
// as Airbnb writes "Vancouver – STR business licence number<br />25-194311". A number shorter than five letters and digits is
// not looked for: it could be anywhere. [] for none looked for.
const bare = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function shows(page, find = []) { const all = bare(page); return find.map(x => { const b = bare(x); return b.length >= 5 && all.includes(b); }); }

// Open one page. { read: { rating, of, n } } | { lost: what said it is gone } | { refused: why it was not read }, and with
// `find`, `found`: whether the page as it came shows each of those numbers
async function read(url, { timeout = 20000, fetcher = fetch, find = [] } = {}) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetcher(url, { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en' } });
    const at = String(res.url || url), status = N(res.status);
    if (status === 404 || status === 410) return { lost: String(status) };
    if (/(^|\.)booking\.com$/.test(hostOf(at)) && /\/searchresults/.test(at) && /[?&]closed_msg=/.test(at)) return { lost: 'closed' };
    if (status >= 400) return { refused: String(status) };
    let html = ''; try { html = (await res.text()).slice(0, READS.most); } catch (e) { return { refused: Sx('SayCutOff8qhr', "cut off") }; }
    const got = parse(html, at), found = find.length ? shows(html, find) : undefined;
    const also = found ? { found } : {};
    if (got) return { read: got, ...also };
    if (/captcha|challenge|are you a (robot|human)|access denied|unusual traffic/i.test(html.slice(0, 40000))) return { refused: Sx('SayItAsksForAPerson371y', "it asks for a person") };
    return { refused: Sx('SayNoRatingOnThePage0s1l', "no {rating} on the page"), ...also };
  } catch (e) { return { refused: e && e.name === 'AbortError' ? Sx('SayNoAnswer6mnp', "no answer") : Sx('SayCouldNotBeReached29dg', "could not be reached") }; }
  finally { clearTimeout(t); }
}

module.exports = { UA, hostOf, scaleOf, parse, read, shows };
