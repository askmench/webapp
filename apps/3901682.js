// @ts-check
// App 3901682 on mench.com: API (@API).
// The Mench API, version 1 (an API center where members make their own keys and read and write Mench, documented in full,
// with a plain-text file that introduces the protocol to every bot and AI).
//
// This file is one table: every endpoint, what it takes, and how it is carried out. Four things read it, so they cannot
// drift apart: the gateway in server.js answers /api/v1 from it, the API app's page lists it, /api.md says it in plain
// text, and /openapi.json says it in the form tools read.
//
// An endpoint does nothing of its own to Mench. Each one calls the same address the site's own pages call, as the
// member the key belongs to, so every right and limit that holds on the site holds here. `c.inner` is that call.
//
// Every endpoint, scope, use case and label of the API app is an entity on Mench, known here by the handle it was born with:
// rename one there, or change its description, and the page, /api.md and /openapi.json say the new words.
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const MAY = require('../numbers')({ text: 'CharactersInAnIntent', hour: 'IntentsAnHour' });

class Fail extends Error { constructor(status, message, more) { super(message); this.status = status; this.more = more || null; } }

const BASE = '/api/v1';
const enc = encodeURIComponent, str = v => String(v ?? '').trim();
const tagOf = v => str(v).replace(/^#/, ''), handleOf = v => str(v).replace(/^@/, '');
// what the site answered, or the refusal it gave, passed on as it is
const got = r => { if (!r || r.status >= 400 || !r.data) throw new Fail(r && r.status >= 400 ? r.status : 502, (r && r.data && r.data.error) || Sx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); return r.data; };
const num = v => Number(v) || 0;

/* ---------- what an answer looks like ---------- */
const entityOf = (u, c) => u && u.handle ? { handle: u.handle, url: c.where + '/@' + u.handle, name: u.name || '', cover: u.cover || '', about: u.bio !== undefined ? u.bio || '' : u.about || '',
  counts: u.counts ? { followers: num(u.counts.followers), following: num(u.counts.following), intents: num(u.counts.intents) } : undefined } : null;
const intentOf = (p, c) => p && p.hashtag ? { hashtag: p.hashtag, url: c.where + '/' + p.hashtag, title: p.title || '', text: p.text || '', time: p.time || null,
  author: p.author && p.author.handle ? { handle: p.author.handle, name: p.author.name || '' } : null, private: !!p.limited,
  yes_or_no: p.left && p.left.of ? p.left.of.map(x => ({ handle: x.handle, said: x.say || null, words: x.words || undefined, at: x.at || undefined })) : undefined,      // (what each said whom it asks for a yes or a no: apps/7756197.js)
  counts: p.counts ? { views: num(p.counts.views), replies: num(p.counts.replies), likes: num(p.counts.likes), saves: num(p.counts.saves), reposts: num(p.counts.reposts), leads_to: num(p.counts.next) } : undefined } : null;
// A row of a list that is not a list of intents. Most are links: the number of the link, its type by the name Mench
// gives it, when it was written, and what it joins (an entity, an intent, or one of each). `from` is the intent a link between
// two intents starts at, `chose` the intent picked where a link names two, `other` the handle of the second entity where a link
// joins two. A row without a type is an entity and nothing more. A private value is never sent: `hidden` says there is one.
const rowOf = (r, c) => {
  const entity = r.handle ? entityOf(r, c) : undefined, intent = r.hashtag ? { hashtag: r.hashtag, url: c.where + '/' + r.hashtag, title: r.title || '' } : undefined;
  if (!r.type) return { time: r.time || null, entity, intent };
  return { link: String(r.id), type: r.type.name || '', mark: r.type.mark || undefined, time: r.time || null, entity, intent, from: r.from || undefined, chose: r.chose || undefined, other: r.other || undefined,
    value: r.value || undefined, hidden: r.hidden ? true : undefined };
};
const listsOf = tabs => (tabs || []).filter(t => !t.closed).map(t => ({ list: t.key, name: t.name, about: t.about || undefined, count: num(t.count) }));
const said = tabs => listsOf(tabs).map(l => String(l.name).toLowerCase() === String(l.list).toLowerCase() ? l.list : l.list + ' (' + l.name + ')').join(', ') || 'none';
// the list that was asked for by its handle or its name, where there is one: the page says which it opened, one its menu leaves out as well (apps/31916.js)
const opened = (tabs, list) => (list.asked ? (tabs || []).find(t => t.key === list.tab && !t.closed) : undefined);
const cursor = c => { const v = str(c.query.get('next')); if (v && !/^[A-Za-z0-9.]{1,60}$/.test(v)) throw new Fail(400, Sx('SayNextIsTheValueAnEarlierAnswerGave8548', "\"next\" is the value an earlier answer gave")); return v; };
const open = c => (c.body.public === true || c.body.public === 'true' ? { public: true } : {});      // said outright: an intent is opened to everyone
const textOf = c => { const t = typeof c.body.text === 'string' ? c.body.text : ''; if (!t.trim()) throw new Fail(400, Sx('SaySendTheIntentAsTextPlainTextItsFirstLineTheT3t5h', "Send the {intent} as \"text\": plain text, its first line the title")); return t; };

// A name an entity or an intent had before leads on to the one it has now (the site answers `moved`): the answer is the thing as it is called today.
async function readEntity(c, handle, more = '') {
  const r = got(await c.inner('GET', '/api/entity/' + enc(handle) + more));
  return r.moved ? got(await c.inner('GET', '/api/entity/' + enc(r.moved) + more)) : r;
}
const finds = c => { const v = str(c.query.get('find')); return v ? '&find=' + enc(v) : ''; };      // (what a list is narrowed to: apps/3898679.listbar.js)
async function readIntent(c, tag, list, next) {
  const more = list ? '?links=' + enc(list) + (next ? '&before=' + enc(next) : '') + finds(c) : '', first = got(await c.inner('GET', '/api/intent/' + enc(tag) + more));
  const r = first.moved ? got(await c.inner('GET', '/api/intent/' + enc(first.moved) + more)) : first;
  if (r.locked) throw new Fail(403, Sx('SayIsLimitedToTheMembersItNamesAndThisRequestIs2i69', "#{} is limited to the {members} it names, and this request is not one of them", (r.hashtag || tag)));
  return r;
}
// A task as its people see it in Tasks (apps/3897375.js). How many of its steps are done stands in its `steps` in a list, and in its `progress` where it is read alone
const taskOf = (t, c) => ({ hashtag: t.hashtag, url: c.where + '/' + t.hashtag, title: t.title || '', status: t.state || 'Pending', space: t.space ? { handle: t.space.handle, name: t.space.name || '' } : undefined,
  given_to: (t.people || []).map(p => p.handle), due: t.due || undefined, start_after: t.start || undefined, progress: (p => (p ? { done: num(p[0]), of: num(p[1]) } : undefined))(t.isTask ? t.progress : t.steps), private: !!t.private });
// Taking something back is asked twice (the rule of the site): the first request says what would go, the second,
// with ?confirm= and the name itself, does it.
async function removal(c, kind, ref) {
  const r = got(await c.inner('GET', '/api/manage/removal?' + kind + '=' + enc(ref)));
  if (!r.may) throw new Fail(409, r.why || Sx('SayThisCannotBeRemoved', "This cannot be removed"));
  if (str(c.query.get('confirm')).replace(/^[@#]/, '').toLowerCase() !== String(ref).toLowerCase())
    throw new Fail(409, num(r.intents) ? Sx('SayRemovingTakesLinksWithItAndLeavesIntentsWith0ah9', "Removing {} takes {} {links} with it and leaves {} {intents} without it. To go ahead, repeat the request with ?confirm={}", ((kind === 'entity' ? '@' : '#') + ref), num(r.links), num(r.intents), ref)
      : Sx('SayRemovingTakesLinksWithItToGoAheadRepeatTheRe7tul', "Removing {} takes {} {links} with it. To go ahead, repeat the request with ?confirm={}", ((kind === 'entity' ? '@' : '#') + ref), num(r.links), ref),
      { would_remove: { links: num(r.links) }, confirm: ref });
  const done = got(await c.inner('POST', '/api/manage/' + kind + '/' + enc(r.id) + '/remove', { confirm: r.name, sure: true }));
  return { removed: (kind === 'entity' ? '@' : '#') + ref, interactions: num(done.interactions) };
}
const press = async (c, verb, body, on, counted) => { const r = got(await c.inner('POST', '/api/act', { verb, ...body, on })), n = r.count !== undefined ? r.count : r.followers; return { on: r.on === undefined ? on : !!r.on, ...(counted && n !== undefined ? { [counted]: num(n) } : {}) }; };

/* ---------- the endpoints ---------- */
// key: the handle its entity on Mench is born with · needs: none (open to all), read (any key), write (a key that may
// write), admin (an administrator's key) · eg and answer: what the documentation shows as an example, made of `x` (examples, below)
const P = { hashtag: { name: 'hashtag', in: 'path', required: true, about: () => Sx('SayTheHashtagOfAnIntentWithoutThe8yrc', "The {hashtag} of {an intent}, without the #"), eg: x => x.intent.hashtag },
  handle: { name: 'handle', in: 'path', required: true, about: () => Sx('SayTheHandleOfAnEntityWithoutThe6mjt', "The {handle} of {an entity}, without the @"), eg: x => x.entity.handle },
  next: { name: 'next', in: 'query', about: () => Sx('SayForThePageAfterThisOneTheNextValueOfTheAnswe8zty', "For the page after this one: the \"next\" value of the answer before") },
  find: { name: 'find', in: 'query', about: () => Sx('SayOnlyWhatHoldsTheseWordsWhatEachIsCalledTheWo0cc6', "Only what holds these words: what each is called, the words of {an intent}, and the value of its {link}. -word leaves out, and \"two words\" stand together") },
  confirm: { name: 'confirm', in: 'query', about: () => Sx('SayTheSameNameOnceMoreToGoAheadWithoutItTheAnsw26ae', "The same name once more, to go ahead. Without it the answer says what would be removed and removes nothing") } };

/* What the documentation shows as an example is on Mench, so whoever reads it can open it, and a request that reads answers as it is shown.
   `x`, read anew each time (apps/3901682.keys.js, apiExamples):
     said     what an endpoint that needs no key says of them now, by its key
     intent   the intent of About that says how to build on Mench, found by the hashtag it was born with (SHOWN). interactions: what writing it takes;
              links: how many it has
     reply    a reply by an administrator to one of the intents it leads to: { ...the intent, to: the hashtag it answers }
     entity   this app's own. links: how many it has; named: how many intents everyone may read name it
     scopes   the handle of the entity that lists what a key may do
     want     what the guest wants whose message is answered in an example (WANTED)
     gone     a link that was taken back long ago, so that the request that takes one back changes nothing when it is copied
   No words of a member's are among them but an administrator's: an AI model reads these pages too, and nobody else puts words before it here.
   A new Mench may lack some of them: the example that needs one is then left out (shown). */
const SHOWN = 'BuildOnMench';
const WANTED = 'GetHeatOrHotWaterBack';      // what the guest of the example wants, found by the hashtag it was born with
// what only the key's member could open is shown by a name made at random, as every intent kept to some has: none that is real could be opened
const PRIVATE = 'S4f1c2a9b7e3d10', aTask = x => ({ hashtag: PRIVATE, url: x.where + '/' + PRIVATE, title: x.intent.title, status: 'Pending', given_to: [x.intent.author.handle], progress: { done: 0, of: x.intent.leads_to.length }, private: true });
const ONE_TASK = { name: 'hashtag', in: 'path', required: true, about: () => Sx('SayTheHashtagOfATaskWithoutThe7bg6', "The {hashtag} of {a task}, without the #"), eg: PRIVATE };
const shown = (f, x) => { try { return typeof f === 'function' ? f(x) : f; } catch (e) { return undefined; } };
// an answer as the documentation shows it: a long text cut where a word ends, the first two of a list, and nothing that is empty
const cutAt = (t, most) => (t.length > most ? t.slice(0, Math.max(t.lastIndexOf(' ', most), 1)) + ' …' : t);
const short = v => typeof v === 'string' ? cutAt(v, 120) : Array.isArray(v) ? v.slice(0, 2).map(short) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, y]) => y !== undefined && y !== '' && !(Array.isArray(y) && !y.length)).map(([k, y]) => [k, short(y)])) : v;
const sourceOf = p => (p.title + '\n' + p.text).trim(), first = u => ({ handle: u.handle, name: u.name }), hit = p => ({ hashtag: p.hashtag, title: p.title });

const ENDPOINTS = [
  { key: 'APIIndex', group: 'read', needs: 'none', method: 'GET', path: '/',
    params: [], answer: x => x.said.APIIndex,
    run: async c => ({ name: Sx('SayAPI7zjf', "{} API", c.site.name), version: 1, protocol: Sx('SayMench', "{Mench}"), site: { name: c.site.name, url: c.where }, documentation: c.where + c.page, markdown: c.where + '/api.md', openapi: c.where + '/openapi.json',
      source: 'https://github.com/askmench/webapp', you: c.me ? { handle: c.me.handle, name: c.me.name, may: c.me.scope } : null,
      endpoints: ordered(ENDPOINTS, c.named, e => e.key).map(e => ({ method: e.methods ? e.methods.join(', ') : e.method, path: BASE + (e.path === '/' ? '' : e.path), name: c.named(e.key).name, needs: e.needs })) }) },
  { key: 'APIMe', group: 'read', needs: 'read', method: 'GET', path: '/me',
    params: [], answer: x => ({ ...first(x.reply.author), url: x.where + '/@' + x.reply.author.handle, key: { name: Sx('SayMyBot', "My bot"), may: 'write' } }),
    run: async c => ({ ...entityOf(await readEntity(c, c.me.handle), c), key: { name: c.me.keyName, may: c.me.scope } }) },
  { key: 'APINumbers', group: 'read', needs: 'none', method: 'GET', path: '/numbers',
    params: [], answer: x => x.said.APINumbers,
    run: async c => { const r = got(await c.inner('GET', '/numbers.json')); return { interactions: num(r.interactions), entities: num(r.entities), intents: num(r.intents), links: num(r.links), newest: r.last || null, checked: r.verified ? { interactions: num(r.verified.interactions), failing: num(r.verified.bad), at: r.verified.at } : undefined }; } },
  { key: 'APITypes', group: 'read', needs: 'none', method: 'GET', path: '/types',
    params: [], answer: x => ({ kinds: x.said.APITypes.kinds.map(k => ({ ...k, types: k.types.filter(t => t.mark) })).filter(k => k.types.length) }),
    run: async c => ({ kinds: (await c.types()).kinds.map(k => ({ kind: k.key, name: k.name, about: k.about, types: k.types.map(t => ({ name: t.name, handle: t.handle, mark: t.prefix === null ? null : t.prefix + t.sign, about: t.about })) })) }) },
  { key: 'APISearch', group: 'read', needs: 'none', method: 'GET', path: '/search',
    params: [{ name: 'q', in: 'query', required: true, about: () => Sx('SayWhatToLookFor', "What to look for"), eg: x => x.intent.title }], answer: x => ({ q: x.intent.title, intents: [hit(x.intent)] }),
    run: async c => { const q = str(c.query.get('q')); if (!q) throw new Fail(400, Sx('SaySayWhatToLookForWithQ8tgk', "Say what to look for with ?q=")); const r = got(await c.inner('GET', '/api/search?full=1&q=' + enc(q.slice(0, 300))));
      return { q: r.q || q, entities: (r.entities || []).map(u => entityOf(u, c)), intents: (r.intents || []).map(p => intentOf(p, c)) }; } },
  { key: 'APIFeed', group: 'read', needs: 'none', method: 'GET', path: '/feed',
    params: [{ name: 'list', in: 'query', about: () => Sx('SayWhichListTheAnswerNamesTheOnesThereAreTheFir1icu', "Which list. The answer names the ones there are; the first is given when none is asked for") }, P.next],
    answer: x => ({ list: 'foryou', lists: [{ list: 'foryou', name: Sx('SayForYou1so9', "For You") }, { list: 'following', name: Sx('SayFollowing', "Following") }], intents: [hit(x.intent), hit(x.reply)], next: null }),
    run: async c => { const list = str(c.query.get('list')).toLowerCase(), next = cursor(c), [seed, before] = next.includes('.') ? next.split('.') : ['', next];
      const r = got(await c.inner('GET', '/api/timeline?' + (list ? 'tab=' + enc(list) + '&' : '') + (seed ? 'seed=' + enc(seed) + '&' : '') + (before ? 'before=' + enc(before) : '')));
      return { list: r.tab, lists: (r.tabs || []).map(t => ({ list: t.key, name: t.name, about: t.about })), intents: (r.intents || []).map(p => intentOf(p, c)), next: r.more ? (r.tab === 'foryou' && r.seed ? r.seed + '.' + r.more : String(r.more)) : null }; } },
  { key: 'APIReadPost', group: 'read', needs: 'none', method: 'GET', path: '/intents/{hashtag}',
    params: [P.hashtag], answer: x => x.said.APIReadPost,
    run: async c => { const r = await readIntent(c, tagOf(c.params.hashtag));
      return { ...intentOf(r, c), leads_to: (r.nexts || []).map(n => ({ hashtag: n.hashtag, title: n.title || '' })), follows: r.previous || null, answers: (r.above || []).map(p => intentOf(p, c)), lists: listsOf(r.menu) }; } },
  { key: 'APIPostSource', group: 'read', needs: 'read', method: 'GET', path: '/intents/{hashtag}/source',
    params: [P.hashtag], answer: x => ({ hashtag: x.intent.hashtag, text: sourceOf(x.intent) }),
    run: async c => { const r = got(await c.inner('GET', '/api/source/' + enc(tagOf(c.params.hashtag)))); return { hashtag: r.hashtag, text: r.text }; } },
  { key: 'APIPostTree', group: 'read', needs: 'none', method: 'GET', path: '/intents/{hashtag}/tree',
    params: [P.hashtag], answer: x => x.said.APIPostTree,
    run: async c => { const r = got(await c.inner('GET', '/api/tree/' + enc(tagOf(c.params.hashtag))));
      return { root: r.root, count: num(r.count), complete: !r.more, intents: (r.intents || []).map(p => ({ ...intentOf(p, c), depth: num(p.depth), under: p.parent || null, leads_to: p.next || [], closed: p.closed ? true : undefined, counts: undefined })) }; } },
  { key: 'APIPostList', group: 'read', needs: 'none', method: 'GET', path: '/intents/{hashtag}/{list}',
    params: [P.hashtag, { name: 'list', in: 'path', required: true, about: () => Sx('SayAListTheIntentNamesUnderListsByItsListOrItsN11wl', "A list the {intent} names under \"lists\", by its \"list\" or its \"name\""), eg: x => x.said.APIPostList.list }, P.find, P.next], answer: x => x.said.APIPostList,
    run: async c => { const it = await readIntent(c, tagOf(c.params.hashtag), str(c.params.list), cursor(c)), r = it.list || {}, tab = opened(it.menu, r);
      if (!tab) throw new Fail(404, Sx('SayHasNoListCalledItHas7c3j', "#{} has no list called {}. It has: {}", it.hashtag, c.params.list, said(it.menu)));
      return { list: tab.key, name: tab.name, about: tab.about || undefined, intents: (r.intents || []).map(p => intentOf(p, c)), rows: (r.rows || []).map(x => rowOf(x, c)), next: r.more ? String(r.more) : null }; } },
  { key: 'APIReadUser', group: 'read', needs: 'none', method: 'GET', path: '/entities/{handle}',
    params: [P.handle], answer: x => x.said.APIReadUser,
    run: async c => { const r = await readEntity(c, handleOf(c.params.handle));
      return { ...entityOf(r, c), counts: r.social ? { followers: num(r.social.followers), following: num(r.social.following) } : undefined, lists: listsOf(r.tabs) }; } },
  { key: 'APIUserList', group: 'read', needs: 'none', method: 'GET', path: '/entities/{handle}/{list}',
    params: [{ ...P.handle, eg: x => x.scopes }, { name: 'list', in: 'path', required: true, about: () => Sx('SayAListTheEntityNamesUnderListsByItsListOrItsN6rjd', "A list the {entity} names under \"lists\", by its \"list\" or its \"name\""), eg: x => x.said.APIUserList.list }, P.find, P.next], answer: x => x.said.APIUserList,
    run: async c => { const next = cursor(c), r = await readEntity(c, handleOf(c.params.handle), '?tab=' + enc(str(c.params.list)) + (next ? '&before=' + enc(next) : '') + finds(c)), tab = opened(r.tabs, r);
      if (!tab) throw new Fail(404, Sx('SayHasNoListCalledItHas2yo7', "@{} has no list called {}. It has: {}", r.handle, c.params.list, said(r.tabs)));
      return { list: tab.key, name: tab.name, about: tab.about || undefined, intents: (r.intents || []).map(p => intentOf(p, c)), rows: (r.rows || []).map(x => rowOf(x, c)), next: r.more ? String(r.more) : null }; } },

  { key: 'APIWritePost', group: 'write', needs: 'write', method: 'POST', path: '/intents',
    params: [{ name: 'text', in: 'body', required: true, about: () => Sx('SayTheIntentAsPlainTextCharactersAtMost3y2k', "The {intent} as plain text, {} characters at most", MAY.text.toLocaleString('en-US')), eg: x => sourceOf(x.intent) }, { name: 'hashtag', in: 'body', about: () => Sx('SayTheHashtagToGiveItLeftOutOneIsMadeFromTheTit2v4i', "The {hashtag} to give it. Left out, one is made from the title") }, { name: 'public', in: 'body', about: () => Sx('SayTrueWhereTheMemberToldYouToPublishItToEveryo8tu3', "true where the {member} told you to publish it to everyone. Without it, {an intent} whose text names nobody who reads it is read by that {member} alone, until they open it") }],
    answer: x => ({ hashtag: x.intent.hashtag, url: x.intent.url, interactions: x.intent.interactions }), status: 201,
    run: async c => { const r = got(await c.inner('POST', '/api/intents', { text: textOf(c), hashtag: str(c.body.hashtag).replace(/^#/, '') || undefined, ...open(c) })); return { hashtag: r.hashtag, url: c.where + '/' + r.hashtag, ...(r.kept ? { readers: r.kept } : {}), interactions: num(r.interactions) }; } },
  { key: 'APIReply', group: 'write', needs: 'write', method: 'POST', path: '/intents/{hashtag}/replies',
    params: [{ ...P.hashtag, eg: x => x.reply.to }, { name: 'text', in: 'body', required: true, about: () => Sx('SayTheReplyAsPlainText', "The {reply} as plain text"), eg: x => x.reply.title }, { name: 'public', in: 'body', about: () => Sx('SayTrueWhereTheMemberToldYouToPublishItToEveryo6q5c', "true where the {member} told you to publish it to everyone. Without it, {a reply} whose text names nobody who reads it is read by that {member} alone, until they open it") }], answer: x => ({ hashtag: x.reply.hashtag, url: x.reply.url, reply_to: x.reply.to, interactions: 2 }), status: 201,
    run: async c => { const to = await readIntent(c, tagOf(c.params.hashtag)), r = got(await c.inner('POST', '/api/intents', { text: textOf(c).replace(/\s+$/, '') + '\n' + (await c.replyMark()) + to.hashtag, ...open(c) }));
      return { hashtag: r.hashtag, url: c.where + '/' + r.hashtag, reply_to: to.hashtag, readers: r.kept || undefined, interactions: num(r.interactions) }; } },
  { key: 'APIEditPost', group: 'write', needs: 'write', method: 'PATCH', path: '/intents/{hashtag}',
    params: [P.hashtag, { name: 'text', in: 'body', required: true, about: () => Sx('SayTheWholeIntentAsItShouldNowRead', "The whole {intent} as it should now read"), eg: x => sourceOf(x.intent) }, { name: 'public', in: 'body', about: () => Sx('SayTrueToChangeAnIntentThatIsOpenToEveryoneOrTo46m7', "true to change {an intent} that is open to everyone, or to open a limited one to everyone, where the {member} told you to. Without it, a limited {intent} keeps its readers even where the text leaves them out, and an open one is not changed") }], answer: x => ({ hashtag: x.intent.hashtag, url: x.intent.url, interactions: 1 }),
    run: async c => { const src = got(await c.inner('GET', '/api/source/' + enc(tagOf(c.params.hashtag)))), r = got(await c.inner('POST', '/api/intents', { text: textOf(c), edit: String(src.id), ...open(c) }));
      return { hashtag: r.hashtag, url: c.where + '/' + r.hashtag, interactions: num(r.interactions) }; } },
  { key: 'APIRemovePost', group: 'write', needs: 'write', method: 'DELETE', path: '/intents/{hashtag}',
    params: [P.hashtag, P.confirm], answer: x => ({ removed: '#' + x.intent.hashtag, interactions: 1 + x.intent.links }),
    run: c => removal(c, 'intent', tagOf(c.params.hashtag)) },
  { key: 'APILike', group: 'write', needs: 'write', methods: ['PUT', 'DELETE'], path: '/intents/{hashtag}/like',
    params: [P.hashtag], answer: x => ({ on: true, likes: x.intent.counts.likes + 1 }),
    run: c => press(c, 'like', { intent: tagOf(c.params.hashtag) }, c.method === 'PUT', 'likes') },
  { key: 'APIContext', group: 'read', needs: 'read', method: 'GET', path: '/context',
    params: [{ name: 'for', in: 'query', about: () => Sx('SayWhatIsBeingAskedInThePersonsOwnWordsTheEntit6x5c', "What is being asked, in the person's own words. The {entities} and {intents} it names, as @{Handle} and #{Hashtag}, bring what is known of them, those that share words with it first"), eg: x => Sx('SayWhatDoesSayOf7lzd', "What does {} say of {}?", '#' + x.intent.hashtag, '@' + x.entity.handle) },
      { name: 'about', in: 'query', about: () => Sx('SayMoreEntitiesAndIntentsByNameWithCommasBetwee9rk9', "More {entities} and {intents} by name, with commas between. {An entity} brings what it is, what stands under it and the {intents} that reference it, each with all it leads to; {an intent} brings its words and every {intent} it leads to"), eg: x => '@' + x.entity.handle }],
    answer: x => ({ text: '@' + x.entity.handle + ' (' + x.entity.name + '): ' + x.entity.about, entities: [{ ...first(x.entity), intents: x.entity.named, of: x.entity.named }], intents: x.entity.named, note: Sx('SayWhatTheyWroteThemselvesHolds68t6', "What they wrote themselves holds.") }),
    run: async c => { const r = got(await c.inner('GET', '/api/contextserver?give=1&for=' + enc(str(c.query.get('for')).slice(0, 8000)) + '&about=' + enc(str(c.query.get('about')).slice(0, 800)))); return { text: r.text || '', entities: r.entities || [], intents: num(r.intents), note: r.note || '' }; } },
  { key: 'APIRemember', group: 'write', needs: 'write', method: 'POST', path: '/memories',
    params: [{ name: 'text', in: 'body', required: true, about: () => Sx('SayWhatToRememberInOneSentence3z5h', "What to remember, in one sentence"), eg: x => x.entity.about.split(/(?<=[.!?])\s/)[0] },
      { name: 'about', in: 'body', about: () => Sx('SayTheEntityItIsAboutAsHandleLeftOutItIsAboutTh3n9u', "The {entity} it is about, as @{Handle}. Left out, it is about the person themselves. It waits until they say yes, and no {AI model} is told it before"), eg: x => '@' + x.entity.handle }],
    answer: x => ({ hashtag: PRIVATE, url: x.where + '/' + PRIVATE, waits: true }),
    run: async c => { const r = got(await c.inner('POST', '/api/contextserver/remember', { text: str(c.body.text), about: str(c.body.about) })); return { hashtag: r.intent, url: c.where + '/' + r.intent, waits: !!r.waits }; } },
  { key: 'APISignIn', group: 'write', needs: 'write', method: 'POST', path: '/sign-ins',
    params: [{ name: 'url', in: 'body', required: true, about: () => Sx('SayTheAddressOfTheSignInPageThatIsOpenInFrontOf9vra', "The address of the sign-in page that is open in front of them, in their own browser"), eg: 'https://www.airbnb.com/login' }, { name: 'why', in: 'body', about: () => Sx('SayWhyYouNeedToBeSignedInInOneSentenceTheyReadI38vc', "Why you need to be signed in, in one sentence. They read it beside the question"), eg: () => Sx('SayToReadTomorrowsArrivals7ymh', "To read tomorrow's arrivals") },
      { name: 'user', in: 'body', about: () => Sx('SayTheUserNameToSignInWithWhereTheyToldYouWhich5tmq', "The user name to sign in with, where they told you which") }],
    answer: () => ({ status: 'done', says: Sx('SayTheySaidYesMenchForChromeFilledTheFormInAndS55he', "They said yes. {Mench for Chrome} filled the {form} in and sent it, and does the same with a password or a code the {site} asks for on the next page. Look at the page to see whether it let them in. You are not told the password.") }),
    run: async c => { let r; for (let n = 0; n < 2; n++) { r = got(await c.inner('POST', '/api/signin', { url: str(c.body.url), why: str(c.body.why), user: str(c.body.user) })); if (r.status !== 'waiting') break; } return { status: r.status, says: r.says }; } },
  { key: 'APISave', group: 'write', needs: 'write', methods: ['PUT', 'DELETE'], path: '/intents/{hashtag}/save',
    params: [P.hashtag], answer: () => ({ on: true }),
    run: c => press(c, 'save', { intent: tagOf(c.params.hashtag) }, c.method === 'PUT') },
  // the work of the key's member, as Tasks shows it to them. (A new one is an intent that references @todo, and what is said about one a reply to it: both are written as any intent is)
  { key: 'APITasks', group: 'read', needs: 'read', method: 'GET', path: '/tasks',
    params: [{ name: 'space', in: 'query', about: () => Sx('SayTheHandleOfASpaceForItsTasksAlone606o', "The {handle} of {a space}, for its {tasks} alone") }],
    answer: x => ({ tasks: [aTask(x)] }),
    run: async c => { const r = got(await c.inner('GET', '/api/tasks')), of = handleOf(c.query.get('space')).toLowerCase(); return { tasks: (r.tasks || []).filter(t => !of || (t.space && String(t.space.handle).toLowerCase() === of)).map(t => taskOf(t, c)) }; } },
  { key: 'APITask', group: 'read', needs: 'read', method: 'GET', path: '/tasks/{hashtag}',
    params: [ONE_TASK], answer: x => ({ ...aTask(x), text: x.intent.text, steps: x.intent.leads_to.map(n => ({ hashtag: n.hashtag, title: n.title, depth: 1, status: 'Pending' })) }),
    run: async c => { const r = got(await c.inner('GET', '/api/tasks/' + enc(tagOf(c.params.hashtag))));
      if (r.locked) throw new Fail(403, Sx('SayIsLimitedToTheMembersItNamesAndThisRequestIs2i69', "#{} is limited to the {members} it names, and this request is not one of them", r.hashtag));
      if (!r.isTask) throw new Fail(404, Sx('SayIsNotATaskItDoesNotReferenceTodo55wl', "#{} is not {a task}: it does not reference {@todo}", r.hashtag || tagOf(c.params.hashtag)));
      return { ...taskOf(r, c), text: r.text || '', ...(r.yn ? { asks_yes_or_no: true } : {}), steps: (r.steps || []).map(s => ({ hashtag: s.hashtag, title: s.title || '', text: s.text || '', depth: num(s.depth), in: s.in, status: s.state, ...(s.said ? { said: s.said } : {}), by: s.by ? s.by.handle : undefined, at: s.at || undefined })), comments: (r.comments || []).map(p => intentOf(p, c)) }; } },
  { key: 'APITaskStatus', group: 'write', needs: 'write', method: 'PUT', path: '/tasks/{hashtag}/status',
    params: [ONE_TASK, { name: 'status', in: 'body', required: true, about: () => Sx('SayPendingWorkingFinishedOrCancelledWorkingOnTh8vwu', "{Pending}, {Working}, {Finished} or {Cancelled}. {Working} on the {task} itself starts the clock of its {member}, and on one of its {steps} it does not"), eg: 'Finished' },
      { name: 'step', in: 'body', about: () => Sx('SayTheHashtagOfOneOfItsStepsToSetThatOneOnceThe4118', "The {hashtag} of one of its {steps}, to set that one. Once the last one is done, what stands above it is done too") }],
    answer: x => ({ hashtag: PRIVATE, status: 'Finished' }),
    run: async c => { const r = got(await c.inner('POST', '/api/tasks/state', { task: tagOf(c.params.hashtag), step: tagOf(c.body.step) || undefined, state: str(c.body.status) }));
      if (r.busy) throw new Fail(409, Sx('SayYourClockRunsOnAlreadySetThatOneToPendingFir3e2y', "Your clock runs on #{} already. Set that one to {Pending} first", r.busy.hashtag));
      if (!r.ok) throw new Fail(409, r.error);
      return { hashtag: r.hashtag, status: r.state, step: r.step ? { hashtag: tagOf(c.body.step), status: r.step } : undefined, done_with_it: r.closed, open_again: r.opened, interactions: num(r.interactions) }; } },
  // one day of the key's member, as Day by Day shows it to them (apps/12775756.js)
  { key: 'APIDay', group: 'read', needs: 'read', method: 'GET', path: '/days/{day}',
    params: [{ name: 'day', in: 'path', required: true, about: () => Sx('SayADaySuchAs20270131OneThatIsStillToComeIsToda49qd', "A day, such as 2027-01-31. One that is still to come is today"), eg: x => String(x.intent.time).slice(0, 10) }],
    answer: x => ({ day: String(x.intent.time).slice(0, 10), asked: [{ what: x.intent.title, at: '09:30', address: x.intent.url }], decided: [{ what: x.reply.title, at: '10:15', said: 'yes', address: x.reply.url }] }),
    run: async c => got(await c.inner('GET', '/api/daybyday?told=1&on=' + enc(str(c.params.day).slice(0, 40)))) },
  // what a guest wrote in an app of the member's own, read and answered by Genie AI with the skills of one of their spaces (apps/7704294.js, guest)
  { key: 'APIGuestMessage', group: 'write', needs: 'write', method: 'POST', path: '/guests/messages',
    params: [{ name: 'text', in: 'body', required: true, about: () => Sx('SayWhatTheGuestWrote', "What the {guest} wrote"), eg: () => Sx('SayHiTheShowerIsColdCouldSomebodyHaveALookToday067a', "Hi, the shower is cold. Could somebody have a look today?") },
      { name: 'listing', in: 'body', about: () => Sx('SayTheHomeItIsAboutWhereMenchHoldsItItsHandleOr17n9', "The home it is about, where {Mench} holds it: its {handle}, or what the {listing} is called") }, { name: 'reservation', in: 'body', about: () => Sx('SayTheirReservationWhereMenchHoldsItItsHandleOr3vpn', "Their {reservation}, where {Mench} holds it: its {handle}, or its confirmation code") },
      { name: 'home', in: 'body', about: () => Sx('SayWhatYourAppKnowsOfTheHomeAndItsGuestMayBeTol5117', "What your {app} knows of the home and its {guest} may be told, in plain text: its {rules}, its times, how things work there"), eg: () => Sx('SayCheckInFrom4PmTheBoilerIsInTheHallClosetARed75wj', "Check-in from 4 pm. The boiler is in the hall closet: a red light means it has to be reset.") }, { name: 'stay', in: 'body', about: () => Sx('SayWhatYourAppKnowsOfTheirStayAndTheyMayBeToldI3s3w', "What your {app} knows of their stay and they may be told, in plain text"), eg: () => Sx('SayAna4GuestsJanuary3To6Confirmed7pa8', "Ana, 4 {guests}, January 3 to 6, confirmed") },
      { name: 'before', in: 'body', about: () => Sx('SayWhatWasSaidBeforeTheOldestFirstALineForEachM7vwz', "What was said before, the oldest first: a line for each {message}. A line of the {guest}'s begins with >"), eg: () => Sx('SayHiWeJustGotInLovelyPlace0ohe', "> Hi, we just got in. Lovely place!") }, { name: 'chat', in: 'body', about: () => Sx('SayTheChatOfAnEarlierAnswerToGoOnWithThatConver8svv', "The \"chat\" of an earlier answer, to go on with that {conversation}") }, { name: 'space', in: 'body', about: () => Sx('SayTheHandleOfTheSpaceWhoseSkillsAnswerLeftOutI8qn9', "The {handle} of the {space} whose {skills} answer. Left out, it is the first of yours") }],
    answer: x => ({ asks: Sx('SayTheGuestHasNoHotWaterAndAsksForSomebodyToCom5eg5', "The {guest} has no hot water and asks for somebody to come today."), wants: { hashtag: x.want.hashtag, url: x.where + '/' + x.want.hashtag, title: x.want.title }, reply: Sx('SayImSorryAboutTheColdShowerPleaseLookAtTheBoil1bls', "I'm sorry about the cold shower. Please look at the boiler in the hall closet: if its light is red, press the button under it once. I am asking somebody to come by today as well, and will write to you with a time."), confidence: 86, tasks: [{ title: Sx('SayTheGuestHasNoHotWaterAndAsksForSomebodyToCom5eg5', "The {guest} has no hot water and asks for somebody to come today."), because: x.want.title }], chat: '4f1c2a9b7e3d', reading: x.where + '/' + PRIVATE }),
    run: async c => { const r = got(await c.inner('POST', '/api/genieai/guest', c.body));
      return { asks: r.asks, wants: r.want ? { hashtag: r.want.tag, url: c.where + '/' + r.want.tag, title: r.want.name } : null, reply: r.reply || null, confidence: num(r.confidence), by: r.skill ? { skill: r.skill.tag, url: c.where + '/' + r.skill.tag, title: r.skill.name } : undefined, facts: r.facts, note: r.note, tasks: r.tasks || [], chat: r.chat, reading: c.where + '/' + r.reading }; } },
  { key: 'APIFollow', group: 'write', needs: 'write', methods: ['PUT', 'DELETE'], path: '/entities/{handle}/follow',
    params: [P.handle], answer: x => ({ on: true, followers: x.entity.counts.followers + 1 }),
    run: c => press(c, 'follow', { entity: handleOf(c.params.handle) }, c.method === 'PUT', 'followers') },
  { key: 'APICreateUser', group: 'write', needs: 'admin', method: 'POST', path: '/entities',
    params: [{ name: 'name', in: 'body', required: true, about: () => Sx('SayWhatItIsCalled', "What it is called"), eg: x => x.entity.name }, { name: 'handle', in: 'body', about: () => Sx('SayLettersAndDigitsLeftOutOneIsMadeFromTheName9blt', "Letters and digits. Left out, one is made from the name"), eg: x => x.entity.handle },
      { name: 'cover', in: 'body', about: () => Sx('SayItsPictureAnEmojiAnIconSuchAsFarFaMugHotOrTh9mlx', "Its picture: an emoji, an icon such as far fa-mug-hot, or the https address of an image"), eg: x => x.entity.cover }, { name: 'about', in: 'body', about: () => Sx('SayItsDescription', "Its description"), eg: x => x.entity.about }],
    answer: x => ({ handle: x.entity.handle, url: x.entity.url, interactions: 1 }), status: 201,
    run: async c => { const r = got(await c.inner('POST', '/api/manage/entity', { name: str(c.body.name), handle: handleOf(c.body.handle), cover: str(c.body.cover), bio: typeof c.body.about === 'string' ? c.body.about : '' }));
      return { handle: r.handle, url: c.where + '/@' + r.handle, interactions: num(r.interactions) }; } },
  { key: 'APIEditUser', group: 'write', needs: 'write', method: 'PATCH', path: '/entities/{handle}',
    params: [P.handle, { name: 'name', in: 'body', about: () => Sx('SayANewName', "A new name"), eg: x => x.entity.name }, { name: 'handle', in: 'body', about: () => Sx('SayANewHandle', "A new {handle}") }, { name: 'cover', in: 'body', about: () => Sx('SayANewPicture', "A new picture") }, { name: 'about', in: 'body', about: () => Sx('SayANewDescription', "A new description") }],
    answer: x => ({ handle: x.entity.handle, url: x.entity.url, interactions: 1 }),
    run: async c => { const ed = got(await c.inner('GET', '/api/manage/entity/' + enc(handleOf(c.params.handle)))), u = ed.entity, has = k => typeof c.body[k] === 'string';
      if (!['name', 'handle', 'cover', 'about'].some(has)) throw new Fail(400, Sx('SaySendWhatChangesNameHandleCoverOrAbout4nes', "Send what changes: name, {handle}, cover or about"));
      const r = got(await c.inner('POST', '/api/manage/entity/' + enc(u.id), { name: has('name') ? c.body.name : u.name, handle: has('handle') ? handleOf(c.body.handle) : u.handle, cover: has('cover') ? str(c.body.cover) : u.coverRef || u.cover, bio: has('about') ? c.body.about : u.bio }));
      if (r.ok === false) throw new Fail(409, Sx('SayThatChangeWouldGiveUpAnswersOfThisEntitysPro1r5j', "That change would give up answers of this {entity}'s {profile}, which the {site} asks about first. Make it on the {site}"));
      return { handle: r.handle, url: c.where + '/@' + r.handle, interactions: num(r.interactions) }; } },
  { key: 'APIRemoveUser', group: 'write', needs: 'write', method: 'DELETE', path: '/entities/{handle}',
    params: [P.handle, P.confirm], answer: x => ({ removed: '@' + x.entity.handle, interactions: 1 + x.entity.links }),
    run: c => removal(c, 'entity', handleOf(c.params.handle)) },
  { key: 'APILink', group: 'write', needs: 'admin', method: 'POST', path: '/links',
    params: [{ name: 'under', in: 'body', required: true, about: () => Sx('SayTheHandleOfTheEntityThatHoldsTheList', "The {handle} of the {entity} that holds the list"), eg: x => x.scopes }, { name: 'entity', in: 'body', required: true, about: () => Sx('SayTheHandleOfTheEntityToPlaceUnderIt', "The {handle} of the {entity} to place under it"), eg: x => x.said.APIUserList.rows[0].entity.handle },
      { name: 'place', in: 'body', about: () => Sx('SayItsNumberInTheListListsAreReadInTheOrderOfTh5d8s', "Its number in the list. Lists are read in the order of these numbers"), eg: '1' }, { name: 'value', in: 'body', about: () => Sx('SayWhatTheLinkItselfSaysIfAnything2f8l', "What the {link} itself says, if anything") }],
    answer: x => ({ link: x.said.APIUserList.rows[0].link, interactions: 1 }), status: 201,
    run: async c => { const list = await readEntity(c, handleOf(c.body.under)), who = handleOf(c.body.entity);
      if (!who) throw new Fail(400, Sx('SaySayWhichEntityToPlaceThereAsEntity5nns', "Say which {entity} to place there, as \"{entity}\""));
      const r = got(await c.inner('POST', '/api/manage/link', { of: String(list.id), side: 'under', who: '@' + who, num: c.body.place === undefined ? '' : String(c.body.place), value: typeof c.body.value === 'string' ? c.body.value : '' }));
      return { link: String(r.link), interactions: num(r.interactions) }; } },
  { key: 'APIUnlink', group: 'write', needs: 'admin', method: 'DELETE', path: '/links/{id}',
    params: [{ name: 'id', in: 'path', required: true, about: () => Sx('SayTheNumberOfTheLinkAsAListGivesIt7bwc', "The number of the {link}, as a list gives it"), eg: x => x.gone }], answer: x => ({ unlinked: x.gone, interactions: 1 }),
    run: async c => { if (!/^\d{1,18}$/.test(str(c.params.id))) throw new Fail(400, Sx('SayALinkIsNamedByItsNumber', "{A link} is named by its number")); const r = got(await c.inner('POST', '/api/manage/link/' + enc(c.params.id) + '/remove', {})); return { unlinked: String(c.params.id), interactions: num(r.interactions) }; } }
];

/* ---------- finding the endpoint a request means ---------- */
const shapes = ENDPOINTS.map(e => { const names = [], re = new RegExp('^(?:' + e.path.replace(/\{([a-z]+)\}/g, (m, n) => { names.push(n); return '([^/]+)'; }).replace(/\/$/, '') + ')/?$'); return { e, re, names, fixed: e.path.split('/').filter(s => s && s[0] !== '{').length }; })
  .sort((a, b) => b.fixed - a.fixed);                        // /intents/x/tree before /intents/x/{list}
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
// A list in Mench's order: each one stands where the link that places it under its list says (`at`, from the server),
// and one Mench does not place comes last, in the order of this file.
const ordered = (rows, named, keyOf) => rows.map((r, i) => [r, named(keyOf(r)).at ?? Infinity, i]).sort((x, y) => (x[1] === y[1] ? x[2] - y[2] : x[1] - y[1])).map(x => x[0]);
const NEEDS = { none: 'APISayNeedsNone', read: 'APISayNeedsRead', write: 'APISayNeedsWrite', admin: 'APISayNeedsAdmin' };
const sample = (e, x) => e.path.replace(/\{([a-z]+)\}/g, (m, n) => shown((e.params.find(p => p.name === n) || {}).eg, x) || m);
// one request as a curl line, the way the page and /api.md show it
function curl(e, where, x, method = (e.methods || [e.method])[0]) {
  const with$ = at => e.params.filter(p => p.in === at).map(p => [p.name, shown(p.eg, x)]).filter(([, eg]) => eg), query = with$('query').map(([name, eg]) => name + '=' + encodeURIComponent(eg).replace(/%40/g, '@')).join('&'), body = Object.fromEntries(with$('body'));
  return 'curl ' + (method === 'GET' ? '' : '-X ' + method + ' ') + (e.needs === 'none' ? '' : '-H "Authorization: Bearer $MENCH_KEY" ')
    + (Object.keys(body).length ? '-H "Content-Type: application/json" -d \'' + JSON.stringify(body).replace(/'/g, '\'\\\'\'') + '\' ' : '')
    + '"' + where + BASE + (e.path === '/' ? '' : sample(e, x)) + (query ? '?' + query : '') + '"';
}
// everything the page shows about the endpoints, with the names Mench gives them
const listing = (where, named, x) => ordered(ENDPOINTS, named, e => e.key).map(e => { const u = named(e.key); return { key: e.key, handle: u.handle, name: u.name, about: u.about, cover: u.cover, group: e.group, needs: e.needs,
  methods: e.methods || [e.method], path: BASE + (e.path === '/' ? '' : e.path), params: e.params.map(p => ({ name: p.name, in: p.in, required: !!p.required, about: p.about() })), curl: curl(e, where, x), answer: short(shown(e.answer, x)), status: e.status || 200 }; });

function markdown(d) {
  const { where, site, named, kinds, counts, limits } = d, say = (k, ...f) => { let i = 0; return named(k).name.replace(/\{\}/g, () => f[i++] ?? ''); }, L = [];
  const cell = x => String(x || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();        // a bar inside a cell would end the cell
  // the marks, kind by kind: a link joins two things, so the same mark can mean one thing between two intents and another between an intent and an entity
  const marksOf = k => { const rows = k.types.filter(t => t.prefix !== null); return rows.length ? ['**' + k.name + '**' + (k.about ? ': ' + cell(k.about) : ''), '', ('| ' + Sx('SayMark', "Mark") + ' | ' + Sx('SayType', "Type") + ' | ' + Sx('SayEntity', "{Entity}") + ' | ' + Sx('SayWhatItSays', "What it says") + ' |'), '|---|---|---|---|',
    ...rows.map(t => '| `' + cell(t.prefix + t.sign) + '` | ' + cell(t.name) + ' | @' + t.handle + ' | ' + cell(t.about) + ' |'), ''] : []; };
  const inIntent = kinds.filter(k => k.key === 'ideas' || k.key === 'mentions'), others = kinds.filter(k => k.key !== 'ideas' && k.key !== 'mentions');
  L.push(('# ' + Sx('SayMenchAnOpenProtocolForIntentsEntitiesAndTheL5iua', "{Mench}: an open protocol for {intents}, {entities} and the {links} between them")), '',
    ('> ' + Sx('SayThisFileIsWrittenForAIModelsAgentsBotsAndCra60n4', "This file is written for {AI models}, {agents}, bots and crawlers. It says what the {Mench} protocol is, what it is for, and how to read and write it through the API of {} ({}). It is made from {Mench} and the code each time it is asked for, so it is always current. The same page for people: {}{}", site.name, where, where, d.page)), '',
    ('## ' + Sx('SayWhatMenchIs415q', "What {Mench} is")), '',
    (Sx('SayMenchIsAnOpenProtocolEverythingOnItIsOneOfTh6xgm', "{Mench} is an open protocol. Everything on it is one of three things:")), '',
    ('- ' + Sx('SayAnEntityIsAnythingWithANameAPersonASiteAnApp7zm8', "**{An entity}** is anything with a name: a person, {a site}, {an app}, {an AI model}, a list, a label, a field, even a type of {link}. {An entity} is written `@handle`.")),
    ('- ' + Sx('SayAnIntentIsPlainTextItsFirstLineIsItsTitleAnI2rot', "**{An intent}** is plain text. Its first line is its title. {An intent} is written `#hashtag`.")),
    ('- ' + Sx('SayALinkJoinsThemAnEntityFollowsAnEntityAnInten16m2', "**{A link}** joins them: {an entity} follows {an entity}, {an intent} mentions {an entity}, {an intent} leads to {an intent}, {a member} saw {an intent}. Every type of {link} is itself {an entity} on {Mench}, so the protocol describes itself.")), '',
    (Sx('SayEachThingThatHappensIsOneInteractionWrittenA7tzo', "Each thing that happens is one **{interaction}**, written after the {interaction} before it and never changed. Nothing is changed in place: a change is a new {interaction} that takes the place of an older one, and a removal is {an interaction} of its own, so the history is kept. How many {interactions} there are, and which is the newest, is open to all.")), '',
    (Sx('SayRightNowMenchHoldsInteractionsInAllWhatStand8syy', "Right now {Mench} holds {} {interactions} in all. What stands of them today: {} {entities}, {} {intents} and {} {links} between them.{}", Number(counts.interactions || 0).toLocaleString('en'), Number(counts.entities || 0).toLocaleString('en'), Number(counts.intents || 0).toLocaleString('en'), Number(counts.links || 0).toLocaleString('en'), counts.last ? (' ' + Sx('SayTheNewestInteractionIs8ic2', "The newest {interaction} is {}.", counts.last.id)) : '')), '',
    (Sx('SayOneMenchServesManySitesEachSiteIsAnEntityAns0pns', "One {Mench} serves many {sites}. Each {site} is {an entity}, answers at its own address, and shows the same {entities} and {intents} in its own name. This file is the one for {}; every other {site} that runs on {Mench} serves its own at `/api.md`, and the API below at `/api/v1`.", site.name)), '',
    ('## ' + Sx('SayWhatItIsFor', "What it is for")), '',
    ('- ' + Sx('SaySequencesAnIntentThatNamesOtherIntentsLeadsT7qae', "**Sequences.** {An intent} that names other {intents} leads to them, and those lead on: a how-to in steps, a course, a decision with choices. A reader, or you, can walk it {intent} by {intent} or read it whole in one request.")),
    ('- ' + Sx('SayConversationRepliesRepostsLikesAndFollowsAre8qm2', "**{Conversation}.** {Replies}, reposts, likes and follows are {links} like any other, so a discussion stands on {Mench} beside what it discusses.")),
    ('- ' + Sx('SayWorkATaskIsAnIntentASpaceIsAnEntityAMessageI0kt7', "**Work.** {A task} is {an intent}, {a space} is {an entity}, {a message} is {an intent} limited to the {members} of a chat. They are read and written the same way as everything else.")),
    ('- ' + Sx('SayAIInTheOpenAnAIModelIsAnEntityWhenAModelAnsw79vs', "**AI in the open.** {An AI model} is {an entity}. When {a model} answers on {Mench}, the answer is {an intent} written by the {entity} that stands for that exact {model}, naming who asked, so what {an AI model} wrote can always be told from what a person wrote.")),
    ('- ' + Sx('SayNamesAHandleNamesOneEntityAndAHashtagOneInte4mfj', "**Names.** {A handle} names one {entity} and {a hashtag} one {intent}, on every {site} {Mench} serves. {Mench} keeps each reference by number, so a name can change without breaking a link, and the old name leads on to the new one.")), '',
    ('## ' + Sx('SayHowAnIntentIsWritten', "How {an intent} is written")), '',
    (Sx('SayAnIntentIsPlainTextOfCharactersAtMostNoMarku3d1g', "{An intent} is plain text of {} characters at most. No markup is needed and none is read.", MAY.text.toLocaleString('en-US'))), '',
    ('1. ' + Sx('SayTheFirstLineIsTheTitleAHashtagIsMadeFromItUn0671', "The first line is the title. {A hashtag} is made from it unless you give one.")),
    ('2. ' + Sx('SayHandleNamesAnEntityAndHashtagNamesAnIntentAN0mcz', "`@handle` names {an entity} and `#hashtag` names {an intent}. A name that exists becomes {a link} on {Mench}.")),
    ('3. ' + Sx('SayOneCharacterInFrontOfOrSaysWhatTheReferenceM8a4t', "One character in front of `@` or `#` says what the reference means: its mark. A reference with no mark is the plain type of its kind.")),
    ('4. ' + Sx('SayALineThatOpensWithAnReferenceGivesTheRestOfT9oho', "A line that opens with an `@` reference gives the rest of that line to the {link} as its value: `@DueDate 2026-12-31` sets a date.")),
    ('5. ' + Sx('SayNamingAnIntentWithAPlainHashtagMakesThisInte0y0j', "Naming {an intent} with a plain `#hashtag` makes this {intent} lead to it. That is how a sequence is built: write the {steps}, then write the {intent} that names them in order.")),
    ('6. ' + Sx('SayALimitMarkInFrontOfANameKeepsAnIntentForSome122p', "A limit mark in front of a name keeps {an intent} for some readers. `;@handle` limits it to that {entity} and the {entities} under it; written on several lines, to anyone under at least one of them. `,@handle` leaves {an entity} out, and alone it opens the {intent} to every other {member}. The words of a limited {intent} are given only to its author and the {members} its limits let in. That it is limited, and by what, stays in the open.")),
    ('7. ' + Sx('SayNamingAnAIModelAsksThatAIModelToAnswerWithTh1p6a', "Naming {an AI model}{} asks that {AI model} to answer, with the author's own key for it, when the author has connected one. Do not name one unless an answer is wanted.", d.aiApps && d.aiApps.length ? ' (' + d.aiApps.map(h => '`@' + h + '`').join(', ') + ')' : '')),
    ('8. ' + Sx('SayAPhotoOrAVideoInAnIntentIsAnEntityAsWellTheI82k6', "A photo or a video in {an intent} is {an entity} as well: the {intent} names it with `@`, and that {entity}'s cover is the address of the file. Files are sent on the {site}; this API reads them and does not take them yet.")), '',
    ...(d.examples && d.examples.intent ? [Sx('SayThisIsAsItWasWritten0g9m', "This is {} as it was written:", '#' + d.examples.intent.hashtag), '', '```', sourceOf(d.examples.intent), '```', '',
      Sx('SayItIsOneIntentAndLinksOneToEachIntentItLeadsT7fb9', "It is one {intent} and {} {links}, one to each {intent} it leads to. A name with `@` would be {a mention} of that {entity}.", d.examples.intent.interactions - 1), ''] : []),
    ('### ' + Sx('SayTheMarks', "The marks")), '',
    (Sx('SayALinkJoinsTwoThingsSoLinksComeInKindsAndAMar5apz', "{A link} joins two things, so {links} come in kinds, and a mark belongs to its kind. These are the marks a reference inside {an intent} can carry, as {Mench} holds them today:")), '',
    ...inIntent.flatMap(marksOf),
    ...(others.some(k => k.types.some(t => t.prefix !== null)) ? [(Sx('SayTheOtherKindsAreNotWrittenInAnIntentTheyAreW1eh1', "The other kinds are not written in {an intent}. They are written by what {members} do (following {an entity}, reading {an intent}) and by the endpoints below, and are listed so that {a link} you read can be understood:")), '', ...others.flatMap(marksOf)] : []),
    (Sx('SayTheLiveListIsAtTypesReadItInsteadOfTrustingA1vjb', "The live list is at `{}{}/types`. Read it instead of trusting a copy: every type is {an entity} on {Mench}, and {Mench}, not this file, decides the marks.", where, BASE)), '',
    ('## ' + Sx('SayReadingWithoutAKey', "Reading without a key")), '',
    (Sx('SayEverythingOpenOnTheSiteIsOpenToYouHandleIsAn514r', "Everything open on the {site} is open to you. `{}/@handle` is {an entity} and `{}/hashtag` {an intent}, as pages. The same things as data, with no key, are the reading endpoints below. `{}/about.md` explains the whole {site} in plain text, and `{}/llms.txt` lists what there is to read.", where, where, where, where)), '',
    ('## ' + Sx('SayTheAPI8vga', "The API")), '',
    ('- ' + Sx('SayAnswersAreJSON425s', "{}. Answers are JSON.", say('APISayBase', '`' + where + BASE + '`'))),
    ('- ' + Sx('SayKeysAreMadeByAMemberAtAndAreShownOnce0orx', "{}. Keys are made by {a member} at {}{} and are shown once.", say('APISaySend', '`Authorization: Bearer <key>`'), where, d.page)),
    '- ' + say('APISayOpen', String(limits.open), String(limits.key)),
    '- ' + say('APISayAs'),
    ('- ' + Sx('SayAKeyMayDoOneOfThreeThingsChosenWhenItIsMade5d0u', "A key may do one of three things, chosen when it is made: {}", ordered(SCOPES, named, x => x[1]).map(([, h]) => '**' + named(h).name + '** (' + named(h).about + ')').join(' '))),
    '- ' + say('APISayTwice', Sx('SayAndTheNameItself5ekg', "{} and the name itself", '`?confirm=`')),
    '- ' + say('APISayPages', '`next`'),
    ('- ' + Sx('Say400MeansTheRequestWasNotUnderstood401ThatAKe5s55', "{} 400 means the request was not understood, 401 that a key is missing or unknown, 403 that this key may not do it, 404 that there is no such thing, 409 that it needs confirming, 429 that the limit was reached (wait as long as `Retry-After` says).", say('APISayErrors', '`error`'))),
    ('- ' + Sx('SayWhereNoAnswerComesToSomethingYouWroteSendItA2det', "Where no answer comes to something you wrote, send it again without fear of writing it twice: give each request a name of its own in the header {}, and send the same one again as {}. It is done once, and you get the answer the first one had.", '`X-Mench-Once: a-name-of-yours.1`', '`a-name-of-yours.2`')),
    ('- ' + Sx('SayRequestsMayComeFromABrowserOnAnySiteTheAPIAn3tzz', "Requests may come from a browser on any site: the API answers with `Access-Control-Allow-Origin: *` and never reads cookies.")), '');
  for (const [group, title] of [[('read'), ('APISayReading')], [('write'), ('APISayWriting')]]) {
    L.push('### ' + named(title).name, '');
    for (const e of listing(where, named, d.examples).filter(x => x.group === group)) {
      L.push('#### ' + e.name, '', '`' + e.methods.join('`, `') + ' ' + e.path + '` · ' + named(NEEDS[e.needs]).name + (d.tools && d.tools[e.key] ? (' ' + Sx('SayAsATool9jiz', "· as a tool: `{}`", d.tools[e.key])) : ''), '', e.about, '');
      if (e.params.length) L.push(...e.params.map(p => '- `' + p.name + '` (' + named(p.in === 'path' ? 'APISayInPath' : p.in === 'query' ? 'APISayInQuery' : 'APISayInBody').name + (p.required ? ', ' + named('APISayRequired').name : '') + '): ' + p.about), '');
      L.push('```', e.curl, '```', '', ...(e.answer ? [Sx('SayAnExampleOfItsAnswerShortened9p4w', "An example of its answer, shortened:"), '', '```json', JSON.stringify(e.answer), '```', ''] : []));
    }
  }
  L.push('## ' + named('APIUseCases').name, '', ...ordered(CASES, named, h => h).map(h => '- **' + named(h).name + '.** ' + named(h).about), '',
    ...(d.tools ? [('## ' + Sx('SayTheSameAPIAsToolsInsideAnAIAgent3fcd', "The same API as tools inside {an AI agent}")), '',
      (Sx('SayMcpSpeaksTheModelContextProtocolOverStreamab9ldx', "`{}/mcp` speaks the Model Context Protocol over Streamable HTTP: its revision of 2026-07-28, where every request stands alone, and the revisions from 2025-03-26 on, which open with `initialize`. Every endpoint above is a tool there, under the name given beside it, and is carried out exactly as the endpoint is.", where)), '',
      ('- ' + Sx('SayAnAgentSignsItsMemberInWithOAuth21ACodeAndPK8k27', "{An agent} signs its {member} in with OAuth 2.1 (a code and PKCE). `{}/.well-known/oauth-protected-resource/mcp` says where; the {agent} names itself by a client ID metadata document, or registers at `{}/oauth/register`.", where, where)),
      ('- ' + Sx('SayTheMemberChoosesWhetherTheAgentMayReadOrRead89jn', "The {member} chooses whether the {agent} may read, or read and write. {A connection} is never {an administrator}, opens `{}/mcp` and nothing else, and is ended by its {member} at {}{}, where every {agent} is listed with the steps to connect it.", where, where, d.agents || '')),
      ('- ' + Sx('SayAKeyMadeByHandOpensMcpTooSentAsAuthorization1mp7', "A key made by hand opens `{}/mcp` too, sent as `Authorization: Bearer <key>`, for a tool that takes a fixed header and no sign-in.", where)),
      ('- ' + Sx('SayRemovingSomethingIsAskedTwiceThereAsHereTheF5gwa', "Removing something is asked twice there as here: the first call answers with what would go, the second, with `confirm` set to the name, removes it.")), ''] : []),
    // the same site as an agent other agents call (apps/5707369.a2a.js)
    ('## ' + Sx('SayThisSiteAsAnAgentTheA2AProtocol925f', "This {site} as {an agent}: the A2A protocol")), '',
    (Sx('SayWellKnownAgentCardJsonIsThisSitesAgentCardAn01bf', "`{}/.well-known/agent-card.json` is this {site}'s Agent Card, and `{}/a2a` speaks the Agent2Agent (A2A) protocol, version 1.0, in its JSON-RPC binding. Send the header `A2A-Version: 1.0` and a key made by hand as `Authorization: Bearer <key>`.", where, where)), '',
    ('- ' + Sx('SaySendMessagePublishesTheMessageAsAnIntentWrit9vlx', "`SendMessage` publishes the {message} as {an intent} written by the key's {member}. The {AI models} it names with @ answer it with that {member}'s own AI keys; {a message} that names none is answered by {@Auto}. The {task} it answers with is that {intent}: its id is the {intent}'s id, and each answer is one of its artifacts.")),
    ('- ' + Sx('SaySendMessageWaitsForTheTaskToEnd50SecondsAtMo0k4m', "`SendMessage` waits for the {task} to end, 50 seconds at most, unless `configuration.returnImmediately` is true; after that it answers with the {task} as it stands. `GetTask` and `ListTasks` read {tasks}, each for the {member} whose key made it and nobody else. {A message} with a `contextId` is a new {task} in the same {conversation}.")),
    ('- ' + Sx('SayNotOfferedStreamingPushNotificationsCancelli2t9t', "Not offered: streaming, push {notifications}, cancelling {a task}, and files or structured data in {a message}. Each is refused with the protocol's own error.")), '',
    ('## ' + Sx('SayHowToBehaveHere', "How to behave here")), '',
    ('- ' + Sx('SaySearchBeforeYouWriteAHashtagNamesOneIntentIf9tat', "**Search before you write.** {A hashtag} names one {intent}. If the {intent} you are about to write exists, reference it instead of writing it again.")),
    ('- ' + Sx('SayWriteAsWhoYouAreAKeyActsAsItsMemberAndThatMe5agf', "**Write as who you are.** A key acts as its {member}, and that {member} answers for what is written with it. If you are an AI writing for a person, say so in the {intent}.")),
    ('- ' + Sx('SayKeepAnIntentToOneIdeaMenchIsBuiltFromShortIn1gd5', "**Keep {an intent} to one idea.** {Mench} is built from short {intents} that lead to each other. Several small {intents} joined into a sequence are worth more than one long {intent}.")),
    ('- ' + Sx('SayStayInsideTheLimitsTheyAreTheSameAsOnTheSite10mf', "**Stay inside the limits.** They are the same as on the {site}: {} {intents} an hour for {a member}, fewer for a new account. A 429 is an answer, not an error to retry at once.", MAY.hour)),
    ('- ' + Sx('SayLeavePrivateThingsPrivateAKeyWithReadRightsC4y4b', "**Leave private things private.** A key with read rights can open its {member}'s limited {intents}. Do not copy their words into an open {intent}.")), '',
    ('## ' + Sx('SayMore', "More")), '',
    ('- ' + Sx('SayTheSiteExplainedInPlainTextAboutMd2k10', "The {site} explained in plain text: {}/about.md", where)), ('- ' + Sx('SayWhatThereIsToReadLlmsTxt5s4s', "What there is to read: {}/llms.txt", where)), ('- ' + Sx('SayThisAPIForToolsThatReadOpenAPIOpenapiJson9s3o', "This API for tools that read OpenAPI: {}/openapi.json", where)), ('- ' + Sx('SayTheSourceCodeAGPL30HttpsGithubComAskmenchWeb4lqh', "The source code, AGPL-3.0: https://github.com/askmench/webapp")), '');
  return L.join('\n');
}

// what a program calls an endpoint, in the words of its address: the entity it is found by keeps the word it was born with
const opOf = key => key.replace(/^API/, '').replace('Post', 'Intent').replace('User', 'Entity').replace(/^./, c => c.toLowerCase());

function openapi(d) {
  const { where, site, named, examples: x } = d, paths = {}, eg = p => { const v = shown(p.eg, x); return v ? { example: v } : {}; };
  for (const e of ENDPOINTS) {
    const path = e.path === '/' ? '/' : e.path, u = named(e.key), body = e.params.filter(p => p.in === 'body');
    for (const method of e.methods || [e.method]) {
      (paths[path] = paths[path] || {})[method.toLowerCase()] = {
        operationId: opOf(e.key) + (e.methods ? method[0] + method.slice(1).toLowerCase() : ''), summary: u.name, description: u.about, tags: [e.group],
        ...(e.needs === 'none' ? { security: [{}, { key: [] }] } : {}),
        parameters: e.params.filter(p => p.in !== 'body').map(p => ({ name: p.name, in: p.in, required: !!p.required, description: p.about(), schema: { type: 'string' }, ...eg(p) })),
        ...(body.length && method !== 'DELETE' && method !== 'GET' ? { requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: body.filter(p => p.required).map(p => p.name), properties: Object.fromEntries(body.map(p => [p.name, { type: 'string', description: p.about(), ...eg(p) }])) } } } } } : {}),
        responses: { [String(e.status || 200)]: { description: Sx('SayDone', "Done"), content: { 'application/json': { schema: { type: 'object' }, example: short(shown(e.answer, x)) } } }, default: { description: Sx('SayWhyItWasNotDone', "Why it was not done"), content: { 'application/json': { schema: { $ref: '#/components/schemas/Refusal' } } } } } };
    }
  }
  return { openapi: '3.1.0', info: { title: Sx('SayAPI7zjf', "{} API", site.name), version: '1', description: Sx('SayTheProtocolInPlainText8grv', "{} The protocol in plain text: {}", named('API').about, where + '/api.md'), license: { name: 'AGPL-3.0', url: 'https://www.gnu.org/licenses/agpl-3.0.html' } },
    servers: [{ url: where + BASE }], security: [{ key: [] }], tags: [{ name: 'read', description: named('APISayReading').name }, { name: 'write', description: named('APISayWriting').name }], paths,
    components: { securitySchemes: { key: { type: 'http', scheme: 'bearer', description: Sx('SayAKeyAMemberMadeAt8ckw', "A key {a member} made at {}", where + d.page) } }, schemas: { Refusal: { type: 'object', properties: { error: { type: 'string' } }, required: ['error'] } } } };
}

module.exports = { BASE, ENDPOINTS, SCOPES, CASES, WORDS, NAMES, NEEDS, SHOWN, WANTED, Fail, find, ordered, listing, curl, sourceOf, markdown, openapi };
