// The form that connects a member's own domain to Mench (Shervin, 13 December 2026, 7:45 pm: "a series of post sequences ...
// so that the collection of this new Mench form will enable a new user to set up their own custom domain on Mench ...
// including a section which lets them know what to point to, which is the current render.com details").
//
// A tree of posts, written once as @Shervin. Its first post references @start, so it is a form (Forms, Drive): each post
// a step, what a step asks said by the forms it references, the next step by the #hashtags on lines of their own.
//
//   who it is      the site: the domain, its name, its handle, its tagline (the site's own user)
//   how it looks   logo, tab icon, home background, light or dark ink, a feed or a tree for a home (Website Settings)
//   how to reach   email, phone, social links, analytics, who runs it with them (Website Integrations, Social Profiles)
//   the records    where the DNS is managed, then one of four sets of records, picked by what is connected and where:
//                  a root domain on Cloudflare, a root with ALIAS or ANAME, a root anywhere else, or a subdomain
//   proof          the member's own website check (@VerifyWebsite): a TXT record that says the domain is theirs
//
// A step that fills a field of the domain's dynamic profile references that field on a line of its own, so the ledger says
// which answer goes where (@HomeBackground, @EmailUs ...). Nothing secret is asked: payments and texts are connections,
// made in Connectors. The answers are the form's sheet, read by its author and administrators, who make the site.
//
// Where the records point (Render, read on 13 December 2026: the service `mench`, srv-dc8mn1nlot8c73b8blng): its own
// address mench-kfdr.onrender.com, and Render's address for a root domain's A record, 216.24.57.1, as Render's own guides
// give them (render.com/docs/configure-other-dns, configure-cloudflare-dns). Should either change, the post that says it
// is edited on the ledger; this file only writes it the first time.
'use strict';

const RENDER = { host: 'mench-kfdr.onrender.com', ip: '216.24.57.1' };
const ROOT = 'ConnectYourDomain';
// users known by id: the forms a step references, the list of domains and the ink of a bright home
const IDS = { start: 4235, single: 6684, text: 6683, file: 7637, required: 28239, domains: 14870, blackFont: 30984 };
// users known by the handle they were born with (or, written by hand on the old platform, the one they have)
const BORN = ['HomeBackground', 'WebsiteFavIcon', 'HomePageTheme', 'HomeTree', 'EmailUs', 'CallUs', 'GoogleAnalyticsID', 'SocialProfiles', 'VerifyWebsite', 'NameSearch', 'PMSImporter', 'Workspaces'];

// The steps, in the order a member meets them. Each: [hashtag, title, words, references, next]. `references` are keys of
// IDS or BORN, each written on a line of its own; `next` the hashtags it leads to, in order (a choice offers them all).
// In words, {Key|fallback} is an inline reference to that user, or the fallback words where the ledger has no such user.
const STEPS = [
  [ROOT, '🌐 Connect your own domain to Mench', 'Your website, under your own name and look, running on Mench. A few questions about your site, then the exact DNS records to add. About five minutes.',
    ['start'], ['ConnectDomainOwnIt']],
  ['ConnectDomainOwnIt', '🔑 Do you already own the domain?', '', ['single', 'required'], ['ConnectDomainOwnYes', 'ConnectDomainOwnNo']],
  ['ConnectDomainOwnYes', 'Yes, it is mine', '', [], ['ConnectDomainName']],
  ['ConnectDomainOwnNo', 'Not yet', 'Buy it first at any registrar: Namecheap, Porkbun, Cloudflare and GoDaddy all work. Carry on here meanwhile; the records come at the end.', [], ['ConnectDomainName']],
  ['ConnectDomainName', '✍️ What is the domain?', 'Just the name, with nothing in front: mybrand.com, or shop.mybrand.com for a subdomain.', ['text', 'required', 'domains'], ['ConnectDomainSiteName']],
  ['ConnectDomainSiteName', '🏷️ What is your site called?', 'The name visitors see at the top of every page, written as you want it shown.', ['text', 'required'], ['ConnectDomainHandle']],
  ['ConnectDomainHandle', '🔖 Which handle should your site go by?', 'The name of its profile on Mench: letters and digits, with at least one letter, like MyBrand. See that it is free with {NameSearch|Name Search}.', ['text'], ['ConnectDomainTagline']],
  ['ConnectDomainTagline', '💬 Your tagline', 'One short line under your name that says what your site is about.', ['text'], ['ConnectDomainLogo']],
  ['ConnectDomainLogo', '🖼️ Upload your logo', 'A square picture works best. It is your site\'s picture everywhere and, unless you add one next, its tab icon.', ['file'], ['ConnectDomainFavicon']],
  ['ConnectDomainFavicon', '⭐ A separate tab icon?', 'Optional: a small square picture for the browser tab. Skip it to use your logo.', ['file', 'WebsiteFavIcon'], ['ConnectDomainBackground']],
  ['ConnectDomainBackground', '🌄 Your home page background', 'A wide photo or a short video that fills your home page behind everything else.', ['file', 'HomeBackground'], ['ConnectDomainInk']],
  ['ConnectDomainInk', '🎨 Is your background dark or light?', 'So your name and menu stay easy to read on top of it.', ['single'], ['ConnectDomainInkDark', 'ConnectDomainInkLight']],
  ['ConnectDomainInkDark', 'Dark: write in white', '', [], ['ConnectDomainHome']],
  ['ConnectDomainInkLight', 'Light: write in black', '', ['blackFont'], ['ConnectDomainHome']],
  ['ConnectDomainHome', '🏠 What should your home page open on?', '', ['single', 'HomePageTheme'], ['ConnectDomainHomeFeed', 'ConnectDomainHomeTree']],
  ['ConnectDomainHomeFeed', 'A feed of posts, like a social network', '', [], ['ConnectDomainEmail']],
  ['ConnectDomainHomeTree', 'A tree to walk, one post at a time', 'Visitors start on your first posts and swipe through what they lead to.', ['HomeTree'], ['ConnectDomainEmail']],
  ['ConnectDomainEmail', '✉️ Which email should visitors write to?', 'Shown on your site as the way to email you.', ['text', 'EmailUs'], ['ConnectDomainPhone']],
  ['ConnectDomainPhone', '📞 And a phone number?', 'Optional, with the country code: +1 604 555 0100.', ['text', 'CallUs'], ['ConnectDomainSocial']],
  ['ConnectDomainSocial', '🔗 Your social profiles', 'Optional: each link on a line of its own. Instagram, TikTok, X, YouTube, LinkedIn and the rest.', ['text', 'SocialProfiles'], ['ConnectDomainAnalytics']],
  ['ConnectDomainAnalytics', '📈 Google Analytics?', 'Optional: your measurement ID, the one that starts with G-.', ['text', 'GoogleAnalyticsID'], ['ConnectDomainTeam']],
  ['ConnectDomainTeam', '👥 Who runs the site with you?', 'Optional: the handle of each person on Mench who should manage it too, one on each line.', ['text'], ['ConnectDomainPayments']],
  ['ConnectDomainPayments', '💳 Payments and texts are connections', 'Never type a key or a password into a form. Once your site is live, connect PayPal or Twilio in {PMSImporter|Connectors} and assign it to your site\'s project in {Workspaces|Projects}.', [], ['ConnectDomainDNS']],
  ['ConnectDomainDNS', '🧭 Now point your domain at Mench', 'Mench runs on Render. Your DNS provider, usually where you bought the domain, sends visitors there with one or two records. Where is your DNS managed?', ['text'], ['ConnectDomainPoint']],
  ['ConnectDomainPoint', '📍 What are you connecting?', 'Pick yours and the next step shows the exact records.', ['single', 'required'], ['ConnectDomainRootCloudflare', 'ConnectDomainRootAlias', 'ConnectDomainRootA', 'ConnectDomainSub']],
  ['ConnectDomainRootCloudflare', 'A root domain, like mybrand.com, on Cloudflare',
    'Add these two records in Cloudflare, each with Proxy status set to DNS only, the grey cloud:\n\nCNAME, name: the root (Cloudflare shows the at sign), target: ' + RENDER.host + '\nCNAME, name: www, target: ' + RENDER.host
    + '\n\nSet SSL/TLS to Full and delete any AAAA record on the root or on www. Once Render shows your certificate as issued, you may turn the proxy back on.', [], ['ConnectDomainProve']],
  ['ConnectDomainRootAlias', 'A root domain, with a provider that offers ALIAS or ANAME records',
    'Add these two records:\n\nALIAS (or ANAME), name: the root, target: ' + RENDER.host + '\nCNAME, name: www, target: ' + RENDER.host
    + '\n\nDelete any other A or AAAA record on the root and on www.', [], ['ConnectDomainProve']],
  ['ConnectDomainRootA', 'A root domain, with any other provider',
    'Add these two records:\n\nA, name: the root, value: ' + RENDER.ip + '\nCNAME, name: www, value: ' + RENDER.host
    + '\n\nDelete any other A or AAAA record on the root and on www, and turn off any domain forwarding or parking page.', [], ['ConnectDomainProve']],
  ['ConnectDomainSub', 'A subdomain, like shop.mybrand.com',
    'Add one record:\n\nCNAME, name: the part in front of your domain (shop), target: ' + RENDER.host
    + '\n\nDelete any AAAA record on that name. On Cloudflare, set its Proxy status to DNS only.', [], ['ConnectDomainProve']],
  ['ConnectDomainProve', '✅ Prove the domain is yours', 'On your own profile, open {VerifyWebsite|Verify my website} and enter the domain. It gives you one TXT record: add it where you added the others, then press Check. Mench marks the domain as yours once it finds it.',
    ['VerifyWebsite'], ['ConnectDomainLive']],
  ['ConnectDomainLive', '🚀 That is everything',
    'A Mench administrator reads your answers, adds your domain to Mench\'s server on Render and makes your site from them, with you as its administrator. Render issues its HTTPS certificate by itself once it sees your records: usually within minutes, sometimes a few hours while DNS spreads. Your site then opens at your domain, in your name, logo and background, and is one of your projects. Fonts and text size are yours to choose in the site\'s Website Settings, with a live preview.',
    [], []]];

// The posts to write, each after every post it leads to (a #hashtag nobody holds yet would otherwise be made a post of its
// own): { hashtag, text }. `h` gives a user's handle today by its key, or '' where the ledger has no such user.
function posts(h = k => k) {
  const by = new Map(STEPS.map(s => [s[0], s])), out = [], seen = new Set();
  const inline = words => words.replace(/\{([A-Za-z]+)\|([^}]+)\}/g, (all, key, fallback) => h(key) ? '@' + h(key) : fallback);
  const visit = tag => {
    if (seen.has(tag)) return;
    seen.add(tag);
    const [, title, words, refs, next] = by.get(tag);
    for (const n of next) visit(n);
    const marks = refs.map(h).filter(Boolean).map(x => '@' + x);
    out.push({ hashtag: tag, text: [title, ...(words ? [inline(words)] : []), ...(marks.length || next.length ? [''] : []), ...marks, ...next.map(n => '#' + n)].join('\n') });
  };
  visit(ROOT);
  return out;
}

module.exports = ({ pool, q, pub, born, log = () => {} }) => {
  const N = Number;
  // Written once: a hashtag of the form the ledger ever held is not written again, so a step that was edited stays as it
  // was edited and one that was removed stays removed. Nothing is written once its first post was ever written.
  async function write(site) {
    const ever = async tags => new Set((await q(`SELECT DISTINCT lower(substr(split_part(c.value, E'\\n', 1), 2)) AS tag FROM mench.chains c
      WHERE c.type = $2 AND c.post_in IS NOT NULL AND c.user_in IS NULL AND c.user_out IS NULL AND c.post_out IS NULL AND c.value IS NOT NULL AND lower(substr(split_part(c.value, E'\\n', 1), 2)) = ANY($1)`, [tags.map(t => t.toLowerCase()), pub.POST])).map(r => r.tag));
    if ((await ever([ROOT])).size) return 0;
    const [by] = await q(`SELECT id, handle FROM mench.users u WHERE ${born.BORN('u')} = 'shervin' OR lower(u.handle) = 'shervin' ORDER BY (${born.BORN('u')} = 'shervin') DESC, u.id LIMIT 1`);
    if (!by) return 0;
    const me = { id: N(by.id), handle: by.handle, admin: true };
    // every user a step names, under the handle it has today
    const ids = { ...IDS }, found = await born.idsOf(q, BORN), unborn = BORN.filter(k => !found[k.toLowerCase()]);
    for (const k of BORN) if (found[k.toLowerCase()]) ids[k] = found[k.toLowerCase()];
    if (unborn.length) for (const r of await q(`SELECT lower(handle) AS h, min(id) AS id FROM mench.users WHERE lower(handle) = ANY($1) GROUP BY 1`, [unborn.map(k => k.toLowerCase())])) { const k = unborn.find(x => x.toLowerCase() === r.h); if (k) ids[k] = N(r.id); }
    const today = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(ids)])).map(r => [N(r.id), r.handle]));
    const h = k => today.get(N(ids[k])) || '';
    const lack = Object.keys(IDS).filter(k => !h(k));
    if (lack.length) { log('the forms of a step are not on the ledger (' + lack.join(', ') + '): nothing written'); return 0; }
    const away = BORN.filter(k => !h(k));
    if (away.length) log('not on the ledger, so not referenced: @' + away.join(', @'));
    // a hashtag of the form that someone else holds today would put their post in the tree: then nothing is written
    const want = posts(h), now = new Map((await q(`SELECT lower(hashtag) AS tag, creator FROM mench.posts WHERE lower(hashtag) = ANY($1)`, [want.map(p => p.hashtag.toLowerCase())])).map(r => [r.tag, N(r.creator)]));
    const theirs = want.filter(p => now.has(p.hashtag.toLowerCase()) && now.get(p.hashtag.toLowerCase()) !== me.id);
    if (theirs.length) { log('#' + theirs.map(p => p.hashtag).join(', #') + ' belong to someone else: nothing written'); return 0; }
    for (const p of want) if (await pub.appNamed(q, p.hashtag)) { log('#' + p.hashtag + ' is the address of an app: nothing written'); return 0; }
    let made = 0;
    for (const p of want) {
      if (now.has(p.hashtag.toLowerCase())) continue;            // written by an earlier start that stopped half way
      await pub.publish(pool, q, { site, me, text: p.text, hashtag: p.hashtag, language: 'en' }); made++;
    }
    return { root: ROOT, posts: made };
  }
  return { write };
};
Object.assign(module.exports, { RENDER, ROOT, IDS, BORN, STEPS, posts });
