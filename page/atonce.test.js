// What is changed shows at once and is told behind it, and what is drawn again is drawn where it differs (page/atonce.js). Run: node page/atonce.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, 'atonce.js'), 'utf8');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const tick = async (n = 12) => { for (let i = 0; i < n; i++) await null; };

// a page with a server that answers when it is told to: what was asked, in order, each with how it is answered, and a clock that is moved by hand
function page(more = {}) {
  const p = { now: 1000, asked: [], said: [], timers: [], heard: {}, body: [] }, gone = id => { const i = p.body.findIndex(x => x.id === id); if (i >= 0) p.body.splice(i, 1); };
  const names = { saw: { get says() { return 'pressed ' + p.asked.length; } }, post: (to, body, how) => new Promise((done, no) => p.asked.push({ to, body, how, ok: r => { done({ ok: true, ...r }); return tick(); }, no: error => { done({ ok: false, error }); return tick(); }, lost: () => { no(new Error('no network')); return tick(); } })), toast: t => p.said.push(t), Tx: (h, t) => t,
    $: id => p.body.find(x => x.id === id) || null, document: { createElement: () => ({ setAttribute() {}, remove() { gone(this.id); } }), body: { appendChild: x => p.body.push(x) }, querySelector: () => null }, addEventListener: (k, f) => { p.heard[k] = f; }, Date: { now: () => p.now }, setTimeout: (f, ms) => { p.timers.push({ f, ms }); return p.timers.length; }, clearTimeout: i => { if (p.timers[i - 1]) p.timers[i - 1].f = null; }, console, ...more };
  return Object.assign(p, { document: names.document }, new Function(...Object.keys(names), 'let stale = false, pressed = false;' + src + 'return { atOnce, laid, untold, changedSince, shownOver, readBehind, undone, flipTell, chooseTell, goneTell, standsAs, drawPage, stale: () => stale };')(...Object.values(names)));
}
const at = p => p.asked.map(a => JSON.stringify(a.body)).join(' ');
// what was asked last is lost, and so is each time it is told again by itself
const lostFor = async p => { for (const ms of [0, 1000, 3000, 7000]) { if (ms) { const t = p.timers.filter(x => x.f && x.ms === ms).pop(), { f } = t; t.f = null; f(); await tick(); } await p.asked[p.asked.length - 1].lost(); } };
/** One change of a thing: the page draws `view` from what the server said (base), with what was changed since */
function thing(p, base) { const t = { base, began: 0, view: null, drawn: 0, show() { t.view = p.laid('thing', { ...t.base }, t.began); t.drawn++; }, set: (on, part, value, more) => p.atOnce({ on, part, show: t.show, lay: r => { r[part] = value; }, to: '/api/edit', body: { [part]: value }, ...more }) }; t.show(); return t; }

(async () => {
  await test('it shows before anything was told, and stays as the server writes it', async () => {
    const p = page(), t = thing(p, { due: '1' }); let wrote; t.set('a', 'due', '2').then(x => { wrote = x; }); assert.strictEqual(t.view.due, '2'); assert.strictEqual(at(p), '{"due":"2"}'); assert.ok(p.asked[0].how.keepalive && p.untold());
    p.now = 1300; await p.asked[0].ok(); assert.ok(wrote === true && !p.untold() && p.stale()); t.show(); assert.strictEqual(t.view.due, '2', 'a reading from before it was written is not taken for news'); t.base = { due: '9' }; t.began = 1400; t.show(); assert.strictEqual(t.view.due, '9', 'one that began after it says what is so');
  });
  await test('changes of one thing are told one after another, and those of several side by side, four at a time', async () => {
    const p = page(), t = thing(p, {}); t.set('a', 'due', '1'); t.set('a', 'who', 'Ana'); t.set('b', 'due', '2'); t.set(['c', 'a'], 'state', 'Done'); assert.strictEqual(at(p), '{"due":"1"} {"due":"2"}'); await p.asked[0].ok(); assert.strictEqual(at(p), '{"due":"1"} {"due":"2"} {"who":"Ana"}'); assert.deepStrictEqual(p.asked.map(a => a.how.saw), ['pressed 0', 'pressed 1', 'pressed 1'], 'with what the page showed as it was pressed, and not as it is told'); await p.asked[2].ok(); assert.ok(at(p).endsWith('{"state":"Done"}'), 'what touches two things waits for both');
    for (const on of 'defgh') t.set(on, 'due', on); assert.strictEqual(p.asked.length, 6); await p.asked[1].ok(); assert.strictEqual(p.asked.length, 7);
  });
  await test('of several changes of the same part, only the last is told, once the first has been answered', async () => {
    const p = page(), t = thing(p, {}), ends = []; for (const d of '1234') t.set('a', 'due', d).then(() => ends.push(d)); assert.strictEqual(t.view.due, '4'); assert.strictEqual(at(p), '{"due":"1"}'); await p.asked[0].ok(); assert.strictEqual(at(p), '{"due":"1"} {"due":"4"}'); assert.deepStrictEqual(ends, ['1']); await p.asked[1].ok(); assert.deepStrictEqual(ends, ['1', '2', '3', '4']);
  });
  await test('what the server refuses is taken back with its reason, and what was changed since stays', async () => {
    const p = page(), t = thing(p, { due: '1', who: '' }); let wrote; t.set('a', 'due', '2').then(x => { wrote = x; }); t.set('a', 'who', 'Ana'); await p.asked[0].no('Only its writer'); assert.deepStrictEqual([t.view, p.said, wrote], [{ due: '1', who: 'Ana' }, ['Only its writer'], false]); await p.asked[1].ok(); assert.strictEqual(t.view.who, 'Ana');
    const own = []; t.set('a', 'due', '3', { no: r => own.push(r.error) }); await p.asked[2].no('Not today'); assert.deepStrictEqual([own, p.said.length], [['Not today'], 1], 'one that says it itself is not said twice');
  });
  await test('where the server was not reached it is told again by itself, and only then taken back; what leaves for another service is told once', async () => {
    const p = page(), t = thing(p, { due: '1' }); t.set('a', 'due', '2'); await p.asked[0].lost(); assert.strictEqual(t.view.due, '2'); const wait = p.timers.filter(x => x.f && x.ms === 1000).pop(); wait.f(); await tick(); assert.strictEqual(p.asked.length, 2); await p.asked[1].ok(); assert.deepStrictEqual([t.view.due, p.said], ['2', []]);
    t.set('a', 'due', '3'); await lostFor(p); assert.deepStrictEqual([t.view.due, p.asked.length, new Set(p.asked.slice(2).map(a => JSON.stringify(a.body))).size, p.said], ['2', 6, 1, ['That did not reach the server. Try again']], 'the very same thing each time: it goes by one name (post), and is done once');
    t.set('b', 'due', '3', { again: false }); await p.asked[6].lost(); assert.deepStrictEqual([p.asked.length, p.said.length], [7, 2], 'an answer to a guest is not sent twice');
  });
  await test('what is told is made as it leaves, with what was written before it', async () => {
    const p = page(), t = thing(p, { who: [] }), put = who => p.atOnce({ on: 'a', part: 'who/' + who, show: t.show, lay: r => { r.who = [...r.who, who]; }, to: '/api/edit', body: c => ({ who: p.laid('thing', { ...t.base }, t.began, c).who }) });
    put('Ana'); put('Bo'); put('Cy'); assert.deepStrictEqual(t.view.who, ['Ana', 'Bo', 'Cy']); assert.strictEqual(at(p), '{"who":["Ana"]}'); await p.asked[0].no('Not her'); assert.strictEqual(at(p), '{"who":["Ana"]} {"who":["Bo"]}', 'without the one that was refused'); await p.asked[1].ok(); assert.ok(at(p).endsWith('{"who":["Bo","Cy"]}'));
  });
  await test('as the page is left all that waits is told, what joins in one request, with the one on its way', async () => {
    const p = page(), t = thing(p, {}); t.set('a', 'due', '1', { joins: true }); t.set('a', 'who', 'Ana', { joins: true }); t.set('a', 'where', 'Loft', { joins: true }); t.set('a', 'state', 'Done', { to: '/api/state' }); assert.strictEqual(p.asked.length, 1); p.heard.pagehide();
    assert.deepStrictEqual(p.asked.slice(1).map(a => [a.to, a.body, a.how.keepalive]), [['/api/edit', { due: '1', who: 'Ana', where: 'Loft' }, true], ['/api/state', { state: 'Done' }, true]]); p.heard.pagehide(); assert.strictEqual(p.asked.length, 3, 'and once');
  });
  await test('one that waits for more than four seconds is said to be on its way; once nothing is any more, that it is saved stands there for a moment', async () => {
    const p = page(), t = thing(p, {}); t.set('a', 'due', '1'); assert.strictEqual(p.body.length, 0); const late = p.timers.filter(x => x.f).pop(); assert.strictEqual(late.ms, 4000); p.now += 4000; late.f(); assert.strictEqual(p.body[0].textContent, 'Saving…'); await p.asked[0].ok(); assert.deepStrictEqual(p.body.map(x => x.textContent), ['Saved']);
    const next = () => p.timers.filter(x => x.f).pop(); assert.strictEqual(next().ms, 1800); p.now += 1800; next().f(); assert.strictEqual(p.body.length, 0); t.set('a', 'due', '2'); t.set('b', 'due', '2'); await p.asked[1].ok(); assert.strictEqual(p.body.length, 0, 'the other is still on its way'); await p.asked[2].no('Not that one'); assert.strictEqual(p.body.length, 0, 'and not where one was refused');
    t.set('a', 'due', '3', { quiet: true }); await p.asked[3].ok(); assert.strictEqual(p.body.length, 0, 'one that says itself how it stands');
  });
  await test('a page that reads anew waits while something it may not know of is on its way', async () => {
    const p = page(), t = thing(p, {}); t.set('a', 'due', '1'); assert.ok(p.changedSince(5000)); p.now = 2000; await p.asked[0].ok(); assert.deepStrictEqual([p.changedSince(1500), p.changedSince(2001)], [true, false]);
  });

  await test('what has to be there first is waited for, and where it does not come, that is the reason it is taken back', async () => {
    const p = page(), t = thing(p, { photo: '' }); let there; t.set('a', 'photo', 'x', { first: new Promise(go => { there = go; }) }); await tick(); assert.deepStrictEqual([t.view.photo, p.asked.length], ['x', 0]); there(''); await tick(); assert.strictEqual(at(p), '{"photo":"x"}'); await p.asked[0].ok();
    t.set('a', 'photo', 'y', { first: Promise.resolve('The photo is too large') }); await tick(); assert.deepStrictEqual([t.view.photo, p.asked.length, p.said], ['x', 1, ['The photo is too large']]);
  });

  await test('a page that is arrived at stands with what it read before, and is read again behind that; a page that lays nothing over it is read anew once something was written', async () => {
    const wroteLast = { at: 0 }, views = { goals: { lays: true }, calendar: {} }, asked = []; let behind = 0; const p = page({ wroteLast, views, drawnPage: 'messages/', heard: null, syncNow: () => { behind++; }, readText: async path => { asked.push(path); return JSON.stringify({ of: path, nth: asked.length }); } });
    const open = async name => { const was = asked.length, { r, at } = await p.readBehind(name, '/api/' + name); return [r.nth, at, asked.length - was]; }; assert.deepStrictEqual(await open('goals'), [1, 1000, 1]); p.now = 5000; assert.deepStrictEqual(await open('goals'), [1, 1000, 0], 'when it was asked for goes with it'); for (const t of p.timers) if (t.f) t.f(); assert.strictEqual(behind, 1);
    await open('calendar'); wroteLast.at = 6000; p.now = 7000; assert.deepStrictEqual([await open('calendar'), await open('goals')], [[3, 7000, 1], [1, 1000, 0]]); p.now = 36e5 + 1000; assert.strictEqual((await open('goals'))[2], 1, 'an hour later it is read anew');
    const at = { now: 'calendar/' }, q = page({ wroteLast: { at: 0 }, views, get drawnPage() { return 'calendar/'; }, heard: null, syncNow: () => {}, readText: async path => JSON.stringify({ nth: ++at.n }) }); at.n = 0; const month = async m => (await q.readBehind('calendar', '/api/calendar?m=' + m)).r.nth;
    assert.deepStrictEqual([await month(1), await month(2), await month(1), await month(1)], [1, 2, 1, 3], 'another month is there with the press where it was read before, and the same one is read anew');
  });

  /* ---------- on a page that is drawn as a whole: as much of one as the three ways ask for ---------- */
  class El {
    constructor(name, attrs = {}, kids = []) { const all = { ...attrs }; Object.assign(this, { nodeName: name.toUpperCase(), all, kids, hidden: false, parentElement: null, disabled: false, id: attrs.id || '', type: attrs.type || '' }); for (const k of kids) k.parentElement = this; if ('value' in attrs) Object.assign(this, { value: attrs.value, defaultValue: attrs.value }); if (/^(checkbox|radio)$/.test(this.type)) Object.assign(this, { checked: 'checked' in attrs, defaultChecked: 'checked' in attrs });
      this.dataset = new Proxy({}, { get: (t, k) => all['data-' + k], set: (t, k, v) => { all['data-' + k] = String(v); return true; } }); this.options = name === 'select' ? attrs.list.map(value => ({ value, defaultSelected: value === attrs.value })) : undefined;
      const cls = () => (all.class || '').split(' ').filter(Boolean); this.classList = { [Symbol.iterator]: () => cls()[Symbol.iterator](), toggle: (c, on) => { all.class = [...cls().filter(x => x !== c), ...(on ? [c] : [])].join(' '); } }; }
    get attributes() { return Object.entries(this.all).filter(([k]) => k !== 'list').map(([name, value]) => ({ name, value })); } getAttribute(k) { return k in this.all ? this.all[k] : null; } setAttribute(k, v) { this.all[k] = v; } hasAttribute(k) { return k in this.all; } appendChild() {} get under() { return [this, ...this.kids.flatMap(k => k.under)]; }
    fits(one) { const m = /^(\w+)(#[\w-]+)?((?:\[[^\]]+\])*)((?:\.[\w-]+)*)$/.exec(one); return this.nodeName.toLowerCase() === m[1] && (!m[2] || '#' + this.id === m[2]) && [...m[3].matchAll(/\[([\w-]+)=([^\]]+)\]/g)].every(([, k, v]) => this.all[k] === (v === "''" ? '' : v)) && [...m[4].matchAll(/\.([\w-]+)/g)].every(([, c]) => [...this.classList].includes(c)); }
  }
  // a page of these, its server, and what is read again: `draw` puts others in its place, as a page that is drawn again does
  function drawn(...kids) {
    const p = page({ CSS: { escape: v => String(v) }, CURRENT: new Set(), route: () => ['app'], render() {}, syncNow: () => { p.read = (p.read || 0) + 1; } }); let body = null;
    const find = way => { const parts = way.split(' '); return body.under.filter(x => { if (!x.fits(parts[parts.length - 1])) return false; let up = x.parentElement; for (let i = parts.length - 2; i >= 0; i--) { while (up && !up.fits(parts[i])) up = up.parentElement; if (!up) return false; up = up.parentElement; } return true; }); };
    p.draw = (...now) => { body = new El('body', {}, now); Object.assign(p.document, { body, querySelectorAll: find, activeElement: null }); }; p.draw(...kids); p.soon = () => { for (const t of p.timers.filter(t => t.f && t.ms === 300)) { const { f } = t; t.f = null; f(); } }; return p;
  }
  const sw = (k, on) => new El('button', { role: 'switch', 'aria-checked': String(on), 'data-sw': k }), on = x => [x.getAttribute('aria-checked') || x.getAttribute('aria-pressed'), [...x.classList].includes('on')].join(' '), says = { to: '/api/set' };
  await test('a switch is what it was pressed to at once, whatever is pressed next is told after it, and what is refused is what it was', async () => {
    const a = sw('a', false), b = sw('b', true), p = drawn(a, b), tell = x => p.flipTell(x, { ...says, body: { k: x.dataset.sw, on: !p.standsAs(x) }, says: 'Saved' }); tell(a); assert.deepStrictEqual([on(a), on(b), p.said], ['true true', 'true false', ['Saved']]);
    tell(a); tell(a); tell(a); assert.deepStrictEqual([on(a), at(p)], ['false false', '{"k":"a","on":true}'], 'pressed back and forth, the last is told once the first was answered'); await p.asked[0].ok(); assert.strictEqual(at(p), '{"k":"a","on":true} {"k":"a","on":false}'); await p.asked[1].no('Not you'); assert.strictEqual(on(a), 'true true'); assert.strictEqual(p.said.pop(), 'Not you');
    tell(b); await p.asked[2].ok(); assert.strictEqual(on(b), 'false false'); p.soon(); assert.strictEqual(p.read, 1, 'and the page is read again once all of it is written');
  });
  await test('what goes to one address is told there in the order it was pressed, whichever it is of; what goes elsewhere is not kept waiting', async () => {
    const offer = sw('offer', false), price = new El('input', { type: 'text', 'data-price': 'offer', value: '40' }), other = sw('other', false), p = drawn(offer, price, other), tell = (x, body, to = '/api/set') => p.flipTell(x, { to, body });
    tell(offer, { on: true }); price.value = '55'; tell(price, { on: true, price: 55 }); tell(other, { on: 1 }, '/api/else'); assert.deepStrictEqual([at(p), on(offer), price.value], ['{"on":true} {"on":1}', 'true true', '55']); await p.asked[0].ok(); assert.strictEqual(at(p), '{"on":true} {"on":1} {"on":true,"price":55}');
    await p.asked[2].no('Say what it costs'); assert.deepStrictEqual([price.value, on(offer)], ['40', 'true true'], 'each is taken back by itself');
  });
  await test('a choice, a box and a field keep what they were set to, and are again what was last written where the server says no', async () => {
    const pick = new El('select', { 'data-who': 'a', list: ['off', 'guest', 'all'], value: 'off' }), box = new El('input', { type: 'checkbox', 'data-box': 'a' }), rate = new El('input', { type: 'text', 'data-was': '20', value: '20' }), p = drawn(pick, box, rate), set = (x, v) => { if (x === box) x.checked = v; else x.value = v; p.flipTell(x, { ...says, stays: true, body: { v } }); };
    set(pick, 'guest'); set(pick, 'all'); await p.asked[0].ok(); await p.asked[1].no('Not that'); assert.strictEqual(pick.value, 'guest', 'what was written before it'); { const q = drawn(new El('select', { 'data-who': 'b', list: ['off', 'guest', 'all'], value: 'off' })), [x] = q.document.querySelectorAll('select'); for (const v of ['guest', 'off', 'all']) { x.value = v; q.flipTell(x, { ...says, stays: true, body: { v } }); } await q.asked[0].no('No'); assert.strictEqual(x.value, 'all'); await q.asked[1].no('No'); assert.deepStrictEqual([x.value, at(q)], ['off', '{"v":"guest"} {"v":"all"}'], 'neither was written'); } assert.deepStrictEqual(pick.options.filter(o => o.defaultSelected).map(o => o.value), ['guest']);
    set(box, true); await p.asked[2].no('No'); assert.strictEqual(box.checked, false); set(rate, '25'); await p.asked[3].ok(); assert.strictEqual(rate.dataset.was, '25'); set(rate, 'x'); await p.asked[4].no('That is no number'); assert.strictEqual(rate.value, '25'); p.soon(); assert.strictEqual(p.read, undefined, 'nothing else follows from it');
  });
  await test('it is known by where it stands: drawn again from an older reading, the page shows it as it was set', async () => {
    const list = () => ['a', 'b'].map(k => new El('li', { 'data-row': k }, [new El('button', { role: 'switch', 'aria-checked': 'false' })])), p = drawn(...list()), of = k => p.document.querySelectorAll('li[data-row=' + k + '] button')[0]; p.flipTell(of('b'), { ...says, body: {} }); p.now = 1100; p.draw(...list()); assert.strictEqual(on(of('b')), 'false false'); p.shownOver(1000); assert.deepStrictEqual([on(of('a')), on(of('b'))], ['false false', 'true true']);
    p.now = 1200; await p.asked[0].ok(); p.draw(...list()); p.shownOver(1150); assert.strictEqual(on(of('b')), 'true true', 'a reading from before it was written'); p.draw(...list()); p.shownOver(1300); assert.strictEqual(on(of('b')), 'false false', 'one from after it says what is so');
  });
  await test('of several, the one that is pressed is on and the others are off; pressed once more none is, where that is how it is', async () => {
    const all = ['a', 'b', 'c'].map(k => new El('button', { 'aria-pressed': String(k === 'a'), class: k === 'a' ? 'star on' : 'star', 'data-best': k })), p = drawn(...all), which = () => all.filter(x => on(x) === 'true true').map(x => x.dataset.best).join(), press = (k, back) => p.chooseTell(all.find(x => x.dataset.best === k), all, { ...says, back, body: { best: k } });
    press('b'); assert.strictEqual(which(), 'b'); press('c'); await p.asked[0].ok(); await p.asked[1].no('It is gone'); assert.strictEqual(which(), 'b'); press('b'); assert.strictEqual(p.asked.length, 2, 'it is that one already'); press('b', true); assert.strictEqual(which(), ''); await lostFor(p); assert.deepStrictEqual([which(), p.asked.length], ['b', 6]);
  });
  await test('of several that are ticked, what is on is known by what the browser made of it; refused, the one that was written is on again', async () => {
    const all = ['read', 'answer', 'change'].map(k => new El('input', { type: 'radio', 'data-level': k, ...(k === 'change' ? { checked: '' } : {}) })), p = drawn(...all), on = () => all.filter(x => x.checked).map(x => x.dataset.level).join(), pick = k => { for (const x of all) x.checked = x.dataset.level === k; p.chooseTell(all.find(x => x.checked), all, { ...says, body: { k } }); };
    pick('read'); await p.asked[0].no('Not you'); assert.strictEqual(on(), 'change'); pick('answer'); await p.asked[1].ok(); pick('read'); pick('change'); assert.strictEqual(at(p), '{"k":"read"} {"k":"answer"} {"k":"read"}'); await p.asked[2].no('No'); await p.asked[3].no('No'); assert.strictEqual(on(), 'answer');
  });
  await test('what somebody folded open or shut stays so as the page is drawn again, and what they did not touch is as the page says', () => {
    const fold = (k, open) => Object.assign(new El('details', { 'data-part': k }), { open }), main = new El('main'), find = way => main.kids.filter(x => x.fits(way.split(' ').pop())), p = page({ CSS: { escape: v => String(v) }, $: () => main }); Object.assign(p.document, { querySelectorAll: find, querySelector: way => find(way)[0] || null }); main.querySelectorAll = find; Object.defineProperty(main, 'innerHTML', { set(kids) { main.kids = kids; for (const x of kids) x.parentElement = main; } });
    const says = () => [fold('a', false), fold('b', false), fold('c', true)], opens = () => main.kids.map(x => (x.open ? x.dataset.part : '-')).join(''), press = k => { const d = main.kids.find(x => x.dataset.part === k); d.open = !d.open; p.heard.click({ target: { closest: () => ({ parentElement: d }) } }); };
    p.drawPage(says()); press('a'); press('c'); assert.strictEqual(opens(), 'a--'); p.drawPage(says()); p.drawPage(says()); assert.strictEqual(opens(), 'a--', 'however often it is drawn'); press('a'); p.drawPage(says()); assert.strictEqual(opens(), '---'); main.kids = []; p.drawPage(says()); assert.strictEqual(opens(), '--c', 'another page was there meanwhile');
  });
  await test('a row that goes is out of sight at once, and there again where it was refused. Where no answer came the page is read again', async () => {
    const row = k => new El('li', { 'data-key': k }), a = row('a'), b = row('b'), p = drawn(a, b), ends = []; const beside = []; p.goneTell(a, { ...says, body: { drop: 'a' }, beside: is => beside.push(is) }).then(x => ends.push(x)); p.goneTell(b, { ...says, body: { drop: 'b' } }).then(x => ends.push(x)); assert.ok(a.hidden && b.hidden); await p.asked[0].no('Somebody was quicker'); assert.deepStrictEqual([a.hidden, b.hidden, p.said.pop(), beside], [false, true, 'Somebody was quicker', [true, false]], 'and what shows with it goes the same way'); p.soon(); assert.strictEqual(p.read, undefined);
    await lostFor(p); assert.deepStrictEqual([b.hidden, p.asked.length, ends], [false, 5, [false, false]]); p.soon(); assert.strictEqual(p.read, 1, 'it may have arrived all the same');
  });

  /* ---------- drawn where it differs: as much of a page as drawIn asks for ---------- */
  class Node$ {
    constructor(type, name, data = '') { Object.assign(this, { nodeType: type, nodeName: name, data, attrs: new Map(), childNodes: [], parentNode: null }); }
    get attributes() { return [...this.attrs].map(([name, value]) => ({ name, value })); } getAttribute(n) { return this.attrs.has(n) ? this.attrs.get(n) : null; } hasAttribute(n) { return this.attrs.has(n); } touched() { if (Node$.watch && Node$.watch.contains(this)) Node$.wrote++; } setAttribute(n, v) { this.attrs.set(n, String(v)); this.touched(); } removeAttribute(n) { this.attrs.delete(n); this.touched(); }
    get children() { return this.childNodes.filter(x => x.nodeType === 1); } get firstChild() { return this.childNodes[0] || null; } get firstElementChild() { return this.children[0] || null; } get nextSibling() { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] || null : null; }
    remove() { const p = this.parentNode; if (p) { p.childNodes.splice(p.childNodes.indexOf(this), 1); this.parentNode = null; p.touched(); } }
    insertBefore(x, at) { for (const n of x.nodeType === 11 ? [...x.childNodes] : [x]) { n.remove(); this.childNodes.splice(at ? this.childNodes.indexOf(at) : this.childNodes.length, 0, n); n.parentNode = this; this.touched(); } } replaceWith(x) { const p = this.parentNode; p.insertBefore(x, this); this.remove(); }
    contains(x) { for (; x; x = x.parentNode) if (x === this) return true; return false; } get all() { return this.children.flatMap(x => [x, ...x.all]); } querySelectorAll(sel) { return this.all.filter(x => sel.split(', ').some(s => { const m = /^\[([\w-]+)\]$/.exec(s); return m ? x.hasAttribute(m[1]) : x.nodeName === s.toUpperCase(); })); }
    isEqualNode(x) { return this.html() === x.html(); } html() { return this.nodeType === 3 ? this.data : (this.nodeType === 1 ? '<' + this.nodeName + [...this.attrs].sort().map(([n, v]) => ' ' + n + '="' + v + '"').join('') + '>' : '') + this.childNodes.map(x => x.html()).join('') + (this.nodeType === 1 ? '</>' : ''); }
    get classList() { const has = () => (this.getAttribute('class') || '').split(' '); return { contains: c => has().includes(c), add: c => this.setAttribute('class', [...has(), c].join(' ').trim()) }; } get type() { return this.getAttribute('type') || ''; } get dataset() { return { letter: this.getAttribute('data-letter') }; } focus() { document$.activeElement = this; }
    get defaultValue() { return this.nodeName === 'TEXTAREA' ? this.childNodes.map(x => x.data).join('') : this.getAttribute('value') || ''; } get defaultChecked() { return this.hasAttribute('checked'); } get text() { return this.nodeType === 3 ? this.data : this.childNodes.map(x => x.text).join(''); }
  }
  const document$ = { activeElement: null, createElement: () => { const t = { content: new Node$(11, '#document-fragment') }; Object.defineProperty(t, 'innerHTML', { set: html => { t.content = parse(html); } }); return t; } };
  function parse(html) { const root = new Node$(11, '#document-fragment'); let on = root;
    for (const m of html.matchAll(/<\/([a-z0-9]+)>|<([a-z0-9]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>|([^<]+)/gi)) { if (m[1]) on = on.parentNode; else if (m[4]) { on.insertBefore(new Node$(3, '#text', m[4]), null); } else { const el = new Node$(1, m[2].toUpperCase()); for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) el.attrs.set(a[1], a[2] || ''); if (el.nodeName === 'INPUT') Object.assign(el, { value: el.defaultValue, checked: el.defaultChecked }); on.insertBefore(el, null); if (!/^(INPUT|IMG)$/.test(el.nodeName)) on = el; } }
    for (const t of root.querySelectorAll('textarea')) t.value = t.defaultValue; return root; }
  const { drawIn } = new Function('document', 'post', 'toast', 'Tx', '$', 'addEventListener', 'let stale;' + src + 'return { drawIn };')(document$, null, null, null, null, () => {});
  const draw = html => { const box = new Node$(1, 'DIV'); box.insertBefore(parse(html), null); return box; }, by = (box, key) => box.querySelectorAll('[data-key]').find(x => x.getAttribute('data-key') === key), row = (k, says, more = '') => '<li data-key="' + k + '"' + more + '><b>' + says + '</b></li>', same = (box, html) => assert.strictEqual(box.html(), draw(html).html());

  await test('what reads as before stays the element it is, wherever it stands now, and the page reads as it was asked to', () => {
    const was = '<ul data-key="now">' + row('a', 'A') + row('b', 'B') + row('c', 'C') + '</ul><ul data-key="later">' + row('d', 'D') + '</ul>', box = draw(was), [a, b, c, d] = ['a', 'b', 'c', 'd'].map(k => by(box, k)), now = '<ul data-key="now">' + row('b', 'B') + row('e', 'E') + row('d', 'D') + row('a', 'A, done') + '</ul><ul data-key="later">' + row('c', 'C') + '</ul>';
    drawIn(box, now); same(box, now); assert.ok(by(box, 'a') === a && by(box, 'b') === b && by(box, 'c') === c && by(box, 'd') === d, 'one that moved to another list too'); assert.strictEqual(a.text, 'A, done');
    Object.assign(Node$, { watch: box, wrote: 0 }); drawIn(box, now); assert.strictEqual(Node$.wrote, 0, 'and drawn again with nothing else to say, nothing is touched'); drawIn(box, now.replace('<b>E</b>', '<b>F</b>')); assert.strictEqual(Node$.wrote, 0, 'one word that is another: the text alone is written'); assert.strictEqual(by(box, 'e').text, 'F');
  });
  await test('with every order the rows can come in, the page reads right and keeps each row', () => {
    const all = ['a', 'b', 'c', 'd', 'e'], orders = []; (function walk(left, got) { orders.push(got); for (const x of left) walk(left.filter(y => y !== x), [...got, x]); })(all, []); const box = draw('<ul>' + all.map(k => row(k, k)).join('') + '</ul>'), kept = new Map();
    for (const o of orders) { const html = '<ul>' + o.map(k => row(k, k)).join('') + '</ul>'; for (const k of o) if (by(box, k)) kept.set(k, by(box, k)); else kept.delete(k); drawIn(box, html); same(box, html); for (const k of o) assert.ok(!kept.has(k) || by(box, k) === kept.get(k)); }
  });
  await test('without keys, a part is taken for the one of its kind: what comes between comes, what is gone goes', () => {
    const cell = (c, says) => '<span class="' + c + ' x"><i>' + says + '</i></span>', box = draw(cell('status', '1') + cell('due', '2') + cell('where', '3')), [s, d, w] = box.children, more = cell('status', '1') + cell('start', '0') + cell('due', '9') + cell('time', '5') + cell('where', '3');
    drawIn(box, more); same(box, more); assert.ok(box.children[0] === s && box.children[2] === d && box.children[4] === w); drawIn(box, cell('where', '3') + 'end'); same(box, cell('where', '3') + 'end'); assert.ok(box.children[0] === w);
    const head = '<p class="hint">x</p>' + cell('status', '1') + '<h2>t</h2>'; drawIn(box, head); same(box, head);
  });
  await test('the focus, what is being typed and what somebody changed in a field stay; a box that is ticked is as the page says', () => {
    const html = (name, on) => '<form><input class="name" value="' + name + '"><input type="checkbox" class="t"' + (on ? ' checked' : '') + '><textarea></textarea></form>' + row('a', 'A'), box = draw(html('Loft', false)), [name, tick, words] = box.children[0].children; name.value = 'Loft 2'; words.value = 'half a'; words.focus(); tick.checked = true;
    drawIn(box, html('Loft', false)); assert.deepStrictEqual([name.value, words.value, tick.checked], ['Loft 2', 'half a', false]); drawIn(box, html('House', true)); assert.deepStrictEqual([name.value, words.value, tick.checked, document$.activeElement === words], ['House', 'half a', true, true], 'the page says another name now');
  });
  await test('what another part draws is left alone, and so is what hangs there; a photo that is taller than wide stays that', () => {
    const html = n => '<div class="own" data-own></div><figure class="media one"><img src="/a.jpg"></figure><b>' + n + '</b>', box = draw(html(1)), pop = new Node$(1, 'DIV'); pop.setAttribute('data-float', ''); box.insertBefore(pop, box.children[1]); box.children[0].insertBefore(parse('<i>theirs</i>'), null); box.children[2].classList.add('tall');
    drawIn(box, html(2)); assert.ok(box.children[0].text === 'theirs' && box.contains(pop)); assert.strictEqual(box.children[2].getAttribute('class'), 'media one tall'); assert.strictEqual(box.children[3].text, '2');
  });
  await test('a row that says its mark alone is not looked into, and is brought whole where the page does not have it', () => {
    const full = { a: row('a', 'A', ' data-v="1"'), b: row('b', 'B', ' data-v="2"'), c: row('c', 'C', ' data-v="3"') }, brief = (k, v) => '<li data-key="' + k + '" data-v="' + v + '"></li>', box = draw('<ul>' + full.a + full.b + '</ul>'), asked = [], made = k => { asked.push(k); return full[k]; }, a = by(box, 'a'); a.setAttribute('hidden', '');
    full.b = row('b', 'B, done', ' data-v="7"'); drawIn(box, '<ul>' + brief('a', 1) + brief('b', 7) + '</ul><ul data-key="new">' + brief('c', 3) + '</ul>', false, made); assert.deepStrictEqual(asked.sort(), ['b', 'c']); assert.ok(by(box, 'a') === a && a.hasAttribute('hidden')); assert.deepStrictEqual(['a', 'b', 'c'].map(k => by(box, k).text), ['A', 'B, done', 'C']);
  });
  console.log(process.exitCode ? 'at once: some tests failed' : 'at once: ' + passed + ' tests passed');
})();
