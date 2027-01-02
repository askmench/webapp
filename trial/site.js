// A stand-in for the site, so that both apps can be tried on a machine of GitHub: the addresses a phone speaks to, over the made-up project of mench.json. Nobody and no place in it is real.
// Run: node trial/site.js 8787        What Mench is, in full: https://mench.com/about
'use strict';
const fs = require('fs'), http = require('http'), path = require('path'), crypto = require('crypto');
const at = f => path.join(__dirname, f), hash = v => crypto.createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 8), days = n => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
const kit = { site: JSON.parse(fs.readFileSync(at('kit/site.json'), 'utf8')), words: JSON.parse(fs.readFileSync(at('kit/words.json'), 'utf8')) }; const bare = JSON.stringify(kit.site); let world, K, intents, entities, files, did, joined, pages, held = [], next = 9000000, down, moves = 1, asked, slow;
/** everything as it was in the beginning: each walk begins with it */
function anew() {
  world = JSON.parse(fs.readFileSync(at('mench.json'), 'utf8').replace(/<<(-?\d+)>>/g, (_, n) => days(Number(n))).replace(/<<time>>/g, new Date(Date.now() - 3 * 3600000).toISOString())); K = world.keys; intents = new Map(world.intents.map(p => [p.id, p])); entities = new Map(world.entities.map(u => [u.id, u]));
  files = new Map(); did = []; joined = []; down = slow = false; asked = ''; moves++; pages = require('./pages')(world, days); kit.site = { ...JSON.parse(bare), doors: pages.doors, joins: true };
}
anew();
const app = () => ({ ...Object.fromEntries(['menu', 'me', 'keys', 'lists', 'forms', 'goes', 'reports', 'may', 'talks', 'beside', 'ahead', 'numbers', 'pages'].map(k => [k, world[k]])), ...pages.beside(), holds: pages.marks() }), stamped = r => ({ ...r, stamp: hash({ ...r, stamp: 0 }) });
function read({ mark, has, words }) {
  const all = { intents: [...intents.values()].map(stamped), entities: [...entities.values()].map(stamped) }, now = hash([app(), all]), said = hash(kit.words), out = { ok: true, at: new Date().toISOString(), ...(words === said ? {} : { words: kit.words, said }) };
  if (mark === now) return { ...out, same: true }; if (!has && mark) return { ok: true, ask: true };
  const lack = k => all[k].filter(r => ((has || {})[k] || {})[r.id] !== r.stamp), gone = k => Object.keys((has || {})[k] || {}).map(Number).filter(id => !(k === 'intents' ? intents : entities).has(id));
  return { ...out, mark: now, ...app(), site: kit.site, intents: lack('intents'), entities: lack('entities'), gone: { intents: gone('intents'), entities: gone('entities') } };
}
// what a phone did, laid on the made-up project the way the site would write it
function write(x) {
  const last = did.find(y => y.at === x.at); if (last) return { ok: true, had: true }; if (/refuse me/.test(x.value || '')) return { ok: false, error: 'The trial does not take this' }; did.push(x); moves++;
  const yn = e => e === K.yes || e === K.no, stands = (task, step, state) => { const p = intents.get(task); p.links = p.links.filter(l => !(l[1] === K.listed && l[4] === step && yn(l[3]) === yn(state))); if (state) p.links.push([++next, K.listed, world.me, state, step, task, null, null, x.at]); };
  // (a yes or a no: what an intent asks by itself, or a step of a task. A no sets the step aside, and it is open again once that is taken back)
  if (x.type === K.listed && x.app === K.yesorno) { if (!pages.says(x.intent_in, x.replaces ? '' : x.entity_out === K.yes ? 'yes' : 'no', x.value)) return { ok: false, error: 'That is not there to be decided' }; }
  else if (x.type === K.listed && yn(x.entity_out)) { const p = intents.get(x.intent_out); p.links = p.links.filter(l => !(l[1] === K.listed && l[4] === x.intent_in)); if (!x.replaces) p.links.push([++next, K.listed, world.me, x.entity_out, x.intent_in, p.id, null, null, x.at]); if (!x.replaces && x.entity_out === K.no) p.links.push([++next, K.listed, world.me, K.cancelled, x.intent_in, p.id, null, null, x.at]); }
  else if (x.type === K.listed) stands(x.intent_out, x.intent_in, x.entity_out);
  else if (x.type === K.like || x.type === K.save) pages.pressed(x.intent_in || x.intent_out, x.type === K.like ? 'like' : 'save', !x.replaces);
  else if (x.type === K.opened || x.type === K.went) { /* (kept in what was done, and nothing else of the trial shows it) */ }
  else if (x.type === K.given) { const p = intents.get(x.intent_in); p.links = p.links.filter(l => !(l[1] === K.given && l[2] === world.me)); if (!x.replaces) p.links.push([++next, K.given, world.me, 0, p.id, 0, null, null]); world.may[p.id] = x.replaces ? 'take' : 'mine state due'; }
  else if (x.type === K.mention && x.entity_in === K.done) { if (!pages.settle(x.intent_in, !x.replaces)) return { ok: false, error: 'No such conversation' }; }
  else if (x.type === K.seen) { for (const t of world.talks) if (t.with.includes(x.entity_in)) delete t.unread; }
  else if (x.type === K.intent) {
    const id = ++next, only = x.links.filter(l => l.type === K.only).map(l => l.entity_in), reply = x.links.find(l => l.type === K.reply), step = x.links.find(l => l.type === K.next), shows = x.links.filter(l => l.type === K.mention).map(l => l.entity_in);
    if (reply && pages.answer(reply.intent_out, x.value, entities.get(world.me).name)) return { ok: true, hashtag: 'Trial' + id };      // an answer to a guest
    if (x.app === K.tasks && !only.length && !reply) {      // a new task
      intents.set(id, { id, version: id, creator: world.me, time: x.at, hashtag: 'Trial' + id, body: [x.value || '', ...shows.map(e => '@' + e)].join('\n'), links: [...x.links.map(l => l.type === K.given ? [++next, K.given, l.entity_in, 0, id, 0, null, null] : [++next, l.type, l.entity_in || 0, 0, id, 0, null, l.value || null]), [++next, K.mention, K.todo, 0, id, 0, null, null]] });
      world.may[id] = x.links.some(l => l.type === K.given && l.entity_in === world.me) ? 'mine state due' : 'state due'; return { ok: true, hashtag: 'Trial' + id };
    }
    if (!only.length && (!reply || x.app !== K.tasks)) return { ok: true, hashtag: 'Trial' + id };      // a form: the site makes a task of it
    if (pages.asked(only, x.value, x.links)) return { ok: true, hashtag: 'Trial' + id };      // what an agent is asked
    const said = step && reply ? [(intents.get(step.intent_out).body.split('\n')[0]), ...x.links.filter(l => l.type === K.next && l !== step).map(l => intents.get(l.intent_out).body.split('\n')[0] + (l.value ? ': ' + l.value : '')), step.value || ''].filter(Boolean).join('\n') : x.value || '';
    intents.set(id, { id, version: id, creator: world.me, time: x.at, hashtag: 'Trial' + id, body: [said, ...shows.map(e => '@' + e)].join('\n'), links: [...x.links.map((l, i) => [++next, l.type, l.entity_in || 0, 0, id, l.intent_out || 0, i, l.value || null])] });
    if (step && reply) stands(reply.intent_out, step.intent_out, K.finished);
    if (only.length) { const to = only.filter(e => e !== world.me), t = world.talks.find(t => String([...t.with].sort()) === String([...to].sort())); if (t) t.ids.push(id); else world.talks.push({ with: to, kind: to.includes(world.site.id) ? 'project' : 'people', ids: [id], top: id }); }
  }
  return { ok: true, hashtag: 'Trial' };
}
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'), parts = [], json = (code, o, more = {}) => { res.writeHead(code, { 'content-type': 'application/json', ...more }); res.end(JSON.stringify(o)); };
  req.on('data', d => parts.push(d)).on('end', () => {
    const raw = Buffer.concat(parts), body = /json/.test(req.headers['content-type'] || '') && raw.length ? JSON.parse(raw) : {}, p = url.pathname, me = /mench_session=trial/.test(req.headers.cookie || '');
    if (p === '/trial/anew') { anew(); return json(200, {}); } if (p === '/trial/down') { down = url.searchParams.get('is') === '1'; return json(200, { down }); } if (p === '/trial/did') return json(200, did); if (p === '/trial/slow') { slow = url.searchParams.get('is') === '1'; if (!slow) held.splice(0).forEach(go => go()); return json(200, { slow }); }      // (photos that are on their way wait until it is fast again)
   
    // (the photos a step asks for, as if they had been taken: of three rooms that were drawn)
    if (p === '/trial/photos') { const step = [...intents.values()].find(x => x.hashtag === 'BeforePhotos').id, shown = [6, 1, 7].map(n => { const id = ++next; entities.set(id, { id, version: id, handle: 'Photo' + id, name: 'Photo ' + id, cover: `/uploads/${n}.jpg`, bio: '', links: [[++next, K.include, K.image, id, 0, 0, null, null]] }); return { type: K.mention, entity_in: id }; }); return json(200, write({ at: new Date().toISOString(), app: K.tasks, type: K.intent, links: [{ type: K.reply, intent_out: Number(url.searchParams.get('task')) }, { type: K.next, intent_out: step }, ...shown] })); }
    if (p === '/trial/soon') { const task = intents.get(Number(url.searchParams.get('task'))), when = new Date(Date.now() + (world.numbers.before + Number(url.searchParams.get('in') || 1)) * 60000 + 59999), zone = [...entities.values()].find(u => u.zone)?.zone || 'UTC', of = (o, l) => new Intl.DateTimeFormat(l, { timeZone: zone, ...o }).format(when), at = of({}, 'sv-SE') + ' ' + of({ hour: '2-digit', minute: '2-digit', hour12: false }, 'sv-SE'); task.links = task.links.map(l => l[1] === K.mention && l[2] === K.start ? [++next, ...l.slice(1, 7), at] : l); moves++; return json(200, { at }); } if (p === '/trial/say') { const id = ++next, lena = world.talks[0].with[0]; intents.set(id, { id, version: id, creator: lena, time: new Date().toISOString(), hashtag: 'Said' + id, body: url.searchParams.get('text') || 'Hello', links: [[++next, K.only, world.me, 0, id, 0, 1, null], [++next, K.only, lena, 0, id, 0, 2, null]] }); world.talks[0].ids.push(id); world.talks[0].unread = true; moves++; return json(200, { id }); }
    if (p === '/trial/menu') { const all = [K.tasks, K.operations, K.messages, world.apps.reviews, world.apps.today, world.apps.reservations, world.apps.people, world.apps.ideas]; world.menu = all.slice(0, Number(url.searchParams.get('n') || 4)); world.pages = [...all.slice(3), K.inventory, K.payroll]; if (url.searchParams.get('own')) { const [own, its] = url.searchParams.get('own').split(':'); const A = world.apps; if (own === 'superhost') { world.menu = [K.tasks, K.messages, K.operations, A.reviews]; world.pages = [A.reviews, K.inventory, K.payroll]; kit.site.name = 'Superhost Management'; pages.busy(); } else if (own === 'mench') { world.menu = [A.slide, A.feed, A.search, K.messages]; world.pages = [A.slide, A.feed, A.search]; kit.site.name = 'Mench'; kit.site.open = [A.slide, A.feed, A.search].map(id => ({ id, name: entities.get(id).name, cover: entities.get(id).cover })); } else { world.menu = [K.messages, K.tasks, A.today, A.reservations]; world.pages = [A.today, A.reservations]; kit.site.name = its || 'Talk To Genie'; if (!its) pages.busy(); if (its) { kit.site.company = 'SeasideStays'; kit.site.logo = '/uploads/2.jpg'; kit.site.colors = { ...kit.site.colors, blue: ['#b5179e', '#f072d6'], yellow: ['#b5179e'] }; } } } moves++; return json(200, { menu: world.menu }); } if (p === '/trial/guest') { pages.writes(url.searchParams.get('text') || 'Hello'); moves++; return json(200, {}); } if (p === '/trial/moved') return json(200, pages.moved);
    if (down) return req.socket.destroy(); console.log(req.method, p, raw.length);
    if (p === '/api/phone/site') return json(200, { ok: true, site: kit.site, words: kit.words, said: hash(kit.words) }); if (p === '/api/pulse') return json(200, { v: moves });
    if (p === '/api/login/start') return json(200, /@|\d{7}/.test(body.contact || '') ? { ok: true, ticket: 'trial' } : { ok: false, error: 'Enter an email address or a mobile number' });
    const comes = { 'set-cookie': ['mench_session=trial; Path=/; HttpOnly; Max-Age=32572800; SameSite=Lax'] }; if (p === '/api/signup') return body.ticket === 'pass' && body.name ? (joined.push(body.name), json(200, { ok: true }, comes)) : json(200, { ok: false, error: 'Enter your name' }); if (p === '/trial/joined') return json(200, joined);
    if (p === '/api/login/verify') return body.code === '482100' ? (/^maya@/.test(body.contact) ? json(200, { ok: true }, comes) : json(200, { ok: true, fresh: true, ticket: 'pass', suggest: 'new here' })) : json(200, { ok: false, error: 'That code is not right, or it has expired. You can ask for a new one' });
    if (p === '/api/logout') return json(200, { ok: true }, { 'set-cookie': 'mench_session=; Path=/; Max-Age=0' });
    if (p.startsWith('/uploads/')) { const f = files.get(p) || (fs.existsSync(at('.' + p)) && fs.readFileSync(at('.' + p))); if (!f) return json(404, {}); const type = p.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg', r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');      // (an iPhone plays no film of a site that does not send a part of it)
      if (r && (r[1] || r[2])) { const from = r[1] ? Number(r[1]) : f.length - Number(r[2]), to = r[1] && r[2] ? Math.min(Number(r[2]), f.length - 1) : f.length - 1; res.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${f.length}`, 'content-length': to - from + 1 }); return res.end(f.subarray(from, to + 1)); }
      res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': f.length }); return res.end(f); }
    if (p === '/api/phone/page') return json(200, { ok: true, pages: pages.read(body, me) }); if (p === '/api/trial/lead') return json(200, pages.lead(body));
    if (!me) return json(401, { ok: false, error: 'Sign in first' });
    if (p === '/api/act' || p === '/api/report') return json(200, pages.social(p.slice(5), body));
    if (p === '/api/trial/count') return json(200, pages.count(body)); if (p === '/api/keep') return json(200, pages.agree(body)); if (p === '/api/trial/act') return json(200, pages.act(body));
    if (p === '/api/media') { const go = () => { const id = ++next, where = '/uploads/s' + id + '.jpg'; files.set(where, raw); entities.set(id, { id, version: id, handle: 'Photo' + id, name: 'Photo ' + id, cover: where, bio: '', links: [[++next, K.include, K.image, id, 0, 0, null, null]] }); json(200, { ok: true, id, handle: 'Photo' + id, url: where }); }; return slow ? held.push(go) : go(); }
    if (p === '/api/mydata/erase') { if (req.method === 'POST') { asked = body.back ? '' : days(0); return json(200, { ok: true }); } return json(200, { ok: true, own: true, needsYes: true, why: [], day: days(14), wait: 14, asked: null, waits: asked ? { day: asked } : null }); }
    if (p === '/api/phone/read') return json(200, read(body)); if (p === '/api/phone/write') return json(200, { ok: true, did: body.did.map(write) });
    json(404, { error: 'No such address' });
  });
}).listen(Number(process.argv[2] || 8787), '0.0.0.0', () => console.log('the stand-in listens'));
