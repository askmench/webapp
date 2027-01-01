// https://mench.com/@3904955 Mench Tests
// The proof that a site follows Mench with no new code. What Mench is, in full: https://mench.com/about
//
//   node tools/proof.js <the address of a site> <a file its log is written to>      a new Mench (the app Fork) that nobody joined yet:
//                                                          its first person signs up, and so becomes its administrator
//
// Ten things are changed on Mench, one after the other, each as a member changes it by hand: a name, a sentence, the order of a menu, a picture, a number, a color, who may do a thing, a
// rule, how often a loop runs, and an app that did not exist. Each time the site has to say, draw or do the new thing within half a minute, while the same server runs on; then it is
// changed back, and the site has to follow that too. One that does not is a thing the code still holds itself. GitHub runs it after every push whose tests
// pass, on the file mench.com then gives out (.github/workflows/proof.yml), so a new Mench is started and used each time as well.
'use strict';
const WAIT = 30000, sleep = ms => new Promise(r => setTimeout(r, ms));

/* Mench changed by hand, as an administrator does it on its pages. `x`: get(path), post(path, body) and page(path) as one. What changes something gives back what changes it back:
     words()                          what a page is handed of Mench;  now(born)  the handle it goes by today;  entity(born)
     entityIs(born, { name … })       an entity said otherwise;  placeIs(list, born, { num, value })  its link in a list;  intentIs(hashtag, text => text) */
const byHand = x => {
  // What a page is handed of Mench, as a browser asks for it: what every page is told (/words.js), and what each app this one opens on is told at the beginning of its own code (tell in page/start.js).
  // The page names them all, by the version of now: so what comes to be told in another of them is found all the same
  const words = async () => {
    const page = await x.page('/tasks'), said = async at => { const m = /^(?:window\.MENCH_WORDS = |'use strict'; tell\()((?:"(?:[^"\\]|\\.)*"|[^";)]+)*)/.exec(await x.page(at)); return m ? JSON.parse(m[1]) : {}; };
    const at = /"(\/words\.js\?v=[^"]+)"/.exec(page); if (!at) throw new Error('a page names no words');
    const all = await said(at[1]); for (const [, its] of page.matchAll(/"(\/app\.\d+\.js\?v=[^"]+)"/g)) for (const [k, own] of Object.entries(await said(its))) all[k] = { ...own, ...all[k] };
    return all;
  };
  // what is born with this handle goes by another today, where somebody renamed it: a page is told which. One no page names is found by the handle itself, which leads to it as long as no other entity took it
  const now = async handle => { const said = ((await words()).words || {})[handle]; if (said && said.handle) return said.handle; const r = await x.get('/api/entity/' + encodeURIComponent(handle)); return r.moved || r.handle || handle; };
  const entity = async handle => { const r = await x.get('/api/manage/entity/' + encodeURIComponent(await now(handle))); if (!r.entity) throw new Error('@' + handle + ' is not on this Mench'); return r.entity; };
  // (what is refused was not changed, or not read: the site is not to blame for it)
  const good = r => { if (r.error || r.ok === false) throw new Error('refused: ' + (r.error || JSON.stringify(r).slice(0, 200))); return r; }, get = async path => good(await x.get(path)), post = async (path, body) => good(await x.post(path, body));
  const say = (u, to) => post('/api/manage/entity/' + u.id, { name: u.name, handle: u.handle, cover: u.coverRef || u.cover || '', bio: u.bio || '', ...to });
  // an entity said otherwise, and as it was
  const entityIs = async (handle, to) => { const u = await entity(handle); await say(u, to); return () => say(u, {}); };
  // the links that place entities in a list, by their numbers: { id, num, value, handle }
  const under = async (list, one = '') => { const r = await get('/api/interactions?state=live&up=' + encodeURIComponent(await now(list)) + (one ? '&down=' + encodeURIComponent(one) : '')); return (r.rows || []).filter(l => l.is === 'link' && l.uo && !l.pi && !l.po).map(l => ({ ...l, handle: ((r.entities || {})[l.uo] || [])[0] })).sort((a, b) => Number(a.num) - Number(b.num)); };
  // the link that places an entity in a list, said otherwise, and as it was. (One that says something else is a new link: it is found again each time)
  const placeIs = async (list, handle, to) => { const u = await entity(handle), find = async () => (await under(list, u.handle))[0], was = await find(); if (!was) throw new Error('@' + u.handle + ' does not stand under @' + list);
    const set = async v => say(u, { link: { id: String((await find()).id), num: was.num ?? '', value: was.value || '', ...v } }); await set(to); return () => set({}); };
  const intentIs = async (tag, turn) => { const p = await x.get('/api/source/' + tag); if (!p.id) throw new Error('#' + tag + ' is not on this Mench'); const text = turn(p.text); if (text === p.text) throw new Error('#' + tag + ' does not say what is changed in it');
    const set = t => post('/api/intents', { text: t, edit: p.id }); await set(text); return () => set(p.text); };
  return { words, now, entity, good, get, post, say, entityIs, under, placeIs, intentIs };
};

/* `x`: get(path), post(path, body) and page(path) as an administrator; the same of `visitor`; `second()`, somebody who may nothing yet: { id, handle, post }. Each of the ten:
     what     what is changed, in a line
     change   changes it, and gives back what changes it back
     shows    asks the site: true once it follows */
const ten = x => {
  const { words, now, entity, get, post, entityIs, under, placeIs, intentIs } = byHand(x);
  const all = [
    { what: 'a name: what Mench calls a task, in every text of the site',
      change: () => entityIs('tasks', { name: 'Errands' }),
      shows: async on => { const w = await words(), r = await x.post('/api/tasks/comment', { task: 'NoSuchThingAtAll', text: 'x' }); return (w.words.tasks.name === 'Errands') === on && /errand/i.test(r.error || '') === on; } },
    { what: 'a sentence the site says',
      change: () => entityIs('SaySignInFirst', { name: 'Come in first' }),
      shows: async on => ((await x.visitor.post('/api/tasks', { text: 'x' })).error === 'Come in first') === on },
    { what: 'the order of a menu: how a task stands',
      change: async () => placeIs('TaskStatus', (await under('TaskStatus')).pop().handle, { num: -5 }),
      shows: async on => { const first = (((await words()).tree.taskstatus || { s: [] }).s[0] || [])[0]; if (!first) throw new Error('the page is handed no such menu'); all[2].first = all[2].first || first; return (first !== all[2].first) === on; } },
    { what: 'a picture',
      change: () => entityIs('calendar', { cover: 'far fa-hourglass' }),
      shows: async on => ((await words()).words.calendar.cover === 'far fa-hourglass') === on },
    { what: 'a number that decides: how many names are suggested to whoever types',
      change: () => placeIs('IntentLimits', 'NamesSuggestedWhileTyping', { value: '2' }),
      shows: async on => { const r = await get('/api/suggest?q=' + encodeURIComponent('@a')); return ((r.items || r.list || r.rows || r || []).length === 2) === on; } },
    { what: 'a color',
      change: () => placeIs('Colors', 'ColorBlue', { value: '#123456, #654321' }),
      shows: async on => { const w = await words(); return /--blue: ?#123456/.test(await x.page('/styles.css?v=' + w.look)) === on; } },
    { what: 'who may do a thing',
      change: async () => { const r = await post('/api/manage/link', { of: String((await entity('MayMakeForks')).id), side: 'under', who: '@' + (await x.second()).handle, num: '', value: '' }); return () => post('/api/manage/link/' + r.link + '/remove', {}); },
      shows: async on => (await (await x.second()).may()) === on },
    { what: 'a rule: which words ask for which icon',
      change: () => intentIs('SuggestAnIconForAName', t => t.replace(/^(no picture[^\n]*)$/m, '$1\nhippo: proofword')),
      shows: async on => /fa-hippo/.test(JSON.stringify(await get('/api/handle?name=' + encodeURIComponent('Proofword')))) === on },
    { what: 'how often a loop of the site runs',
      change: () => intentIs('KeepThePicturesWeShow', t => t.replace(/^(@\S+) 600$/m, '$1 660')),
      shows: async on => ((((await get('/api/background')).jobs || []).find(j => j.key === 'JobPictures') || {}).every === 660000) === on },
    { what: 'an app that did not exist, with no code of its own',
      change: async () => { const u = await post('/api/manage/entity', { name: 'Proof Shelf', handle: 'ProofShelf', cover: 'far fa-hippo', bio: 'Made and taken away again, to try whether an app needs code.' });
        const l = await post('/api/manage/link', { of: String((await entity('apps')).id), side: 'under', who: '@ProofShelf', num: '', value: '' }), page = await now('AppPage'), lists = await now('AppLists');
        const p = await post('/api/intents', { text: 'What stands on the shelf\n\nEverything that was put there.\n\n@' + page + ' @ProofShelf\n@' + lists + ' @ProofShelf', hashtag: 'WhatStandsOnTheProofShelf', language: 'en' });
        return async () => { await post('/api/manage/intent/' + p.id + '/remove', { confirm: p.hashtag, sure: true }); await post('/api/manage/link/' + l.link + '/remove', {}); await post('/api/manage/entity/' + u.id + '/remove', { confirm: u.handle, sure: true }); }; },
      shows: async on => { const w = await words(), r = await x.get('/api/app/proofshelf').catch(() => ({})); return w.saidApps.some(a => a.born === 'proofshelf') === on && /What stands on the shelf/.test(JSON.stringify(r)) === on; } }];
  return all;
};

/** Does the ten (or `all`), and says of each how long the site took to follow, there and back. `only`: the places of some of them, from 1; `wait`: how long the site has */
async function proof(x, { log = () => {}, only = null, all = ten(x), wait = WAIT } = {}) {
  const out = [], until = async (one, on) => { const t0 = Date.now(); let last = ''; for (;;) { try { if (await one.shows(on)) return Date.now() - t0; last = ''; } catch (e) { last = e.message; } if (Date.now() - t0 > wait) throw new Error('the site did not follow' + (on ? '' : ' as it was changed back') + (last ? ': ' + last : '')); await sleep(Math.min(400, wait / 4)); } };
  for (const [i, one] of all.entries()) {
    if (only && !only.includes(i + 1)) continue;
    const r = { n: i + 1, what: one.what, ok: false }; out.push(r); let back = null;
    try { if (!(await one.shows(false))) throw new Error('it is so already'); back = await one.change(); r.followed = await until(one, true); }
    catch (e) { r.wrong = e.message; }
    if (back) try { await back(); r.back = await until(one, false); r.ok = !r.wrong; } catch (e) { r.wrong = (r.wrong ? r.wrong + '; ' : '') + e.message; }
    log((r.ok ? 'ok   ' : 'NOT  ') + r.n + ' ' + r.what + (r.ok ? ': followed after ' + (r.followed / 1000).toFixed(1) + ' s, and back after ' + (r.back / 1000).toFixed(1) + ' s' : ': ' + r.wrong));
  }
  return out;
}
/* Somebody at a site, from outside. `as(cookie)`: whoever that signs in. `join(contact, name, handle)`: somebody new signs up, with an address nobody has; the code that is sent stands in the log of a site that is only
   tried (MENCH_DEV). `host`: the domain of one of the sites of a Mench, which whoever stands before the server hands on */
const people = (base, logged, host = '') => {
  const as = cookie => { const head = { origin: base, 'x-mench': '1', ...(host ? { 'x-forwarded-host': host } : {}), ...(cookie ? { cookie } : {}) }, read = async r => { const t = await r.text(); try { return JSON.parse(t); } catch (e) { return { error: 'HTTP ' + r.status + ' ' + t.slice(0, 120) }; } };
    return { head, get: async p => read(await fetch(base + p, { headers: head })), page: async p => (await fetch(base + p, { headers: head })).text(),
      post: async (p, body) => { const r = await fetch(base + p, { method: 'POST', headers: { ...head, 'content-type': 'application/json' }, body: JSON.stringify(body) }), set = (r.headers.getSetCookie() || []).map(c => c.split(';')[0]).find(c => /^mench_session=.{12}/.test(c)); return Object.assign(await read(r), { status: r.status }, set ? { cookie: set } : {}); } }; };
  const codes = () => require('fs').readFileSync(logged, 'utf8').match(/sign-up code[^\n]*?: \d{4,8}/g) || [];
  const join = async (contact, name, handle) => {
    const v = as(''), before = codes().length, s = await v.post('/api/login/start', { contact }), had = Date.now(); while (codes().length === before && Date.now() - had < 10000) await sleep(200);
    const code = (codes().pop() || '').replace(/^.*\D/, ''), f = await v.post('/api/login/verify', { contact, code, ticket: s.ticket }), u = await v.post('/api/signup', { ticket: f.ticket, name, handle, bio: '' });
    if (!u.cookie) throw new Error(name + ' could not join: ' + JSON.stringify({ ...s, ticket: 0 }) + JSON.stringify({ ...f, ticket: 0 }) + JSON.stringify(u)); return { ...as(u.cookie), handle };
  };
  return { as, join };
};
if (typeof module !== 'undefined') module.exports = { ten, proof, people, byHand };

/* ---------- on a new Mench ---------- */
if (typeof require !== 'undefined' && require.main === module) (async () => {
  const [base, logged] = process.argv.slice(2); if (!base || !logged) { console.error('node tools/proof.js <address> <the file the log of the site is written to>'); process.exit(1); }
  const { as, join } = people(base, logged);
  const first = await join('first@example.com', 'First Person', 'FirstPerson'), me = await first.get('/api/me'); if (!me.entity || !me.entity.admin) throw new Error('whoever joins a new Mench first is its administrator, and was not');
  console.log('The first person joined, and runs this Mench.'); let other = null;
  const second = async () => other || (other = await join('second@example.com', 'Second Person', 'SecondPerson').then(o => ({ ...o, may: async () => (await o.post('/api/fork/make', {})).status !== 403 })));      // (one that says nothing of the fork is refused for that, and none is made)
  const done = await proof({ ...first, visitor: as(''), second }, { log: l => console.log(l) }), wrong = done.filter(r => !r.ok);
  console.log(wrong.length ? wrong.length + ' of ' + done.length + ' were not followed.' : 'All ' + done.length + ' were followed, and changed back, with no new code.'); process.exit(wrong.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
