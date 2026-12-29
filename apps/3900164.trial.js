// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). A description of an app, tried with the key of whoever asked for it, before anybody else is offered it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What was written about how an app is asked (3900164.said.js) is tried by the server itself: does the key open it, does each list come back, does what comes fill our fields? One page of each list is read, and nothing is kept
   of it. What is told of that to the AI model that puts the description right (`says`, the skill #TellHowAConnectorFared) is which address did not answer and how, which of our fields stayed empty, and what a row is made of:
   the names in it and what sort of thing each is, never what one says. Where the model may look things up on the web while it does so, it is told what did not answer alone (`bare`): the web and a member's apps are never
   read in one answer. */
const Said = require('./3900164.said'), M = require('./3900164.pmsmodel'), { PmsError } = require('./43017');
const MOST = require('../numbers')({ shape: 'NamesOfARowAnAIModelIsTold', filled: 'PercentOfTheFieldsAListHasToFill' });
const skill = require('../skills').reads({ TellHowAConnectorFared: { needs: '', lines: { 'a list works': 'path, rows, kind', 'a list is empty': 'path', 'a list fails': 'path, status', 'a list has no rows there': 'path, rows', 'a row is not told apart': 'path, id', 'a field stays empty': 'field, names', 'what a row is made of': 'path, names', 'the key is refused': 'status', 'no token comes': 'status', 'the account is not found': 'path, status' } } });
const N = Number, some = v => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length), born = key => (M.fieldOf.get(key) || M.choiceOf.get(key) || { handle: key }).handle;

/** One list, looked at: how it answered, and how much of what is said of it holds. `rows`: the ones it gave, `made`: each as a record of ours @param {any} l @param {any[]} rows @param {any[]} made */
function weigh(l, rows, made) {
  const recs = made.filter(Boolean), had = f => recs.some(r => some((r.fields || {})[f.key]) || some((r.options || {})[f.key]) || (f.key === 'TaskTitle' && some(r.title)) || (f.key === 'About' && some(r.text)));
  const empty = l.fields.filter(f => !had(f)), ids = new Set(recs.map(r => r.id)), told = !rows.length || (recs.length >= rows.length / 2 && ids.size > recs.length / 2), called = !rows.length || recs.some(r => r.name || r.title || l.fields.some(f => (M.KINDS[l.kind].title || []).includes(f.key) && some((r.fields || {})[f.key])));
  return { rows: rows.length, told, called, empty: rows.length ? empty : [], full: l.fields.length - (rows.length ? empty.length : 0), fine: told && called && (!rows.length || (l.fields.length - empty.length) * 100 >= l.fields.length * MOST.filled) };
}
/** d: what `read` gave; app: { born, name }; creds: what was typed, by field; open(adapter): a client that is signed in already, where there is one. Gives
     key      'works', 'lacks' (it asks for something nobody typed: `lacks`), 'signin' (its member has to sign in there first), 'refused', or 'away' (it did not answer)
     lists    for each list, in their order: { ok: it came back, fine: and what it says of it holds, rows, status, why }
     fine     there is nothing to put right; score: how much of it works, to tell the better of two
     says, bare    what is told of it, a line for each, whole and without anything of the app itself
    @param {any} d @param {any} app @param {Record<string, string>} creds @param {{ call?: any, now?: () => number, sleep?: any, open?: (a: any) => Promise<any>, holding?: any }} [with$] */
async function trial(d, app, creds, { open = null, holding = async () => [], ...more } = {}) {
  const a = Said.adapter(d, app, more), says = [], bare = [], out = { key: 'works', lacks: /** @type {string[]} */ ([]), lists: /** @type {any[]} */ ([]), fine: false, score: 0, says, bare, why: '' };
  const tell = (line, values, only = false) => { const t = skill.line('TellHowAConnectorFared', line, values); says.push(t); if (!only) bare.push(t); }, how = e => (e instanceof PmsError ? N(e.status) || 0 : 0), said = e => (e && e.said ? ' "' + e.said + '"' : '');
  if (!open) { out.lacks = d.needs.filter(b => !String(creds[b] ?? '').trim()); if (out.lacks.length) return { ...out, key: 'lacks' }; const wrong = a.looksRight(creds); if (wrong) return { ...out, key: 'lacks', why: String(wrong), lacks: ['pmsdomain'].filter(b => d.needs.includes(b)) }; if (a.signin) return { ...out, key: 'signin' }; }
  const away = e => { out.key = [0, 429].includes(how(e)) || how(e) >= 500 ? 'away' : 'refused'; out.why = String((e && e.message) || ''); return out; };
  let client; try { client = open ? await open(a) : a.open({ lane: 'try:' + app.born + ':' + Math.random(), token: (await a.issue(creds)).token, creds }); } catch (e) { if (!(e instanceof PmsError)) throw e; tell('no token comes', { status: how(e) || '-', says: '' }); if (e.said) says[says.length - 1] += said(e); return away(e); }
  let account = { id: '-', name: app.name, raw: { id: '-', name: app.name } }, shut = null;
  if (d.tries) try { account = await a.account(client); } catch (e) { if (!(e instanceof PmsError)) throw e; if ([401, 403].includes(how(e))) shut = e; tell('the account is not found', { path: d.tries.path.split('?')[0], status: how(e) || '-' }); if (e.said) says[says.length - 1] += said(e); }
  for (const l of d.lists) {
    const path = l.path.split('?')[0], one = { kind: l.kind, path, ok: false, fine: false, rows: 0, status: 0, why: '', full: 0, empty: /** @type {string[]} */ ([]) }; out.lists.push(one);
    let raws; try { raws = (await a.sample(l, client, { account, holding })).sample; } catch (e) {
      if (!(e instanceof PmsError)) { one.why = 'error'; tell('a list fails', { path, status: '-' }); continue; }
      one.status = how(e); one.why = String(e.message || ''); if ([401, 403].includes(one.status)) shut = shut || e;
      if (e.shape) { one.status = 200; tell('a list has no rows there', { path, rows: l.rows ? l.rows[0].join('.') : '-' }); tell('what a row is made of', { path, names: e.shape.join('\n') }, true); } else { tell('a list fails', { path, status: one.status || '-' }); if (e.said) says[says.length - 1] += said(e); }
      continue; }
    const rows = l.finds ? raws.map(x => x.raw).filter(Boolean) : raws, w = weigh(l, rows, raws.map(x => { try { return a.shaped(l, x); } catch (e) { return null; } })); Object.assign(one, { ok: true, fine: w.fine, rows: w.rows, full: w.full, empty: w.empty.map(f => born(f.key)) });
    if (!w.rows) { tell('a list is empty', { path }); continue; }
    tell('a list works', { path, rows: w.rows, kind: born(l.kind) }, true); if (!w.told) tell('a row is not told apart', { path, id: (l.id || []).map(n => n.join('.')).join(', ') || '-' }, true); for (const f of w.empty) tell('a field stays empty', { field: '@' + born(f.key), names: f.names.map(n => n.join('.')).join(', ') }, true);
    if (!w.fine || w.empty.length) tell('what a row is made of', { path, names: Said.shapeOf(rows.slice(0, 20), MOST.shape).slice(1).join('\n') }, true);
  }
  const ok = out.lists.filter(l => l.ok); out.score = ok.reduce((t, l) => t + 10 + (l.fine ? 10 : 0) + l.full, 0); out.fine = out.lists.length ? out.lists.every(l => l.fine) : !shut;
  // the key itself is refused where nothing that was asked came back, and what did not was shut
  if (shut && !ok.length) { tell('the key is refused', { status: how(shut) }); return away(shut); }
  if (out.lists.length && !ok.length && out.lists.every(l => !l.status || l.status === 429 || l.status >= 500)) out.key = 'away';
  out.why = (out.lists.find(l => !l.ok) || { why: '' }).why; return out;
}
/** The same description without the lists that did not come back, and what hangs on them. null where nothing is left of it @param {any} d @param {{ ok: boolean }[]} lists */
function without(d, lists) {
  let keep = d.lists.filter((l, i) => lists[i] && lists[i].ok); for (let n = -1; n !== keep.length;) { n = keep.length; keep = keep.filter(l => (l.each || []).every(e => !e.kind || keep.some(x => x.kind === e.kind && x !== l))); }
  return keep.length || (d.lookups.length && !d.lists.length) ? { ...d, lists: keep.map(l => ({ ...l, ties: l.ties.filter(t => keep.some(x => x.kind === t.kind) || !d.lists.some(x => x.kind === t.kind)) })) } : null;
}
module.exports = { trial, without, weigh };
