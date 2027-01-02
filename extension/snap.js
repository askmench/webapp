// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: Snap, the panel beside a page. One press shows what Mench knows of the page and what is new; one more puts the new part on Mench.
// What Mench is, in full: https://mench.com/about
//
//   read     the page in front, by plain rules (read.js): its website, its writer, its day, the names in it. Free, and done in this browser
//   open     can a stranger open it (open.js)? Where only its member can, nothing of it is ever made public, and Mench is not even told its address to look it up
//   look     which of those names are on Mench, whether the page is, and which ideas of it were kept before (/api/ext/snap, apps/7722704.snap.js)
//   ideas    what its member selects on the page, or what their own AI finds: at their press, with the cost said first
//   put      what they left ticked. Undo takes all of it back
// While it is open the ideas are marked in the page itself (mark.js).
// ?kept= shows one page of a website that was read page by page (website.js), as it is kept in this browser until its reader puts it on Mench.
import { api, server, account, esc, avatar, leads } from './shared.js';
import { extract, analyze, byWords } from './read.js';
import { openTo } from './open.js';
import { inPage, behind } from './mark.js';
import { same, looked, found, nears, toLook, toRead, toNear, toPut, shown as shownOf, isNew as newOf, wanted as wantedOf, shut as shutOf } from './kept.js';
import { Tx, Hx, Nx, ready, color } from './words.js';

const $ = id => document.getElementById(id), main = $('main'), bar = $('bar'), query = new URLSearchParams(location.search), tabId = Number(query.get('tab')) || -1, KEPT = query.get('kept') || '', LONG = () => (S.look && S.look.most) || 280;      // LONG: how long an idea may be, as Mench says it
const fresh = () => ({ page: null, open: '', look: null, names: [], ideas: [], mode: 'free', who: '', menu: false, kinds: -1, edit: -1, reading: false, found: null, putting: false, done: null, moved: false, all: false, error: '' });
let S = fresh(), base = '', me = null, line = null, turn = 0, lit = 0;

const I = { yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', add: '<path d="M12 5v14M5 12h14"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>', pen: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/>', down: '<path d="M6 9.5l6 6 6-6"/>',
  me: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', space: '<circle cx="9" cy="9" r="3.5"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="10" r="2.5"/><path d="M16.5 14.5A5 5 0 0 1 21 19"/>', all: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>' };
const icon = (n, more = '') => '<svg class="ic' + more + '" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
const face = (u, size, round) => avatar(u, size).replace('class="av', 'class="' + (round ? 'round ' : '') + 'av'), at = u => esc(base + '/@' + encodeURIComponent(u.handle)), to = p => esc(base + '/' + encodeURIComponent(p.hashtag));
const dated = (d, year) => { const x = new Date(/^\d{4}-\d\d-\d\d$/.test(d) ? d + 'T12:00:00' : d); return isNaN(x) ? '' : x.toLocaleDateString(undefined, { day: 'numeric', month: 'long', ...(year || x.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
const about = x => (x < .0095 ? x.toPrecision(1) : x.toFixed(2)), snap = (what, body) => api('/api/ext/snap', { method: 'POST', body: { do: what, ...body } });
const say = text => { $('said').textContent = text; };

// ---------- what is chosen now ----------
const shown = () => shownOf(S), isNew = x => newOf(S, x), chosen = () => shown().filter(isNew), wanted = () => wantedOf(S), shut = () => shutOf(S), space = () => S.look && S.look.spaces.find(s => s.handle === S.who);
const whom = () => (S.who === 'all' ? Tx('SayEveryone', "Everyone") : S.who === 'me' ? Tx('SayOnlyMe', "Only me") : (space() || {}).name || S.who);

// ---------- the parts of the panel ----------
function top() {
  const p = S.page, l = S.look, on = l && l.page;
  return '<section><div class="is">' + (!l ? '<span class="new wait">' + Hx('SayLookingOnMench03fy', "Looking on {Mench}…") + '</span>' : on ? '<a class="had" href="' + at(on) + '" target="_blank" title="' + Hx('SayOpenThisPageOnMench0rns', "Open this page on {Mench}") + '">' + Hx('SayOnMench3uok', "On {Mench}") + '</a>' : '<span class="new">' + Hx('SayNewToMench9xmg', "New to {Mench}") + '</span>')
    + '<span>' + [p.website + (p.known ? '' : ' (' + p.host + ')'), p.day && dated(p.day, true), p.writer || Tx('SayNoWriterNamed4tu0', "no writer named")].filter(Boolean).map(esc).join(' · ') + '</span></div><h1 class="name">' + esc(p.title) + '</h1>' + (l ? names() : '<div class="chips"><span class="bone" style="width:96px;height:32px"></span><span class="bone" style="width:124px;height:32px"></span><span class="bone" style="width:84px;height:32px"></span></div>') + '</section>';
}
// The names: those Mench has, each a link to it, and those it does not, which a press adds. A person is never added unasked
function names() {
  const l = S.look, open = S.who === 'all', site = !shut() && !l.website && S.page.website, on = S.names.filter(n => n.on), had = [...(l.website ? [{ name: l.website.name, on: l.website }] : []), ...on.filter(n => !l.website || n.on.handle !== l.website.handle)], add = open && l.make ? S.names.map((n, i) => ({ ...n, i })).filter(n => !n.on && !n.no && !(site && same(n.name, S.page.website)) && (S.mode !== 'ai' || S.found || n.hand || n.want)) : [];      // (what plain rules took for a name is offered to who goes without an AI)
  const more = S.all ? 0 : Math.max(0, had.length - Nx('NamesShownOfAPage')), fresh = (site && open ? 1 : 0) + add.filter(n => n.want).length; if (!had.length && !add.length && !(site && open)) return '';
  const count = [had.length ? Tx('SayOnMench5bms', "{} on {Mench}", had.length) : '', fresh ? Tx('SayToAdd5xbo', "{} to add", fresh) : ''].filter(Boolean).join(', ');
  return '<div class="head" style="margin-top:14px"><b>' + Hx('SayEntities', "{Entities}") + '</b><span class="n">' + esc(count) + '</span></div><div class="chips">'
    + had.slice(0, had.length - more).map(n => '<a class="chip" href="' + at(n.on) + '" target="_blank">' + face(n.on, 20, n.on.person) + '<span class="t">' + esc(n.on.name) + '</span></a>').join('') + (more ? '<button class="chip word" data-do="all" style="padding-left:12px">' + Hx('SayMore4ihj', "{} more", more) + '</button>' : '')
    + (site && open ? '<span class="chip yes" title="' + esc(S.page.host) + ': ' + Hx('SayTheWebsiteWithThisPageUnderIt7j97', "The website, with this page under it") + '">' + face({ name: S.page.website, cover: S.page.favicon }, 20) + '<span class="t">' + esc(S.page.website) + '</span>' + icon('yes') + '</span>' : '')
    + add.map(n => '<button class="chip ' + (n.want ? 'yes' : 'no') + '" data-name="' + n.i + '" aria-pressed="' + !!n.want + '"' + (n.is ? ' title="' + esc(n.is) + '"' : '') + '>' + face({ name: n.name }, 20, n.hand) + '<span class="t">' + esc(n.name) + '</span>' + icon(n.want ? 'yes' : 'add') + '</button>').join('') + '</div>'
    + (S.kinds >= 0 ? '<div class="kinds"><span>' + Hx('SayWhatIs68fz', "What is {}?", '<b>' + esc(S.names[S.kinds].name) + '</b>') + '</span>' + (l.kinds || []).map(k => '<button class="pillbtn small line" data-kind="' + esc(k.name) + '">' + esc(k.name) + '</button>').join('') + '</div>' : '');
}
const kept = () => { const k = S.look ? S.look.kept : []; if (!k.length) return ''; const more = S.all ? 0 : Math.max(0, k.length - 3);
  return '<section><div class="head"><b>' + Hx('SayOnMenchAlready1ict', "On {Mench} already") + '</b><span class="n">' + (k.length === 1 ? Hx('Say1IdeaOfThisPage7ny8', "1 idea of this page") : Hx('SayIdeasOfThisPage7kct', "{} ideas of this page", k.length)) + '</span></div><ul class="ideas">' + k.slice(0, k.length - more).map(x => '<li class="idea"><div class="w"><a class="t" href="' + to(x) + '" target="_blank">' + esc(x.title) + '</a><div class="m">' + whose(x) + '</div></div></li>').join('') + '</ul>'
    + (more ? '<p style="margin:9px 0 0"><button class="under" data-do="all">' + Hx('SayMore4ihj', "{} more", more) + '</button></p>' : '') + '</section>'; };
const whose = x => (x.mine ? Hx('SayYourIntentOf9ypt', "Your {intent} of {}", esc(dated(x.time))) : Hx('SayAnIntentOf3uyq', "{An intent} of {}", esc(dated(x.time))));

// what this page said when it was read before, and says no more
const gone = () => (S.gone && S.gone.length ? '<section><div class="head"><b>' + Hx('SayNoLongerOnThePage', "No longer on the page") + '</b></div><ul class="ideas">' + S.gone.map(g => '<li class="idea"><div class="w"><a class="t" href="' + to({ hashtag: g.at }) + '" target="_blank">' + esc(g.t) + '</a></div></li>').join('') + '</ul><p class="how" style="margin-bottom:0">' + Hx('SayWhatItSaidStaysOnMenchWithTheDayItWasLastThe048d', "What it said stays on {Mench}, with the day it was last there.") + '</p></section>' : '');
const more = () => (KEPT || !S.look || shut() ? '' : '<p class="more"><button class="under" data-do="site">' + Hx('SayReadMorePagesOf95mm', "Read more pages of {}", esc(S.page.website)) + '</button></p>');

function idea(x, n) {
  const i = S.ideas.indexOf(x), long = x.t.length > LONG(), there = x.on && x.near && x.same && !isNew(x), meta = [x.kind && x.kind.name, x.by].filter(Boolean).map(esc).join(' · '), change = x.mine ? '<button class="under" data-edit="' + i + '">' + Hx('SayChangeTheWords', "Change the words") + '</button>' : '';
  return '<li class="idea' + (x.on ? '' : ' off') + (lit === n ? ' lit' : '') + '" data-n="' + n + '"><button class="num" data-go="' + n + '" title="' + Hx('SayShowItOnThePage', "Show it on the page") + '">' + n + '</button><div class="w">'
    + (S.edit === i ? '<textarea class="write" data-words="' + i + '" rows="2" aria-label="' + Hx('SayTheWordsOfIdea5cml', "The words of idea {}", n) + '">' + esc(x.t) + '</textarea><div class="m' + (long ? ' long' : '') + '" id="count">' + counted(x.t) + '</div>' : '<span class="t">' + esc(x.t) + '</span><div class="m">' + (meta ? '<span>' + meta + '</span>' : '') + change + '</div>')
    + (there ? '<div class="twin">' + Hx('SayOnMenchAlready1ict', "On {Mench} already") + ' · <a class="lnk" href="' + to(x.near) + '" target="_blank">' + whose(x.near) + '</a></div>'
      : x.near && x.on ? '<div class="twin">' + Hx('SayAlreadyOnMench49g4', "Already on {Mench}?") + ' <a class="lnk" href="' + to(x.near) + '" target="_blank">' + whose(x.near) + '</a><span class="o">' + esc(x.near.title) + '</span><span class="b"><button class="pillbtn small' + (x.same ? '' : ' line') + '" data-same="' + i + '" aria-pressed="' + !!x.same + '">' + Hx('SaySameIdea', "Same idea") + '</button><button class="pillbtn small' + (x.same ? ' line' : '') + '" data-other="' + i + '" aria-pressed="' + !x.same + '">' + Hx('SayDifferent', "Different") + '</button></span></div>' : '')
    + '</div>' + (x.mine ? '<button class="gone" data-drop="' + i + '" aria-label="' + Hx('SayLeaveOutIdea7bd7', "Leave out idea {}", n) + '">' + icon('no') + '</button>' : '<div class="side"><button class="tick" role="checkbox" aria-checked="' + !!x.on + '" data-tick="' + i + '" aria-label="' + Hx('SayKeepIdea9fsk', "Keep idea {}", n) + '">' + icon('yes') + '</button><button class="gone late" data-edit="' + i + '" title="' + Hx('SayChangeTheWords', "Change the words") + '" aria-label="' + Hx('SayChangeTheWords', "Change the words") + '">' + icon('pen') + '</button></div>') + '</li>';
}
const counted = t => (t.length > LONG() ? Hx('SayLettersTooLongSayItInYourOwnWords7n45', "{} letters too long. Say it in your own words.", t.length - LONG()) : Hx('SayPressEnterWhenItSaysWhatYouMean7une', "Press Enter when it says what you mean"));
function ideas() {
  const list = shown(), l = S.look, m = l && l.model, few = !S.page.text || S.page.text.length < 200;
  const how = S.mode !== 'ai' ? (list.length ? '<p class="how">' + Hx('SayFreeSelectWordsOnThePageToKeepThemHere1wc1', "Free. Select words on the page to keep them here.") + '</p>' : '')
    : S.found ? '<p class="how">' + (S.found.cost ? Hx('SayFoundByForUSOnYourOwnKey8laj', "Found by {} for US${}, on your own key", esc(S.found.name), esc(about(S.found.cost))) : Hx('SayFoundByOnYourOwnKey9m5p', "Found by {}, on your own key", esc(S.found.name))) + (KEPT ? '' : '<br><label><input type="checkbox" data-always' + (l.always ? ' checked' : '') + '>' + Hx('SayDoThisOnEveryPageISnap2m4i', "Do this on every page I snap") + '</label>') + '</p>' : '';
  const card = S.reading ? '<div class="reads"><span class="spin"></span><span>' + Hx('SayIsReadingThePage7ajh', "{} is reading the page…", esc((m && m.name) || Tx('SayYourAI25y9', "Your AI"))) + '</span></div>'
    : S.mode === 'ai' && S.found ? '' : few ? '' : m ? '<div class="ask"><p><b>' + Hx('SayLetYourAIFindThem03wn', "Let your AI find them") + '</b>' + (shut() ? Hx('SayIsSentTheWordsOfThisPageOnYourOwnKey2hu2', "{} is sent the words of this page, on your own key.", esc(m.name)) : Hx('SayReadsThisPageOnceOnYourOwnKey5uy3', "{} reads this page once, on your own key.", esc(m.name))) + (m.cost ? ' ' + Hx('SayAboutUS2tk9', "About US${}.", esc(about(m.cost))) : '') + '</p><button class="pillbtn" data-do="find">' + Hx('SayFindIdeas', "Find ideas") + '</button></div>'
    : l && S.mode === 'ai' ? '<div class="ask"><p><b>' + Hx('SayYourOwnAICanFindThem55ty', "Your own AI can find them") + '</b>' + Hx('SayConnectAnAIModelOnMenchWithYourOwnKey3icm', "Connect {an AI model} on {Mench} with your own key.") + '</p><a class="pillbtn" style="display:grid;place-items:center" href="' + esc(base + '/aiapps') + '" target="_blank">' + Hx('SayConnect', "Connect") + '</a></div>' : '';
  const none = !list.length && !S.reading && !(S.mode === 'ai' && !S.found && card) ? (S.found && S.mode === 'ai' ? '<div class="empty"><b>' + Hx('SayItFoundNothingWorthKeeping', "It found nothing worth keeping") + '</b>' + Hx('SaySelectWordsOnThePageAndTheyBecomeAnIdeaHere5xfc', "Select words on the page and they become an idea here.") + '</div>' : '<div class="empty"><b>' + Hx('SayHighlightWhatMatters', "Highlight what matters") + '</b>' + Hx('SaySelectWordsOnThePageAndTheyBecomeAnIdeaHere5xfc', "Select words on the page and they become an idea here.") + '</div>') : '';
  return '<section><div class="head"><b>' + Hx('SayIdeas', "Ideas") + '</b>' + (shut() && list.length ? '<span class="n">' + Hx('SayHighlighted8sjq', "{} highlighted", list.length) + '</span>' : '') + '<div class="two r" role="group" aria-label="' + Hx('SayHowIdeasAreFound', "How ideas are found") + '"><button data-mode="ai" aria-pressed="' + (S.mode === 'ai') + '">' + Hx('SayWithMyAI9t82', "With my AI") + '</button><button data-mode="free" aria-pressed="' + (S.mode !== 'ai') + '">' + Hx('SayWithoutAI5am3', "Without AI") + '</button></div></div>'
    + how + (list.length ? '<ul class="ideas">' + list.map((x, k) => idea(x, k + 1)).join('') + '</ul>' : '') + none + card + '</section>';
}
// A page a stranger cannot open, or one of which it is not known: who may read what is kept of it
function closed() {
  const p = S.page, ask = S.open === 'ask', pick = (k, name, more, off) => '<button class="card" role="radio" aria-checked="' + (S.who === k) + '"' + (off ? ' disabled' : ' data-who="' + esc(k) + '"') + '>' + icon(k === 'me' || k === 'all' ? k : 'space') + '<span class="w"><b>' + esc(name) + '</b><small>' + more + '</small></span>' + (off ? '' : '<span class="o">' + icon('yes') + '</span>') + '</button>';
  return '<section><div class="shut"><span class="lock">' + icon('me') + '</span><div><h2>' + (ask ? Hx('SayCanEveryoneOpenThisPage65d0', "Can everyone open this page?") : Hx('SayOnlyYouCanOpenThisPage', "Only you can open this page")) + '</h2><small>' + esc([p.website, p.title].filter(Boolean).join(' · ')) + '</small></div></div><p class="says">'
    + (ask ? Hx('SayAskedForWithoutYourSignInItDidNotComeBackThe3e7l', "Asked for without your sign-in, it did not come back the same. Until you say so, nothing of it is public.") : Hx('SayAStrangerWhoOpensItsAddressIsAskedToSignInOr3jmb', "A stranger who opens its address is asked to sign in, or finds nothing there. So it cannot be made public.")) + '</p>'
    + (ask ? '<div class="b"><button class="pillbtn" data-do="shut">' + Hx('SayNoOnlyMe6whc', "No, only me") + '</button><button class="pillbtn line" data-do="open">' + Hx('SayYesEveryoneCan9pfp', "Yes, everyone can") + '</button></div>' : '') + '</section>'
    + (ask ? '' : '<section><div class="head"><b>' + Hx('SayWhoCanReadIt', "Who can read it") + '</b></div><div class="cards" role="radiogroup">' + pick('me', Tx('SayOnlyMe', "Only me"), Hx('SayItsAddressAndYourIdeasStayInYourOwnIntents', "Its address and your ideas stay in your own {intents}")) + (S.look ? S.look.spaces : []).slice(0, S.all ? undefined : Nx('SpacesShownOfAPage')).map(s => pick(s.handle, s.name, Hx('SayWhoeverIsInThisSpace', "Whoever is in this {space}"))).join('') + pick('all', Tx('SayEveryone', "Everyone"), Hx('SayNotForAPageBehindASignIn97gp', "Not for a page behind a sign-in"), true) + '</div></section>');
}
function done() {
  const d = S.done, one = d.page ? base + '/@' + encodeURIComponent(d.page.handle) : base + '/' + encodeURIComponent([...d.fresh, ...d.joined][0] || ''), row = (c, text) => '<li>' + c + '<span>' + text + '</span></li>', n = (x, y) => '<span class="c' + (y ? ' y' : '') + '">' + x + '</span>';
  return '<div class="done"><div class="big">' + icon('yes') + '</div><h2>' + Hx('SayOnMench3uok', "On {Mench}") + '</h2><p>' + (d.who === 'all' ? Hx('SayForEveryone', "For everyone") : d.who === 'me' ? Hx('SayForYouAlone', "For you alone") : Hx('SayFor6fw3', "For {}", esc(d.who))) + '</p><ul class="lines">'
    + (d.website ? row(face({ name: d.website.name, cover: S.page.favicon }, 26), Hx('SayWithThisPageUnderIt1dos', "{}, with this page under it", '<a class="lnk" href="' + at(d.website) + '" target="_blank">' + esc(d.website.name) + '</a>')) : d.page && d.who === 'all' ? row(face({ name: S.page.website, cover: S.page.favicon }, 26), '<a class="lnk" href="' + at(d.page) + '" target="_blank">' + esc(d.page.name) + '</a>') : '')
    + (d.fresh.length ? row(n(d.fresh.length), d.fresh.length === 1 ? Hx('SayNewIdeaLinkedBackToThePage3z9f', "new idea, linked back to the page") : Hx('SayNewIdeasEachLinkedBackToThePage1n72', "new ideas, each linked back to the page")) : '')
    + (d.joined.length ? row(n(d.joined.length, true), d.joined.length === 1 ? Hx('SayIdeaThatWasThereNowWithThisPageBehindItToo0gdm', "idea that was there, now with this page behind it too") : Hx('SayIdeasThatWereThereNowWithThisPageBehindThemT8n2u', "ideas that were there, now with this page behind them too")) : '')
    + (d.made ? row(n(d.made), d.made === 1 ? Hx('SayNewEntityItIsAbout043j', "new {entity} it is about") : Hx('SayNewEntitiesItIsAbout4tjv', "new {entities} it is about")) : '')
    + (d.left ? row(n(d.left), d.left === 1 ? Hx('SayIdeaThePageSaysNoMoreWithTheDayItWasLastTher59yp', "idea the page says no more, with the day it was last there") : Hx('SayIdeasThePageSaysNoMoreWithTheDayTheyWereLast9r5t', "ideas the page says no more, with the day they were last there")) : '')
    + '</ul>' + (KEPT ? '<button class="put" data-do="next">' + Hx('SayNextPage', "Next page") + '</button><p style="margin-top:18px"><a class="lnk" href="' + esc(one) + '" target="_blank">' + Hx('SayOpenOnMench1ay8', "Open on {Mench}") + '</a></p>' : '<a class="put" href="' + esc(one) + '" target="_blank">' + Hx('SayOpenOnMench1ay8', "Open on {Mench}") + '</a>') + (S.error ? '<p class="err">' + esc(S.error) + '</p>' : '') + story(d) + (d.undo ? '<button class="undo" data-do="undo">' + Hx('SayUndo', "Undo") + '</button>' : '') + '</div>';
}
// Other articles that tell of the same, by the names and the days they share: put side by side at a press, as a story on Mench
function story(d) {
  const s = d.story, mine = s && s.stories.find(x => x.mine), any = s && s.stories[0]; if (!s) return ''; if (S.told) return '<div class="tells"><b>' + Hx('SaySideBySideOnMench6yi5', "Side by side on {Mench}") + '</b><p><a class="lnk" href="' + to({ hashtag: S.told }) + '" target="_blank">' + Hx('SayOpenTheStory', "Open the story") + '</a></p></div>';
  const list = '<ul>' + s.articles.slice(0, 3).map(a => '<li><a class="lnk" href="' + at(a) + '" target="_blank">' + esc(a.title) + '</a><small>' + esc([a.site, a.day && dated(a.day, true)].filter(Boolean).join(' · ')) + '</small></li>').join('') + '</ul>';
  return '<div class="tells"><b>' + (s.articles.length === 1 ? Hx('SayAnotherArticleTellsOfThisToo', "Another article tells of this too") : Hx('SayOtherArticlesTellOfThisToo4rps', "{} other articles tell of this too", s.articles.length)) + '</b>' + list
    + (mine ? '<button class="pillbtn" data-do="story"' + (S.telling ? ' disabled' : '') + '>' + Hx('SayAddThisOneToYourStory', "Add this one to your story") + '</button><p>' + esc(mine.title) + '</p>' : any ? '<p><a class="lnk" href="' + to(any) + '" target="_blank">' + Hx('SaySeeTheStory', "See the story") + '</a></p>'
      : '<input class="field" id="storyname" maxlength="140" aria-label="' + Hx('SayWhatTheStoryIs', "What the story is") + '" placeholder="' + Hx('SayWhatTheStoryIs', "What the story is") + '" value="' + esc(S.title === undefined ? s.title : S.title) + '"><button class="pillbtn" data-do="story"' + (S.telling ? ' disabled' : '') + '>' + Hx('SayPutThemSideBySide', "Put them side by side") + '</button>') + '</div>';
}
const one = (title, text, button = '') => { main.innerHTML = '<div class="one"><b>' + title + '</b><p>' + text + '</p>' + button + '</div>'; bar.hidden = true; };

// ---------- drawing it ----------
function draw() {
  if (!S.page) return; const box = document.activeElement, was = box && box.dataset && box.dataset.words !== undefined ? [box.selectionStart, box.selectionEnd] : null, scroll = main.scrollTop;
  main.innerHTML = (S.moved ? '<div class="moved"><span>' + Hx('SayThisTabShowsAnotherPageNow2emz', "This tab shows another page now.") + '</span><button class="pillbtn" data-do="again">' + Hx('SaySnapIt', "Snap it") + '</button></div>' : '') + (S.done ? done() : S.open && shut() ? closed() + ideas() : top() + kept() + gone() + (S.look && !(KEPT && !S.ideas.length) ? ideas() : '') + more());
  main.scrollTop = scroll; const w = main.querySelector('.write'); if (w) { w.focus(); const end = w.value.length; w.setSelectionRange(...(was || [end, end])); }
  foot(); mark();
}
function foot() {
  const n = chosen().length, l = S.look, more = wanted().length; bar.hidden = !!S.done || !l || S.open === 'ask'; if (bar.hidden) { bar.innerHTML = ''; return; } const s = space();
  const label = !n && S.gone && S.gone.length ? Tx('SaySayItOnMench7vaz', "Say it on {Mench}") : S.putting ? Tx('SayPuttingItOnMench1gj0', "Putting it on {Mench}…") : S.who === 'me' ? (n === 1 ? Tx('SayKeep1IdeaToMyself7q4n', "Keep 1 idea to myself") : n ? Tx('SayKeepIdeasToMyself714s', "Keep {} ideas to myself", n) : Tx('SayKeepIdeasToMyself', "Keep ideas to myself")) : s ? (n === 1 ? Tx('SayPut1IdeaIn3gj5', "Put 1 idea in {}", s.name) : n ? Tx('SayPutIdeasIn1cvh', "Put {} ideas in {}", n, s.name) : Tx('SayPutIdeasIn7mqg', "Put ideas in {}", s.name))
    : n === 1 ? Tx('SayPut1IdeaOnMench45af', "Put 1 idea on {Mench}") : n ? Tx('SayPutIdeasOnMench6zu3', "Put {} ideas on {Mench}", n) : !l.page ? Tx('SayPutThisPageOnMench5vzg', "Put this page on {Mench}") : more ? (more === 1 ? Tx('SayPut1EntityOnMench0jjb', "Put 1 {entity} on {Mench}") : Tx('SayPutEntitiesOnMench9mzs', "Put {} {entities} on {Mench}", more)) : Tx('SayPutIdeasOnMench8vfs', "Put ideas on {Mench}");
  const can = !S.putting && !S.reading && !shown().some(x => x.on && x.t.length > LONG()) && (n || (S.gone && S.gone.length) || (S.who === 'all' && (!l.page || more)));
  bar.innerHTML = (S.error ? '<p class="err" role="alert">' + esc(S.error) + '</p>' : '') + (S.menu ? menu() : '') + '<div class="in">' + (shut() ? '' : '<button class="whom" data-do="menu" aria-haspopup="menu" aria-expanded="' + S.menu + '" title="' + Hx('SayWhoCanReadIt', "Who can read it") + '"><span>' + esc(whom()) + '</span>' + icon('down') + '</button>') + '<button class="put" data-do="put"' + (can ? '' : ' disabled') + '>' + esc(label) + '</button></div>';
}
function menu() {
  const row = (k, name, more) => '<button role="menuitemradio" aria-checked="' + (S.who === k) + '" data-who="' + esc(k) + '">' + icon(k === 'me' || k === 'all' ? k : 'space') + '<span class="w"><b>' + esc(name) + '</b><small>' + more + '</small></span>' + (S.who === k ? icon('yes', ' ok') : '') + '</button>';
  return '<div class="menu" role="menu">' + row('me', Tx('SayOnlyMe', "Only me"), Hx('SayNobodyElseCanSeeIt', "Nobody else can see it")) + S.look.spaces.map(s => row(s.handle, s.name, Hx('SayWhoeverIsInThisSpace', "Whoever is in this {space}"))).join('') + row('all', Tx('SayEveryone', "Everyone"), Hx('SayItIsPublicOnMench35h7', "It is public on {Mench}")) + '</div>';
}
// the ideas marked in the page, as they stand here now
const tell = m => { if (line) try { line.postMessage(m); } catch (e) { line = null; } };
let marked = ''; const mark = () => { const list = S.done ? [] : shown().map((x, i) => (x.on && x.q ? { n: i + 1, q: x.q } : null)).filter(Boolean), now = JSON.stringify(list); if (now !== marked) { marked = now; tell({ ideas: list }); } };

// ---------- the page beside it ----------
chrome.runtime.onConnect.addListener(port => {
  if (port.name !== 'snap') return; if (!port.sender || !port.sender.tab || port.sender.tab.id !== tabId || port.sender.frameId) return port.disconnect();
  line = port; marked = ''; mark(); port.onDisconnect.addListener(() => { if (line === port) line = null; });
  port.onMessage.addListener(m => { if (typeof m.keep === 'string') add(m.keep); else if (m.press) { light(Number(m.press)); const li = main.querySelector('[data-n="' + Number(m.press) + '"]'); if (li) li.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
});
async function beside() { try { await chrome.scripting.insertCSS({ target: { tabId }, css: behind(color) }); await chrome.scripting.executeScript({ target: { tabId }, func: inPage, args: [{ keep: Tx('SayKeepThisIdea', "Keep this idea"), lit: color('markerstrong')[0], blue: color('blue')[0] }] }); } catch (e) { /* a page Chrome lets nothing into: ideas are only listed here */ } }
const light = n => { if (n === lit) return; lit = n; for (const li of main.querySelectorAll('.idea[data-n]')) li.classList.toggle('lit', Number(li.dataset.n) === n); tell({ lit: n }); };
const bare = u => String(u || '').split('#')[0];
chrome.tabs.onUpdated.addListener((id, info, tab) => {
  if (id !== tabId || (!info.url && info.status !== 'complete') || !S.page) return;
  if (bare(tab.url) === bare(S.page.from)) { if (info.status === 'complete' && !S.done) beside(); return; }      // the same page, loaded again
  if (info.status !== 'complete' && tab.status !== 'complete') return;
  if (S.done || !S.ideas.length) start(); else { S.moved = true; draw(); }
});
chrome.tabs.onRemoved.addListener(id => { if (id === tabId) window.close(); });

// ---------- what is done ----------
function add(text) {
  const t = text.replace(/\s+/g, ' ').trim(); if (!t || S.done || !S.page || S.ideas.some(x => x.mine && x.t === t)) return;
  const x = { t, q: t.slice(0, 160), mine: true, on: true, kind: null, by: '', about: [], near: null, same: false }; S.ideas.push(x); if (t.length > LONG()) S.edit = S.ideas.length - 1; S.error = ''; draw(); say(Tx('SayIdeaIsKeptHere2mjl', "Idea {} is kept here", shown().length)); alike([x]);
  const last = main.querySelector('.idea[data-n="' + shown().length + '"]'); if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
// which of these may be on Mench already. Of a page only its member can open, only among the ideas they wrote themselves
async function alike(list) {
  if (!list.length || !S.look) return; const run = turn;
  try { const r = await snap('near', toNear(S, list, LONG())); if (run !== turn) return; nears(list, r); keepIt(); if (S.edit < 0) draw(); } catch (e) { /* said where it is put */ }
}
async function find() {
  if (S.reading || !S.look || !S.look.model) return; const run = turn; S.mode = 'ai'; S.reading = true; S.error = ''; draw();
  try {
    const r = await snap('read', toRead(S)); if (run !== turn) return; found(S, r); say(r.ideas.length === 1 ? Tx('Say1IdeaFound1a0n', "1 idea found") : Tx('SayIdeasFound1gn0', "{} ideas found", r.ideas.length));
  } catch (e) { if (run !== turn) return; S.error = e.message; }
  S.reading = false; draw();
}
async function put() {
  if (S.putting) return; if (S.edit >= 0) { S.edit = -1; } const run = turn; S.putting = true; S.menu = false; S.error = ''; draw();
  try {
    const r = await snap('put', { ...toPut(S), one: !KEPT });      // (one page alone: which others tell of the same is said with it)
    if (run !== turn) return; const on = shown().filter(x => x.on); S.done = { ...r, when: Date.now() }; S.was = [...(S.was || []), ...on.map((x, i) => ({ t: x.t, q: x.q, at: r.at[i] }))]; S.putting = false; keepIt(); main.scrollTop = 0; say(Tx('SayOnMench3uok', "On {Mench}"));
  } catch (e) { if (run !== turn) return; S.putting = false; S.error = e.message; }
  draw();
}
async function sideBySide() {
  const d = S.done, s = d.story, mine = s.stories.find(x => x.mine), box = $('storyname'); if (box) S.title = box.value.trim(); S.telling = true; S.error = ''; draw();
  try { const r = await snap('story', { who: S.who === 'all' || S.who === 'me' ? S.who : '@' + S.who, pages: [d.page.handle, ...(mine ? [] : s.articles.map(a => a.handle))], ...(mine ? { at: mine.hashtag } : { title: S.title || s.title }) }); S.told = r.at; } catch (e) { S.error = e.message; }
  S.telling = false; draw();
}
async function undo() {
  const d = S.done; S.error = ''; try { await snap('undo', { undo: d.undo }); S.done = null; S.was = S.was.slice(0, -d.at.length || undefined); keepIt(); const l = await ask(); if (l) S.look = l; } catch (e) { S.error = e.message; } draw();
}
// what Mench says of the page, or, of one only its member can open, no more than which AI and which spaces they have
const ask = () => snap('look', toLook(S));
async function lookUp() {
  const run = turn, l = await ask(); if (run !== turn) return; looked(S, l); draw(); if (S.ideas.length) alike(S.ideas.filter(x => x.mine));
  if (l.always && l.model && S.open === 'open' && !l.kept.length && S.page.text.length > 600) find();      // (as they chose. A page only they can open is sent to no AI unasked)
}
// one page of a website, as website.js keeps it here: what its reader changes is kept there too
const keepIt = () => { if (KEPT && (S.look || S.done)) chrome.storage.local.set({ [KEPT]: (({ page, open, look, names, ideas, who, mode, found, done, gone, was, seen }) => ({ page, open, look, names, ideas, who, mode, found, done, gone, was, seen }))(S) }).catch(() => {}); };
async function stored() {
  const had = (await chrome.storage.local.get(KEPT))[KEPT]; if (!had) return one(Hx('SayNothingIsKeptOfThisPage', "Nothing is kept of this page"), Hx('SayItWasPutOnMenchAWhileAgoOrLeftOut9qog', "It was put on {Mench} a while ago, or left out."));
  S = { ...fresh(), ...had }; const who = query.get('who'); if (S.look && (who === 'me' || who === 'all' || S.look.spaces.some(s => s.handle === who))) S.who = who; draw(); if (!S.done && S.look) alike(S.ideas.filter(x => x.on && !x.told));
}
async function start() {
  const run = ++turn; S = fresh(); lit = 0; marked = ''; bar.hidden = true;
  main.innerHTML = '<section><div class="bone" style="width:44%;height:22px"></div><div class="bone" style="width:92%;height:20px;margin-top:14px"></div><div class="bone" style="width:70%;height:32px;margin-top:16px"></div></section><section><div class="bone" style="height:92px"></div></section>';
  if (!me) return one(Hx('SayConnectThisBrowserToMench3hm0', "Connect this browser to {Mench}"), Hx('SayThenOnePressShowsWhatMenchKnowsOfAPageAndOne96q0', "Then one press shows what {Mench} knows of a page, and one more keeps what is new."), '<button class="pillbtn" data-do="connect">' + Hx('SayConnectToMench7nc1', "Connect to {Mench}") + '</button>');
  if (KEPT) return stored();
  let tab, got; try { tab = await chrome.tabs.get(tabId); } catch (e) { return one(Hx('SayNothingToSnap', "Nothing to snap"), Hx('SayThePageToSnapWasClosed31o6', "The page to snap was closed.")); }
  if (!/^https?:/.test(tab.url || '')) return one(Hx('SayNothingToSnap', "Nothing to snap"), Hx('SayOnlyAWebPageCanBeSnapped1tbu', "Only a web page can be snapped."));
  try { [{ result: got }] = await chrome.scripting.executeScript({ target: { tabId }, func: extract, args: [null, byWords()] }); } catch (e) { return one(Hx('SayNothingToSnap', "Nothing to snap"), Hx('SayChromeLetsNoExtensionReadThisPage6gcp', "{Chrome} lets no extension read this page.")); }
  if (run !== turn) return; if (!got) return one(Hx('SayNothingToSnap', "Nothing to snap"), Hx('SayThePageCouldNotBeRead6me0', "The page could not be read."));
  S.page = { ...analyze(got), from: tab.url, favicon: /^https:/.test(tab.favIconUrl || '') ? tab.favIconUrl : '' }; draw(); beside(); if (S.page.selection.length > 11) add(S.page.selection);
  const open = await openTo(S.page); if (run !== turn) return; S.open = open;
  try { await lookUp(); } catch (e) { if (run === turn) trouble(e); }
}
function trouble(e) {
  const old = e.data && e.data.again, gone = e.status === 401; if (gone) me = null;
  one(old || gone ? Hx('SayConnectThisBrowserAgain', "Connect this browser again") : Hx('SayThatDidNotWork', "That did not work"), esc(e.message), '<button class="pillbtn" data-do="' + (old || gone ? 'connect' : 'again') + '">' + (old || gone ? Hx('SayConnectToMench7nc1', "Connect to {Mench}") : Hx('SayTryAgain', "Try again")) + '</button>');
}

// ---------- presses ----------
const DOES = { find, put, undo, story: sideBySide, again: start, next: () => parent.postMessage({ next: true }, location.origin), site: () => chrome.tabs.create({ url: chrome.runtime.getURL('website.html?at=' + encodeURIComponent(S.page.url)) }), connect: () => chrome.runtime.sendMessage({ type: 'connect' }), all: () => { S.all = true; draw(); }, menu: () => { S.menu = !S.menu; foot(); const f = bar.querySelector('[aria-checked=true]'); if (f) f.focus(); },
  shut: () => { S.open = 'shut'; draw(); }, open: async () => { S.open = 'open'; draw(); try { await lookUp(); } catch (e) { trouble(e); } } };
document.addEventListener('click', () => setTimeout(keepIt, 0));
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (S.menu && !e.target.closest('.menu, .whom')) { S.menu = false; foot(); } if (!b) return; const d = b.dataset, x = i => S.ideas[Number(i)];
  if (d.do) return DOES[d.do]();
  if (d.mode) { S.mode = d.mode; S.edit = -1; return draw(); }
  if (d.who) { S.who = d.who; S.menu = false; draw(); const w = bar.querySelector('.whom'); if (w && !shut()) w.focus(); return; }
  if (d.go) { light(Number(d.go)); const k = shown()[Number(d.go) - 1]; return KEPT ? chrome.tabs.create({ url: S.page.url + (k && k.q ? '#:~:text=' + encodeURIComponent(k.q.slice(0, 90)) : '') }) : tell({ go: Number(d.go) }); }
  if (d.tick) { x(d.tick).on = !x(d.tick).on; draw(); const t = main.querySelector('[data-tick="' + d.tick + '"]'); if (t) t.focus(); return; }
  if (d.drop) { S.ideas.splice(Number(d.drop), 1); S.edit = -1; return draw(); }
  if (d.edit) { S.edit = Number(d.edit); return draw(); }
  if (d.same || d.other) { x(d.same || d.other).same = !!d.same; x(d.same || d.other).told = true; return draw(); }
  if (d.name) { const n = S.names[Number(d.name)]; if (n.want) { n.want = false; S.kinds = -1; } else if (n.kind) n.want = true; else S.kinds = S.kinds === Number(d.name) ? -1 : Number(d.name); return draw(); }      // (a name plain rules found: what it is, only its reader can say)
  if (d.kind) { const n = S.names[S.kinds], k = S.look.kinds.find(o => o.name === d.kind); Object.assign(n, { kind: k.name, hand: k.hand, want: true }); S.kinds = -1; return draw(); }
});
main.addEventListener('input', e => { if (e.target.dataset.words === undefined) return; const x = S.ideas[Number(e.target.dataset.words)]; x.t = e.target.value.replace(/\s+/g, ' '); const c = $('count'); c.innerHTML = counted(x.t); c.classList.toggle('long', x.t.length > LONG()); foot(); });
main.addEventListener('keydown', e => { if (e.target.dataset.words !== undefined && (e.key === 'Escape' || (e.key === 'Enter' && !e.isComposing))) { e.preventDefault(); e.target.blur(); } });
main.addEventListener('focusout', e => { if (e.target.dataset.words === undefined || !document.hasFocus()) return; const i = Number(e.target.dataset.words), x = S.ideas[i]; if (!x) return; x.t = x.t.trim(); if (!x.t) S.ideas.splice(i, 1); if (S.edit === i) S.edit = -1; setTimeout(() => { draw(); keepIt(); if (x.t) alike([x]); }, 120); });      // (the press that took it away is heard first)
main.addEventListener('change', async e => { if (e.target.dataset.always === undefined) return; const on = e.target.checked; S.look.always = on; try { await snap('always', { on }); } catch (x) { S.look.always = !on; S.error = x.message; draw(); } });
for (const [k, on] of [['mouseover', true], ['mouseleave', false]]) main.addEventListener(k, e => { const li = on && e.target.closest('.idea[data-n]'); light(li ? Number(li.dataset.n) : 0); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.menu) { S.menu = false; foot(); const w = bar.querySelector('.whom'); if (w) w.focus(); } });

(async () => {
  if (KEPT || !(await chrome.tabs.getCurrent())) document.body.classList.add('beside');      // (Chrome's own panel has its own head, with its own cross)
  await ready(); base = await server(); const a = await account(); me = a && a.member; document.title = Tx('SayMench', "{Mench}"); $('home').title = Tx('SayOpenMench678a', "Open {Mench}"); $('home').querySelector('span').textContent = Tx('SayMench', "{Mench}"); $('close').setAttribute('aria-label', Tx('SayClose', "Close"));
  $('who').innerHTML = me ? face(me, 22, true) + '<span>' + leads(base, me.handle) + '</span>' : ''; $('home').onclick = e => { e.preventDefault(); chrome.tabs.create({ url: base }); }; $('close').onclick = () => window.close();
  chrome.storage.onChanged.addListener(async c => { if (c.token) { const b = await account(); me = b && b.member; $('who').innerHTML = me ? face(me, 22, true) + '<span>' + leads(base, me.handle) + '</span>' : ''; if (me) start(); } });
  start();
})();
