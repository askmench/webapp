// @ts-check
// What a member keeps for themselves and finds again on every device. What Mench is, in full: https://mench.com/about
'use strict';
/* Each is one link from the entity that says what it is to the member, with what is kept as its value, written by the member
   and taken back when it changes:

     widths   @SecondMenuWidth    how wide the second menu of an app is, in pixels: "tasks=260 messages=320"
     folds    @FoldedMenus        which menus they folded to their icons, 1, and which they keep open, 0: "menu=1 tasks.wide=0". The second menu of an app is kept twice,
                                  beside the left menu open (wide) and beside it folded (slim). None is the left menu open
     shut     @FoldedSpaces       the spaces whose own spaces they folded away, by their ids: "123 456"
     emoji    @RecentEmoji        the emoji they put in their intents last, the newest first
     blind    @ArenaNamesHidden   Model Arena keeps back who wrote each answer until the best is picked: the link is there, or it is not
     calendar @MultiCalendarKept  what they narrowed Multi Calendar to: "pms=inactive listed=listed tags=123,456", the tags by the ids of
                                  their entities. None is its first view, the listings their PMS keeps active
     sheet    @EditorColumnWidths how wide they drew the columns of Editor, each by the number of its entity, in pixels, the last one changed at the end: "5710276=240 7703504=180"
     field    @SheetFieldHeight   how high they drew the field over a sheet, which says all that the chosen cell holds, in pixels: "420". None is its small one
     columns  @ReviewColumnsKept  which columns the table of Reviews shows them, by the keys of @ReviewColumns: "came listing rating words". None is its first view
     phone    @PhoneForCalls      the phone that rings when they call somebody from Messages
     phones   @PhonesToTell       the phones and computers that are told while Mench is not open on them, a line for each (apps/3541686.phone.js)
     canvas   @CanvasLayoutKept   how the blocks of a business model stand for them: "columns". None is as the canvas is drawn
     payoutDays, payoutTag, payoutChannel   @PayoutDaysKept, @PayoutTagKept, @PayoutChannelKept   what they look at in Payout Monitor: how many days back, "180" or "all"; the listings with one tag; and the reservations of one
                                  channel, each by the number of its entity: "@7892113". None is what it opens on for everybody
     snap     @SnapWithMyAI       their own AI finds the ideas of every page they snap in Mench for Chrome: the link is there, or it is not

   Their entities stand under @PrivateValues: no list, search or download says what is in them. The phone, and
   the devices to tell, are told to their member alone, where they are asked for; the rest comes with the page (`kept`, in what /api/me answers). Which conversations a
   member has looked at needs no such link: a message is seen when a View Intent of it is written (page/inview.js), and the number
   beside Messages is counted by that. */
const mench = require('../interactions');
const together = require('../together');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE, REMOVAL } = require('../ids'), phone$ = /** @type {any} */ (require('./3541686.phone'));
const N = Number, WIDE = ['tasks', 'messages'], FOLDS = ['menu', ...WIDE.flatMap(k => [k + '.wide', k + '.slim'])];
const widthsIn = v => Object.fromEntries([...String(v || '').matchAll(/([a-z]+)=(\d{2,4})/g)].filter(m => WIDE.includes(m[1])).map(m => [m[1], N(m[2])]));
/** @returns {[string, number][]} */
const drawnIn = v => [...String(v || '').matchAll(/(\d{1,18})=(\d{2,3})\b/g)].map(m => [m[1], N(m[2])]);
const isEmoji = e => typeof e === 'string' && e.length <= 16 && /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(e) && !/[\s<>&"']/.test(e);

// what Multi Calendar is narrowed to, as the page has it
const narrowed = v => { const m = Object.fromEntries(String(v || '').split(' ').map(x => x.split('='))); return { pms: m.pms ?? 'active', listed: m.listed || '', tags: String(m.tags || '').split(',').map(N).filter(Boolean) }; };

// an entity they chose, by its number, which a rename does not change
const ENTITY$ = { read: (/** @type {string} */ v) => v.replace(/^@/, ''), write: (/** @type {any} */ given) => (/^[1-9]\d{0,17}$/.test(String(given ?? '')) ? '@' + given : null) };

/**
 * read: a value as the page has it. write: what the member gave, as a value ('' is a link with none), or null for no link at all
 * @type {Record<string, { born: string, read: (value: string) => any, write: (given: any, had: string, tidy: (v: any) => string) => string | null }>}
 */
const KEEPS = {
  widths: { born: 'SecondMenuWidth', read: widthsIn, write: (given, had) => {
    const now = { ...widthsIn(had), ...Object.fromEntries(Object.entries(given || {}).map(([k, w]) => [k, Math.round(N(w))])) };
    if (!Object.entries(now).every(([k, w]) => WIDE.includes(k) && w >= 160 && w <= 560)) throw new RangeError(Sx('SayAWidthIs160To560Pixels0c6a', "A width is 160 to 560 pixels"));
    return WIDE.filter(k => now[k]).map(k => k + '=' + now[k]).join(' ') || null; } },
  folds: { born: 'FoldedMenus', read: v => Object.fromEntries([...v.matchAll(/([a-z.]+)=([01])/g)].map(m => [m[1], m[2] === '1'])),
    write: given => FOLDS.filter(k => typeof (given || {})[k] === 'boolean' && (given[k] || k !== 'menu')).map(k => k + '=' + N(given[k])).join(' ') || null },
  shut: { born: 'FoldedSpaces', read: v => v.split(' ').map(N).filter(Boolean), write: given => [...new Set((Array.isArray(given) ? given : []).map(N).filter(id => Number.isSafeInteger(id) && id > 0))].slice(-300).join(' ') || null },
  emoji: { born: 'RecentEmoji', read: v => v.split(' ').filter(Boolean), write: given => [...new Set((Array.isArray(given) ? given : []).filter(isEmoji))].slice(0, 24).join(' ') || null },
  blind: { born: 'ArenaNamesHidden', read: () => true, write: given => given ? '' : null },
  snap: { born: 'SnapWithMyAI', read: () => true, write: given => given ? '' : null },
  calendar: { born: 'MultiCalendarKept', read: narrowed, write: given => {
    const g = given || {}, pms = ['', 'inactive'].includes(g.pms) ? g.pms : 'active', listed = ['listed', 'unlisted'].includes(g.listed) ? g.listed : '', tags = [...new Set((Array.isArray(g.tags) ? g.tags : []).map(N).filter(id => Number.isSafeInteger(id) && id > 0))].slice(0, 20);
    return [pms === 'active' ? '' : 'pms=' + pms, listed && 'listed=' + listed, tags.length ? 'tags=' + tags.join(',') : ''].filter(Boolean).join(' ') || null; } },
  sheet: { born: 'EditorColumnWidths', read: v => Object.fromEntries(drawnIn(v)), write: (given, had) => {
    const now = /** @type {[string, number][]} */ (Object.entries(given || {}).map(([k, w]) => [k, Math.round(N(w))])), said = new Set(now.map(x => x[0]));
    if (!now.every(([k, w]) => /^[1-9]\d{0,17}$/.test(k) && w >= 60 && w <= 700)) throw new RangeError(Sx('SayAColumnIs60To700PixelsWide428o', "A column is 60 to 700 pixels wide"));
    return [...drawnIn(had).filter(([k]) => !said.has(k)), ...now].slice(-200).map(x => x.join('=')).join(' ') || null; } },
  field: { born: 'SheetFieldHeight', read: N, write: given => (N(given) >= 93 && N(given) <= 3000 ? String(Math.round(N(given))) : null) },
  columns: { born: 'ReviewColumnsKept', read: v => v.split(' ').filter(Boolean), write: given => [...new Set((Array.isArray(given) ? given : []).filter(k => /^[A-Za-z]{2,20}$/.test(String(k))))].slice(0, 40).join(' ') || null },
  payoutDays: { born: 'PayoutDaysKept', read: v => v, write: given => (/^(\d{1,4}|all)$/.test(String(given ?? '')) ? String(given) : null) },
  payoutTag: { born: 'PayoutTagKept', ...ENTITY$ },
  payoutChannel: { born: 'PayoutChannelKept', ...ENTITY$ },
  canvas: { born: 'CanvasLayoutKept', read: v => v, write: given => (given === 'columns' ? 'columns' : null) },
  phone: { born: 'PhoneForCalls', read: v => v, write: (given, had, tidy) => tidy(given) || had || null },
  phones: { born: 'PhonesToTell', read: v => v, write: (given, had) => { const now = phone$.written(given, had); if (now === undefined) throw new RangeError(Sx('SayThisBrowserGaveNoAddressItCanBeToldAt', "This browser gave no address it can be told at")); return now || null; } }
};
const SHUT = ['phone', 'phones'];                                       // told when it is asked for, and never with the page

/**
 * tidy: a phone number as the site writes one, or ''. own: the phone in a member's profile
 * @param {{ q: Mench.Query, pool: any, idsOf: any, tidy: (v: any) => string, own: (id: number) => Promise<string>, Say: any, Refuse: any }} at
 */
module.exports = ({ q, pool, idsOf, tidy, own, Say, Refuse }) => {
  const had = (run, fields, member) => mench.links(run, { entity_in: fields, entity_out: N(member), entity_type: INCLUDE, alone: true }, 'id, entity_in, value', 'id');
  const fields = async () => { const at = await idsOf(q, Object.values(KEEPS).map(k => k.born)); return new Map(Object.entries(KEEPS).map(([what, k]) => [what, N(at[k.born.toLowerCase()]) || 0])); };

  /** All that this member keeps, but what is told only when asked for: { widths, folds, shut, emoji, blind, calendar, sheet, ... } */
  async function of(me) {
    const at = await fields(), out = {}; if (!me) return out;
    const rows = await had(q, [...at].filter(([what, id]) => id && !SHUT.includes(what)).map(x => x[1]), me.id);
    for (const r of rows) for (const [what, id] of at) if (id === N(r.entity_in)) out[what] = KEEPS[what].read(String(r.value || ''));
    return out;
  }
  /** The phone that rings when this member calls somebody: the one they called with last, else the one in their profile */
  async function phone(me) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const id = (await fields()).get('phone'), rows = id ? await had(q, [id], me.id) : [];
    return { ok: true, phone: String((rows[rows.length - 1] || {}).value || '') || await own(N(me.id)).catch(() => '') || '' };
  }
  /** What stands of one of them, as it was written, for what the server does with it itself */
  async function value(member, what) { const id = (await fields()).get(what), rows = id ? await had(q, [id], member) : []; return String((rows[rows.length - 1] || {}).value || ''); }
  /** One of them kept anew. The same again writes nothing */
  async function keep(site, me, what, given) {
    const k = Object.hasOwn(KEEPS, what) ? KEEPS[what] : null, id = k ? (await fields()).get(what) : 0;
    if (!k) throw new Say(Sx('SayUnknownAction', "Unknown action"));
    if (!id) return { ok: true, interactions: 0 };                  // a Mench that does not hold its entity yet: nothing is kept
    return together(pool, async run => {
      const rows = await had(run, [id], me.id), last = rows[rows.length - 1], value = k.write(given, String((last || {}).value || ''), tidy);
      const stands = value === null ? !rows.length : rows.length === 1 && String(last.value || '') === value;
      if (!stands) await mench.takeBack(run, site.id, me.id, rows.map(l => l.id));
      if (!stands && value !== null) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: id, entity_out: me.id, value: value || null });
      return { ok: true, interactions: stands ? 0 : rows.length + (value === null ? 0 : 1) };
    }).catch(e => { throw e instanceof RangeError ? new Say(e.message) : e; });
  }
  return { of, phone, value, keep };
};
