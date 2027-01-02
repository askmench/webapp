'use strict';
/* How a site shows itself outside its own pages.

     link(site, path, origin) what a link says where it is pasted, in a message or on another network: a title, a line of
                              words and a picture, for the one address it leads to.
     head(link, site, esc)    the lines of a page's head that say it
     manifest(site)           what a phone or a computer needs to keep a site as an app of its own: its name, its icon, the
                              address it opens on, and the apps offered when its icon is held down

   An intent and an entity have a text of their own beside their page (/Hashtag.md, /@Handle.md): the head says where, for a program.

   Every site shows the same intents and entities. The head says which of those addresses is the one of its own, for a search engine: at the
   site it was written on. The page of an app and the front of a site are each their own. A page that shows nothing of anybody names none.

   All of it is read from Mench as a visitor reads it: an intent with a limit, one that is not there and a photo of a
   limited intent are the same to whoever asks here, the site's own name and nothing more. The picture of an intent is its first
   photo; of an entity, its own; of anything else, the site's: what stands behind its home page, or its logo. */
const mench = require('../interactions');
const Sx = require('../say');
const colors = require('./7888518');                          // the colors of the site, as Mench says them
const { bare } = require('../publish');

const isUrl = v => /^https:\/\/\S+$/.test(v || '');
const flat = (v, most) => { const t = String(v || '').replace(/\u200b/g, '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1).trimEnd() + '…' : t; };
// a picture kept at Cloudinary is asked for in the size it is wanted; one kept anywhere else is given as it is
const sized = (url, w, h, as = 'jpg') => url.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?:[a-z]{1,2}_[^/]*\/)*/, '$1c_fill,g_auto,w_' + w + ',h_' + h + ',q_auto,f_' + as + '/');
// a value as an address may hold it: @ / : and , stand in one as they are, and are never written %40 (the page says the same: page/start.js, plainly)
const plainly = v => encodeURIComponent(String(v)).replace(/%(40|2F|3A|2C)/g, decodeURIComponent);
// the words of an intent, without the lines that only reference something, nor the marks of its Markdown
const wordsOf = text => String(text || '').split('\n').map(l => bare(l.trim().replace(/^(?:[-*+•]|\d{1,3}[.)])[ \t]+/, ''))).filter(l => l && !/^[-+!?:;.,|=_~^*]*[@#][A-Za-z0-9_.]+(\s+(\S{1,24}|"[^"]*"))?$/.test(l)).join(' ');

/* q          asks the database
   intent(tag)  an intent as a visitor reads it, as a card ({ title, text, files, author, time, hashtag }), or null
   shut(id)   whether an entity is a photo, a video or a page looked up that a visitor may not see
   appOf(w)   the id of the app a word of an address names, or 0
   pathOf(b)  the address of an app, by the handle it was born with
   home(id)   the site an intent or an entity is at home on, as https://its.host */
module.exports = ({ q, intent, shut = async () => false, appOf = async () => 0, pathOf = async () => '', home = async () => '' }) => {
  const absolute = (url, origin) => isUrl(url) ? url : /^\/[^/]/.test(url || '') ? origin + url : '';
  // a site's own picture: the one behind its home page, else its logo (a drawing is no picture for a link)
  const ofSite = (site, origin) => { const back = absolute(site.background, origin), small = [site.logo, site.cover].map(u => absolute(u, origin)).find(u => u && !/\.svg($|\?)/i.test(u)) || '';
    return back && !/\.(mp4|webm|mov)($|\?)/i.test(back) ? { url: sized(back, 1200, 630), wide: true } : small ? { url: small, wide: false } : null; };

  async function link(site, path, origin) {
    const own = { title: site.name, about: site.tagline || site.name, image: ofSite(site, origin), kind: 'website', at: origin + '/' };
    const parts = String(path || '').split('/').filter(Boolean), last = parts[parts.length - 1] || '', at = origin + '/' + parts.map(plainly).join('/');
    if (!parts.length) return { ...own, one: own.at };
    if (parts.length > 3) return own;
    // the page of an entity; and what stands under it, gone through in Slide over that page (apps/44172.js), which is at home there
    const named = parts.length === 2 && parts[1][0] === '@' && '/' + parts[0].toLowerCase() === (await pathOf('slide')).toLowerCase() ? parts[1] : parts[0];
    if (/^@[A-Za-z0-9_.]{1,120}$/.test(named)) return (await ofEntity('lower(u.handle) = lower($1)', named.slice(1), { ...own, at }, site, origin, true)) || own;
    if (!/^[A-Za-z0-9_]{1,55}$/.test(last)) return own;
    const c = await intent(last);
    if (c) { const photo = (c.files || []).find(f => f.kind === 'photo' && f.url), url = photo ? absolute(photo.url, origin) : '', by = (c.author && (c.author.name || c.author.handle)) || '';
      return { title: flat(c.title, 110) || own.title, about: flat(wordsOf(c.text), 200) || Sx('SayAnIntentByOn4j4a', "{An intent} by {} on {}", by, site.name), image: url ? { url: sized(url, 1200, 630), wide: true } : own.image, kind: 'article', at, one: (await home(c.id) || origin) + '/' + [...parts.slice(0, -1), c.hashtag].map(plainly).join('/'), by, time: c.time, md: '/' + c.hashtag + '.md' }; }
    const app = parts.length === 1 ? await appOf(last) : 0;
    return (app && await ofEntity('u.id = $1', app, { ...own, at }, site, origin)) || own;
  }
  async function ofEntity(where, value, own, site, origin, itself = false) {      // itself: its own page, and not the app it stands for
    const [u] = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio FROM mench.active_entities u WHERE ${where} LIMIT 1`, [value]);
    const url = u ? absolute(u.cover, origin) : '';
    if (!u || ((url || /^https?:\/\//.test(u.bio)) && await shut(Number(u.id)))) return null;
    return { ...own, title: flat(u.name, 110), about: flat(String(u.bio).split('\n').find(l => l.trim()), 200) || Sx('SayOn2isv', "@{} on {}", u.handle, site.name), image: url ? { url, wide: false } : own.image, one: itself ? (await home(Number(u.id)) || origin) + '/@' + u.handle : own.at, md: '/@' + u.handle + '.md' };
  }

  const head = (l, site, esc) => { const m = (k, v) => v ? '<meta property="' + k + '" content="' + esc(v) + '">\n' : '';
    return m('og:site_name', site.name) + m('og:type', l.kind) + m('og:url', l.at) + m('og:image', l.image && l.image.url) + m('article:published_time', l.time && new Date(l.time).toISOString()) + m('article:author', l.by)
      + '<meta name="twitter:card" content="' + (l.image && l.image.wide ? 'summary_large_image' : 'summary') + '">\n' + (l.md ? '<link rel="alternate" type="text/markdown" href="' + esc(l.md) + '">\n' : '') + (l.one ? '<link rel="canonical" href="' + esc(l.one) + '">\n' : ''); };

  // A site as an app of its own. Nothing stands between the app and the site: it is the site, without the browser around it.
  async function manifest(site) {
    const pic = [site.logo, site.cover].find(isUrl) || '', icon = (src, n) => ({ src, sizes: n + 'x' + n, type: 'image/png' }), shortcuts = [];
    const icons = !pic ? [] : sized(pic, 1, 1) === pic ? [{ src: pic, sizes: 'any' }] : [512, 192].map(n => icon(sized(pic, n, n, 'png'), n));
    for (const born of ['tasks', 'Messages']) { const url = await pathOf(born), id = await appOf(url.slice(1)), [u] = id ? await mench.entities(q, { id }, `coalesce(nullif(name, ''), handle) AS name`) : []; if (u) shortcuts.push({ name: u.name, url }); }
    return { id: '/', name: site.name, short_name: flat(site.name, 14), description: site.tagline || undefined, start_url: '/', scope: '/', display: 'standalone', background_color: colors.of('bg'), theme_color: colors.of('bg'), icons, shortcuts };
  }
  return { link, head, manifest, icon: (site, n) => sized(site.logo, n, n, 'png') };
};
Object.assign(module.exports, { wordsOf, sized, flat, plainly });
