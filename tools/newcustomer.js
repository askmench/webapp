// https://mench.com/@3904955 Mench Tests
// The proof that somebody new is served on a new Mench from the first minute. What Mench is, in full: https://mench.com/about
//
//   node tools/newcustomer.js <the address of a site> <a file its log is written to> <the address of a made-up Guesty> [the domain of one of its sites]
//
// On a new Mench (tools/begin.js) that nobody joined yet, its first person joins, and then a customer, who makes a project, connects Guesty (tools/guesty.js, in which everything is made up) and waits
// for what it holds. It says whether they were greeted as they came in. Then three things have to be true:
//   it is all there        as many homes, stays, people, conversations and reviews as that Guesty holds
//   every page answers     what the pages of the site ask, each address as their own code says it, comes back in time and is no failure
//   nobody else sees it    a second customer and somebody who is not signed in ask the same, and for what stands there by its number, and no answer holds a word of the first one's
// GitHub runs it after every push whose tests pass, on the file mench.com then gives out with the site @TalkToGenieAI (.github/workflows/proof.yml).
'use strict';
const fs = require('fs'), path = require('path'), { people } = require('./proof');
const ROOT = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms)), MOST = 20000;
const CLIENT = 'demoCustomer', MARK = new RegExp('\\.' + CLIENT.toLowerCase() + '@example\\.com|\\bDT\\dB \\d{3} (?:MAIN|KEEFER|ABBOTT|DOHENY)\\b|\\bCAX[0-9A-F]{7}\\b');

// Every address a page asks, as the code of the pages says it. Not those that sign somebody out, or in as somebody else
function addresses() {
  const at = [...fs.readdirSync(path.join(ROOT, 'apps')).filter(f => /\.page\b.*\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => 'apps/' + f), ...fs.readdirSync(path.join(ROOT, 'page')).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => 'page/' + f)];
  return [...new Set(at.flatMap(f => [...fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/['"`(]\/api\/([a-zA-Z]+(?:\/[a-zA-Z]+)*)/g)].map(m => m[1])))].filter(n => !/^(?:login|logout|signup|loginas)\b/.test(n)).sort();
}

async function proof(base, logged, guesty, host = '', { log = () => {}, wait = 15 * 60000 } = {}) {
  const wrong = [], own = people(base, logged, host), t0 = Date.now(), since = () => Math.round((Date.now() - t0) / 1000) + ' s', good = (r, what) => { if (!r || r.error || r.ok === false) throw new Error(what + ': ' + ((r && r.error) || JSON.stringify(r)).slice(0, 300)); return r; };
  const me = await (await people(base, logged).join('first@example.com', 'First Person', 'FirstPerson')).get('/api/me'); if (!me.entity || !me.entity.admin) throw new Error('whoever joins a new Mench first is its administrator, and was not');
  const one = await own.join('one@example.com', 'One Customer', 'OneCustomer'), hello = (await one.get('/api/me')).welcomed; if (host) log(hello ? 'They were greeted: ' + hello : 'Whoever joins ' + host + ' is greeted by nobody.');
  const space = good(await one.post('/api/spaces', { do: 'new', name: 'One Company' }), 'the customer could not make a project').handle;
  const state = async () => good(await one.get('/api/pms?app=Guesty'), 'the connections were not read'), app = (await state()).pmss[0]; if (!app || !app.connectable) throw new Error('Guesty cannot be connected on this Mench');
  const made = good(await one.post('/api/pms/connect', { pms: app.handle, values: { ClientID: CLIENT, ClientSecret: 'demo'.repeat(8) }, spaces: [space], permissions: Object.fromEntries(app.kinds.map(k => [k.handle, 'read'])) }), 'Guesty was not connected');
  log('A customer joined' + (host ? ' on ' + host : '') + ' and connected @' + made.connection + '.');

  for (const l of new Set(fs.readFileSync(logged, 'utf8').match(/#\S+ describes a connector that cannot work: [^\n]*/g) || [])) log('  ' + l);

  // it says how far it is from the first minute, and comes to an end
  let run = null, said = ''; for (;;) {
    const c = (await state()).connections.find(x => x.handle === made.connection), r = (c && c.run) || {}, now = (r.done || 0) + ' of ' + (r.of || 0); if (now !== said) log('  ' + since() + ': ' + (said = now) + ' kinds are in');
    if (r.state && r.state !== 'running') { run = { ...r, totals: c.totals || {} }; break; } if (Date.now() - t0 > wait) throw new Error('it was not all in after ' + since() + ': ' + now); await sleep(3000);
  }
  if (run.state !== 'done') throw new Error('what Guesty holds was not brought in: ' + (run.error || JSON.stringify(run)));
  const holds = (await (await fetch(guesty.replace(/\/+$/, '') + '/__told')).json()).find(a => a.client === CLIENT).holds, has = run.totals;
  for (const [what, got, least] of [['homes', has.properties, holds.listings], ['stays', has.reservations, holds.bookings], ['people', has.people, holds.guests], ['conversations and reviews', has.intents, holds.conversations + holds.reviews]]) if (!(got >= least)) wrong.push('of ' + least + ' ' + what + ' ' + (got || 0) + ' are there');
  log('All of it was in after ' + since() + ': ' + [has.properties + ' homes', has.reservations + ' stays', has.people + ' people', has.intents + ' intents'].join(', ') + '.');

  // what each of them is answered: the customer everything that is theirs, and the two others nothing of it
  const two = await own.join('two@example.com', 'Two Customer', 'TwoCustomer'); good(await two.post('/api/spaces', { do: 'new', name: 'Two Company' }), 'the second customer could not make a project');
  const ids = async (at, pick) => [...new Set((JSON.stringify(await one.get(at)).match(pick) || []).map(x => x.replace(/^.*?(\d+)$/, '$1')))].slice(0, 4), some = [...await ids('/api/listings', /"id":"?\d{6,}/g), ...await ids('/api/reservations', /"id":"?\d{6,}/g), ...await ids('/api/people', /"id":"?\d{6,}/g)];
  const all = [...addresses().flatMap(n => ['/api/' + n, '/api/' + n + '?space=' + space]), ...some.flatMap(id => ['/api/entity/' + id, '/api/source/' + id, '/api/context/' + id, '/@' + id + '.md'])], late = [], jobs = [[one, 'the customer'], [two, 'another customer'], [own.as(''), 'nobody']].flatMap(([who, name]) => all.map(at => ({ who, name, at }))); let seen = 0;
  const ask = async (job, again) => {
    const { who, name, at } = job; let r, text; try { r = await fetch(base + at, { headers: who.head, signal: AbortSignal.timeout(MOST) }); text = await r.text(); } catch (e) { if (again) wrong.push(at + ' gave ' + name + ' no answer in ' + MOST / 1000 + ' s'); else late.push(job); return; }
    if (r.status >= 500) wrong.push(at + ' failed for ' + name + ': ' + r.status + ' ' + text.slice(0, 160)); const hit = MARK.exec(text); if (!hit) return; if (who === one) seen++; else wrong.push(at + ' shows ' + name + ' "' + hit[0] + '", which is the customer\'s');
  };
  let next = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (next < jobs.length) await ask(jobs[next++]); })); for (const job of late) await ask(job, true);      // (one that was late while all the others were asked too is asked again by itself)
  if (seen < 10) wrong.push('the customer is shown what is theirs in ' + seen + ' answers only: nothing is proven by nobody else seeing it');
  log(jobs.length + ' answers were read: ' + seen + ' of them hold what is the customer\'s, and ' + (wrong.length ? wrong.length + ' are not as they should be' : 'every one is as it should be') + '.');
  return wrong;
}
module.exports = { proof, addresses };

if (require.main === module) (async () => {
  const [base, logged, guesty, host] = process.argv.slice(2); if (!base || !logged || !guesty) { console.error('node tools/newcustomer.js <address> <the file the log of the site is written to> <the address of a made-up Guesty> [domain]'); process.exit(1); }
  const wrong = await proof(base, logged, guesty, host, { log: l => console.log(l) }); for (const w of wrong.slice(0, 60)) console.log('NOT  ' + w); process.exit(wrong.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
