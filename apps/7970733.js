// App 7970733 on mench.com: Listing Studio (@ListingStudio): how good each listing is on each channel it is live on, and what to change first. A tab of Listings. What Mench is, in full: https://mench.com/about
'use strict';
/* Channels says where a listing is live. This says how it looks there: its title, its words, its photos, its amenities, its house rules, and what its guests say.

     a rule     an intent on Mench that references @StudioRules (apps/7949897.rules.js): a line for each thing it measures, what it is to be compared with, and for how many points (@StudioPoints). One that names a channel holds there alone, any
                other on every channel. Its title is what to do, and its words why
     a measure  what is counted of a listing (MEASURES): the characters of its title, its photos, its rating there. What nobody knows of a listing is asked of it by no rule, so a new one is not marked down for having no rating
     a score    of the points of the rules that ask something of a listing on a channel, the share it has. That of a listing is the average of its channels, and the one beside the tab that of all of them
     first      what brings the most points, over the channels it brings them on

     a task     what a rule asks, made into a task with a step for each listing that does not do it yet (apps/7970733.tasks.js)

   Nothing else is written here: a title and the words are changed as every listing is (the Editor, apps/3900242.editor.js). Who: whoever may change the settings of a listing. */
const mench = require('../interactions'), rules = require('./7949897.rules'), standing = require('./3900264.bookings'), MENU = require('./7970733.menus'), { titles } = require('../listorder');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const TASKS = require('./7970733.tasks');
const N = Number, low = s => String(s ?? '').trim().toLowerCase().replace(/^@/, ''), flat = s => String(s ?? '').replace(/\s+/g, ' ').trim(), listed = menu => Object.entries(MENU[menu]).filter(([k]) => k !== '_');
const WORDS = ['Title', 'Summary', 'Space', 'GuestAccess', 'Neighborhood', 'Transit', 'ListingNotes', 'HouseRules'], PARTS = WORDS.slice(1, -1);      // the fields of a listing a channel shows as text, and which of them are its description

/** What is counted of a listing whatever the channel. `v`: what its fields hold, by their key @param {Record<string, string>} v @param {string[]} photos @param {number} amenities */
const measured = (v, photos, amenities) => ({ title: flat(v.Title).length, about: PARTS.reduce((n, k) => n + flat(v[k]).length, 0), parts: PARTS.filter(k => flat(v[k])).length, photos: photos.length, amenities, house: flat(v.HouseRules).length });
/** One listing on one channel: { score, all: the points asked for, todo: [the rules it does not meet] } @param {any[]} said @param {string} channel @param {Record<string, number | null>} is */
function weigh(said, channel, is) {
  const of = said.filter(r => (!r.ch.length || r.ch.includes(channel)) && r.when.every(w => is[w.key] !== null && is[w.key] !== undefined)), todo = of.filter(r => !rules.holds(r, is)), sum = list => list.reduce((n, r) => n + r.points, 0), all = sum(of);
  return { all, score: all ? Math.round((all - sum(todo)) / all * 100) : null, todo };
}
const average = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;

/* `tasks`: the app Tasks; `readable(id)`, `as(id)`, `spaces` and `past(me)`: whom a task is open to, who made one, the spaces, and whether somebody may go past the limits (apps/7970733.tasks.js) */
module.exports = ({ q, pub, portfolio, editor, born, byWhom, tasks, readable, as, spaces, past, log }) => {
  const signedIn = me => { if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  async function ids() {
    const at = await born.idsOf(q, ['StudioRules', 'StudioPoints', ...listed('StudioMeasures').map(x => x[1])]), of = h => N(at[low(h)]) || 0; return of('StudioRules') && of('StudioPoints') ? { rules: of('StudioRules'), points: of('StudioPoints'), when: new Map(listed('StudioMeasures').map(([k, h]) => [of(h), k]).filter(x => x[0])) } : null;
  }
  // the rules, each with its points and the channels it names, by the key apps/3900264.bookings.js knows each by
  const rulesNow = async (at, channels) => (await rules.read(q, { of: at.rules, when: at.when, does: new Map([[at.points, 'points'], ...[...channels].map(([id, c]) => [id, 'ch ' + c.key])]), by: await byWhom() }))
    .filter(r => !r.odd.length && r.when.length).map(r => ({ ...r, points: (r.does.find(d => d.key === 'points') || {}).to || 0, ch: [...new Set(r.does.filter(d => d.key.startsWith('ch ')).map(d => d.key.slice(3)))] })).filter(r => r.points > 0);

  /* Every listing that is live somewhere, weighed: { said, rows: [{ h, t, where, pic, is, v, photos, score, channels: [{ name, key, page, score, is, todo }], todo: [{ r: the rule, on: [channels], gain }] }] }, null while it is being read, or what the page says instead */
  async function read(me, wait) {
    signedIn(me); const at = await ids(); if (!at) return { ready: false };
    const [there, got, words, ticks] = await Promise.all([portfolio.exposure(me), portfolio.shown(me, { wait }), ...['content', 'checklist'].map(part => editor.page(me, { part, genie: 'on' }))]);
    if (!got || !there || there.loading || words.loading || ticks.loading) return null; if (there.none || words.none || !words.may) return { none: !!(there.none || words.none), may: false };
    const said = await rulesNow(at, got.channels), says = new Map(words.rows.filter(r => r.v).map(r => [r.h, Object.fromEntries(Object.entries(r.v).map(([i, v]) => [words.cols[i].k, String(v)]).concat((r.w || []).filter(w => w.state === 'waiting').map(w => [words.cols[w.k].k, String(w.to)])))])), has = new Map((ticks.rows || []).filter(r => r.v).map(r => [r.h, r.v.filter(i => ticks.cols[i].p === 'Amenities').length])), can = new Map(words.rows.map(r => [r.h, words.connections[r.c]]));
    const rows = (there.rows || []).filter(x => says.has(x.h)).map(x => {
      const v = says.get(x.h), photos = got.photos.get(x.h) || [], is = measured(v, photos, has.get(x.h) || 0);
      const channels = x.channels.filter(c => c.state === 'live').map(c => { const own = { ...is, rating: c.live && c.live.rating ? c.live.rating / (c.live.of || 10) * 10 : c.rating || null, reviews: c.live ? c.live.n ?? null : c.ratings || null }, key = standing.siteOf(c.name); return { name: c.name, key, page: c.page, is: own, ...weigh(said, key, own) }; }).filter(c => c.score !== null);
      const todo = said.map(r => ({ r, on: channels.filter(c => c.todo.includes(r)) })).filter(t => t.on.length).map(t => ({ ...t, gain: t.on.reduce((n, c) => n + t.r.points / c.all * 100, 0) / channels.length })).sort((a, b) => b.gain - a.gain);
      return { ...got.at.get(x.h), h: x.h, t: x.t, where: x.where, pic: x.pic || photos[0] || '', is, v, photos, channels, todo, score: average(channels.map(c => c.score)), conn: can.get(x.h) };
    }).filter(x => x.channels.length);
    return { at, said, rows, names: new Map(words.cols.map(c => [c.k, c.name])), measures: new Map([...at.when].map(([id, k]) => [k, id])), sites: new Map([...got.channels].map(([id, c]) => [c.key, N(id)])) };
  }
  const work = TASKS({ q, pub, tasks, born, studio: me => read(me), readable, as, spaces, past, log });
  const not = got => !got ? { ok: true, ready: true, loading: true } : got.ready === false ? { ok: true, ready: false } : got.rows ? null : { ok: true, ready: true, none: got.none, may: false };
  const sayRule = r => ({ h: r.h, title: r.title, about: r.about, points: r.points, when: r.when.map(w => ({ k: w.key, op: w.op, n: w.n })), ch: r.ch });
  /** GET /api/listingstudio: every listing with its score on each channel and what to change first, and every rule with how many listings do not meet it; ?listing=: one of them @param {any} me @param {{ listing?: string }} [query] */
  async function page(me, { listing = '' } = {}) {
    const got = await read(me), no = not(got); if (no) return no; const { said, rows } = got, its = await work.of(me, got), at = new Map(said.map((r, i) => [r, i])), [by] = await mench.entities(q, { id: got.at.rules }, 'handle'), out = { ok: true, ready: true, may: true, rules: said.map(sayRule), rulesAt: by ? by.handle : '' }, todo = x => x.todo.map(t => ({ i: at.get(t.r), on: t.on.map(c => c.name), gain: Math.round(t.gain * 10) / 10, task: its.has(t.r) ? its.get(t.r).at.get(x.id) : undefined })), ch = x => x.channels.map(c => ({ name: c.name, score: c.score, page: c.page, rating: c.is.rating ? Math.round(c.is.rating * 10) / 10 : null, reviews: c.is.reviews }));
    if (listing) {
      const x = rows.find(y => low(y.h) === low(listing)); if (!x) throw new pub.Say(Sx('SayThatIsNoListingOfYoursThatIsLiveOnAChannel', "That is no {listing} of yours that is live on {a channel}")); const conn = x.conn || {};
      return { ...out, one: { h: x.h, t: x.t, where: x.where, pic: x.pic, score: Math.round(x.score), is: x.is, channels: ch(x), todo: todo(x), photos: x.photos.slice(0, 40), words: WORDS.filter(k => got.names.has(k)).map(k => ({ k, name: got.names.get(k), v: x.v[k] || '' })), write: conn.may ? (conn.can || []).includes('Listings') ? '' : 'read' : 'shared', pms: conn.pms || '' } };
    }
    const first = said.map((r, i) => { const of = rows.filter(x => x.todo.some(t => t.r === r)); const task = its.get(r); return { i, n: of.length, task: task && { h: task.h, of: task.of, done: task.done }, gain: Math.round(of.reduce((n, x) => n + x.todo.find(t => t.r === r).gain, 0) / Math.max(1, rows.length) * 10) / 10, of: of.map(x => ({ h: x.h, t: x.t })) }; }).filter(x => x.n).sort((a, b) => b.gain - a.gain);
    return { ...out, score: rows.length ? Math.floor(average(rows.map(x => x.score))) : null, first, rows: rows.map(x => ({ h: x.h, t: x.t, where: x.where, pic: x.pic, score: Math.round(x.score), is: x.is, channels: ch(x), todo: todo(x) })).sort((a, b) => a.score - b.score || titles(a.t, b.t)) };
  }
  /** the number beside the tab: the average score, in percent. null while it is still being read @param {any} me */
  async function count(me) { if (!me || me.viaKey) return null; const got = await read(me, 3000); return !got ? null : got.rows && got.rows.length ? Math.floor(average(got.rows.map(x => x.score)) || 0) : 0; }
  /** POST /api/listingstudio { do: 'task', rule }: what a rule asks, made into a task @param {any} site @param {any} me @param {any} [body] */
  async function act(site, me, body = {}) { signedIn(me); if (body.do !== 'task') throw new pub.Say(Sx('SayThatWasNotReadable', "That was not readable")); return work.make(site, me, body.rule); }
  return { page, count, act, look: work.look };
};
Object.assign(module.exports, { measured, weigh, WORDS });
