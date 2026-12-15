// Fonts (Shervin, 9 December 2026): the header font, the body font and the size of the text, as the ledger says.
//
// A member chooses the three in their dynamic profile (@DiscoveryDesign), a site in its own (@WebsiteSettings). Each is
// a field that offers the users placed under it, and a choice is the member (or the site) being placed under the
// option, as with every choice of a dynamic profile (profiles.js). What an option draws is on the ledger too, where the
// earlier platform kept it:
//
//   @HeaderFontStyle, @BodyFontStyle   the fonts offered for headings and for everything else, in order
//   @GoogleFontFamily                  the value of the link that lists a font here is what Google Fonts is asked for:
//                                      "DM+Serif+Display", "Montserrat:400,700", "Inter:wght@400;700"
//   @CSSFontFamily                     the value of the link that lists a font here is its CSS font-family:
//                                      "'DM Serif Display', serif"
//   @FontSize                          the sizes offered
//   @CSSFontSize                       the value of the link that lists a size here is how large it draws the text of
//                                      the page, as a multiple of its usual size: "1.15". This list is written by this
//                                      code once, as @Shervin: the earlier platform kept its three sizes in a stylesheet
//
// Whose choice a page wears: the signed-in member's, on every site; where the member chose none, the site's own; where
// neither did, the stylesheet's. Each of the three is decided by itself. Nothing here names a font or a size: another
// font is a user placed under one of the two fields and listed under the two families, with no change to this code.
//
// Everything read from the ledger is checked before it reaches a page: a family is letters, digits and spaces, a size
// is a number between 0.7 and 1.6, and a value that is anything else is not used.
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const born = require('./born');
const N = Number;
const INCLUDE = 4230, PIN = 41011, PLACED = [INCLUDE, PIN];
const FIELD = { head: 14506, body: 29700, size: 13491 };       // @HeaderFontStyle, @BodyFontStyle, @FontSize: the ledger's own ids for them
const GOOGLE = 29711, CSS_FAMILY = 29763;                       // @GoogleFontFamily, @CSSFontFamily
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;

// How large each size draws the text: the list this code asks the ledger to hold, in the shape registry.model() takes.
const SIZES = { handle: 'CSSFontSize', name: 'CSS Font Size', cover: 'fab fa-css3-alt',
  bio: 'How large each size of @FontSize draws the text of a page, as a multiple of its usual size: the value of the link that lists the size here (1 leaves the text as it is, 1.15 draws it larger). A number from 0.7 to 1.6.' };
const SCALES = [[13492, '1'], [13493, '1'], [13494, '1.15']];   // @SmallFont, @MediumFont, @LargeFont
// Shervin, 9 December 2026, 4:11 am: Small draws the text as it is, not smaller. Most members hold Small from the earlier
// platform, where it may simply have been what everyone was given, and the 0.9 this code first wrote was its own number.
// On a ledger that already holds the list, the value is changed once, and only while it is still the 0.9 written here
// (registry.revalue): a value he sets on the ledger afterwards stands. [the list, the size, as it read, as it reads]
const REVALUE = [[SIZES.handle, 13492, '0.9', '1']];
const REWORD = [[SIZES.handle, 'How large each size of @FontSize draws the text of a page, as a multiple of its usual size: the value of the link that lists the size here (0.9, 1, 1.15). A number from 0.7 to 1.6.', SIZES.bio]];      // the list's description named the three numbers
// What is written depends on what the ledger holds: a ledger without the sizes is asked for nothing.
async function spec(q) {
  const have = new Set((await q(`SELECT id FROM mench.users WHERE id = ANY($1::bigint[])`, [[FIELD.size, ...SCALES.map(s => s[0])]])).map(r => N(r.id)));
  if (!have.has(FIELD.size)) return null;
  const [fonts] = await q(`SELECT l.user_in AS id FROM mench.links l JOIN mench.links g ON g.user_in = l.user_in AND g.user_out = $2 AND g.type = ANY($3) AND ${LIVE('g')}
    WHERE l.user_out = $1 AND l.type = ANY($3) AND ${LIVE('l')} ORDER BY l.id LIMIT 1`, [FIELD.size, CSS_FAMILY, PLACED]);      // the list that holds both @FontSize and @CSSFontFamily: @PlatformFonts
  return { users: [{ ...SIZES, under: fonts ? [[N(fonts.id), 6]] : [] }], place: SCALES.filter(([id]) => have.has(id)).map(([id, value], i) => [SIZES.handle, id, i + 1, value]) };
}

/* ---------- what the ledger's values are read as ---------- */
const FAMILY = /^[A-Za-z0-9][A-Za-z0-9 ]{0,59}$/, V1 = /^[0-9a-z,]{0,80}$/i, V2 = /^[a-z,]{1,40}@[0-9.,;]{1,160}$/i;
const WEIGHTS = ['400', '500', '700'];                         // what the stylesheet draws with: asked for beside what the ledger names
// The families a Google value names: [{ name, spec, v2 }], or [] when it names none this code can ask for. A value is
// one family or several ("A|B"), each with or without its styles, or a whole address that carries them.
function families(value) {
  let v = String(value || '').trim();
  if (!v || v.length > 600) return [];
  const m = /[?&]family=(.+)$/.exec(v);
  const parts = m ? ('family=' + m[1]).split('&').filter(p => p.startsWith('family=')).map(p => p.slice(7)).flatMap(p => p.includes('@') ? [p] : p.split(/\||%7C/i)) : v.split('|');
  const out = [];
  for (let p of parts) {
    try { p = decodeURIComponent(p); } catch (e) { return []; }
    const i = p.indexOf(':'), name = (i < 0 ? p : p.slice(0, i)).replace(/\+/g, ' ').replace(/\s+/g, ' ').trim(), styles = i < 0 ? '' : p.slice(i + 1).replace(/\s+/g, '');
    if (!FAMILY.test(name)) return [];
    if (styles && !V1.test(styles) && !V2.test(styles)) return [];
    out.push({ name, spec: styles, v2: V2.test(styles) });
  }
  return out.slice(0, 4);
}
// The stylesheet Google Fonts is asked for: one address, or '' when the value names no family.
function googleHref(value) {
  const list = families(value), plus = n => n.replace(/ /g, '+');
  if (!list.length) return '';
  if (list.some(f => f.v2)) return 'https://fonts.googleapis.com/css2?' + list.map(f => 'family=' + plus(f.name) + (f.v2 ? ':' + f.spec : '')).join('&') + '&display=swap';
  // the earlier address takes any weight asked for and answers with the ones the family has, so the weights the
  // stylesheet draws with are asked for too: a heading is bold where its font has a bold, and regular where it has none
  const spec = f => [...new Set([...f.spec.split(',').filter(Boolean), ...WEIGHTS])].join(',');
  return 'https://fonts.googleapis.com/css?family=' + list.map(f => plus(f.name) + ':' + spec(f)).join('|') + '&display=swap';
}
const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji']);
// A CSS font-family as the ledger writes it, made safe to put in a stylesheet: every family quoted, a generic one bare.
// '' when the value is anything but a list of names.
function cssFamily(value) {
  const v = String(value || '').trim().replace(/^font-family\s*:/i, '').replace(/!\s*important/i, '').replace(/;+\s*$/, '').trim();
  if (!v || v.length > 240 || !/^[A-Za-z0-9 ,'"_-]+$/.test(v)) return '';
  const out = [];
  for (const raw of v.split(',')) {
    const s = raw.trim(), quoted = /^(['"])([A-Za-z0-9][A-Za-z0-9 _-]{0,59})\1$/.exec(s), name = quoted ? quoted[2].trim() : s;
    if (!s || (!quoted && !/^[A-Za-z][A-Za-z0-9 _-]{0,59}$/.test(s))) return '';
    out.push(!quoted && GENERIC.has(name.toLowerCase()) ? name.toLowerCase() : '"' + name.replace(/\s+/g, ' ') + '"');
  }
  return out.length && out.length <= 8 ? out.join(', ') : '';
}
// How large a size draws the text: a number from 0.7 to 1.6 ("1.15", or "115%"). Null when the value is anything else.
function scaleOf(value) {
  const m = /^(\d{1,3}(?:\.\d{1,3})?|\.\d{1,3})\s*(%?)$/.exec(String(value ?? '').trim());
  if (!m) return null;
  const n = m[2] ? N(m[1]) / 100 : N(m[1]);
  return n >= 0.7 && n <= 1.6 ? Math.round(n * 1000) / 1000 : null;
}

/* ---------- the stylesheet ---------- */
// The stylesheet as it is sent: every size of text it sets in pixels is multiplied by --fs, which is 1 unless a size
// was chosen. The file itself stays as it is written (font-size: 14px), so nothing in it has to remember the size:
// this is done to whatever it holds, once for each version of the file. A size that follows the window (clamp, min)
// and one set against its surroundings (em, %) are left as they are.
function scaled(css) {
  return String(css)
    .replace(/(font-size:\s*)(\d+(?:\.\d+)?px)(?=\s*(?:!important\s*)?[;}])/g, (all, a, px) => a + 'calc(' + px + ' * var(--fs))')
    .replace(/((?:^|[;{\s])font:\s*(?:[a-z0-9-]+\s+)*?)(\d+(?:\.\d+)?px)(?=[\s/])/g, (all, a, px) => a + 'calc(' + px + ' * var(--fs))');
}

/* ---------- what a page wears ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// The three pieces a page wears, each the member's where there is one and the site's otherwise.
const resolve = (site, member) => ({ head: (member && member.head) || (site && site.head) || null, body: (member && member.body) || (site && site.body) || null, size: (member && member.size) || (site && site.size) || null });
// The rules a design comes to. The same text is written by the page when a choice changes (the page's code, designOwn).
function rules(d) {
  if (!d) return '';
  const root = (d.head ? '--head:' + d.head.css + ';' : '') + (d.body ? '--font:' + d.body.css + ', system-ui, -apple-system, "Segoe UI", sans-serif;' : '') + (d.size && d.size.scale !== 1 ? '--fs:' + d.size.scale + ';' : '');
  return (root ? ':root{' + root + '}' : '')
    // a heading in a font that has one weight is drawn in it, not thickened by the browser
    + (d.head ? 'h1,h2,h3,h4,.text .t{font-synthesis-weight:none}.hero h2,.about h2{font-family:var(--head)}' : '')
    // on a phone, a box someone types in is never under 16px: Safari would zoom the page to it
    + (d.size && d.size.scale < 1 ? '@media (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select{font-size:16px!important}}' : '');
}
// What goes in the head of a page for a design: the fonts' stylesheets and the rules. '' for none.
function head(d) {
  if (!d || !(d.head || d.body || d.size)) return '';
  const link = (id, f) => f && f.href ? '<link rel="stylesheet" id="' + id + '" href="' + esc(f.href) + '">' : '';
  return link('design-head', d.head) + link('design-body', d.body) + '<style id="design">' + rules(d).replace(/</g, '') + '</style>';
}

module.exports = ({ q, pulse = async () => '', log = () => {} }) => {
  let memo = { key: null, data: null };
  // Every font and size the ledger offers: { head: [...], body: [...], size: [...] } in each field's order, and `by`,
  // each option by its id. A font is { id, handle, name, css, href }; a size is { id, handle, name, scale }. An option
  // whose value cannot be used is kept in `left`, with why, and offered to nobody as a design.
  async function catalog() {
    const key = await pulse();
    if (memo.data && memo.key === key) return memo.data;
    const sizes = await born.idOf(q, SIZES.handle).catch(() => 0);
    const rows = await q(`SELECT f.user_in AS field, x.id, x.handle, x.name,
        (SELECT g.value FROM mench.links g WHERE g.user_in = $3 AND g.user_out = x.id AND g.type = ANY($2) AND ${LIVE('g')} ORDER BY g.id DESC LIMIT 1) AS google,
        (SELECT c.value FROM mench.links c WHERE c.user_in = $4 AND c.user_out = x.id AND c.type = ANY($2) AND ${LIVE('c')} ORDER BY c.id DESC LIMIT 1) AS css,
        (SELECT s.value FROM mench.links s WHERE s.user_in = $5 AND s.user_out = x.id AND s.type = ANY($2) AND ${LIVE('s')} ORDER BY s.id DESC LIMIT 1) AS scale,
        (SELECT count(*) FROM mench.links m WHERE m.user_in = x.id AND m.type = ANY($2) AND ${LIVE('m')}) AS chosen
      FROM mench.links f JOIN mench.users x ON x.id = f.user_out WHERE f.user_in = ANY($1::bigint[]) AND f.type = ANY($2) AND ${LIVE('f')}
      ORDER BY f.user_in, ${ledgerOrder.UNDER('f')} LIMIT 600`, [Object.values(FIELD), PLACED, GOOGLE, CSS_FAMILY, N(sizes) || 0]);
    const data = { head: [], body: [], size: [], by: new Map(), left: [] }, kindOf = id => Object.keys(FIELD).find(k => FIELD[k] === N(id));
    for (const r of rows) {
      const kind = kindOf(r.field), id = N(r.id), base = { id, handle: r.handle, name: r.name || r.handle, chosen: N(r.chosen) };
      if (data.by.has(id) || data.left.some(x => x.id === id)) continue;             // offered once, where it first comes
      if (kind === 'size') {
        const scale = scaleOf(r.scale);
        if (scale === null) { data.left.push({ ...base, kind, why: r.scale ? Sx('SayItsSizeIsNotANumberFrom07To166vzs', "its size is not a number from 0.7 to 1.6") : Sx('SayNoSizeUnder3bgh', "no size under @{}", SIZES.handle) }); continue; }
        data.size.push({ ...base, scale }); data.by.set(id, { kind, ...base, scale });
      } else {
        const named = families(r.google), css = cssFamily(r.css) || (named.length ? named.map(f => '"' + f.name + '"').join(', ') : '');
        if (!css) { data.left.push({ ...base, kind, why: r.css || r.google ? Sx('SayItsFamilyIsNotAListOfNames0l4b', "its family is not a list of names") : Sx('SayNoFamilyUnderCSSFontFamilyOrGoogleFontFamily3oex', "no family under @CSSFontFamily or @GoogleFontFamily") }); continue; }
        const font = { ...base, css, href: googleHref(r.google) };
        data[kind].push(font); data.by.set(id, { kind, ...font });
      }
    }
    memo = { key, data };
    return data;
  }
  const own = new Map();                                       // a user's own choices, until the pulse moves
  // What one user chose, as the pieces a page is sent: { head, body, size }, each null where nothing was chosen. A font
  // is { handle, name, css, href }, a size { handle, name, scale }. Where a user sits under two options of one field,
  // the first in the field's order is the one, as on the earlier platform.
  async function pieces(userId) {
    const id = N(userId), none = { head: null, body: null, size: null };
    if (!id) return none;
    const key = await pulse(), kept = own.get(id);
    if (kept && kept.key === key) return kept.data;
    const cat = await catalog();
    if (!cat.by.size) return none;
    const under = new Set((await q(`SELECT l.user_in AS id FROM mench.links l WHERE l.user_out = $1 AND l.user_in = ANY($2::bigint[]) AND l.type = ANY($3) AND ${LIVE('l')}`, [id, [...cat.by.keys()], PLACED])).map(r => N(r.id)));
    const pick = kind => { const o = cat[kind].find(x => under.has(x.id)); return o ? (kind === 'size' ? { handle: o.handle, name: o.name, scale: o.scale } : { handle: o.handle, name: o.name, css: o.css, href: o.href }) : null; };
    const data = { head: pick('head'), body: pick('body'), size: pick('size') };
    if (own.size > 5000) own.clear();
    own.set(id, { key, data });
    return data;
  }
  // What the page is sent to try a choice before it is saved: every option by its id, with what it draws.
  async function offered() {
    const cat = await catalog(), out = {};
    for (const [id, o] of cat.by) out[id] = o.kind === 'size' ? { kind: o.kind, scale: o.scale } : { kind: o.kind, css: o.css, href: o.href };
    return { ok: true, options: out };
  }
  // What the ledger holds, said once when the server starts.
  async function survey() {
    const by = f => (f.chosen ? ', chosen by ' + f.chosen : '');
    const cat = await catalog(), said = f => '@' + f.handle + ' ' + f.css + (f.href ? ' (' + decodeURIComponent(f.href.replace(/^[^?]*\?(?:family=)?/, '').replace(/&display=swap$/, '')) + ')' : ' (not from Google)') + by(f);
    if (!cat.by.size && !cat.left.length) return log('the ledger offers no fonts and no sizes: pages wear the stylesheet\'s own');
    log(cat.head.length + ' header fonts: ' + cat.head.map(said).join('; '));
    log(cat.body.length + ' body fonts: ' + cat.body.map(said).join('; '));
    log(cat.size.length + ' sizes: ' + cat.size.map(s => '@' + s.handle + ' ×' + s.scale + by(s)).join(', '));
    if (cat.left.length) log('not offered as a design: ' + cat.left.map(x => '@' + x.handle + ' (' + x.why + ')').join(', '));
  }
  return { catalog, pieces, offered, survey };
};
Object.assign(module.exports, { FIELD, GOOGLE, CSS_FAMILY, SIZES, SCALES, REVALUE, REWORD, spec, families, googleHref, cssFamily, scaleOf, scaled, resolve, rules, head });
