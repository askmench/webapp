// @ts-check
// Terms: the words the site's texts take from entities, so that renaming one entity changes every text that says it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A text of the site never types what an entity is called. It says so in braces, and Mench says the word:

     {space}  {spaces}       one or several, as a word among others: "Nobody else is in this {space}"
     {Spaces}  {AI models}   the same with the capitals the text writes: where a sentence begins, in a title
     {a space}  {an app}     with its article, since a new word may need the other one ("an intent", "an idea")
     {model}                 the last word of a name of several (AI Models), where a text says it short
     {AI Settings}  {Stripe}  what one app, page, service or company is called: said as Mench writes it, letter for letter
     {[Publish]}             what a button says, which is a text of its own (apps/3901966.js), where another text speaks of it
     {@Skill}                the handle an entity goes by today, with its @

   What stands in the braces is how the text reads while Mench says the same, and wherever it cannot be read. One entity is
   behind every form of a term: @Spaces says one, several, small and capital. So whoever renames it there changes them all, and
   nothing is written on Mench but that one name. `node tools/words.js --write` puts the braces.

     say(key, nameOf, handleOf)   what a key says today. The two give the name and the handle of an entity, by the one it was born with
     fill(text, now)              a text with its keys said: `now` holds those that differ from how the text is written
     plain(text)                  a text as it reads where nothing was renamed
     through(thing, now)          a thing with every text in it filled: what tray.js lays
     keysIn(text)                 the keys of a text
     bornOf(key)                  the handle the entity behind a key was born with, or '' where the code knows no such term
     swaps(was, now)              every form of a name with what takes its place, for the names people wrote (apps/31912.related.js) */

// A term as the texts write it, one of it, and the handle its entity was born with. `last`: that entity has a longer name, and the
// texts say its last word. `bare`: they leave out "AI" where its name ends with it (Genie AI)
const LAST = /** @param {string} born */ born => ({ born, last: true });
/** @type {Record<string, string | { born: string, last: boolean }>} */
const TERMS = {
  intent: 'Post', entity: 'users', space: 'Workspaces', subspace: 'SubTeam', link: LAST('links'), interaction: 'interactions',
  handle: LAST('userhandle'), hashtag: LAST('posthashtag'), member: 'Members', administrator: 'Administrators', superpower: 'Superpowers',
  app: 'AppViews', view: 'AppViews', marketplace: 'apps', connector: 'PMSImporter', connection: 'PMSConnections', 'AI model': 'AIApps', model: LAST('AIApps'), 'AI agent': 'AIAgents', agent: LAST('AIAgents'),
  version: 'NoteVersions', task: 'tasks', loop: 'Loops', skill: LAST('Skill'), form: 'Forms', agreement: 'Agreements', document: 'doc', sheet: 'sheet', presentation: 'presentation',
  reply: 'Quoted', conversation: 'Conversations', message: 'Messages', notification: 'Notifications', goal: 'Goals', context: 'Context', credential: 'Credentials', 'left menu': 'LeftMenu',
  listing: 'Listings', mapping: 'Mapping', arbitrage: 'DirectRentals', reservation: 'Reservations', guest: 'Guests', lead: 'Leads', review: 'Channels', channel: 'ListingChannels', payroll: 'Payroll', expense: 'Expense', inventory: 'Inventory', license: 'Licenses', calendar: 'calendar',
  site: 'Sites', domain: 'Domains', step: 'step', rating: 'Rating', invoice: 'Invoice', profile: 'Profile', draft: 'Drafts', feed: 'feed', fork: 'fork', vault: 'Vault', 'private value': 'PrivateValues', 'custom field': 'CustomFields',
  'multi-unit': 'PMSListingTypeMulti', reimbursement: 'PayrollExpense', adjustment: LAST('PayrollAdjustment'), 'MCP server': 'MCPServer', 'test case': 'TestCases', 'background job': 'BackgroundJobs', widget: LAST('LeftMenuWidgets'),
  repository: 'PMSRepositories', 'saved reply': 'SavedReplies', 'PMS task': 'PMSTasks', 'agent skill': 'PMSAgentSkills', complex: 'Complexes', service: 'PMSServices', tool: 'PMSTools', 'home owner': 'HomeOwners', teammate: 'TeamUsers', 'guest review': 'GuestReviews', 'phone number': 'PhoneNumbers', 'WhatsApp chat': 'PMSWhatsApp', notebook: LAST('AgentNotebooks'), batch: 'Batch', mention: 'Mention', follower: 'Followers', point: 'Points'
};
// What one entity is called, as the texts write it, where it was born with another name (a name that is its handle spaced out needs no line)
/** @type {Record<string, string | { born: string, last?: boolean, bare?: boolean }>} */
const NAMES = { New: 'NewIdea', 'Guest Stay': 'YourStay', Editor: 'IdeaEditor', 'Entity Editor': 'SourceEditor', Knowledge: 'KnowledgeSources', 'AI Settings': 'AIUsage', 'Mench for Chrome': 'ChromeExtension', Arbitrage: 'DirectRentals', Mappings: 'Mapping', Read: 'ConnectorRead', 'Read and write': 'ConnectorReadWrite', None: 'ConnectorNone',
  Genie: { born: 'GenieAI', bare: true }, Ideation: LAST('SuperpowerOfIdeation'), 'Talk To Genie': 'Genie', PMS: 'PMSApps', 'Request Fix': 'Fix', 'Order Supply': 'SupplyOrders', 'Log Expense': 'Expenses', 'Monthly Report': 'HostReports', 'Texts & Calls': 'PMSTexts', 'Waiting for you': 'GenieAITabsWaitingForYou', Yes: 'YesOrNoYes', No: 'YesOrNoNo', Erase: 'EraseEntity', 'Sign Out': 'SignOutEverywhere',
  Anthropic: 'Claude', Arena: 'ArenaAI', 'Amazon Web Services': 'AWS', Brave: 'BrowsersBrave' };

// The names a text says of itself, of a service or of a company: they mean nothing else, so tools/words.js puts them in braces wherever they stand
const CALLED = ['Mench', 'Genie', 'PMS', 'Ideation', 'Amazon Web Services', 'Artificial Analysis', 'Font Awesome', 'Booking.com', 'OpenRouter', 'PostgreSQL', 'PriceLabs', 'WhatsApp', 'ChatGPT', 'GitHub', 'PayPal', 'Twilio', 'Stripe', 'Render', 'Guesty', 'Airbnb', 'Google', 'GIPHY', 'Gmail',
  'Arena', 'Chrome', 'Vrbo', 'Meta', 'Anthropic', 'OpenAI', 'xAI'];

// The words that mean something else as often as not (a link to a page, an app of Google's, to reply): put in braces when a text is new, and
// from then on its writer's to decide; and among the hints of a form, which speak of other companies' screens, offered and not ticked
const OFTEN = new Set(['link', 'goal', 'app', 'view', 'marketplace', 'model', 'agent', 'version', 'task', 'message', 'reply', 'review', 'form', 'document', 'sheet', 'presentation', 'context', 'license', 'channel', 'calendar', 'connection', 'skill', 'handle', 'hashtag', 'interaction',
  'site', 'step', 'draft', 'feed', 'fork', 'batch', 'mention', 'follower', 'point', 'phone number', 'complex', 'service', 'tool', 'mapping', 'lead', 'teammate']);
// Phrases in which one of these words is no term of ours: a remark, a key of the keyboard, what somebody else calls their own. One with a
// capital is meant with it. They are left bare when a text's terms are put in braces (tools/words.js), and when what people wrote is offered in new words (apps/31912.related.js)
const PHRASES = ['voice note', 'reservation note', 'community note', 'note the answer', 'space between', 'without space', 'open source', 'source code', 'source of truth', 'at the source', 'at their source', 'Payment Intent', 'business model', 'legal entity', 'legal entities', 'Guest Review', 'Apps & Credentials', 'Security credential', 'Model Context Protocol', 'Agent Card', 'Agent Skill',
  'travel agent', 'Cleaning Task Template', 'Cleaning Task Group', 'protocol version', 'PostgreSQL version', 'invite link', 'SKILL.md', 'Google Workspace', 'custom connector', 'custom MCP server', 'booking site', 'web site', 'static site', 'in step', 'step by step', 'step off', 'steps off', 'to the point', 'point of'];
const APART = PHRASES.map(p => new RegExp('(?<![A-Za-z0-9])' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 's?(?![A-Za-z0-9])', /[A-Z]/.test(p) ? 'g' : 'gi'));
// the same phrases as a handle or a hashtag runs them together: KeepMenchTheSourceOfTruth
const APART_TAG = new RegExp('(?:' + PHRASES.map(p => p.split(/[^A-Za-z0-9]+/).map(w => w[0].toUpperCase() + w.slice(1)).join('')).join('|') + ')s?(?![a-z])', 'g');
/** where a text holds such a phrase: [from, to] @param {string} text @returns {[number, number][]} */
const apart = text => APART.flatMap(re => [...text.matchAll(re)].map(m => /** @type {[number, number]} */ ([m.index, m.index + m[0].length])));
/** the same in a handle @param {string} tag @returns {[number, number][]} */
const apartTag = tag => [...tag.matchAll(APART_TAG)].map(m => /** @type {[number, number]} */ ([m.index, m.index + m[0].length]));

/* ---------- one and several, a and an ---------- */
// English, for the words no rule gives. Whatever an entity is called is said by the rules alone, so a name nobody thought of reads well
const list = (/** @type {string} */ s) => s.split(' '), ACRONYM = /^[A-Z][A-Z0-9]+$/;
const ODD = { people: 'person', children: 'child', men: 'man', women: 'woman', feet: 'foot' }, ODD1 = Object.fromEntries(Object.entries(ODD).map(([a, b]) => [b, a]));
const SAME = new Set(list('news series species data media staff lens canvas atlas')), ONE_IN_S = list('status bus virus bonus campus focus census chorus'), IES = new Set(list('movies cookies zombies rookies selfies')), CHES = new Set(list('caches niches aches headaches quiches'));
const like = (/** @type {string} */ w, /** @type {string} */ to) => /^[A-Z]/.test(w) ? to[0].toUpperCase() + to.slice(1) : to, ends = (/** @type {string} */ low, /** @type {string[]} */ of, more = '') => of.some(x => low.endsWith(x + more));
/** is this word more than one? @param {string} w */
const isMany = w => { const low = w.toLowerCase(); return Object.hasOwn(ODD, low) || /^[A-Z][A-Z0-9]*s$/.test(w) || (low.endsWith('s') && !SAME.has(low) && !ACRONYM.test(w) && !ends(low, ['ss', 'is', ...ONE_IN_S])); };
/** @param {string} w */
const one = w => { const low = w.toLowerCase();
  if (Object.hasOwn(ODD, low)) return like(w, ODD[low]);
  if (!isMany(w)) return w;
  if (/[^aeiou]ies$/.test(low) && low.length > 4 && !IES.has(low)) return w.slice(0, -3) + 'y';
  return w.slice(0, ends(low, ['ss', 'sh', 'x', 'zz', ...ONE_IN_S], 'es') || (low.endsWith('ches') && !CHES.has(low)) ? -2 : -1); };
/** @param {string} w */
const many = w => { const low = w.toLowerCase();
  if (Object.hasOwn(ODD1, low)) return like(w, ODD1[low]);
  if (isMany(w) || SAME.has(low)) return w;
  if (/[^aeiou]y$/.test(low) && !ACRONYM.test(w)) return w.slice(0, -1) + 'ies';
  return w + (!ACRONYM.test(w) && ends(low, ['s', 'sh', 'ch', 'x', 'z']) ? 'es' : 's'); };
// ("an hour", "an entity", "a one-off"; and capitals are read letter by letter: "an API", "a URL")
const SILENT = list('hour honest honor honour heir'), HARD = list('uni use usu uti ura uk eu ew one once');
/** @param {string} w what comes after it */
const article = w => { const low = w.toLowerCase(), starts = (/** @type {string[]} */ of) => of.some(x => low.startsWith(x));
  return (ACRONYM.test(w.split(' ')[0]) ? /^[AEFHILMNORSX]/.test(w) : starts(SILENT) || (/^[aeiou]/.test(low) && !starts(HARD))) ? 'an' : 'a'; };

/* ---------- a key ---------- */
const lastWord = (/** @type {string} */ s) => s.slice(s.lastIndexOf(' ') + 1), oneOf = (/** @type {string} */ s) => s.slice(0, s.lastIndexOf(' ') + 1) + one(lastWord(s));
const LOW = new Map(Object.entries(TERMS).map(([k, v]) => [k.toLowerCase(), typeof v === 'string' ? { born: v, last: false } : v]));
/**
 * the entity behind what stands in the braces, without its article: a term by any of its forms, else a name of its own
 * @param {string} said @returns {{ born: string, last?: boolean, bare?: boolean, own?: boolean, handle?: boolean } | null}
 */
function find(said) {
  if (said[0] === '@') return { born: said.slice(1), handle: true };
  if (said[0] === '[') return { born: 'Say' + said.slice(1, -1).split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(''), own: true };      // (apps/3901966.js, handleOf)
  if (Object.hasOwn(NAMES, said)) { const n = NAMES[said]; return { ...(typeof n === 'string' ? { born: n } : n), own: true }; }
  const t = LOW.get(oneOf(said).toLowerCase()) || LOW.get(said.toLowerCase());
  return t ? { ...t } : /[A-Z]/.test(said) ? { born: said.replace(/[^A-Za-z0-9]/g, ''), own: true } : null;
}
const PARTS = /^(?:(an?) )?(.+)$/i, parts = (/** @type {string} */ key) => { const m = PARTS.exec(key); return { art: (m && m[1]) || '', said: m ? m[2] : key }; };
/** a name in the letters a text writes it with: small unless the text has it large, and a word that is all capitals, or holds one, as it is @param {string} said @param {string} name */
function worn(said, name) {
  const as = said.split(' '), small = as.some(w => /^[a-z]/.test(w)), kept = new Set(as.filter(w => /^[A-Z]/.test(w)));
  if (!small) return name;                                    // a title, or one word that begins with a capital
  const out = name.split(' ').map(w => /^[A-Z][a-z’']*(-[A-Z]?[a-z’']+)*$/.test(w) && !kept.has(w) ? w.toLowerCase() : w).join(' ');
  return /^[A-Z][a-z]/.test(said) ? out[0].toUpperCase() + out.slice(1) : out;      // "Supply orders": the first alone
}
/**
 * @param {string} key what stands in the braces
 * @param {(born: string) => string | undefined} nameOf @param {(born: string) => string | undefined} [handleOf]
 */
function say(key, nameOf, handleOf = () => '') {
  const { art, said } = parts(key), t = find(said); if (!t) return reads(key);
  if (t.handle) return '@' + (handleOf(t.born) || t.born);
  let name = String(nameOf(t.born) || '').replace(/[{}]/g, '').trim(); if (!name) return reads(key);
  if (t.last) name = lastWord(name); if (t.bare) name = name.replace(/ AI$/, '');
  if (t.own) { if (name.toLowerCase() === said.toLowerCase()) name = said; }      // (MENCH is one word written large: a text writes Mench)
  else { const w = lastWord(name); name = worn(said, name.slice(0, name.length - w.length) + (isMany(lastWord(said)) ? many(w) : one(w))); }
  return art ? like(art, article(name)) + ' ' + name : name;
}

const KEY = /(?<!\{)\{(@?[A-Za-z][A-Za-z0-9 .'’&+-]*|\[[A-Z][A-Za-z ]*\])\}(?!\})/g, reads = (/** @type {string} */ key) => key[0] === '[' ? key.slice(1, -1) : key;      // ({{two of them}} are a skill's own: a value the code fills in)
const keysIn = (/** @type {string} */ text) => [...String(text).matchAll(KEY)].map(m => m[1]);
/** @param {string} text @param {Record<string, string>} [now] */
const fill = (text, now = {}) => text.indexOf('{') < 0 ? text : text.replace(KEY, (all, key, at) => { const w = now[key]; if (w === undefined) return reads(key);
  return /^[A-Z]/.test(key) && /^[a-z]/.test(w) && /(?:^|[.!?:]\s+)$/.test(text.slice(0, at)) ? w[0].toUpperCase() + w.slice(1) : w; });      // a sentence that began with "AI models" still begins with a capital
const plain = (/** @type {string} */ text) => fill(text);
/** the same through a whole thing: every text in it, at any depth (what tray.js lays) @param {any} x @param {Record<string, string>} [now] @returns {any} */
const through = (x, now = {}) => typeof x === 'string' ? fill(x, now) : Array.isArray(x) ? x.map(y => through(y, now)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, through(y, now)])) : x;
const bornOf = (/** @type {string} */ key) => (find(parts(key).said) || { born: '' }).born;

/* Every form of a name beside the same form of another, longest first: [["AI Models", "Assistants"], ["AI models", "assistants"], …]
   with `an` where the word is said with its article. What people wrote (a name, a description, an intent) is offered in the new words by these. */
/** @param {string} was @param {string} now @returns {[string, string][]} */
function swaps(was, now) {
  const pair = (/** @type {string} */ a, /** @type {string} */ b) => { const x = lastWord(a), y = lastWord(b), headA = a.slice(0, a.length - x.length), headB = b.slice(0, b.length - y.length); return [[headA + many(x), headB + many(y)], [headA + one(x), headB + one(y)]]; };
  const out = new Map();
  for (const [a, b] of pair(was.trim(), now.trim())) for (const form of [a, a.toLowerCase() === a ? a : worn(a.split(' ').map(w => ACRONYM.test(w) ? w : w.toLowerCase()).join(' '), a), a[0].toUpperCase() + worn(a.toLowerCase(), a).slice(1)])
    if (!out.has(form)) out.set(form, form === a ? b : /^[A-Z][a-z]/.test(form) && / [a-z]/.test(form) ? b[0].toUpperCase() + worn('x', b).slice(1) : /^[A-Z][a-z]/.test(form) ? b : worn('x', b));
  return /** @type {[string, string][]} */ ([...out].filter(([a, b]) => a !== b).sort((x, y) => y[0].length - x[0].length));
}
module.exports = { TERMS, NAMES, CALLED, LOW, OFTEN, apart, apartTag, say, fill, plain, through, reads, keysIn, bornOf, find, one, many, isMany, article, worn, swaps, KEY };
