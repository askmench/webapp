'use strict';
/* How a site shows itself outside its own pages (Shervin, 22 December 2026, 1:22 pm: "Show a picture when a Mench link is
   shared", "Let people install Mench on a phone").

     link(site, path, origin) what a link says where it is pasted, in a message or on another network: a title, a line of
                              words and a picture, for the one address it leads to. Until then every link said the site's
                              name and tagline, whatever it led to, and showed no picture.
     head(link, site, esc)    the lines of a page's head that say it
     manifest(site)           what a phone or a computer needs to keep a site as an app of its own: its name, its icon, the
                              address it opens on, and the apps offered when its icon is held down

   All of it is read from the ledger as a visitor reads it: a note with a limit, one that is not there and a photo of a
   limited note are the same to whoever asks here, the site's own name and nothing more. The picture of a note is its first
   photo; of a source, its own; of anything else, the site's: what stands behind its home page, or its logo. */
const Sx = require('./say');

const isUrl = v => /^https:\/\/\S+$/.test(v || '');
const flat = (v, most) => { const t = String(v || '').replace(/\u200b/g, '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1).trimEnd() + '…' : t; };
// a picture kept at Cloudinary is asked for in the size it is wanted; one kept anywhere else is given as it is
const sized = (url, w, h, as = 'jpg') => url.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?:[a-z]{1,2}_[^/]*\/)*/, '$1c_fill,g_auto,w_' + w + ',h_' + h + ',q_auto,f_' + as + '/');
// the words of a note, without the lines that only reference something
const wordsOf = text => String(text || '').split('\n').map(l => l.trim()).filter(l => l && !/^[-+!?:;.,|=_~^*]*[@#][A-Za-z0-9_.]+(\s+\S{1,24})?$/.test(l)).join(' ');

/* q          asks the database
   note(tag)  a note as a visitor reads it, as a card ({ title, text, files, author, time, hashtag }), or null
   shut(id)   whether a source is a photo or a video a visitor may not see
   appOf(w)   the id of the app a word of an address names, or 0
   pathOf(b)  the address of an app, by the handle it was born with */
module.exports = ({ q, note, shut = async () => false, appOf = async () => 0, pathOf = async () => '' }) => {
  const absolute = (url, origin) => isUrl(url) ? url : /^\/[^/]/.test(url || '') ? origin + url : '';
  // a site's own picture: the one behind its home page, else its logo (a drawing is no picture for a link)
  const ofSite = (site, origin) => { const back = absolute(site.background, origin), small = [site.cover, site.logo].map(u => absolute(u, origin)).find(u => u && !/\.svg($|\?)/i.test(u)) || '';
    return back && !/\.(mp4|webm|mov)($|\?)/i.test(back) ? { url: sized(back, 1200, 630), wide: true } : small ? { url: small, wide: false } : null; };

  async function link(site, path, origin) {
    const own = { title: site.name, about: site.tagline || site.name, image: ofSite(site, origin), kind: 'website', at: origin + '/' };
    const parts = String(path || '').split('/').filter(Boolean), last = parts[parts.length - 1] || '', at = origin + '/' + parts.map(encodeURIComponent).join('/').replace(/%40/g, '@');
    if (!parts.length || parts.length > 3) return own;
    if (/^@[A-Za-z0-9_.]{1,120}$/.test(parts[0])) return (await ofSource('lower(u.handle) = lower($1)', parts[0].slice(1), { ...own, at }, site, origin)) || own;
    if (!/^[A-Za-z0-9_]{1,55}$/.test(last)) return own;
    const c = await note(last);
    if (c) { const photo = (c.files || []).find(f => f.kind === 'photo' && f.url), url = photo ? absolute(photo.url, origin) : '', by = (c.author && (c.author.name || c.author.handle)) || '';
      return { title: flat(c.title, 110) || own.title, about: flat(wordsOf(c.text), 200) || Sx('SayANoteByOn0nuo', "A note by {} on {}", by, site.name), image: url ? { url: sized(url, 1200, 630), wide: true } : own.image, kind: 'article', at, by, time: c.time, note: c.hashtag }; }
    const app = parts.length === 1 ? await appOf(last) : 0;
    return (app && await ofSource('u.id = $1', app, { ...own, at }, site, origin)) || own;
  }
  async function ofSource(where, value, own, site, origin) {
    const [u] = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio FROM mench.users u WHERE ${where} LIMIT 1`, [value]);
    const url = u ? absolute(u.cover, origin) : '';
    if (!u || (url && await shut(Number(u.id)))) return null;
    return { ...own, title: flat(u.name, 110), about: flat(String(u.bio).split('\n').find(l => l.trim()), 200) || Sx('SayOn2isv', "@{} on {}", u.handle, site.name), image: url ? { url, wide: false } : own.image };
  }

  const head = (l, site, esc) => { const m = (k, v) => v ? '<meta property="' + k + '" content="' + esc(v) + '">\n' : '';
    return m('og:site_name', site.name) + m('og:type', l.kind) + m('og:url', l.at) + m('og:image', l.image && l.image.url) + m('article:published_time', l.time && new Date(l.time).toISOString()) + m('article:author', l.by)
      + '<meta name="twitter:card" content="' + (l.image && l.image.wide ? 'summary_large_image' : 'summary') + '">\n' + (l.note ? '<link rel="alternate" type="text/markdown" href="/' + esc(l.note) + '.md">\n' : ''); };

  // A site as an app of its own. Nothing stands between the app and the site: it is the site, without the browser around it.
  async function manifest(site) {
    const pic = [site.cover, site.logo].find(isUrl) || '', icon = (src, n, purpose) => ({ src, sizes: n + 'x' + n, type: 'image/png', ...(purpose ? { purpose } : {}) }), shortcuts = [];
    const icons = site.logo === '/logo.svg' ? [icon('/icon-512.png', 512), icon('/apple-touch-icon.png', 180), icon('/icon-mask-512.png', 512, 'maskable')] : !pic ? [] : sized(pic, 1, 1) === pic ? [{ src: pic, sizes: 'any' }] : [512, 192].map(n => icon(sized(pic, n, n, 'png'), n));
    for (const born of ['tasks', 'Messages', 'Notifications']) { const url = await pathOf(born), id = await appOf(url.slice(1)), [u] = id ? await q(`SELECT coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [id]) : []; if (u) shortcuts.push({ name: u.name, url }); }
    return { id: '/', name: site.name, short_name: flat(site.name, 14), description: site.tagline || undefined, start_url: '/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff', icons, shortcuts };
  }
  return { link, head, manifest, icon: (site, n) => sized(site.logo, n, n, 'png') };
};
Object.assign(module.exports, { wordsOf, sized, flat });
