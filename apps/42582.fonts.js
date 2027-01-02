// Fonts: the header font, the body font and the size of the text, as Mench says.
//
// A member chooses the three in their dynamic profile (@DiscoveryDesign), a site in its own (@WebsiteSettings). Each is
// a field that offers the entities placed under it, and a choice is the member (or the site) being placed under the
// option, as with every choice of a dynamic profile (apps/42145.js). What an option draws is on Mench too, where the
// earlier platform kept it:
//
//   @HeaderFontStyle, @BodyFontStyle   the fonts offered for headings and for everything else, in order
//   @GoogleFontFamily                  the value of the link that lists a font here is what Google Fonts is asked for:
//                                      "DM+Serif+Display", "Montserrat:400,700", "Inter:wght@400;700"
//   @CSSFontFamily                     the value of the link that lists a font here is its CSS font-family:
//                                      "'DM Serif Display', serif"
//   @FontSize                          the sizes offered
//   @CSSFontSize                       the value of the link that lists a size here is how large it draws the text of
//                                      the page, as a multiple of its usual size: "1.15". 
//
// Whose choice a page wears: the signed-in member's, on every site; where the member chose none, the site's own; where
// neither did, the stylesheet's. Each of the three is decided by itself. Nothing here names a font or a size: another
// font is an entity placed under one of the two fields and listed under the two families, with no change to this code.
//
// Everything read from Mench is checked before it reaches a page: a family is letters, digits and spaces, a size
// is a number between 0.7 and 1.6, and a value that is anything else is not used.
'use strict';
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const born = require('../born');
const { made } = require('../memory');
const N = Number;
const { INCLUDE, PIN_ENTITY: PIN, GOOGLE_FONT: GOOGLE, CSS_FONT: CSS_FAMILY, HEAD_FONT, BODY_FONT, FONT_SIZE } = require('../ids');
const PLACED = [INCLUDE, PIN];
const FIELD = { head: HEAD_FONT, body: BODY_FONT, size: FONT_SIZE };       // @HeaderFontStyle, @BodyFontStyle, @FontSize: Mench's own ids for them
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;


/* ---------- what Mench's values are read as ---------- */
const FAMILY = /^[A-Za-z0-9][A-Za-z0-9 ]{0,59}$/, V1 = /^[0-9a-z,]{0,80}$/i, V2 = /^[a-z,]{1,40}@[0-9.,;]{1,160}$/i;
const WEIGHTS = ['400', '500', '700'];                         // what the stylesheet draws with: asked for beside what Mench names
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
// The stylesheet of the families a value names, at this site's own address, which asks Google Fonts for it (42582.fontfiles.js): one address, or '' when the value names no family.
function fontHref(value) {
  const list = families(value), plus = n => n.replace(/ /g, '+');
  if (!list.length) return '';
  if (list.some(f => f.v2)) return '/fonts/css2?' + list.map(f => 'family=' + plus(f.name) + (f.v2 ? ':' + f.spec : '')).join('&') + '&display=swap';
  // the earlier address takes any weight asked for and answers with the ones the family has, so the weights the
  // stylesheet draws with are asked for too: a heading is bold where its font has a bold, and regular where it has none
  const spec = f => [...new Set([...f.spec.split(',').filter(Boolean), ...WEIGHTS])].join(',');
  return '/fonts/css?family=' + list.map(f => plus(f.name) + ':' + spec(f)).join('|') + '&display=swap';
}
const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji']);
// A CSS font-family as Mench writes it, made safe to put in a stylesheet: every family quoted, a generic one bare.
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
// The stylesheet as it is sent: every size of text is multiplied by --fs, which is 1 unless a size was chosen. Each has a name
// (font-size: var(--t-medium)), which the head of the sheet gives its pixels, and that is where it is multiplied; one that is
// written in pixels somewhere is multiplied there. A size that follows the window (clamp, min) and one set against its
// surroundings (em, %) are left as they are.
function scaled(css) {
  return String(css)
    .replace(/(--t-[a-z]+:\s*)(\d+(?:\.\d+)?px)(?=\s*;)/g, (all, a, px) => a + 'calc(' + px + ' * var(--fs))')
    .replace(/(font-size:\s*)(\d+(?:\.\d+)?px)(?=\s*(?:!important\s*)?[;}])/g, (all, a, px) => a + 'calc(' + px + ' * var(--fs))')
    .replace(/((?:^|[;{\s])font:\s*(?:[a-z0-9-]+\s+)*?)(\d+(?:\.\d+)?px)(?=[\s/])/g, (all, a, px) => a + 'calc(' + px + ' * var(--fs))');
}

/* ---------- what a page wears ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// The three pieces a page wears, each the member's where there is one and the site's otherwise.
const resolve = (site, member) => ({ head: (member && member.head) || (site && site.head) || null, body: (member && member.body) || (site && site.body) || null, size: (member && member.size) || (site && site.size) || null, ...(site && site.colors ? { colors: site.colors } : {}) });
// The rules a design comes to. The same text is written by the page when a choice changes (the page's code, designOwn).
function rules(d) {
  if (!d) return '';
  const root = (d.head ? '--head:' + d.head.css + ';' : '') + (d.body ? '--font:' + d.body.css + ', system-ui, -apple-system, "Segoe UI", sans-serif;' : '') + (d.size && d.size.scale !== 1 ? '--fs:' + d.size.scale + ';' : '');
  return (d.colors || '') + (root ? ':root{' + root + '}' : '')      // (the colors a site wears of its own: apps/7888518.js)
    // a heading in a font that has one weight is drawn in it, not thickened by the browser
    + (d.head ? 'h1,h2,h3,h4,.text .t{font-synthesis-weight:none}.hero h2{font-family:var(--head)}' : '')
    // on a phone, a box someone types in is never under 16px: Safari would zoom the page to it
    + (d.size && d.size.scale < 1 ? '@media (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select{font-size:16px!important}}' : '');
}
// What goes in the head of a page for a design: the fonts' stylesheets and the rules. '' for none.
function head(d) {
  if (!d || !(d.head || d.body || d.size || d.colors)) return '';
  const link = (id, f) => f && f.href ? '<link rel="stylesheet" id="' + id + '" href="' + esc(f.href) + '">' : '';
  return link('design-head', d.head) + link('design-body', d.body) + '<style id="design">' + rules(d).replace(/</g, '') + '</style>';
}

module.exports = ({ q }) => {
  // Every font and size Mench offers: { head: [...], body: [...], size: [...] } in each field's order, and `by`,
  // each option by its id. A font is { id, handle, name, css, href }; a size is { id, handle, name, scale }. An option
  // whose value cannot be used is kept in `left`, with why, and offered to nobody as a design.
  const catalog = () => made('the fonts and sizes', async () => {
    const sizes = await born.idOf(q, 'CSSFontSize').catch(() => 0);
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: Object.values(FIELD), entity_type: PLACED, alone: true, given: { google: GOOGLE, placed: PLACED, css_family: CSS_FAMILY, x: N(sizes) || 0 } }, `l.entity_in AS field, u.id, u.handle, u.name, (SELECT g.value FROM mench.active_links g WHERE g.entity_in = :google AND g.entity_out = u.id AND g.entity_type = ANY(:placed) AND ${LIVE('g')} ORDER BY g.id DESC LIMIT 1) AS google, (SELECT c.value FROM mench.active_links c WHERE c.entity_in = :css_family AND c.entity_out = u.id AND c.entity_type = ANY(:placed) AND ${LIVE('c')} ORDER BY c.id DESC LIMIT 1) AS css, (SELECT s.value FROM mench.active_links s WHERE s.entity_in = :x AND s.entity_out = u.id AND s.entity_type = ANY(:placed) AND ${LIVE('s')} ORDER BY s.id DESC LIMIT 1) AS scale, (SELECT count(*) FROM mench.active_links m WHERE m.entity_in = u.id AND m.entity_type = ANY(:placed) AND ${LIVE('m')}) AS chosen`, `l.entity_in, ${listOrder.UNDER('l')}`, 600);
    const data = { head: [], body: [], size: [], by: new Map(), left: [] }, kindOf = id => Object.keys(FIELD).find(k => FIELD[k] === N(id));
    for (const r of rows) {
      const kind = kindOf(r.field), id = N(r.id), base = { id, handle: r.handle, name: r.name || r.handle, chosen: N(r.chosen) };
      if (data.by.has(id) || data.left.some(x => x.id === id)) continue;             // offered once, where it first comes
      if (kind === 'size') {
        const scale = scaleOf(r.scale);
        if (scale === null) { data.left.push({ ...base, kind, why: r.scale ? Sx('SayItsSizeIsNotANumberFrom07To166vzs', "its size is not a number from 0.7 to 1.6") : Sx('SayNoSizeUnder3bgh', "no size under @{}", 'CSSFontSize') }); continue; }
        data.size.push({ ...base, scale }); data.by.set(id, { kind, ...base, scale });
      } else {
        const named = families(r.google), css = cssFamily(r.css) || (named.length ? named.map(f => '"' + f.name + '"').join(', ') : '');
        if (!css) { data.left.push({ ...base, kind, why: r.css || r.google ? Sx('SayItsFamilyIsNotAListOfNames0l4b', "its family is not a list of names") : Sx('SayNoFamilyUnderCSSFontFamilyOrGoogleFontFamily3oex', "no family under {@CSSFontFamily} or {@GoogleFontFamily}") }); continue; }
        const font = { ...base, css, href: fontHref(r.google) };
        data[kind].push(font); data.by.set(id, { kind, ...font });
      }
    }
    return data;
  });
  // What one entity chose, as the pieces a page is sent: { head, body, size }, each null where nothing was chosen. A font
  // is { handle, name, css, href }, a size { handle, name, scale }. Where an entity sits under two options of one field,
  // the first in the field's order is the one, as on the earlier platform.
  const pieces = entityId => made('the look of ' + (N(entityId) || 0), async () => {
    const id = N(entityId), none = { head: null, body: null, size: null };
    if (!id) return none;
    const cat = await catalog();
    if (!cat.by.size) return none;
    const under = new Set((await mench.links(q, { entity_out: id, entity_in: [...cat.by.keys()], entity_type: PLACED, alone: true }, 'l.entity_in AS id')).map(r => N(r.id)));
    const pick = kind => { const o = cat[kind].find(x => under.has(x.id)); return o ? (kind === 'size' ? { handle: o.handle, name: o.name, scale: o.scale } : { handle: o.handle, name: o.name, css: o.css, href: o.href }) : null; };
    return { head: pick('head'), body: pick('body'), size: pick('size') };
  });
  // What the page is sent to try a choice before it is saved: every option by its id, with what it draws.
  async function offered() {
    const cat = await catalog(), out = {};
    for (const [id, o] of cat.by) out[id] = o.kind === 'size' ? { kind: o.kind, scale: o.scale } : { kind: o.kind, css: o.css, href: o.href };
    return { ok: true, options: out };
  }
  return { catalog, pieces, offered };
};
Object.assign(module.exports, { FIELD, GOOGLE, CSS_FAMILY, families, fontHref, cssFamily, scaleOf, scaled, resolve, rules, head });
