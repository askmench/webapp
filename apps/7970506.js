// @ts-check
// App 7970506 on mench.com, Genie Home: the home page of a site that shows what Genie does, read from one tree of intents.
// What it does, for whoever uses it: https://mench.com/OpenASiteOnWhatGenieDoes . What Mench is, in full: https://mench.com/about
'use strict';
/* The page is the intent born #GenieFinishesTheJob, the pitch in one line, and everything it leads to, in the order it leads there. Nothing the page tells is typed
   in the code: change an intent and the page says it anew.

   How a branch of it is drawn is said by an entity its intent references on a line of its own, one of those under @GenieHomeParts (PARTS). Its name is what the
   bar at the top calls that part of the page. A branch that references none is drawn as words.
   A line that opens with an entity, "@Messages Yes, for $184.", is one step done in that app. Five entities mean more than an app does (MARKS): @GenieHomeSigned opens
   the line of the person who checked, @GenieHomeHears lists further words by which a question typed on the page is found, @GenieHomeSmallWords the words of a question
   that say nothing of what is asked, @GenieHomeDemo says what stands on the button that leads to the demo (apps/7970506.demo.js), and @GenieHomeTry says what there is to try:
   every line under it is what it is tried with (apps/7970506.page.tries.js), in its order. */
const mench = require('../interactions');
const born = require('../born'), { INCLUDE } = require('../ids');
const ROOT = 'GenieFinishesTheJob', N = Number, low = (/** @type {any} */ s) => String(s || '').toLowerCase();
/** @type {Record<string, string>} */ const PARTS = { requests: 'GenieHomeRequests', checked: 'GenieHomeChecked', menu: 'GenieHomeMenu', rules: 'GenieHomeRules', connects: 'GenieHomeConnections', price: 'GenieHomePrice',
  who: 'GenieHomeFor', start: 'GenieHomeStart', asks: 'GenieHomeQuestions', tree: 'GenieHomeTree', signup: 'GenieHomeSignUp' };
/** @type {Record<string, string>} */ const MARKS = { signed: 'GenieHomeSigned', hears: 'GenieHomeHears', small: 'GenieHomeSmallWords', tries: 'GenieHomeTry', demo: 'GenieHomeDemo' };
const MANAGER = 'TypicalPropertyManagerFee';      // what a manager takes, which the packages of Genie are shown beside
const HOSTS = 'GeniePMS';                         // the app a company with no PMS of its own says its homes in: one that has no code (apps/7938657.js), so it is there where Mench says its page
const LINE = /^[ \t]*@([A-Za-z0-9_.]+)(?:[ \t]+(\S.*))?$/, LEADS = /^\s*(?:#[A-Za-z0-9_]+\s*)*$/;      // (LEADS: a line that only says which intents come under this one, or nothing)

/** The tree as the page draws it, from the document of it: each intent with its lines, [the entity a line opens with or '', its words], and what its branch is drawn as
 *  @param {any} doc what documents.read gives (apps/44348.js) @param {Map<string, string>} now what the parts and the marks are called today: the handle, in lower case, to its key above */
function drawn(doc, now) {
  const intents = doc.intents.filter((/** @type {any} */ p) => !p.closed).map((/** @type {any} */ p) => {
    /** @type {any} */ const out = { tag: p.hashtag, up: p.parent || undefined, title: p.title || '#' + p.hashtag, lines: [] };
    for (const line of String(p.text || '').split('\n')) {
      if (LEADS.test(line)) continue;
      const m = LINE.exec(line), at = m && doc.entities[low(m[1])] ? low(m[1]) : '', key = at && now.get(at);
      const says = at ? String((m && m[2]) || '').trim() : line.trim();
      if (key && PARTS[key]) out.part = key; else if (key === 'hears' || key === 'small') out[key] = low(says); else if (key === 'demo') out.demo = says; else if (key === 'tries') out.tries = { says, lines: [] }; else (out.tries || out).lines.push([key === 'signed' ? '!' : at, says]);
    }
    return out;
  });
  const used = new Set(intents.flatMap((/** @type {any} */ p) => [...p.lines, ...(p.tries ? p.tries.lines : [])].map((/** @type {any[]} */ l) => l[0]))), entities = Object.fromEntries(Object.entries(doc.entities).filter(([k]) => used.has(k)));
  return { root: doc.root, intents, entities, names: Object.fromEntries([...now].filter(([h]) => doc.entities[h]).map(([h, key]) => [key, { name: doc.entities[h].name, cover: doc.entities[h].cover }])) };
}

/**
 * q        asks the database
 * read     a document as a visitor reads it (apps/44348.js): it is kept, and made again once Mench has moved
 * shelf    the services a connection can be made to today, each with its group, the groups in their order, and whether whoever signs up may connect one (apps/3900164.js)
 * models   the AI models (apps/3467947.js)
 * percent  a rate as Mench writes it, "15%", as a number (apps/5733853.billing.js)
 * packages the packages of Genie as Billing reads them today: what each takes, how many listings it begins at, and whether it is for a PMS of one's own (apps/5733853.js)
 * said     whether Mench says the page of an app that has no code, by the key its page has (apps/7938657.js)
 * @param {{ q: Mench.Query, read: (site: any, tag: string, me: any) => Promise<any>, shelf: () => Promise<{ open?: boolean, groups: any[], list: any[] }>, models: () => Promise<any[]>, percent: (v: any) => number | null, packages?: () => Promise<any[]>, said?: (key: string) => boolean, esc?: (s: any) => string }} at
 */
module.exports = ({ q, read, shelf, models, percent, packages = async () => [], said = () => false, esc = s => String(s) }) => {
  /** @type {{ of: any, said: any }} */ let kept = { of: null, said: null };
  /** the tree, as anybody reads it, or null where there is none @param {any} site */
  async function tree(site) {
    const id = (await born.intentsOf(q, [ROOT])).get(low(ROOT)), [top] = id ? await mench.intents(q, { id }, 'hashtag') : [], doc = top ? await read(site, top.hashtag, null) : null;
    if (!doc || kept.of === doc) return doc ? kept.said : null;
    const all = { ...PARTS, ...MARKS }, ids = await born.idsOf(q, Object.values(all)), rows = await mench.entities(q, { id: Object.values(ids).map(N).filter(Boolean) }, 'id, handle');
    const now = new Map(rows.map(r => [low(r.handle), Object.keys(all).find(k => N(ids[low(all[k])]) === N(r.id)) || '']));
    kept = { of: doc, said: drawn(doc, now) }; return kept.said;
  }
  // what a manager takes of what guests pay (the newest value of a link that places it), and what Genie does: a package for each kind of company, with its rate and where it begins
  async function rates() {
    const id = N((await born.idsOf(q, [MANAGER]))[low(MANAGER)]) || 0, [[fee], packs] = await Promise.all([id ? mench.links(q, { entity_out: id, entity_type: INCLUDE, alone: true, if: `coalesce(value, '') <> ''` }, 'value', 'id + 0 DESC', 1) : [], packages().catch(() => [])]);
    return { manager: percent((fee || {}).value), packages: packs.map((/** @type {any} */ k) => ({ name: k.name, rate: k.rate, from: k.from, pms: k.pms || undefined })) };
  }
  // what can be connected: every service Mench speaks to and every AI model, in the groups the tree names first and then the others
  async function connects(/** @type {string[]} */ first) {
    const [{ groups, list, open }, ai] = await Promise.all([shelf(), models()]), of = groups.find(g => g.models), place = (/** @type {string} */ h) => { const i = first.indexOf(low(h)); return i < 0 ? first.length + groups.findIndex(g => g.handle === h) : i; };
    const all = [...list.filter(p => !of || p.group !== of.handle), ...ai.filter(m => m.works !== false).map(m => ({ ...m, group: of ? of.handle : '' }))].map((p, i) => ({ p, i })).sort((a, b) => place(a.p.group) - place(b.p.group) || a.i - b.i).map(x => x.p);
    return { open: open || undefined, groups: groups.filter(g => all.some(p => p.group === g.handle)).sort((a, b) => place(a.handle) - place(b.handle)).map(g => [g.handle, g.name]), list: all.map(p => ({ handle: p.handle, name: p.name, cover: p.cover || '', group: p.group, about: p.about || '' })) };
  }
  /** GET /api/geniehome @param {any} site */
  async function page(site) {
    const t = await tree(site); if (!t) return { ok: true, intents: [] };
    const plug = t.intents.find((/** @type {any} */ p) => p.part === 'connects'), [paid, plugs] = await Promise.all([rates(), plug ? connects(plug.lines.filter((/** @type {any[]} */ l) => l[0] && !l[1]).map((/** @type {any[]} */ l) => l[0])) : null]);
    return { ok: true, ...t, rates: paid, connects: plugs, hosts: said(low(HOSTS)) ? low(HOSTS) : undefined };      // (hosts: the page a company with no PMS of its own goes on to, which the card it signs up on offers)
  }
  /** the pitch, for a link to the site that is pasted somewhere: { title, about }, or null @param {any} site */
  const pitch = async site => { const t = await tree(site), top = t && t.intents[0]; return top ? { title: top.title, about: top.lines.map((/** @type {any[]} */ l) => l[1]).join(' ') } : null; };
  // The same as plain HTML, sent with the page: what a program that runs no page reads, and what stands there until the page is drawn
  /** @param {string} html @param {any} site */
  async function filled(html, site) {
    const t = await tree(site); if (!t) return html;
    const kids = (/** @type {string | undefined} */ up) => t.intents.filter((/** @type {any} */ p) => p.up === up), words = (/** @type {any} */ p) => p.lines.map((/** @type {any[]} */ [at, text]) => text ? '<p>' + (at && at !== '!' ? '<b>' + esc(t.entities[at].name) + '</b> ' : '') + esc(text) + '</p>' : '').join('');
    const under = (/** @type {any} */ p, /** @type {number} */ level) => '<section><h' + level + '>' + esc(p.title) + '</h' + level + '>' + words(p) + kids(p.tag).map((/** @type {any} */ x) => under(x, Math.min(6, level + 1))).join('') + '</section>';
    const [top] = t.intents;
    return html.replace('<main id="main"></main>', () => '<main id="main"><div class="gh"><div class="ghhero"><div class="ghpitch"><h1>' + esc(top.title) + '</h1>' + words(top) + '</div></div><div class="ghsaid">' + kids(top.tag).map((/** @type {any} */ p) => under(p, 2)).join('') + '</div></div></main>');
  }
  return { page, pitch, filled };
};
Object.assign(module.exports, { ROOT, PARTS, MARKS, MANAGER, HOSTS, drawn });
