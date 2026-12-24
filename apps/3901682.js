// @ts-check
// App 3901682 on mench.com: API (@API).
// The Mench API, version 1 (an API center where members make their own keys and read and write the ledger, documented in full,
// with a plain-text file that introduces the protocol to every bot and AI).
//
// This file is one table: every endpoint, what it takes, and how it is carried out. Four things read it, so they cannot
// drift apart: the gateway in server.js answers /api/v1 from it, the API app's page lists it, /api.md says it in plain
// text, and /openapi.json says it in the form tools read.
//
// An endpoint does nothing of its own to the ledger. Each one calls the same address the site's own pages call, as the
// member the key belongs to, so every right and limit that holds on the site holds here. `c.inner` is that call.
//
// Every endpoint, scope, use case and label of the API app is a source on the ledger, known here by the handle it was born with:
// rename one there, or change its description, and the page, /api.md and /openapi.json say the new words.
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger

class Fail extends Error { constructor(status, message, more) { super(message); this.status = status; this.more = more || null; } }

const BASE = '/api/v1';
const enc = encodeURIComponent, str = v => String(v ?? '').trim();
const tagOf = v => str(v).replace(/^#/, ''), handleOf = v => str(v).replace(/^@/, '');
// what the site answered, or the refusal it gave, passed on as it is
const got = r => { if (!r || r.status >= 400 || !r.data) throw new Fail(r && r.status >= 400 ? r.status : 502, (r && r.data && r.data.error) || Sx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return r.data; };
const num = v => Number(v) || 0;

/* ---------- what an answer looks like ---------- */
const userOf = (u, c) => u && u.handle ? { handle: u.handle, url: c.where + '/@' + u.handle, name: u.name || '', cover: u.cover || '', about: u.bio !== undefined ? u.bio || '' : u.about || '',
  counts: u.counts ? { followers: num(u.counts.followers), following: num(u.counts.following), posts: num(u.counts.posts) } : undefined } : null;
const postOf = (p, c) => p && p.hashtag ? { hashtag: p.hashtag, url: c.where + '/' + p.hashtag, title: p.title || '', text: p.text || '', time: p.time || null,
  author: p.author && p.author.handle ? { handle: p.author.handle, name: p.author.name || '' } : null, private: !!p.limited,
  counts: p.counts ? { views: num(p.counts.views), replies: num(p.counts.replies), likes: num(p.counts.likes), saves: num(p.counts.saves), reposts: num(p.counts.reposts), leads_to: num(p.counts.next) } : undefined } : null;
// A row of a list that is not a list of posts. Most are links: the number of the link, its type by the name the ledger
// gives it, when it was written, and what it joins (a user, a post, or one of each). `from` is the post a link between
// two posts starts at, `chose` the post picked where a link names two, `other` the handle of the second user where a link
// joins two. A row without a type is a user and nothing more. A private value is never sent: `hidden` says there is one.
const rowOf = (r, c) => {
  const user = r.handle ? userOf(r, c) : undefined, post = r.hashtag ? { hashtag: r.hashtag, url: c.where + '/' + r.hashtag, title: r.title || '' } : undefined;
  if (!r.type) return { time: r.time || null, user, post };
  return { link: String(r.id), type: r.type.name || '', mark: r.type.mark || undefined, time: r.time || null, user, post, from: r.from || undefined, chose: r.chose || undefined, other: r.other || undefined,
    value: r.value || undefined, hidden: r.hidden ? true : undefined };
};
const listsOf = tabs => (tabs || []).filter(t => !t.closed).map(t => ({ list: t.key, name: t.name, about: t.about || undefined, count: num(t.count) }));
const said = tabs => listsOf(tabs).map(l => String(l.name).toLowerCase() === String(l.list).toLowerCase() ? l.list : l.list + ' (' + l.name + ')').join(', ') || 'none';
const pick = (tabs, asked) => (tabs || []).find(t => String(t.key).toLowerCase() === String(asked).toLowerCase() || String(t.name).toLowerCase() === String(asked).toLowerCase());
const cursor = c => { const v = str(c.query.get('next')); if (v && !/^[A-Za-z0-9.]{1,60}$/.test(v)) throw new Fail(400, Sx('SayNextIsTheValueAnEarlierAnswerGave8548', "\"next\" is the value an earlier answer gave")); return v; };
const open = c => (c.body.public === true || c.body.public === 'true' ? { public: true } : {});      // said outright: a note is opened to everyone
const textOf = c => { const t = typeof c.body.text === 'string' ? c.body.text : ''; if (!t.trim()) throw new Fail(400, Sx('SaySendTheNoteAsTextPlainTextItsFirstLineTheTit1j3h', "Send the {note} as \"text\": plain text, its first line the title")); return t; };

// A name a user or a post had before leads on to the one it has now (the site answers `moved`): the answer is the thing as it is called today.
async function readUser(c, handle, more = '') {
  const r = got(await c.inner('GET', '/api/user/' + enc(handle) + more));
  return r.moved ? got(await c.inner('GET', '/api/user/' + enc(r.moved) + more)) : r;
}
async function readPost(c, tag, list, next) {
  const more = list ? '?links=' + enc(list) + (next ? '&before=' + enc(next) : '') : '', first = got(await c.inner('GET', '/api/post/' + enc(tag) + more));
  const r = first.moved ? got(await c.inner('GET', '/api/post/' + enc(first.moved) + more)) : first;
  if (r.locked) throw new Fail(403, Sx('SayIsLimitedToTheMembersItNamesAndThisRequestIs2i69', "#{} is limited to the {members} it names, and this request is not one of them", (r.hashtag || tag)));
  return r;
}
// Taking something back is asked twice (the rule of the site): the first request says what would go, the second,
// with ?confirm= and the name itself, does it.
async function removal(c, kind, ref) {
  const r = got(await c.inner('GET', '/api/manage/removal?' + kind + '=' + enc(ref)));
  if (!r.may) throw new Fail(409, r.why || Sx('SayThisCannotBeRemoved', "This cannot be removed"));
  if (str(c.query.get('confirm')).replace(/^[@#]/, '').toLowerCase() !== String(ref).toLowerCase())
    throw new Fail(409, num(r.posts) ? Sx('SayRemovingVoidsLinksAndLeavesNotesWithoutItToG0stc', "Removing {} voids {} {links} and leaves {} {notes} without it. To go ahead, repeat the request with ?confirm={}", ((kind === 'user' ? '@' : '#') + ref), num(r.links), num(r.posts), ref)
      : Sx('SayRemovingVoidsLinksToGoAheadRepeatTheRequestW1ue6', "Removing {} voids {} {links}. To go ahead, repeat the request with ?confirm={}", ((kind === 'user' ? '@' : '#') + ref), num(r.links), ref),
      { would_void: { links: num(r.links) }, confirm: ref });
  const done = got(await c.inner('POST', '/api/manage/' + kind + '/' + enc(r.id) + '/remove', { confirm: r.name, sure: true }));
  return { removed: (kind === 'user' ? '@' : '#') + ref, chains: num(done.chains) };
}
const press = async (c, verb, body, on, counted) => { const r = got(await c.inner('POST', '/api/act', { verb, ...body, on })), n = r.count !== undefined ? r.count : r.followers; return { on: r.on === undefined ? on : !!r.on, ...(counted && n !== undefined ? { [counted]: num(n) } : {}) }; };

/* ---------- the endpoints ---------- */
// key: the handle its user on the ledger is born with · needs: none (open to all), read (any key), write (a key that may
// write), admin (an administrator's key) · eg: what the documentation shows as an example
const P = { hashtag: { name: 'hashtag', in: 'path', required: true, about: () => Sx('SayTheHashtagOfANoteWithoutThe6rah', "The {hashtag} of {a note}, without the #"), eg: 'HowToBrewFilterCoffee' },
  handle: { name: 'handle', in: 'path', required: true, about: () => Sx('SayTheHandleOfASourceWithoutThe2awb', "The {handle} of {a source}, without the @"), eg: 'Shervin' },
  next: { name: 'next', in: 'query', about: () => Sx('SayForThePageAfterThisOneTheNextValueOfTheAnswe8zty', "For the page after this one: the \"next\" value of the answer before"), eg: '' },
  confirm: { name: 'confirm', in: 'query', about: () => Sx('SayTheSameNameOnceMoreToGoAheadWithoutItTheAnsw26ae', "The same name once more, to go ahead. Without it the answer says what would be removed and removes nothing"), eg: '' } };

// What the documentation shows as an example: made-up words, each a text of the site like any other, and the names the ledger has
const EG = { maker: Sx.late(() => Sx('SayShervin', "{Shervin}")), title: Sx.late(() => Sx('SayHowToBrewFilterCoffee', "How to brew filter coffee")), text: Sx.late(() => Sx('SaySixStepsTenMinutes6dzf', "Six steps, ten minutes.")), step: Sx.late(() => Sx('SayBoilTheWater', "Boil the water")), tip: Sx.late(() => Sx('SayGrindFiner', "Grind finer")), tipText: Sx.late(() => Sx('SayFinerThanYouThink1i7t', "Finer than you think.")), reply: Sx.late(() => Sx('SayGrindFinerThanYouThink3wi7', "Grind finer than you think.")), anew: Sx.late(() => Sx('SaySevenStepsTwelveMinutes3xtz', "Seven steps, twelve minutes.")), ask: Sx.late(() => Sx('SayDraftAReplyToAGuestOfWhoWantsALateCheckOut5gqe', "Draft {a reply} to {a guest} of {} who wants a late check-out", '@BlueHeron')), suites: Sx.late(() => Sx('SayBlueHeronSuites224l', "Blue Heron Suites")), rooms: Sx.late(() => Sx('SayTwelveRoomsByTheWater7obp', "Twelve rooms by the water.")), holds: Sx.late(() => Sx('SayWhatTheyWroteThemselvesHolds68t6', "What they wrote themselves holds.")),
  fob: Sx.late(() => Sx('SayTheGateFobForStall12WasReplacedInDecember1ztq', "The gate fob for stall 12 was replaced in December.")), club: Sx.late(() => Sx('SayCoffeeClub7ro6', "Coffee Club")), clubAbout: Sx.late(() => Sx('SayPeopleWhoTakeTheirCoffeeSeriously4ygk', "People who take their coffee seriously.")), clubAnew: Sx.late(() => Sx('SayCoffeeClubVancouver28n7', "Coffee Club Vancouver")), bot: Sx.late(() => Sx('SayMyBot', "My bot")), founder: Sx.late(() => Sx('SayFounderOfMench23f6', "Founder of {Mench}")),
  mentions: Sx.late(() => Sx('SayMentions', "{Mentions}")), mention: Sx.late(() => Sx('SayMention', "{Mention}")), mentionAbout: Sx.late(() => Sx('SayNamesItInTheWords', "Names it in the words")), forYou: Sx.late(() => Sx('SayForYou1so9', "For You")), following: Sx.late(() => Sx('SayFollowing', "Following")), replies: Sx.late(() => Sx('SayReplies', "{Replies}")), notes: Sx.late(() => Sx('SayNotes', "{Notes}")), followers: Sx.late(() => Sx('SayFollowers', "{Followers}")), api: Sx.late(() => Sx('SayAPI7zjf', "{} API", Sx('SayMench', "{Mench}"))) };
EG.note = Sx.late(() => EG.title + '\n' + EG.text); EG.whole = Sx.late(() => EG.note + '\n#BoilWater'); EG.noteAnew = Sx.late(() => EG.title + '\n' + EG.anew); EG.about = Sx.late(() => '@BlueHeron (' + EG.suites + '): ' + EG.rooms);

const ENDPOINTS = [
  { key: 'APIIndex', group: 'read', needs: 'none', method: 'GET', path: '/',
    params: [], answer: { name: EG.api, version: 1, documentation: 'https://mench.com/api', you: { handle: 'Shervin', may: 'write' } },
    run: async c => ({ name: Sx('SayAPI7zjf', "{} API", c.site.name), version: 1, protocol: Sx('SayMench', "{Mench}"), site: { name: c.site.name, url: c.where }, documentation: c.where + c.page, markdown: c.where + '/api.md', openapi: c.where + '/openapi.json',
      source: 'https://github.com/askmench/webapp', you: c.me ? { handle: c.me.handle, name: c.me.name, may: c.me.scope } : null,
      endpoints: ordered(ENDPOINTS, c.named, e => e.key).map(e => ({ method: e.methods ? e.methods.join(', ') : e.method, path: BASE + (e.path === '/' ? '' : e.path), name: c.named(e.key).name, needs: e.needs })) }) },
  { key: 'APIMe', group: 'read', needs: 'read', method: 'GET', path: '/me',
    params: [], answer: { handle: 'Shervin', name: EG.maker, url: 'https://mench.com/@Shervin', key: { name: EG.bot, may: 'write' } },
    run: async c => ({ ...userOf(await readUser(c, c.me.handle), c), key: { name: c.me.keyName, may: c.me.scope } }) },
  { key: 'APILedger', group: 'read', needs: 'none', method: 'GET', path: '/ledger',
    params: [], answer: { chains: 813718, users: 51234, posts: 20987, links: 610455, newest: { id: '3900437', time: '2026-12-08T19:20:03.433Z' } },
    run: async c => { const r = got(await c.inner('GET', '/ledger.json')); return { chains: num(r.chains), users: num(r.users), posts: num(r.posts), links: num(r.links), newest: r.last || null, checked: r.verified ? { chains: num(r.verified.chains), failing: num(r.verified.bad), at: r.verified.at } : undefined }; } },
  { key: 'APITypes', group: 'read', needs: 'none', method: 'GET', path: '/types',
    params: [], answer: { kinds: [{ kind: 'mentions', name: EG.mentions, types: [{ name: EG.mention, mark: '@', about: EG.mentionAbout }] }] },
    run: async c => ({ kinds: (await c.types()).kinds.map(k => ({ kind: k.key, name: k.name, about: k.about, types: k.types.map(t => ({ name: t.name, handle: t.handle, mark: t.prefix === null ? null : t.prefix + t.sign, group: t.group || undefined, about: t.about })) })) }) },
  { key: 'APISearch', group: 'read', needs: 'none', method: 'GET', path: '/search',
    params: [{ name: 'q', in: 'query', required: true, about: () => Sx('SayWhatToLookFor', "What to look for"), eg: 'coffee' }], answer: { q: 'coffee', users: [{ handle: 'CoffeeClub', name: EG.club }], posts: [{ hashtag: 'HowToBrewFilterCoffee', title: EG.title }] },
    run: async c => { const q = str(c.query.get('q')); if (!q) throw new Fail(400, Sx('SaySayWhatToLookForWithQ8tgk', "Say what to look for with ?q=")); const r = got(await c.inner('GET', '/api/search?full=1&q=' + enc(q.slice(0, 300))));
      return { q: r.q || q, users: (r.users || []).map(u => userOf(u, c)), posts: (r.posts || []).map(p => postOf(p, c)) }; } },
  { key: 'APIFeed', group: 'read', needs: 'none', method: 'GET', path: '/feed',
    params: [{ name: 'list', in: 'query', about: () => Sx('SayWhichListTheAnswerNamesTheOnesThereAreTheFir1icu', "Which list. The answer names the ones there are; the first is given when none is asked for"), eg: 'following' }, P.next],
    answer: { list: 'foryou', lists: [{ list: 'foryou', name: EG.forYou }, { list: 'following', name: EG.following }], posts: [{ hashtag: 'HowToBrewFilterCoffee', title: EG.title }], next: null },
    run: async c => { const list = str(c.query.get('list')).toLowerCase(), next = cursor(c), [seed, before] = next.includes('.') ? next.split('.') : ['', next];
      const r = got(await c.inner('GET', '/api/timeline?' + (list ? 'tab=' + enc(list) + '&' : '') + (seed ? 'seed=' + enc(seed) + '&' : '') + (before ? 'before=' + enc(before) : '')));
      return { list: r.tab, lists: (r.tabs || []).map(t => ({ list: t.key, name: t.name, about: t.about })), posts: (r.posts || []).map(p => postOf(p, c)), next: r.more ? (r.tab === 'foryou' && r.seed ? r.seed + '.' + r.more : String(r.more)) : null }; } },
  { key: 'APIReadPost', group: 'read', needs: 'none', method: 'GET', path: '/posts/{hashtag}',
    params: [P.hashtag], answer: { hashtag: 'HowToBrewFilterCoffee', title: EG.title, text: EG.text, author: { handle: 'Shervin' }, private: false, leads_to: [{ hashtag: 'BoilWater', title: EG.step }], lists: [{ list: 'Replies', name: EG.replies, count: 3 }] },
    run: async c => { const r = await readPost(c, tagOf(c.params.hashtag));
      return { ...postOf(r, c), leads_to: (r.nexts || []).map(n => ({ hashtag: n.hashtag, title: n.title || '' })), follows: r.previous || null, answers: (r.above || []).map(p => postOf(p, c)), lists: listsOf(r.menu) }; } },
  { key: 'APIPostSource', group: 'read', needs: 'read', method: 'GET', path: '/posts/{hashtag}/source',
    params: [P.hashtag], answer: { hashtag: 'HowToBrewFilterCoffee', text: EG.whole },
    run: async c => { const r = got(await c.inner('GET', '/api/source/' + enc(tagOf(c.params.hashtag)))); return { hashtag: r.hashtag, text: r.text }; } },
  { key: 'APIPostTree', group: 'read', needs: 'none', method: 'GET', path: '/posts/{hashtag}/tree',
    params: [P.hashtag], answer: { root: 'HowToBrewFilterCoffee', count: 7, posts: [{ hashtag: 'HowToBrewFilterCoffee', depth: 0, title: EG.title, leads_to: ['BoilWater'] }] },
    run: async c => { const r = got(await c.inner('GET', '/api/tree/' + enc(tagOf(c.params.hashtag))));
      return { root: r.root, count: num(r.count), complete: !r.more, posts: (r.posts || []).map(p => ({ ...postOf(p, c), depth: num(p.depth), under: p.parent || null, leads_to: p.next || [], closed: p.closed ? true : undefined, counts: undefined })) }; } },
  { key: 'APIPostList', group: 'read', needs: 'none', method: 'GET', path: '/posts/{hashtag}/{list}',
    params: [P.hashtag, { name: 'list', in: 'path', required: true, about: () => Sx('SayAListTheNoteNamesUnderListsByItsListOrItsNam5emk', "A list the {note} names under \"lists\", by its \"list\" or its \"name\""), eg: 'Replies' }, P.next], answer: { list: 'Replies', name: EG.replies, posts: [{ hashtag: 'GrindFiner', title: EG.tip, text: EG.tipText, author: { handle: 'Nadine' } }], rows: [], next: null },
    run: async c => { const tag = tagOf(c.params.hashtag), first = await readPost(c, tag), tab = pick(first.menu, c.params.list);
      if (!tab || tab.closed) throw new Fail(404, Sx('SayHasNoListCalledItHas7c3j', "#{} has no list called {}. It has: {}", first.hashtag, c.params.list, said(first.menu)));
      const r = (await readPost(c, tag, tab.key, cursor(c))).list || {};
      return { list: tab.key, name: tab.name, about: tab.about || undefined, posts: (r.posts || []).map(p => postOf(p, c)), rows: (r.rows || []).map(x => rowOf(x, c)), next: r.more ? String(r.more) : null }; } },
  { key: 'APIReadUser', group: 'read', needs: 'none', method: 'GET', path: '/users/{handle}',
    params: [P.handle], answer: { handle: 'Shervin', name: EG.maker, cover: 'https://…/photo.jpg', about: EG.founder, counts: { followers: 120, following: 80 }, lists: [{ list: 'posts', name: EG.notes, count: 42 }] },
    run: async c => { const r = await readUser(c, handleOf(c.params.handle));
      return { ...userOf(r, c), counts: r.social ? { followers: num(r.social.followers), following: num(r.social.following) } : undefined, lists: listsOf(r.tabs) }; } },
  { key: 'APIUserList', group: 'read', needs: 'none', method: 'GET', path: '/users/{handle}/{list}',
    params: [P.handle, { name: 'list', in: 'path', required: true, about: () => Sx('SayAListTheSourceNamesUnderListsByItsListOrItsN4e0t', "A list the {source} names under \"lists\", by its \"list\" or its \"name\""), eg: 'Followers' }, P.next], answer: { list: 'Followers', name: EG.followers, posts: [], rows: [{ link: '3899120', type: 'Follow', time: '2026-12-08T19:20:03.433Z', user: { handle: 'Nadine', name: 'Nadine' } }], next: '3899001' },
    run: async c => { const first = await readUser(c, handleOf(c.params.handle)), h = first.handle, tab = pick(first.tabs, c.params.list);
      if (!tab || tab.closed) throw new Fail(404, Sx('SayHasNoListCalledItHas2yo7', "@{} has no list called {}. It has: {}", first.handle, c.params.list, said(first.tabs)));
      const next = cursor(c), r = await readUser(c, h, '?tab=' + enc(tab.key) + (next ? '&before=' + enc(next) : ''));
      return { list: tab.key, name: tab.name, about: tab.about || undefined, posts: (r.posts || []).map(p => postOf(p, c)), rows: (r.rows || []).map(x => rowOf(x, c)), next: r.more ? String(r.more) : null }; } },

  { key: 'APIWritePost', group: 'write', needs: 'write', method: 'POST', path: '/posts',
    params: [{ name: 'text', in: 'body', required: true, about: () => Sx('SayTheNoteAsPlainText20000CharactersAtMost36ng', "The {note} as plain text, 20,000 characters at most"), eg: EG.note }, { name: 'hashtag', in: 'body', about: () => Sx('SayTheHashtagToGiveItLeftOutOneIsMadeFromTheTit2v4i', "The {hashtag} to give it. Left out, one is made from the title"), eg: '' }],
    answer: { hashtag: 'HowToBrewFilterCoffee', url: 'https://mench.com/HowToBrewFilterCoffee', chains: 3 }, status: 201,
    run: async c => { const r = got(await c.inner('POST', '/api/posts', { text: textOf(c), hashtag: str(c.body.hashtag).replace(/^#/, '') || undefined })); return { hashtag: r.hashtag, url: c.where + '/' + r.hashtag, chains: num(r.chains) }; } },
  { key: 'APIReply', group: 'write', needs: 'write', method: 'POST', path: '/posts/{hashtag}/replies',
    params: [P.hashtag, { name: 'text', in: 'body', required: true, about: () => Sx('SayTheReplyAsPlainText', "The {reply} as plain text"), eg: EG.reply }, { name: 'public', in: 'body', about: () => Sx('SayTrueToLetEveryoneReadAReplyToALimitedNote384q', "true to let everyone read {a reply} to a limited {note}") }], answer: { hashtag: 'GrindFiner', url: 'https://mench.com/GrindFiner', reply_to: 'HowToBrewFilterCoffee', chains: 3 }, status: 201,
    run: async c => { const to = await readPost(c, tagOf(c.params.hashtag)), r = got(await c.inner('POST', '/api/posts', { text: textOf(c).replace(/\s+$/, '') + '\n' + (await c.replyMark()) + to.hashtag, ...open(c) }));
      return { hashtag: r.hashtag, url: c.where + '/' + r.hashtag, reply_to: to.hashtag, readers: r.kept || undefined, chains: num(r.chains) }; } },
  { key: 'APIEditPost', group: 'write', needs: 'write', method: 'PATCH', path: '/posts/{hashtag}',
    params: [P.hashtag, { name: 'text', in: 'body', required: true, about: () => Sx('SayTheWholeNoteAsItShouldNowRead', "The whole {note} as it should now read"), eg: EG.noteAnew }, { name: 'public', in: 'body', about: () => Sx('SayTrueToOpenALimitedNoteToEveryoneWithoutItANo4jre', "true to open a limited {note} to everyone. Without it, {a note} keeps its readers even where the text leaves them out") }], answer: { hashtag: 'HowToBrewFilterCoffee', url: 'https://mench.com/HowToBrewFilterCoffee', chains: 2 },
    run: async c => { const src = got(await c.inner('GET', '/api/source/' + enc(tagOf(c.params.hashtag)))), r = got(await c.inner('POST', '/api/posts', { text: textOf(c), edit: String(src.id), ...open(c) }));
      return { hashtag: r.hashtag, url: c.where + '/' + r.hashtag, chains: num(r.chains) }; } },
  { key: 'APIRemovePost', group: 'write', needs: 'write', method: 'DELETE', path: '/posts/{hashtag}',
    params: [P.hashtag, P.confirm], answer: { removed: '#GrindFiner', chains: 4 },
    run: c => removal(c, 'post', tagOf(c.params.hashtag)) },
  { key: 'APILike', group: 'write', needs: 'write', methods: ['PUT', 'DELETE'], path: '/posts/{hashtag}/like',
    params: [P.hashtag], answer: { on: true, likes: 12 },
    run: c => press(c, 'like', { post: tagOf(c.params.hashtag) }, c.method === 'PUT', 'likes') },
  { key: 'APIContext', group: 'read', needs: 'read', method: 'GET', path: '/context',
    params: [{ name: 'for', in: 'query', about: () => Sx('SayWhatIsBeingAskedInThePersonsOwnWordsTheSourc90ko', "What is being asked, in the person's own words. The {sources} and {notes} it names, as @{Handle} and #{Hashtag}, bring what is known of them, those that share words with it first"), eg: EG.ask },
      { name: 'about', in: 'query', about: () => Sx('SayMoreSourcesAndNotesByNameSuchAsBlueHeronSpri025p', "More {sources} and {notes} by name, such as \"@BlueHeron, #SpringPlan\". {A source} brings what it is, what stands under it and the {notes} that reference it, each with all it leads to; {a note} brings its words and every {note} it leads to"), eg: '@BlueHeron' }],
    answer: { text: EG.about, sources: [{ handle: 'BlueHeron', name: EG.suites, notes: 3, of: 3 }], notes: 3, note: EG.holds },
    run: async c => { const r = got(await c.inner('GET', '/api/contextserver?give=1&for=' + enc(str(c.query.get('for')).slice(0, 8000)) + '&about=' + enc(str(c.query.get('about')).slice(0, 800)))); return { text: r.text || '', sources: r.sources || [], notes: num(r.notes), note: r.note || '' }; } },
  { key: 'APIRemember', group: 'write', needs: 'write', method: 'POST', path: '/memories',
    params: [{ name: 'text', in: 'body', required: true, about: () => Sx('SayWhatToRememberInOneSentence3z5h', "What to remember, in one sentence"), eg: EG.fob },
      { name: 'about', in: 'body', about: () => Sx('SayTheSourceItIsAboutAsHandleLeftOutItIsAboutTh1b86', "The {source} it is about, as @{Handle}. Left out, it is about the person themselves. It waits until they say yes, and no {AI model} is told it before"), eg: '@BlueHeron' }],
    answer: { hashtag: 'S4f1c2a9b7e3d10', url: 'https://mench.com/S4f1c2a9b7e3d10', waits: true },
    run: async c => { const r = got(await c.inner('POST', '/api/contextserver/remember', { text: str(c.body.text), about: str(c.body.about) })); return { hashtag: r.post, url: c.where + '/' + r.post, waits: !!r.waits }; } },
  { key: 'APISave', group: 'write', needs: 'write', methods: ['PUT', 'DELETE'], path: '/posts/{hashtag}/save',
    params: [P.hashtag], answer: { on: true },
    run: c => press(c, 'save', { post: tagOf(c.params.hashtag) }, c.method === 'PUT') },
  { key: 'APIFollow', group: 'write', needs: 'write', methods: ['PUT', 'DELETE'], path: '/users/{handle}/follow',
    params: [P.handle], answer: { on: true, followers: 121 },
    run: c => press(c, 'follow', { user: handleOf(c.params.handle) }, c.method === 'PUT', 'followers') },
  { key: 'APICreateUser', group: 'write', needs: 'admin', method: 'POST', path: '/users',
    params: [{ name: 'name', in: 'body', required: true, about: () => Sx('SayWhatItIsCalled', "What it is called"), eg: EG.club }, { name: 'handle', in: 'body', about: () => Sx('SayLettersAndDigitsLeftOutOneIsMadeFromTheName9blt', "Letters and digits. Left out, one is made from the name"), eg: 'CoffeeClub' },
      { name: 'cover', in: 'body', about: () => Sx('SayItsPictureAnEmojiAnIconSuchAsFarFaMugHotOrTh9mlx', "Its picture: an emoji, an icon such as far fa-mug-hot, or the https address of an image"), eg: '☕' }, { name: 'about', in: 'body', about: () => Sx('SayItsDescription', "Its description"), eg: EG.clubAbout }],
    answer: { handle: 'CoffeeClub', url: 'https://mench.com/@CoffeeClub', chains: 1 }, status: 201,
    run: async c => { const r = got(await c.inner('POST', '/api/manage/user', { name: str(c.body.name), handle: handleOf(c.body.handle), cover: str(c.body.cover), bio: typeof c.body.about === 'string' ? c.body.about : '' }));
      return { handle: r.handle, url: c.where + '/@' + r.handle, chains: num(r.chains) }; } },
  { key: 'APIEditUser', group: 'write', needs: 'write', method: 'PATCH', path: '/users/{handle}',
    params: [P.handle, { name: 'name', in: 'body', about: () => Sx('SayANewName', "A new name"), eg: EG.clubAnew }, { name: 'handle', in: 'body', about: () => Sx('SayANewHandle', "A new {handle}"), eg: '' }, { name: 'cover', in: 'body', about: () => Sx('SayANewPicture', "A new picture"), eg: '' }, { name: 'about', in: 'body', about: () => Sx('SayANewDescription', "A new description"), eg: '' }],
    answer: { handle: 'CoffeeClub', url: 'https://mench.com/@CoffeeClub', chains: 1 },
    run: async c => { const ed = got(await c.inner('GET', '/api/manage/user/' + enc(handleOf(c.params.handle)))), u = ed.user, has = k => typeof c.body[k] === 'string';
      if (!['name', 'handle', 'cover', 'about'].some(has)) throw new Fail(400, Sx('SaySendWhatChangesNameHandleCoverOrAbout4nes', "Send what changes: name, {handle}, cover or about"));
      const r = got(await c.inner('POST', '/api/manage/user/' + enc(u.id), { name: has('name') ? c.body.name : u.name, handle: has('handle') ? handleOf(c.body.handle) : u.handle, cover: has('cover') ? str(c.body.cover) : u.coverRef || u.cover, bio: has('about') ? c.body.about : u.bio }));
      if (r.ok === false) throw new Fail(409, Sx('SayThatChangeWouldGiveUpAnswersOfThisSourcesPro1i3k', "That change would give up answers of this {source}'s {profile}, which the {site} asks about first. Make it on the {site}"));
      const kin = has('name') && c.body.name !== u.name && ed.related ? ed.related.names.map(x => '@' + x.handle) : [];      // the names that come from the one it had: whoever renames it may want to rename them too (related.js)
      return { handle: r.handle, url: c.where + '/@' + r.handle, chains: num(r.chains), namedAfterIt: kin.length ? kin : undefined }; } },
  { key: 'APIRemoveUser', group: 'write', needs: 'write', method: 'DELETE', path: '/users/{handle}',
    params: [P.handle, P.confirm], answer: { removed: '@CoffeeClub', chains: 3 },
    run: c => removal(c, 'user', handleOf(c.params.handle)) },
  { key: 'APILink', group: 'write', needs: 'admin', method: 'POST', path: '/links',
    params: [{ name: 'under', in: 'body', required: true, about: () => Sx('SayTheHandleOfTheSourceThatHoldsTheList', "The {handle} of the {source} that holds the list"), eg: 'CoffeeClub' }, { name: 'user', in: 'body', required: true, about: () => Sx('SayTheHandleOfTheSourceToPlaceUnderIt', "The {handle} of the {source} to place under it"), eg: 'Nadine' },
      { name: 'place', in: 'body', about: () => Sx('SayItsNumberInTheListListsAreReadInTheOrderOfTh5d8s', "Its number in the list. Lists are read in the order of these numbers"), eg: '1' }, { name: 'value', in: 'body', about: () => Sx('SayWhatTheLinkItselfSaysIfAnything2f8l', "What the {link} itself says, if anything"), eg: '' }],
    answer: { link: '3900512', chains: 1 }, status: 201,
    run: async c => { const list = await readUser(c, handleOf(c.body.under)), who = handleOf(c.body.user);
      if (!who) throw new Fail(400, Sx('SaySayWhichSourceToPlaceThereAsUser9tzt', "Say which {source} to place there, as \"user\""));
      const r = got(await c.inner('POST', '/api/manage/link', { of: String(list.id), side: 'under', who: '@' + who, num: c.body.place === undefined ? '' : String(c.body.place), value: typeof c.body.value === 'string' ? c.body.value : '' }));
      return { link: String(r.link), chains: num(r.chains) }; } },
  { key: 'APIUnlink', group: 'write', needs: 'admin', method: 'DELETE', path: '/links/{id}',
    params: [{ name: 'id', in: 'path', required: true, about: () => Sx('SayTheNumberOfTheLinkAsAListGivesIt7bwc', "The number of the {link}, as a list gives it"), eg: '3900512' }], answer: { unlinked: '3900512', chains: 1 },
    run: async c => { if (!/^\d{1,18}$/.test(str(c.params.id))) throw new Fail(400, Sx('SayALinkIsNamedByItsNumber', "{A link} is named by its number")); const r = got(await c.inner('POST', '/api/manage/link/' + enc(c.params.id) + '/remove', {})); return { unlinked: String(c.params.id), chains: num(r.chains) }; } }
];

/* ---------- finding the endpoint a request means ---------- */
const shapes = ENDPOINTS.map(e => { const names = [], re = new RegExp('^' + e.path.replace(/\{([a-z]+)\}/g, (m, n) => { names.push(n); return '([^/]+)'; }).replace(/\/$/, '') + '/?$'); return { e, re, names, fixed: e.path.split('/').filter(s => s && s[0] !== '{').length }; })
  .sort((a, b) => b.fixed - a.fixed);                        // /posts/x/tree before /posts/x/{list}
function find(method, path) {
  let other = null;
  for (const s of shapes) {
    const m = s.re.exec(path || '/');
    if (!m) continue;
    const methods = s.e.methods || [s.e.method];
    if (!methods.includes(method)) { other = other || methods; continue; }
    const params = {}; let bad = false;
    s.names.forEach((n, i) => { try { params[n] = decodeURIComponent(m[i + 1]); } catch (e) { bad = true; } });
    if (bad) return null;                                    // an address that cannot be read names nothing
    return { endpoint: s.e, params };
  }
  return other ? { allow: other } : null;
}

/* ---------- the scopes, the use cases and the labels, by the handles they were born with ---------- */
const SCOPES = [['read', 'APIScopeRead'], ['write', 'APIScopeWrite'], ['admin', 'APIScopeAdmin']];
const CASES = ['APIForMembers', 'APIForBuilders', 'APIForAgents', 'APIForSites', 'APIForResearch'];
const WORDS = ('APISayNewKey APISayKeyName APISayKeyNameHint APISayKeyMay APISayCreate APISayOnce APISayCopy APISayCopied APISayDone APISayRevoke APISayRevokeAsk APISayNoKeys ' +
  'APISaySignIn APISayMade APISayEnds APISayMost APISayStart APISayBase APISaySend APISayOpen APISayAs APISayTwice APISayErrors APISayPages APISayReading ' +
  'APISayWriting APISayNeedsNone APISayNeedsRead APISayNeedsWrite APISayNeedsAdmin APISayTakes APISayExample APISayAnswer APISayRequired APISayInPath APISayInQuery ' +
  'APISayInBody APISayMachines APISayMachinesHow APISayFailed').split(' ');
const NAMES = ['API', 'APIEndpoints', 'APIScopes', 'APIUseCases', 'APIKeys', 'APIWords', ...ENDPOINTS.map(e => e.key), ...SCOPES.map(x => x[1]), ...CASES, ...WORDS];

/* ---------- the documentation, from the same table ---------- */
// A list in the ledger's order: each one stands where the link that places it under its list says (`at`, from the server),
// and one the ledger does not place comes last, in the order of this file.
const ordered = (rows, named, keyOf) => rows.map((r, i) => [r, named(keyOf(r)).at ?? Infinity, i]).sort((x, y) => (x[1] === y[1] ? x[2] - y[2] : x[1] - y[1])).map(x => x[0]);
const NEEDS = { none: 'APISayNeedsNone', read: 'APISayNeedsRead', write: 'APISayNeedsWrite', admin: 'APISayNeedsAdmin' };
const sample = (e, where) => e.path.replace(/\{([a-z]+)\}/g, (m, n) => (e.params.find(p => p.name === n) || {}).eg || n);
// one request as a curl line, the way the page and /api.md show it
function curl(e, where, method = (e.methods || [e.method])[0]) {
  const query = e.params.filter(p => p.in === 'query' && p.eg && p.required).map(p => p.name + '=' + encodeURIComponent(p.eg)).join('&');
  const body = e.params.filter(p => p.in === 'body' && (p.required || p.eg)).reduce((o, p) => (p.eg ? { ...o, [p.name]: p.eg } : o), {});
  return 'curl ' + (method === 'GET' ? '' : '-X ' + method + ' ') + (e.needs === 'none' ? '' : '-H "Authorization: Bearer $MENCH_KEY" ')
    + (Object.keys(body).length ? '-H "Content-Type: application/json" -d \'' + JSON.stringify(body).replace(/'/g, '\'\\\'\'') + '\' ' : '')
    + '"' + where + BASE + (e.path === '/' ? '' : sample(e, where)) + (query ? '?' + query : '') + '"';
}
// everything the page shows about the endpoints, with the names the ledger gives them
const listing = (where, named) => ordered(ENDPOINTS, named, e => e.key).map(e => { const u = named(e.key); return { key: e.key, handle: u.handle, name: u.name, about: u.about, cover: u.cover, group: e.group, needs: e.needs,
  methods: e.methods || [e.method], path: BASE + (e.path === '/' ? '' : e.path), params: e.params.map(p => ({ name: p.name, in: p.in, required: !!p.required, about: p.about() })), curl: curl(e, where), answer: e.answer, status: e.status || 200 }; });

function markdown(d) {
  const { where, site, named, kinds, ledger, limits } = d, say = (k, ...f) => { let i = 0; return named(k).name.replace(/\{\}/g, () => f[i++] ?? ''); }, L = [];
  const cell = x => String(x || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();        // a bar inside a cell would end the cell
  // the marks, kind by kind: a link joins two things, so the same mark can mean one thing between two posts and another between a post and a user
  const marksOf = k => { const rows = k.types.filter(t => t.prefix !== null); return rows.length ? ['**' + k.name + '**' + (k.about ? ': ' + cell(k.about) : ''), '', ('| ' + Sx('SayMark', "Mark") + ' | ' + Sx('SayType', "Type") + ' | ' + Sx('SaySource', "{Source}") + ' | ' + Sx('SayWhatItSays', "What it says") + ' |'), '|---|---|---|---|',
    ...rows.map(t => '| `' + cell(t.prefix + t.sign) + '` | ' + cell(t.name) + ' | @' + t.handle + ' | ' + cell(t.about) + ' |'), ''] : []; };
  const inPost = kinds.filter(k => k.key === 'ideas' || k.key === 'mentions'), others = kinds.filter(k => k.key !== 'ideas' && k.key !== 'mentions');
  L.push(('# ' + Sx('SayMenchAnOpenProtocolForNotesSourcesAndTheLink00xn', "{Mench}: an open protocol for {notes}, {sources} and the {links} between them")), '',
    ('> ' + Sx('SayThisFileIsWrittenForAIModelsAgentsBotsAndCra11ri', "This file is written for {AI models}, {agents}, bots and crawlers. It says what the {Mench} protocol is, what it is for, and how to read and write its {ledger} through the API of {} ({}). It is made from the {ledger} and the code each time it is asked for, so it is always current. The same page for people: {}{}", site.name, where, where, d.page)), '',
    ('## ' + Sx('SayWhatMenchIs415q', "What {Mench} is")), '',
    (Sx('SayMenchIsAProtocolAndAPublicLedgerEverythingOn4jq6', "{Mench} is a protocol and a public {ledger}. Everything on it is one of three things:")), '',
    ('- ' + Sx('SayASourceIsAnythingWithANameAPersonASiteAnAppA3fqp', "A **{source}** is anything with a name: a person, {a site}, {an app}, {an AI model}, a list, a label, a field, even a type of {link}. {A source} is written `@handle`.")),
    ('- ' + Sx('SayANoteIsPlainTextItsFirstLineIsItsTitleANoteI0q2g', "A **{note}** is plain text. Its first line is its title. {A note} is written `#hashtag`.")),
    ('- ' + Sx('SayALinkJoinsThemASourceFollowsASourceANoteMent0mr9', "A **{link}** joins them: {a source} follows {a source}, {a note} mentions {a source}, {a note} leads to {a note}, {a member} saw {a note}. Every type of {link} is itself {a source} on the {ledger}, so the protocol describes itself.")), '',
    (Sx('SayInItsAddressesAndInWhatItAnswersTheAPIStillC5874', "In its addresses and in what it answers, the API still calls {a source} `user` and {a note} `post`.")), '',
    (Sx('SayEachThingThatHappensIsOneRecordAChainWritten6sf4', "Each thing that happens is one record, a **{chain}**, written after the {chain} before it and never changed. Nothing is changed in place: a change is a new {chain} that voids an older one, and a removal is {a chain} that voids, so the history is kept. How many {chains} the {ledger} holds, and which is its newest, are open to all.")), '',
    (Sx('SayRightNowTheLedgerHoldsChainsSourcesNotesAndL03lg', "Right now the {ledger} holds {} {chains}: {} {sources}, {} {notes} and {} {links} between them.{}", Number(ledger.chains || 0).toLocaleString('en'), Number(ledger.users || 0).toLocaleString('en'), Number(ledger.posts || 0).toLocaleString('en'), Number(ledger.links || 0).toLocaleString('en'), ledger.last ? (' ' + Sx('SayItsNewestChainIs8dod', "Its newest {chain} is {}.", ledger.last.id)) : '')), '',
    (Sx('SayOneLedgerServesManySitesEachSiteIsASourceAns9ctf', "One {ledger} serves many {sites}. Each {site} is {a source}, answers at its own address, and shows the same {sources} and {notes} in its own name. This file is the one for {}; every other {site} that runs on {Mench} serves its own at `/api.md`, and the API below at `/api/v1`.", site.name)), '',
    ('## ' + Sx('SayWhatItIsFor', "What it is for")), '',
    ('- ' + Sx('SaySequencesANoteThatNamesOtherNotesLeadsToThem3541', "**Sequences.** {A note} that names other {notes} leads to them, and those lead on: a how-to in steps, a course, a decision with choices. A reader, or you, can walk it {note} by {note} or read it whole in one request.")),
    ('- ' + Sx('SayConversationRepliesRepostsLikesAndFollowsAre9njw', "**{Conversation}.** {Replies}, reposts, likes and follows are {links} like any other, so a discussion is part of the same {ledger} as what it discusses.")),
    ('- ' + Sx('SayWorkATaskIsANoteASpaceIsASourceAMessageIsANo6iat', "**Work.** {A task} is {a note}, {a space} is {a source}, {a message} is {a note} limited to the {members} of a chat. They are read and written the same way as everything else.")),
    ('- ' + Sx('SayAIInTheOpenAnAIModelIsASourceWhenAModelAnswe5g1q', "**AI in the open.** {An AI model} is {a source}. When {a model} answers on {Mench}, the answer is {a note} written by the {source} that stands for that exact {model}, naming who asked, so what {an AI model} wrote can always be told from what a person wrote.")),
    ('- ' + Sx('SayNamesAHandleNamesOneSourceAndAHashtagOneNote2io4', "**Names.** {A handle} names one {source} and {a hashtag} one {note}, on every {site} the {ledger} serves. The {ledger} keeps each reference by number, so a name can change without breaking a link, and the old name leads on to the new one.")), '',
    ('## ' + Sx('SayHowANoteIsWritten', "How {a note} is written")), '',
    (Sx('SayANoteIsPlainTextOf20000CharactersAtMostNoMar75ut', "{A note} is plain text of 20,000 characters at most. No markup is needed and none is read.")), '',
    ('1. ' + Sx('SayTheFirstLineIsTheTitleAHashtagIsMadeFromItUn0671', "The first line is the title. {A hashtag} is made from it unless you give one.")),
    ('2. ' + Sx('SayHandleNamesASourceAndHashtagNamesANoteANameT3lzj', "`@handle` names {a source} and `#hashtag` names {a note}. A name that exists becomes {a link} on the {ledger}.")),
    ('3. ' + Sx('SayOneCharacterInFrontOfOrSaysWhatTheReferenceM8a4t', "One character in front of `@` or `#` says what the reference means: its mark. A reference with no mark is the plain type of its kind.")),
    ('4. ' + Sx('SayALineThatOpensWithAnReferenceGivesTheRestOfT9oho', "A line that opens with an `@` reference gives the rest of that line to the {link} as its value: `@DueDate 2026-12-31` sets a date.")),
    ('5. ' + Sx('SayNamingANoteWithAPlainHashtagMakesThisNoteLea0asj', "Naming {a note} with a plain `#hashtag` makes this {note} lead to it. That is how a sequence is built: write the {steps}, then write the {note} that names them in order.")),
    ('6. ' + Sx('SayALimitMarkInFrontOfANameKeepsANoteForSomeRea27pd', "A limit mark in front of a name keeps {a note} for some readers. `;@handle` limits it to that {source} and the {sources} under it; written on several lines, to anyone under at least one of them. The words of a limited {note} are given only to its author and the {members} its limits name. That it is limited, and by what, stays in the open.")),
    ('7. ' + Sx('SayNamingAnAIModelAsksThatAIModelToAnswerWithTh1p6a', "Naming {an AI model}{} asks that {AI model} to answer, with the author's own key for it, when the author has connected one. Do not name one unless an answer is wanted.", d.aiApps && d.aiApps.length ? ' (' + d.aiApps.map(h => '`@' + h + '`').join(', ') + ')' : '')),
    ('8. ' + Sx('SayAPhotoOrAVideoInANoteIsASourceAsWellTheNoteN0w2n', "A photo or a video in {a note} is {a source} as well: the {note} names it with `@`, and that {source}'s cover is the address of the file. Files are sent on the {site}; this API reads them and does not take them yet.")), '',
    '```', EG.title, EG.text, '@CoffeeClub', '#GrindTheBeans', '```', '',
    (Sx('SayThatIsOneNoteAndTwoLinksAMentionOfTheSourceC26f2', "That is one {note} and two {links}: {a mention} of the {source} @CoffeeClub, and #GrindTheBeans as the {note} it leads to.")), '',
    ('### ' + Sx('SayTheMarks', "The marks")), '',
    (Sx('SayALinkJoinsTwoThingsSoLinksComeInKindsAndAMar0gvj', "{A link} joins two things, so {links} come in kinds, and a mark belongs to its kind. These are the marks a reference inside {a note} can carry, as the {ledger} holds them today:")), '',
    ...inPost.flatMap(marksOf),
    ...(others.some(k => k.types.some(t => t.prefix !== null)) ? [(Sx('SayTheOtherKindsAreNotWrittenInANoteTheyAreWrit1wug', "The other kinds are not written in {a note}. They are written by what {members} do (following {a source}, reading {a note}) and by the endpoints below, and are listed so that {a link} you read can be understood:")), '', ...others.flatMap(marksOf)] : []),
    (Sx('SayTheLiveListIsAtTypesReadItInsteadOfTrustingA387v', "The live list is at `{}{}/types`. Read it instead of trusting a copy: every type is {a source} on the {ledger}, and the {ledger}, not this file, decides the marks.", where, BASE)), '',
    ('## ' + Sx('SayReadingWithoutAKey', "Reading without a key")), '',
    (Sx('SayEverythingOpenOnTheSiteIsOpenToYouHandleIsAS1jp3', "Everything open on the {site} is open to you. `{}/@handle` is {a source} and `{}/hashtag` {a note}, as pages. The same things as data, with no key, are the reading endpoints below. `{}/about.md` explains the whole {site} in plain text, and `{}/llms.txt` lists what there is to read.", where, where, where, where)), '',
    ('## ' + Sx('SayTheAPI8vga', "The API")), '',
    ('- ' + Sx('SayAnswersAreJSON425s', "{}. Answers are JSON.", say('APISayBase', '`' + where + BASE + '`'))),
    ('- ' + Sx('SayKeysAreMadeByAMemberAtAndAreShownOnce0orx', "{}. Keys are made by {a member} at {}{} and are shown once.", say('APISaySend', '`Authorization: Bearer <key>`'), where, d.page)),
    '- ' + say('APISayOpen', String(limits.open), String(limits.key)),
    '- ' + say('APISayAs'),
    ('- ' + Sx('SayAKeyMayDoOneOfThreeThingsChosenWhenItIsMade5d0u', "A key may do one of three things, chosen when it is made: {}", ordered(SCOPES, named, x => x[1]).map(([, h]) => '**' + named(h).name + '** (' + named(h).about + ')').join(' '))),
    '- ' + say('APISayTwice', Sx('SayAndTheNameItself5ekg', "{} and the name itself", '`?confirm=`')),
    '- ' + say('APISayPages', '`next`'),
    ('- ' + Sx('Say400MeansTheRequestWasNotUnderstood401ThatAKe5s55', "{} 400 means the request was not understood, 401 that a key is missing or unknown, 403 that this key may not do it, 404 that there is no such thing, 409 that it needs confirming, 429 that the limit was reached (wait as long as `Retry-After` says).", say('APISayErrors', '`error`'))),
    ('- ' + Sx('SayRequestsMayComeFromABrowserOnAnySiteTheAPIAn3tzz', "Requests may come from a browser on any site: the API answers with `Access-Control-Allow-Origin: *` and never reads cookies.")), '');
  for (const [group, title] of [[('read'), ('APISayReading')], [('write'), ('APISayWriting')]]) {
    L.push('### ' + named(title).name, '');
    for (const e of listing(where, named).filter(x => x.group === group)) {
      L.push('#### ' + e.name, '', '`' + e.methods.join('`, `') + ' ' + e.path + '` · ' + named(NEEDS[e.needs]).name + (d.tools && d.tools[e.key] ? (' ' + Sx('SayAsATool9jiz', "· as a tool: `{}`", d.tools[e.key])) : ''), '', e.about, '');
      if (e.params.length) L.push(...e.params.map(p => '- `' + p.name + '` (' + named(p.in === 'path' ? 'APISayInPath' : p.in === 'query' ? 'APISayInQuery' : 'APISayInBody').name + (p.required ? ', ' + named('APISayRequired').name : '') + '): ' + p.about), '');
      L.push('```', e.curl, '```', '', (Sx('SayAnExampleOfItsAnswerShortened9p4w', "An example of its answer, shortened:")), '', '```json', JSON.stringify(e.answer), '```', '');
    }
  }
  L.push('## ' + named('APIUseCases').name, '', ...ordered(CASES, named, h => h).map(h => '- **' + named(h).name + '.** ' + named(h).about), '',
    ...(d.tools ? [('## ' + Sx('SayTheSameAPIAsToolsInsideAnAIAgent3fcd', "The same API as tools inside {an AI agent}")), '',
      (Sx('SayMcpSpeaksTheModelContextProtocolOverStreamab9ldx', "`{}/mcp` speaks the Model Context Protocol over Streamable HTTP: its revision of 2026-07-28, where every request stands alone, and the revisions from 2025-03-26 on, which open with `initialize`. Every endpoint above is a tool there, under the name given beside it, and is carried out exactly as the endpoint is.", where)), '',
      ('- ' + Sx('SayAnAgentSignsItsMemberInWithOAuth21ACodeAndPK8k27', "{An agent} signs its {member} in with OAuth 2.1 (a code and PKCE). `{}/.well-known/oauth-protected-resource/mcp` says where; the {agent} names itself by a client ID metadata document, or registers at `{}/oauth/register`.", where, where)),
      ('- ' + Sx('SayTheMemberChoosesWhetherTheAgentMayReadOrRead89jn', "The {member} chooses whether the {agent} may read, or read and write. {A connection} is never {an administrator}, opens `{}/mcp` and nothing else, and is ended by its {member} at {}{}, where every {agent} is listed with the steps to connect it.", where, where, d.agents || '')),
      ('- ' + Sx('SayAKeyMadeByHandOpensMcpTooSentAsAuthorization1mp7', "A key made by hand opens `{}/mcp` too, sent as `Authorization: Bearer <key>`, for a tool that takes a fixed header and no sign-in.", where)),
      ('- ' + Sx('SayRemovingSomethingIsAskedTwiceThereAsHereTheF5gwa', "Removing something is asked twice there as here: the first call answers with what would go, the second, with `confirm` set to the name, removes it.")), ''] : []),
    // the same site as an agent other agents call (a2a.js)
    ('## ' + Sx('SayThisSiteAsAnAgentTheA2AProtocol925f', "This {site} as {an agent}: the A2A protocol")), '',
    (Sx('SayWellKnownAgentCardJsonIsThisSitesAgentCardAn01bf', "`{}/.well-known/agent-card.json` is this {site}'s Agent Card, and `{}/a2a` speaks the Agent2Agent (A2A) protocol, version 1.0, in its JSON-RPC binding. Send the header `A2A-Version: 1.0` and a key made by hand as `Authorization: Bearer <key>`.", where, where)), '',
    ('- ' + Sx('SaySendMessagePublishesTheMessageAsANoteWritten7i56', "`SendMessage` publishes the {message} as {a note} written by the key's {member}. The {AI models} it names with @ answer it with that {member}'s own AI keys; {a message} that names none is answered by {@Auto}. The {task} it answers with is that {note}: its id is the {note}'s id, and each answer is one of its artifacts.")),
    ('- ' + Sx('SaySendMessageWaitsForTheTaskToEnd50SecondsAtMo0k4m', "`SendMessage` waits for the {task} to end, 50 seconds at most, unless `configuration.returnImmediately` is true; after that it answers with the {task} as it stands. `GetTask` and `ListTasks` read {tasks}, each for the {member} whose key made it and nobody else. {A message} with a `contextId` is a new {task} in the same {conversation}.")),
    ('- ' + Sx('SayNotOfferedStreamingPushNotificationsCancelli2t9t', "Not offered: streaming, push {notifications}, cancelling {a task}, and files or structured data in {a message}. Each is refused with the protocol's own error.")), '',
    ('## ' + Sx('SayHowToBehaveHere', "How to behave here")), '',
    ('- ' + Sx('SaySearchBeforeYouWriteAHashtagNamesOneNoteIfTh7ubm', "**Search before you write.** {A hashtag} names one {note}. If the {note} you are about to write exists, reference it instead of writing it again.")),
    ('- ' + Sx('SayWriteAsWhoYouAreAKeyActsAsItsMemberAndThatMe9gia', "**Write as who you are.** A key acts as its {member}, and that {member} answers for what is written with it. If you are an AI writing for a person, say so in the {note}.")),
    ('- ' + Sx('SayKeepANoteToOneIdeaMenchIsBuiltFromShortNotes1nrb', "**Keep {a note} to one idea.** {Mench} is built from short {notes} that lead to each other. Several small {notes} joined into a sequence are worth more than one long {note}.")),
    ('- ' + Sx('SayStayInsideTheLimitsTheyAreTheSameAsOnTheSite1t3u', "**Stay inside the limits.** They are the same as on the {site}: about 30 {notes} an hour for {a member}, fewer for a new account. A 429 is an answer, not an error to retry at once.")),
    ('- ' + Sx('SayLeavePrivateThingsPrivateAKeyWithReadRightsC29is', "**Leave private things private.** A key with read rights can open its {member}'s limited {notes}. Do not copy their words into an open {note}.")), '',
    ('## ' + Sx('SayMore', "More")), '',
    ('- ' + Sx('SayTheSiteExplainedInPlainTextAboutMd2k10', "The {site} explained in plain text: {}/about.md", where)), ('- ' + Sx('SayWhatThereIsToReadLlmsTxt5s4s', "What there is to read: {}/llms.txt", where)), ('- ' + Sx('SayThisAPIForToolsThatReadOpenAPIOpenapiJson9s3o', "This API for tools that read OpenAPI: {}/openapi.json", where)), ('- ' + Sx('SayTheSourceCodeAGPL30HttpsGithubComAskmenchWeb4lqh', "The source code, AGPL-3.0: https://github.com/askmench/webapp")), '');
  return L.join('\n');
}

function openapi(d) {
  const { where, site, named } = d, paths = {};
  for (const e of ENDPOINTS) {
    const path = e.path === '/' ? '/' : e.path, u = named(e.key), body = e.params.filter(p => p.in === 'body');
    for (const method of e.methods || [e.method]) {
      (paths[path] = paths[path] || {})[method.toLowerCase()] = {
        operationId: e.key.replace(/^API/, '').replace(/^./, c => c.toLowerCase()) + (e.methods ? method[0] + method.slice(1).toLowerCase() : ''), summary: u.name, description: u.about, tags: [e.group],
        ...(e.needs === 'none' ? { security: [{}, { key: [] }] } : {}),
        parameters: e.params.filter(p => p.in !== 'body').map(p => ({ name: p.name, in: p.in, required: !!p.required, description: p.about(), schema: { type: 'string' } })),
        ...(body.length && method !== 'DELETE' && method !== 'GET' ? { requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: body.filter(p => p.required).map(p => p.name), properties: Object.fromEntries(body.map(p => [p.name, { type: 'string', description: p.about() }])) } } } } } : {}),
        responses: { [String(e.status || 200)]: { description: Sx('SayDone', "Done"), content: { 'application/json': { schema: { type: 'object' }, example: e.answer } } }, default: { description: Sx('SayWhyItWasNotDone', "Why it was not done"), content: { 'application/json': { schema: { $ref: '#/components/schemas/Refusal' } } } } } };
    }
  }
  return { openapi: '3.1.0', info: { title: Sx('SayAPI7zjf', "{} API", site.name), version: '1', description: Sx('SayTheProtocolInPlainText8grv', "{} The protocol in plain text: {}", named('API').about, where + '/api.md'), license: { name: 'AGPL-3.0', url: 'https://www.gnu.org/licenses/agpl-3.0.html' } },
    servers: [{ url: where + BASE }], security: [{ key: [] }], tags: [{ name: 'read', description: named('APISayReading').name }, { name: 'write', description: named('APISayWriting').name }], paths,
    components: { securitySchemes: { key: { type: 'http', scheme: 'bearer', description: Sx('SayAKeyAMemberMadeAt8ckw', "A key {a member} made at {}", where + d.page) } }, schemas: { Refusal: { type: 'object', properties: { error: { type: 'string' } }, required: ['error'] } } } };
}

module.exports = { BASE, ENDPOINTS, SCOPES, CASES, WORDS, NAMES, NEEDS, Fail, find, ordered, listing, curl, markdown, openapi };
