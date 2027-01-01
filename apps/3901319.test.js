// The first steps of a host (3901319.js): each is ticked by what Mench holds, whoever did it. Mench is stood in for. Run: node apps/3901319.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), spaces = require('../spaces'), born = require('../born'), { MENUS = {} } = require('./7748583');

(async () => {
  const ids = born.idsOf, tag = born.tagOf; born.idsOf = async () => ({ pmsconnectors: 90, genieactivated: 91 }); born.tagOf = async () => 'Contact'; const was = spaces.of;
  try {
    const w = { runs: [], conns: [], lists: new Set(), by: null, asked: [] }, q = async (sql, args) => (/active_entities/.test(sql) ? [{ handle: 'PMS' }] : (w.asked.push([sql, args]), [90, 91].some(l => w.lists.has(l) && args.map(String).includes(String(l))) ? [{ 1: 1 }] : []));
    spaces.of = async () => ({ runs: new Set(w.runs) });
    const { hostSteps } = require('./3901319')({ ai: { featureBy: async (me, feature) => (assert.strictEqual(feature, 'GenieGuestReplies'), w.by) }, api: {}, q, social: {}, trending: null, readable: async () => w.conns }), done = async () => Object.entries((await hostSteps({ id: 1 })).done).filter(([, v]) => v).map(([k]) => k);
    assert.deepStrictEqual([await done(), (await hostSteps({ id: 1 })).systems, (await hostSteps({ id: 1 })).ask, w.asked.length], [[], 'PMS', 'Contact', 0], 'somebody new has done nothing, and nothing is asked of the connections they do not have');
    w.runs = [5]; assert.deepStrictEqual(await done(), ['company']);
    w.conns = [{ id: 20, kin: [19] }]; assert.deepStrictEqual(await done(), ['company'], 'a connection to something else than a booking system is not this step'); assert.deepStrictEqual(w.asked.at(-1)[1].find(Array.isArray), [20, 19], 'what an earlier connection to the same account brought in counts');
    w.lists.add(90); assert.deepStrictEqual(await done(), ['company', 'connect']); w.lists.add(91); assert.deepStrictEqual(await done(), ['company', 'connect', 'genie']);
    w.by = { name: 'ChatGPT', on: false }; assert.deepStrictEqual(await done(), ['company', 'connect', 'genie', 'ai'], 'an AI model that answers when asked, and writes nothing by itself yet'); w.by.on = true; assert.strictEqual((await done()).length, 5);
    const steps = require('./3901319.menus').FirstStepsOfAHost; assert.deepStrictEqual(Object.keys(steps).filter(k => k !== '_'), Object.keys((await hostSteps({ id: 1 })).done), 'every step of the list is one Mench is asked about, in the same order'); assert.ok(!MENUS.FirstStepsOfAHost || MENUS.FirstStepsOfAHost === steps);
    // the line that says what is next, where it is done: gone once nothing is left, and then nobody is asked again
    const say = (key, text, ...v) => text.replace(/\{\}/g, () => v.shift()).replace(/[{}]/g, ''), at = { innerHTML: '' }, page = { document: { querySelector: () => at, addEventListener() {}, body: { contains: () => true } }, ME: { name: 'Hanna' }, views: {}, W: x => x, esc: String, plainly: String, icon: x => x, Tx: say, Hx: say, urlOf: v => '/' + v + (v === 'pms' ? '?tab=connectors' : ''), appHead: x => '<h1>' + x + '</h1>', checkMark: ok => (ok ? '✓' : '○'),
      given: what => page.may.includes(what), may: ['MayConnectApps', 'MayConnectAIModels'], menuChoices: () => Object.keys(steps).filter(k => k !== '_').map(key => ({ key, name: 'Step ' + key, about: '' })), asked: 0, get: async () => { page.asked++; return page.now; } };
    const { hostNext, hostPage } = new Function('env', 'with (env) {' + require('fs').readFileSync(require('path').join(__dirname, '3901319.page.js'), 'utf8') + '\nreturn { hostNext, hostPage }; }')(page), of = (...on) => ({ host: true, systems: 'PMS', done: Object.fromEntries(Object.keys(steps).filter(k => k !== '_').map(k => [k, on.includes(k)])) });
    page.now = of('company'); await hostNext(); assert.match(at.innerHTML, /1 of 5 steps done<\/a><b>Step connect<\/b><a class="btn small" href="\/pms\?tab=connectors&group=PMS">/); page.now = of('company', 'connect'); await hostNext(); assert.match(at.innerHTML, /<b>Step genie<\/b><a class="btn small" href="\/listings">/);
    page.now = of('company', 'connect', 'genie', 'ai'); await hostNext(); assert.match(at.innerHTML, /data-hostanswers/); assert.strictEqual((hostPage(page.now).match(/✓/g) || []).length, 4); page.now = of('company', 'connect', 'genie', 'ai', 'answers'); await hostNext(); await hostNext(); assert.deepStrictEqual([at.innerHTML, page.asked], ['', 4]);
    // whoever was not given to connect apps is told whom to ask, and what they can do meanwhile is what comes next
    Object.assign(page, { may: ['MayConnectAIModels'], now: { ...of('company'), ask: 'Contact' } }); const fresh = new Function('env', 'with (env) {' + require('fs').readFileSync(require('path').join(__dirname, '3901319.page.js'), 'utf8') + '\nreturn { hostNext, hostPage }; }')(page), parts = r => fresh.hostPage(r).split('<section').slice(1);
    await fresh.hostNext(); assert.match(at.innerHTML, /1 of 5 steps done<\/a><b>Step ai<\/b><a class="btn small"/); const shown = parts(page.now); assert.match(shown[1], /Only members who were given that may do it\. Superpowers says who they are<\/span> <a class="btn small line" href="\/Contact">Ask for it</); assert.ok(!/<a class="btn small" href="\/pms/.test(shown[1]) && !/<a /.test(shown[2]), 'no way in that is closed to them, and no homes to switch on before there are any');
    page.now = of('company', 'connect'); await fresh.hostNext(); assert.match(at.innerHTML, /<b>Step genie<\/b><a class="btn small" href="\/listings">/, 'somebody else of the company connected it');
    // and so is whoever was not given to connect an AI model of their own
    page.may = ['MayConnectApps']; page.now = of('company', 'connect', 'genie'); await fresh.hostNext(); assert.match(at.innerHTML, /<b>Step answers<\/b>/, 'what they can do comes next'); assert.match(parts({ ...page.now, ask: 'Contact' })[3], /Only members who were given that may do it\. Superpowers says who they are<\/span> <a class="btn small line" href="\/Contact">Ask for it</);
    console.log('first steps of a host: all passed');
  } finally { born.idsOf = ids; born.tagOf = tag; spaces.of = was; }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
