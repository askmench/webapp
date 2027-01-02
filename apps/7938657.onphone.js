// App 7938657 on mench.com: App Page (@AppPage): any app whose page an intent says, as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* One file for all of them: what an app says it shows (7938657.js) is shown on a phone too, from the moment its intent is written and it stands in an App Menu. Its list, each line by what its columns say; of tasks those that are open and those that are
   done; and a button for each of its forms, which the phone draws itself out of the copy of Mench it holds, so that one is filled in without a signal (3901682.phone.js, ofForms). The law of a place is listed as its rules (9347229.js). */
const Sx = require('../say');
const { INTENT, ENTITY } = require('./3901682.pages'), low = s => String(s || '').toLowerCase(), N = Number;

module.exports = async c => {
  const { a } = c, d = c.more.said(c.id), done = a.done === '1', r = await c.read('app/' + d.app.born, { done: done ? 1 : undefined, before: a.before }), name = (r && r.app && r.app.name) || (r && r.name) || d.app.name, no = c.not(r, name); if (no) return no; if (r.law) return law(c, r, name);
  const columns = r.columns || [], work = r.pending !== undefined, at = x => (x.href ? (/^\/@/.test(x.href) ? c.to(ENTITY, { entity: x.href.slice(2) }) : 'web' + x.href) : x.task ? 'task/' + x.hashtag : c.to(INTENT, { intent: x.hashtag }));
  const says = (x, i) => { const k = columns[i] || {}; return !x || !i || x.w || x.f || k.how === 'state' ? '' : x.n !== undefined ? k.name + ': ' + c.n(x.n) : x.t ? (x.d ? x.t + ' ' + c.day(x.d) : /^\d{4}-\d\d-\d\d/.test(x.t) ? c.day(x.t) : x.t) : x.on ? k.name : ''; };
  const line = x => { const cells = x.cells || [], state = cells.find((v, i) => v && (columns[i] || {}).how === 'state'), when = cells.find(v => v && v.w), pic = cells.flatMap(v => (v && v.f) || []).find(f => !['video', 'audio', 'document'].includes(f.kind)), first = cells[0] || {};
    return { title: first.t || x.title, cover: pic ? pic.url : first.u ? first.u.cover || undefined : undefined, about: cells.map(says).filter(Boolean).slice(0, 5).join(' · ') || undefined, when: when ? c.ago(when.w) : undefined, value: state && state.s !== 'pending' ? state.t : undefined, tone: work && done ? 'muted' : undefined, at: at(x) }; };
  const rows = r.intents ? await c.cards(r.intents) : (r.rows || []).map(line), next = r.more ? c.here({ done: done ? 1 : '', before: r.more }) : undefined; if (a.before) return { title: name, rows, next };
  const forms = r.mayFill ? await c.more.formsOf(d) : [], title = [r.title, c.plain(r.about)].filter(Boolean).join('\n\n');
  return { title: name, next, tabs: work ? [{ name: (await c.called('Pending')).name, at: c.here({}), on: !done || undefined, n: r.pending || undefined }, { name: Sx('SayDone', "Done"), at: c.here({ done: 1 }), on: done || undefined }] : undefined, does: forms.length ? forms.map((f, i) => ({ name: f.title, at: 'form/' + c.id + '/' + f.id, main: !i || undefined })) : undefined,
    rows: [...(title && !done ? [{ words: title, quiet: true }] : []), ...(rows.length ? rows : [{ words: done ? Sx('SayNothingDoneYet', "Nothing done yet") : Sx('SayNothingHere', "Nothing here"), quiet: true }]), ...(r.buttons || []).map(b => ({ title: b.name, cover: b.cover || undefined, at: /^\/[A-Za-z0-9]+$/.test(b.href) ? c.to(INTENT, { intent: b.href.slice(1) }) : 'web/' + String(b.href).replace(/^\//, '') }))] };
};
module.exports.anybody = module.exports;
/** the law of one place, its rules under whose they are; and of all places, each that has a page of its own a press further */
function law(c, r, name) {
  const l = r.law, rules = (head, list) => (list.length ? [{ head, n: list.length }, ...list.map(x => ({ title: x.t, more: x.x || undefined, about: x.cite || undefined, at: c.to(INTENT, { intent: x.h }) }))] : []), to = app => { const d = app && c.more.said(app); return d ? c.to(d.app.id) : undefined; }, place = x => ({ title: x.name, value: x.n ? c.n(x.n) : undefined, at: to(x.app) });
  return { title: name, rows: l.place ? [...rules(l.place.name, l.rules || []), ...(l.cities || []).flatMap(x => rules(x.name, x.rules || [])), ...(l.above || []).flatMap(x => rules(x.name, x.rules || []))] : [...(l.about ? [{ words: c.plain(l.about), quiet: true }] : []), ...(l.lands || []).flatMap(x => [{ head: x.name, n: x.n || undefined }, ...x.below.map(place)])] };
}
/** What these pages ask of Mench itself (`more` of 3901682.pages.js). said(id, or the handle): one of these apps, as it is known at once; formsOf: the forms of one, each with what it is called @param {any} at */
module.exports.asks = ({ q, pub, apps }) => ({
  said: which => (typeof which === 'number' ? [...apps.now().values()].find(d => d.app.id === which) : apps.now().get(low(which)) || [...apps.now().values()].find(d => low(d.app.handle) === low(which))) || null,
  async formsOf(d) { const mench = require('../interactions'), at = new Map((await pub.titled(q, await mench.intents(q, { id: d.forms }, `p.id, ${pub.TITLE_PLAIN('p.body')} AS title`))).map(p => [N(p.id), p.title])); return d.forms.filter(id => at.has(id)).map(id => ({ id, title: at.get(id) || d.app.name })); }
});
