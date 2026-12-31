// @ts-check
// What a member keeps for themselves and finds again on every device. What Mench is, in full: https://mench.com/about
'use strict';
/* What somebody chose for themselves is said by links from the entity that says what it is to the member, one for each thing that is chosen: its value names that thing by its number (named.js), and a number of it is the
   number of the link. Written by the member, and taken back when they choose otherwise:

     widths   @SecondMenuWidth    how wide the second menu of an app is, in pixels: @Tasks, 260
     folds    @FoldedMenus        which menus they folded to their icons, 1, and which they keep open, 0: @LeftMenu, 1. The second menu of an app is kept twice, beside the left menu open and beside it folded: "@Tasks @LeftMenuViewsOpen", 0.
                                  None is the left menu open
     shut     @FoldedSpaces       a space whose own spaces they folded away
     emoji    @RecentEmoji        an emoji they put in an intent (@EmojiFire): the one whose link is the newest they used last
     blind    @ArenaNamesHidden   Model Arena keeps back who wrote each answer until the best is picked: the link is there, or it is not
     calendar @MultiCalendarKept  what they narrowed Multi Calendar to: the state at the PMS, whether it is listed, and each tag. None is its first view, the listings their PMS keeps active
     sheet    @EditorColumnWidths how wide they drew a column of Editor, in pixels: the entity of the column, 240
     field    @SheetFieldHeight   how high they drew the field over a sheet, which says all that the chosen cell holds, in pixels: 420. None is its small one
     columns  @ReviewColumnsKept  a column the table of Reviews shows them (@ReviewColumns), with its place among them. None is its first view
     phone    @PhoneForCalls      the phone that rings when they call somebody from Messages: its number
     phones   @PhonesToTell       a phone or computer that is told while Mench is not open on it (apps/3541686.phone.js)
     canvas   @CanvasLayoutKept   how the blocks of a business model stand for them (@CanvasLayouts). None is as the canvas is drawn
     payoutDays, payoutTag, payoutChannel   @PayoutDaysKept, @PayoutTagKept, @PayoutChannelKept   what they look at in Payout Monitor: how many days back, 180, or all there are where the link has no number; the listings with one tag;
                                  and the reservations of one channel. None is what it opens on for everybody
     snap     @SnapWithMyAI       their own AI finds the ideas of every page they snap in Mench for Chrome: the link is there, or it is not

   Their entities stand under @PrivateValues: no list, search or download says what is in them. The phone, and
   the devices to tell, are told to their member alone, where they are asked for; the rest comes with the page (`kept`, in what /api/me answers). Which conversations a
   member has looked at needs no such link: a message is seen when a View Intent of it is written (page/inview.js), and the number
   beside Messages is counted by that. */
const mench = require('../interactions');
const together = require('../together');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE } = require('../ids'), named = require('../named'), { births } = require('./7748583'), phone$ = /** @type {any} */ (require('./3541686.phone'));
const N = Number, own = (/** @type {Record<string, any>} */ of) => Object.fromEntries(Object.entries(of).filter(([k]) => k));      // (a choice that stands for no choice at all is said by no link)
const APP = named({ tasks: 'tasks', messages: 'Messages' }), MENU = named({ menu: 'LeftMenu', wide: 'LeftMenuViewsOpen', slim: 'LeftMenuViewsMinimized' }), CANVAS = named({ columns: births('CanvasLayouts').columns }), COLUMN = named(births('ReviewColumns'));
const PMS = named({ every: births('ListingsPMSStatus')[''], inactive: births('ListingsPMSStatus').inactive }), LISTED = named(own(births('ListingsListed')));
const isEmoji = (/** @type {any} */ e) => typeof e === 'string' && e.length <= 16 && /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(e) && !/[\s<>&"']/.test(e);
const numbers = (/** @type {any} */ list) => [...new Set((Array.isArray(list) ? list : []).map(N).filter(id => Number.isSafeInteger(id) && id > 0))], idIn = (/** @type {string} */ v) => N((/^@(\d+)$/.exec(v) || [])[1]) || 0;
const NOT = { width: () => new RangeError(Sx('SayAWidthIs160To560Pixels0c6a', "A width is 160 to 560 pixels")), column: () => new RangeError(Sx('SayAColumnIs60To700PixelsWide428o', "A column is 60 to 700 pixels wide")), device: () => new RangeError(Sx('SayThisBrowserGaveNoAddressItCanBeToldAt', "This browser gave no address it can be told at")) };

/** What one link says: its value and its number. @typedef {[string, (number | null)?]} Said */
// one entity they chose, by its number, which a rename does not change
const ONE = { read: (/** @type {{ value: string }[]} */ rows) => String(idIn((rows[0] || { value: '' }).value) || '') || undefined, say: (/** @type {any} */ given) => numbers([given]).map(id => /** @type {Said} */ (['@' + id])) };
/**
 * read: what a member's links say, as the page has it, or undefined where they say nothing; the oldest link first. say: what the member gave, as the links that say it, beside what stood (`had`). last: the newest link comes first, so the order they are written in counts
 * @type {Record<string, { born: string, last?: boolean, read: (rows: { value: string, num: number, face?: string }[]) => any, say: (given: any, had: any, by: { tidy: (v: any) => string, faces: Map<string, number>, rows: { value: string, num: number }[] }) => Said[] }>}
 */
const KEEPS = {
  widths: { born: 'SecondMenuWidth', read: rows => some(rows.map(r => [APP.of(r.value), r.num]).filter(([k, w]) => k && w)), say: (given, had) => {
    const now = { ...had, ...Object.fromEntries(Object.entries(given || {}).map(([k, w]) => [k, Math.round(N(w))])) };
    if (!Object.entries(now).every(([k, w]) => APP.keys().includes(k) && w >= 160 && w <= 560)) throw NOT.width();
    return APP.keys().filter(k => now[k]).map(k => [APP[k], now[k]]); } },
  folds: { born: 'FoldedMenus', read: rows => some(rows.map(r => [MENU.of(r.value) === 'menu' ? 'menu' : [APP.of(r.value), MENU.of(APP.rest(r.value))].filter(Boolean).join('.'), r.num === 1]).filter(([k]) => k === 'menu' || /\./.test(String(k)))),
    say: given => { const g = given || {}; return [...(g.menu === true ? [/** @type {Said} */ ([MENU.menu, 1])] : []), ...APP.keys().flatMap(k => ['wide', 'slim'].filter(w => typeof g[k + '.' + w] === 'boolean').map(w => /** @type {Said} */ ([APP.say(k, MENU[w]), N(g[k + '.' + w])])))]; } },
  shut: { born: 'FoldedSpaces', read: rows => list(rows.map(r => idIn(r.value)).filter(Boolean)), say: given => numbers(given).slice(-300).map(id => ['@' + id]) },
  emoji: { born: 'RecentEmoji', last: true, read: rows => list(rows.map(r => r.face || '').filter(Boolean).reverse()), say: (given, had, { faces }) => [...new Set((Array.isArray(given) ? given : []).filter(isEmoji))].slice(0, 24).map(e => faces.get(e)).filter(Boolean).reverse().map(id => ['@' + id]) },
  blind: { born: 'ArenaNamesHidden', read: () => true, say: given => given ? [['']] : [] },
  snap: { born: 'SnapWithMyAI', read: () => true, say: given => given ? [['']] : [] },
  calendar: { born: 'MultiCalendarKept', read: rows => { const at = PMS.of((rows.find(r => PMS.of(r.value)) || {}).value), is = LISTED.of((rows.find(r => LISTED.of(r.value)) || {}).value), tags = rows.filter(r => !PMS.of(r.value) && !LISTED.of(r.value)).map(r => idIn(r.value)).filter(Boolean); return at || is || tags.length ? { pms: at === 'every' ? '' : at || 'active', listed: is, tags } : undefined; },
    say: given => { const g = given || {}; return [...(g.pms === '' ? [PMS.every] : g.pms === 'inactive' ? [PMS.inactive] : []), ...(LISTED.keys().includes(g.listed) ? [LISTED[g.listed]] : []), ...numbers(g.tags).slice(0, 20).map(id => '@' + id)].map(v => [v]); } },
  sheet: { born: 'EditorColumnWidths', last: true, read: rows => some(rows.map(r => [idIn(r.value), r.num]).filter(([id, w]) => id && w)), say: (given, had, { rows }) => {
    const all = Object.entries(given || {}).map(([k, w]) => /** @type {[string, number]} */ (['@' + k, Math.round(N(w))])); if (!all.every(([v, w]) => /^@[1-9]\d{0,17}$/.test(v) && w >= 60 && w <= 700)) throw NOT.column();
    const now = all.filter(([v, w]) => !rows.some(r => r.value === v && r.num === w)), said = new Set(now.map(x => x[0])); return [...rows.filter(r => idIn(r.value) && !said.has(r.value)).map(r => /** @type {Said} */ ([r.value, r.num])), ...now].slice(-200); } },
  field: { born: 'SheetFieldHeight', read: rows => N((rows[0] || {}).num) || undefined, say: given => (N(given) >= 93 && N(given) <= 3000 ? [['', Math.round(N(given))]] : []) },
  columns: { born: 'ReviewColumnsKept', read: rows => list(rows.filter(r => COLUMN.of(r.value)).sort((a, b) => a.num - b.num).map(r => COLUMN.of(r.value))), say: given => [...new Set(Array.isArray(given) ? given : [])].filter(k => COLUMN.keys().includes(k)).map((k, i) => [COLUMN[k], i + 1]) },
  payoutDays: { born: 'PayoutDaysKept', read: rows => (rows.length ? String((rows[0] || {}).num || 'all') : undefined), say: given => (given === 'all' ? [['']] : /^[1-9]\d{0,3}$/.test(String(given ?? '')) ? [['', N(given)]] : []) },
  payoutTag: { born: 'PayoutTagKept', ...ONE },
  payoutChannel: { born: 'PayoutChannelKept', ...ONE },
  canvas: { born: 'CanvasLayoutKept', read: rows => CANVAS.of((rows[0] || {}).value) || undefined, say: given => (CANVAS.keys().includes(given) ? [[CANVAS[given]]] : []) },
  phone: { born: 'PhoneForCalls', read: rows => (rows[rows.length - 1] || {}).value, say: (given, had, { tidy }) => { const now = tidy(given) || had; return now ? [[now]] : []; } },
  phones: { born: 'PhonesToTell', read: rows => rows.map(r => r.value).join('\n'), say: (given, had) => { const now = phone$.written(given, had || ''); if (now === undefined) throw NOT.device(); return String(now || '').split('\n').filter(Boolean).map(l => [l]); } }
};
/** @param {any[][]} pairs */ function some(pairs) { return pairs.length ? Object.fromEntries(pairs) : undefined; }
/** @param {any[]} all */ function list(all) { return all.length ? all : undefined; }
const SHUT = ['phone', 'phones'];                                       // told when it is asked for, and never with the page

/** Which links to write and which to take back, so that these say it: what stands already stays. `last`: a link stays only where none older than it is written anew @param {any[]} rows @param {Said[]} want @param {boolean} [last] */
function changes(rows, want, last) {
  const left = [...rows], add = /** @type {Said[]} */ ([]); let at = 0; const same = (/** @type {any} */ r, /** @type {Said} */ [value, num]) => String(r.value || '') === value && (N(r.num) || 0) === (num || 0);
  for (const w of want) { const i = left.findIndex(r => same(r, w)); if (i >= 0 && (!last || (!add.length && N(left[i].id) > at))) { at = N(left[i].id); left.splice(i, 1); } else add.push(w); }
  return { add: add.map(([value, num]) => { const i = left.findIndex(r => String(r.value || '') === value && value !== ''), [was] = i < 0 ? [] : left.splice(i, 1); return { value: value || null, num: num ?? null, ...(was ? { replaces: was.id } : {}) }; }), back: left.map(r => r.id) };
}

/**
 * tidy: a phone number as the site writes one, or ''. own: the phone in a member's profile. emoji: which entity each emoji is (`named`), and which emoji each entity (`faces`), apps/7755079.js
 * @param {{ q: Mench.Query, pool: any, idsOf: any, tidy: (v: any) => string, own: (id: number) => Promise<string>, emoji: { named: (faces: string[]) => Promise<Map<string, number>>, faces: (ids: number[]) => Promise<Map<number, string>> }, Say: any, Refuse: any }} at
 */
module.exports = ({ q, pool, idsOf, tidy, own, emoji, Say, Refuse }) => {
  const had = (run, fields, member) => mench.links(run, { entity_in: fields, entity_out: N(member), entity_type: INCLUDE, alone: true }, 'id, entity_in, value, num', 'id').then(rows => rows.map(r => ({ id: r.id, of: N(r.entity_in), value: String(r.value || ''), num: N(r.num) || 0 })));
  const fields = async () => { const at = await idsOf(q, Object.values(KEEPS).map(k => k.born)); return new Map(Object.entries(KEEPS).map(([what, k]) => [what, N(at[k.born.toLowerCase()]) || 0])); };
  const shown = async rows => { const ids = rows.map(r => idIn(r.value)).filter(Boolean), at = ids.length ? await emoji.faces(ids) : new Map(); return rows.map(r => ({ ...r, face: at.get(idIn(r.value)) })); };      // the emoji its entities stand for

  /** All that this member keeps, but what is told only when asked for: { widths, folds, shut, emoji, blind, calendar, sheet, ... } */
  async function of(me) {
    const at = await fields(), out = {}; if (!me) return out;
    const rows = await had(q, [...at].filter(([what, id]) => id && !SHUT.includes(what)).map(x => x[1]), me.id);
    for (const [what, id] of at) { const its = rows.filter(r => r.of === id && id), says = its.length ? KEEPS[what].read(what === 'emoji' ? await shown(its) : its) : undefined; if (says !== undefined) out[what] = says; }
    return out;
  }
  /** What stands of one of them, as it was written, for what the server does with it itself */
  async function value(member, what) { const id = (await fields()).get(what), rows = id ? await had(q, [id], member) : []; return String((rows.length && KEEPS[what].read(rows)) || ''); }
  /** The phone that rings when this member calls somebody: the one they called with last, else the one in their profile */
  async function phone(me) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    return { ok: true, phone: await value(me.id, 'phone') || await own(N(me.id)).catch(() => '') || '' };
  }
  /** One of them kept anew. The same again writes nothing */
  async function keep(site, me, what, given) {
    const k = Object.hasOwn(KEEPS, what) ? KEEPS[what] : null, id = k ? (await fields()).get(what) : 0;
    if (!k) throw new Say(Sx('SayUnknownAction', "Unknown action"));
    if (!id) return { ok: true, interactions: 0 };                  // a Mench that does not hold its entity yet: nothing is kept
    const faces = what === 'emoji' && Array.isArray(given) ? await emoji.named(given.filter(isEmoji).slice(0, 60)) : new Map();
    return together(pool, async run => {
      const rows = await had(run, [id], me.id), { add, back } = changes(rows, k.say(given, rows.length ? k.read(rows) : undefined, { tidy, faces, rows }), k.last);
      if (back.length) await mench.takeBack(run, site.id, me.id, back);
      if (add.length) await mench.writeAll(run, site.id, me.id, add.map(l => ({ type: INCLUDE, entity_in: id, entity_out: me.id, ...l })));
      return { ok: true, interactions: back.length + add.length };
    }).catch(e => { throw e instanceof RangeError ? new Say(e.message) : e; });
  }

  /* What was kept as one text ("tasks=260 messages=320") is said by a link for each thing instead: once, as the site starts, in the name of whoever chose it. Nothing of a choice changes. Gives how many were said anew */
  const pairs = (/** @type {string} */ v) => Object.fromEntries(v.split(' ').map(x => x.split('='))), WAS = { widths: v => pairs(v), folds: v => Object.fromEntries(Object.entries(pairs(v)).map(([k, x]) => [k, x === '1'])), shut: v => v.split(' '), emoji: v => v.split(' '), sheet: v => pairs(v), columns: v => v.split(' '), canvas: v => v, payoutDays: v => v, field: v => v,
    calendar: v => { const m = pairs(v); return { pms: m.pms ?? 'active', listed: m.listed, tags: String(m.tags || '').split(',') }; } };
  async function renew(site) {
    const at = await fields(), ids = [...at].filter(([what, id]) => id && WAS[what]).map(x => x[1]); if (!ids.length) return 0; let n = 0;
    for (const r of await mench.links(q, { entity_in: ids, entity_out: mench.SOME, entity_type: INCLUDE, alone: true, value: mench.SOME, if: `l.value !~ '^@[0-9]'` }, 'l.entity_in, l.entity_out, l.value', 'l.id')) { const what = [...at].find(([, id]) => id === N(r.entity_in))[0]; await keep(site, { id: N(r.entity_out) }, what, WAS[what](String(r.value).trim())); n++; }
    return n;
  }
  return { of, phone, value, keep, renew };
};
Object.assign(module.exports, { changes });
